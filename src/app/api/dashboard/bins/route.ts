import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { MongoClient, ObjectId } from "mongodb";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { processDustbinFillAlert } from "@/lib/dustbin-alert";

const patchBinSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("mark_emptied"),
    binId: z.string().trim().min(1),
  }),
  z.object({
    action: z.literal("simulate_telemetry"),
    binId: z.string().trim().min(1),
    distanceCm: z.number().min(0).max(400),
  }),
  z.object({
    action: z.literal("simulate_bulk_telemetry"),
    updates: z
      .array(
        z.object({
          binId: z.string().trim().min(1),
          distanceCm: z.number().min(0).max(400),
        })
      )
      .min(1)
      .max(200),
  }),
]);

function computeTelemetryFromDistance(distanceCm: number, totalDepthCm: number) {
  const depth = totalDepthCm > 0 ? totalDepthCm : 100;
  const effectiveDist = Math.max(0, Math.min(depth, distanceCm));
  const fillLevel = Math.round(((depth - effectiveDist) / depth) * 100);
  const status: "normal" | "attention" | "critical" =
    fillLevel >= 80 ? "critical" : fillLevel >= 50 ? "attention" : "normal";
  return { effectiveDist, fillLevel, status };
}

function canManageBin(
  role: string,
  userEmail: string,
  adminInstitution: Record<string, unknown> | null,
  dbUser: Record<string, unknown> | null,
  bin: Record<string, unknown>
): boolean {
  if (role === "super_admin") return true;
  if (role === "moderator") {
    return (
      String(bin.moderatorEmail || "").toLowerCase() === userEmail.toLowerCase()
    );
  }
  if (role === "admin") {
    if (
      adminInstitution?._id &&
      String(bin.institutionId || "") === String(adminInstitution._id)
    ) {
      return true;
    }
    const zoneName = String(
      adminInstitution?.name || dbUser?.assignedZone || ""
    ).trim();
    const instLocation = adminInstitution?.location as
      | { address?: string }
      | undefined;
    const areaToken = String(instLocation?.address || "")
      .split(",")[0]
      ?.trim();
    const keywords = [zoneName, areaToken].filter((k) => k.length > 0);
    const binZone = String(bin.zone || "").toLowerCase();
    const binName = String(bin.name || "").toLowerCase();
    return keywords.some(
      (kw) =>
        binZone.includes(kw.toLowerCase()) || binName.includes(kw.toLowerCase())
    );
  }
  return false;
}

async function getCallerContext(client: MongoClient) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  if (!session?.user?.email) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }

  const db = client.db();
  const dbUser =
    (await db.collection("user").findOne({ email: session.user.email })) ||
    (await db.collection("users").findOne({ email: session.user.email }));

  const role = dbUser?.role ?? (session.user as { role?: string }).role;
  if (role !== "super_admin" && role !== "admin" && role !== "moderator") {
    return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }

  const adminInstitution =
    role === "admin"
      ? (await db.collection("institutions").findOne({ adminEmail: session.user.email })) ||
        (dbUser?.institutionId && ObjectId.isValid(String(dbUser.institutionId))
          ? await db
              .collection("institutions")
              .findOne({ _id: new ObjectId(String(dbUser.institutionId)) })
          : null)
      : null;

  return { db, session, role, dbUser, adminInstitution };
}

