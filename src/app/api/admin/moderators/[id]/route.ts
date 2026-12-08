import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { MongoClient, ObjectId } from "mongodb";
import { z } from "zod";
import { auth } from "@/lib/auth";

const patchSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("assign_dustbin"),
    binId: z.string().trim().min(1),
  }),
  z.object({
    action: z.literal("unassign_dustbin"),
    binId: z.string().trim().min(1),
  }),
]);

async function resolveCallerAndModerator(client: MongoClient, id: string) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  if (!session?.user?.email) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }

  const db = client.db();
  const caller =
    (await db.collection("user").findOne({ email: session.user.email })) ||
    (await db.collection("users").findOne({ email: session.user.email }));

  const callerRole = caller?.role ?? (session.user as { role?: string }).role;
  if (callerRole !== "admin" && callerRole !== "super_admin") {
    return {
      error: NextResponse.json(
        { error: "Forbidden: Admin or Super Admin only" },
        { status: 403 }
      ),
    };
  }

  if (!ObjectId.isValid(id)) {
    return { error: NextResponse.json({ error: "Invalid moderator ID" }, { status: 400 }) };
  }

  const oid = new ObjectId(id);
  const reqDoc = await db
    .collection("registration_requests")
    .findOne({ _id: oid, requestedRole: "moderator" });

  const userDoc = reqDoc?.userEmail
    ? await db.collection("user").findOne({ email: reqDoc.userEmail })
    : await db.collection("user").findOne({ _id: oid });

  if (!reqDoc && !userDoc) {
    return { error: NextResponse.json({ error: "Moderator not found" }, { status: 404 }) };
  }

  const moderator = {
    id,
    userId: userDoc ? String(userDoc._id) : reqDoc?.userId ? String(reqDoc.userId) : "",
    name: (userDoc?.name as string) || (reqDoc?.userName as string) || "Moderator",
    email: (userDoc?.email as string) || (reqDoc?.userEmail as string) || "",
    status: (userDoc?.status as string) || (reqDoc?.status as string) || "pending",
    assignedZone:
      (userDoc?.assignedZone as string) || (reqDoc?.assignedZone as string) || "",
    locationAddress:
      (userDoc?.location?.address as string) ||
      (reqDoc?.location?.address as string) ||
      "Dhaka, Bangladesh",
  };

  return { db, moderator };
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  const client = new MongoClient(uri);
  try {
    await client.connect();
    const resolved = await resolveCallerAndModerator(client, id);
    if ("error" in resolved) return resolved.error;

    const { db, moderator } = resolved;
    const allBins = await db
      .collection("dustbins")
      .find({})
      .sort({ binId: 1 })
      .toArray();

    const serializeBin = (b: Record<string, unknown>) => ({
      id: String(b._id),
      binId: String(b.binId || ""),
      name: String(b.name || ""),
      zone: String(b.zone || ""),
      fillLevel: Number(b.fillLevel ?? 0),
      status: String(b.status || "normal"),
      moderatorEmail: b.moderatorEmail ? String(b.moderatorEmail) : null,
    });

    const assignedDustbins = allBins
      .filter(
        (b) =>
          moderator.email &&
          String(b.moderatorEmail || "").toLowerCase() === moderator.email.toLowerCase()
      )
      .map((b) => serializeBin(b));

    const availableDustbins = allBins
      .filter((b) => !b.moderatorEmail || String(b.moderatorEmail).trim() === "")
      .map((b) => serializeBin(b));

    return NextResponse.json({
      moderator,
      assignedDustbins,
      availableDustbins,
    });
  } catch (err) {
    console.error("GET /api/admin/moderators/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to load moderator details" },
      { status: 500 }
    );
  } finally {
    await client.close();
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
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
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid payload" },
      { status: 400 }
    );
  }

  const client = new MongoClient(uri);
  try {
    await client.connect();
    const resolved = await resolveCallerAndModerator(client, id);
    if ("error" in resolved) return resolved.error;

    const { db, moderator } = resolved;
    if (!moderator.email) {
      return NextResponse.json(
        { error: "Moderator email missing" },
        { status: 400 }
      );
    }

    const now = new Date();
    if (parsed.data.action === "assign_dustbin") {
      const res = await db.collection("dustbins").updateOne(
        {
          binId: parsed.data.binId,
          $or: [
            { moderatorEmail: { $exists: false } },
            { moderatorEmail: null },
            { moderatorEmail: "" },
          ],
        },
        { $set: { moderatorEmail: moderator.email, updatedAt: now } }
      );
      if (res.matchedCount === 0) {
        const existing = await db
          .collection("dustbins")
          .findOne({ binId: parsed.data.binId });
        if (!existing) {
          return NextResponse.json({ error: "Dustbin not found" }, { status: 404 });
        }
        return NextResponse.json(
          {
            error: `Dustbin ${parsed.data.binId} is already assigned to ${existing.moderatorEmail}.`,
          },
          { status: 409 }
        );
      }
    } else {
      await db.collection("dustbins").updateOne(
        { binId: parsed.data.binId, moderatorEmail: moderator.email },
        { $unset: { moderatorEmail: "" }, $set: { updatedAt: now } }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("PATCH /api/admin/moderators/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to update moderator dustbins" },
      { status: 500 }
    );
  } finally {
    await client.close();
  }
}
