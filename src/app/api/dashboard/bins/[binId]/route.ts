import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { MongoClient, ObjectId } from "mongodb";
import { z } from "zod";
import { auth } from "@/lib/auth";

const patchSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("mark_emptied"),
  }),
  z.object({
    action: z.literal("update_report_status"),
    reportId: z.string().min(1),
    status: z.enum(["pending", "investigating", "resolved"]),
  }),
]);

async function resolveCallerAndBin(client: MongoClient, rawBinId: string) {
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

  const binId = decodeURIComponent(rawBinId).trim().toUpperCase();
  const bin = await db.collection("dustbins").findOne({ binId });
  if (!bin) {
    return { error: NextResponse.json({ error: "Dustbin not found" }, { status: 404 }) };
  }

  if (
    role === "moderator" &&
    String(bin.moderatorEmail || "").toLowerCase() !==
      session.user.email.toLowerCase()
  ) {
    return {
      error: NextResponse.json(
        { error: "You can only view reports for your assigned dustbins." },
        { status: 403 }
      ),
    };
  }

  return { db, session, role, bin };
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ binId: string }> }
) {
  const { binId } = await context.params;
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  const client = new MongoClient(uri);
  try {
    await client.connect();
    const resolved = await resolveCallerAndBin(client, binId);
    if ("error" in resolved) return resolved.error;

    const { db, bin } = resolved;
    const cutoff = new Date(Date.now() - 72 * 60 * 60 * 1000);
    await db
      .collection("reports")
      .deleteMany({ dustbinId: bin.binId, reportedAt: { $lt: cutoff } })
      .catch(() => {});

    const reportsDocs = await db
      .collection("reports")
      .find({ dustbinId: bin.binId, reportedAt: { $gte: cutoff } })
      .sort({ reportedAt: -1, createdAt: -1 })
      .toArray();

    return NextResponse.json({
      bin: {
        id: String(bin._id),
        binId: String(bin.binId),
        name: String(bin.name || ""),
        zone: String(bin.zone || ""),
        latitude: Number(bin.latitude ?? 0),
        longitude: Number(bin.longitude ?? 0),
        totalDepthCm: Number(bin.totalDepthCm ?? 100),
        currentDistanceCm: Number(bin.currentDistanceCm ?? 100),
        fillLevel: Number(bin.fillLevel ?? 0),
        status: String(bin.status || "normal"),
        moderatorEmail: bin.moderatorEmail ? String(bin.moderatorEmail) : null,
      },
      reports: reportsDocs.map((r) => ({
        id: String(r._id),
        dustbinId: String(r.dustbinId || bin.binId),
        problemCategory: String(r.problemCategory || ""),
        status: String(r.status || "pending"),
        reportedAt: r.reportedAt
          ? new Date(r.reportedAt).toISOString()
          : r.createdAt
          ? new Date(r.createdAt).toISOString()
          : null,
      })),
    });
  } catch (err) {
    console.error("GET /api/dashboard/bins/[binId] error:", err);
    return NextResponse.json(
      { error: "Failed to load dustbin reports" },
      { status: 500 }
    );
  } finally {
    await client.close();
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ binId: string }> }
) {
  const { binId } = await context.params;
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

  const parsed = patchSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const client = new MongoClient(uri);
  try {
    await client.connect();
    const resolved = await resolveCallerAndBin(client, binId);
    if ("error" in resolved) return resolved.error;

    const { db, bin } = resolved;
    const now = new Date();

    if (parsed.data.action === "mark_emptied") {
      const totalDepthCm = Number(bin.totalDepthCm ?? 100);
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
          $unset: {
            fillAlertStartedAt: "",
            fillAlertClaimedAt: "",
            fillAlertSentAt: "",
            fillAlertReminderAt: "",
          },
        }
      );
    } else {
      if (!ObjectId.isValid(parsed.data.reportId)) {
        return NextResponse.json({ error: "Invalid report ID" }, { status: 400 });
      }
      await db.collection("reports").updateOne(
        { _id: new ObjectId(parsed.data.reportId), dustbinId: bin.binId },
        { $set: { status: parsed.data.status, updatedAt: now } }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("PATCH /api/dashboard/bins/[binId] error:", err);
    return NextResponse.json(
      { error: "Failed to update" },
      { status: 500 }
    );
  } finally {
    await client.close();
  }
}