export async function GET(req: NextRequest) {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  const scopeAll = req.nextUrl.searchParams.get("scope") === "all";

  const client = new MongoClient(uri);
  try {
    await client.connect();
    const ctx = await getCallerContext(client);
    if ("error" in ctx) return ctx.error;

    const { db, session, role, dbUser, adminInstitution } = ctx;
    const isMod = role === "moderator";

    let query: Record<string, unknown> = {};
    if (isMod && !scopeAll) {
      query = {
        moderatorEmail: {
          $regex: `^${session.user.email.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
          $options: "i",
        },
      };
    } else if (role === "admin" && !scopeAll) {
      const zoneName = String(
        adminInstitution?.name || dbUser?.assignedZone || ""
      ).trim();
      const instAddress = String(adminInstitution?.location?.address || "").trim();
      const areaToken = instAddress.split(",")[0]?.trim() || "";
      const keywords = [zoneName, areaToken]
        .filter((k) => k.length > 0)
        .map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));

      if (keywords.length > 0 || adminInstitution?._id) {
        const orClauses: Record<string, unknown>[] = [];
        if (adminInstitution?._id) {
          orClauses.push({ institutionId: String(adminInstitution._id) });
        }
        keywords.forEach((kw) => {
          orClauses.push({ zone: { $regex: kw, $options: "i" } });
          orClauses.push({ name: { $regex: kw, $options: "i" } });
        });
        query = { $or: orClauses };
      } else {
        query = { _id: { $exists: false } };
      }
    }

    const docs = await db
      .collection("dustbins")
      .find(query)
      .sort({ fillLevel: -1, binId: 1 })
      .toArray();

    const userEmailLower = session.user.email.toLowerCase();
    const assignedBinIds = isMod
      ? docs
          .filter(
            (b) =>
              String(b.moderatorEmail || "").toLowerCase() === userEmailLower
          )
          .map((b) => String(b.binId || ""))
      : [];

    const bins = docs.map((b) => ({
      id: String(b._id),
      binId: String(b.binId || ""),
      name: String(b.name || ""),
      zone: String(b.zone || ""),
      latitude: Number(b.latitude ?? 0),
      longitude: Number(b.longitude ?? 0),
      totalDepthCm: Number(b.totalDepthCm ?? 100),
      currentDistanceCm: Number(b.currentDistanceCm ?? 100),
      fillLevel: Number(b.fillLevel ?? 0),
      status: String(b.status || "normal"),
      moderatorEmail: b.moderatorEmail ? String(b.moderatorEmail) : null,
      lastReportedAt: b.lastReportedAt
        ? new Date(b.lastReportedAt).toISOString()
        : b.updatedAt
        ? new Date(b.updatedAt).toISOString()
        : null,
    }));

    return NextResponse.json({ bins, assignedBinIds, role });
  } catch (err) {
    console.error("GET /api/dashboard/bins error:", err);
    return NextResponse.json(
      { error: "Failed to load dustbins" },
      { status: 500 }
    );
  } finally {
    await client.close();
  }
}

export async function PATCH(req: NextRequest) {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = patchBinSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const client = new MongoClient(uri);
  try {
    await client.connect();
    const ctx = await getCallerContext(client);
    if ("error" in ctx) return ctx.error;

    const { db, session, role, dbUser, adminInstitution } = ctx;
    const now = new Date();

    if (parsed.data.action === "simulate_bulk_telemetry") {
      const binIds = parsed.data.updates.map((u) => u.binId);
      const binDocs = await db
        .collection("dustbins")
        .find({ binId: { $in: binIds } })
        .toArray();
      const binMap = new Map(binDocs.map((b) => [String(b.binId), b]));

      const bulkOps: Array<{
        updateOne: {
          filter: { _id: ObjectId };
          update: { $set: Record<string, unknown> };
        };
      }> = [];

      for (const item of parsed.data.updates) {
        const bin = binMap.get(item.binId);
        if (
          !bin ||
          !canManageBin(role, session.user.email, adminInstitution, dbUser, bin)
        ) {
          continue;
        }
        const totalDepthCm = Number(bin.totalDepthCm ?? 100);
        const { effectiveDist, fillLevel, status } =
          computeTelemetryFromDistance(item.distanceCm, totalDepthCm);

        bulkOps.push({
          updateOne: {
            filter: { _id: bin._id },
            update: {
              $set: {
                currentDistanceCm: effectiveDist,
                fillLevel,
                status,
                lastReportedAt: now,
                updatedAt: now,
              },
            },
          },
        });
      }

      if (bulkOps.length > 0) {
        await db.collection("dustbins").bulkWrite(bulkOps);
        const telemetryDocs = parsed.data.updates
          .filter((item) => {
            const bin = binMap.get(item.binId);
            return (
              bin &&
              canManageBin(role, session.user.email, adminInstitution, dbUser, bin)
            );
          })
          .map((item) => {
            const bin = binMap.get(item.binId)!;
            const totalDepthCm = Number(bin.totalDepthCm ?? 100);
            const { effectiveDist, fillLevel, status } =
              computeTelemetryFromDistance(item.distanceCm, totalDepthCm);
            return {
              binId: item.binId,
              fillLevel,
              distanceCm: effectiveDist,
              status,
              isAnomaly: false,
              recordedAt: now,
              createdAt: now,
              updatedAt: now,
            };
          });
        if (telemetryDocs.length > 0) {
          await db.collection("telemetrylogs").insertMany(telemetryDocs);
        }

        const latestUpdates = new Map(
          parsed.data.updates.map((item) => [item.binId, item])
        );
        for (const item of latestUpdates.values()) {
          const bin = binMap.get(item.binId);
          if (
            bin &&
            canManageBin(role, session.user.email, adminInstitution, dbUser, bin)
          ) {
            const { fillLevel } = computeTelemetryFromDistance(
              item.distanceCm,
              Number(bin.totalDepthCm ?? 100)
            );
            await processDustbinFillAlert(db, item.binId, fillLevel, now);
          }
        }
      }

      return NextResponse.json({ ok: true, updatedCount: bulkOps.length });
    }

    const bin = await db
      .collection("dustbins")
      .findOne({ binId: parsed.data.binId });

    if (!bin) {
      return NextResponse.json({ error: "Dustbin not found" }, { status: 404 });
    }

    if (!canManageBin(role, session.user.email, adminInstitution, dbUser, bin)) {
      return NextResponse.json(
        { error: "You can only manage your assigned dustbins." },
        { status: 403 }
      );
    }

    const totalDepthCm = Number(bin.totalDepthCm ?? 100);

    if (parsed.data.action === "simulate_telemetry") {
      const { effectiveDist, fillLevel, status } = computeTelemetryFromDistance(
        parsed.data.distanceCm,
        totalDepthCm
      );

      await db.collection("dustbins").updateOne(
        { _id: bin._id },
        {
          $set: {
            currentDistanceCm: effectiveDist,
            fillLevel,
            status,
            lastReportedAt: now,
            updatedAt: now,
          },
        }
      );

      await db.collection("telemetrylogs").insertOne({
        binId: parsed.data.binId,
        fillLevel,
        distanceCm: effectiveDist,
        status,
        isAnomaly: false,
        recordedAt: now,
        createdAt: now,
        updatedAt: now,
      });

      const fillAlert = await processDustbinFillAlert(
        db,
        parsed.data.binId,
        fillLevel,
        now
      );
      return NextResponse.json({ ok: true, fillLevel, status, fillAlert });
    }

    await db.collection("dustbins").updateOne(
      { _id: bin._id },
      {
        $set: {
          fillLevel: 0,
          currentDistanceCm: totalDepthCm,
          status: "normal",
          lastReportedAt: now,
          updatedAt: now,
        },
      }
    );

    await db.collection("telemetrylogs").insertOne({
      binId: parsed.data.binId,
      fillLevel: 0,
      distanceCm: totalDepthCm,
      status: "normal",
      isAnomaly: false,
      recordedAt: now,
      createdAt: now,
      updatedAt: now,
    });

    await processDustbinFillAlert(db, parsed.data.binId, 0, now);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("PATCH /api/dashboard/bins error:", err);
    return NextResponse.json(
      { error: "Failed to update dustbin" },
      { status: 500 }
    );
  } finally {
    await client.close();
  }
}
