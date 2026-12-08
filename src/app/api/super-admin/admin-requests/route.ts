import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { MongoClient, ObjectId } from "mongodb";
import { z } from "zod";
import { auth } from "@/lib/auth";
import {
  isRawCoordinateAddress,
  reverseGeocodeLocation,
} from "@/lib/reverse-geocode";

const actionSchema = z.object({
  action: z.enum(["approve", "delete"]),
  ids: z
    .array(z.string().min(1))
    .min(1, "Select at least 1 request.")
    .max(50, "Maximum 50 users can be processed at once."),
});

async function verifySuperAdmin(client: MongoClient) {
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
  if (role !== "super_admin") {
    return {
      error: NextResponse.json({ error: "Forbidden: Super Admin only" }, { status: 403 }),
    };
  }

  return { session, db };
}

export async function GET() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  const client = new MongoClient(uri);
  try {
    await client.connect();
    const check = await verifySuperAdmin(client);
    if ("error" in check) return check.error;

    const docs = await check.db
      .collection("registration_requests")
      .find({ requestedRole: "admin" })
      .sort({ createdAt: -1 })
      .toArray();

    const requests = await Promise.all(
      docs.map(async (d) => {
        const lat = Number(d.location?.lat ?? 0);
        const lng = Number(d.location?.lng ?? 0);
        let address = d.location?.address || "";

        if (isRawCoordinateAddress(address) && (lat !== 0 || lng !== 0)) {
          const resolved = await reverseGeocodeLocation(lat, lng);
          if (!isRawCoordinateAddress(resolved)) {
            address = resolved;
            await check.db
              .collection("registration_requests")
              .updateOne(
                { _id: d._id },
                { $set: { "location.address": resolved } }
              )
              .catch(() => {});
          }
        }

        return {
          id: String(d._id),
          userId: d.userId ? String(d.userId) : "",
          userName: d.userName || "Unknown User",
          userEmail: d.userEmail || "",
          requestedRole: d.requestedRole || "admin",
          status: d.status || "pending",
          location: {
            lat,
            lng,
            address: address || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
          },
          createdAt: d.createdAt ? new Date(d.createdAt).toISOString() : null,
          updatedAt: d.updatedAt ? new Date(d.updatedAt).toISOString() : null,
        };
      })
    );

    return NextResponse.json({ requests });
  } catch (err) {
    console.error("GET /api/super-admin/admin-requests error:", err);
    return NextResponse.json(
      { error: "Failed to load admin requests" },
      { status: 500 }
    );
  } finally {
    await client.close();
  }
}

export async function POST(req: NextRequest) {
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

  const parsed = actionSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid request payload" },
      { status: 400 }
    );
  }

  const { action, ids } = parsed.data;
  const objectIds = ids
    .filter((id) => ObjectId.isValid(id))
    .map((id) => new ObjectId(id));

  if (objectIds.length === 0) {
    return NextResponse.json({ error: "No valid request IDs provided" }, { status: 400 });
  }

  const client = new MongoClient(uri);
  await client.connect();
  const mongoSession = client.startSession();

  try {
    const check = await verifySuperAdmin(client);
    if ("error" in check) return check.error;

    const { db, session } = check;
    const requestsCol = db.collection("registration_requests");
    const usersCol = db.collection("user");
    const accountsCol = db.collection("account");
    const sessionsCol = db.collection("session");

    const targetRequests = await requestsCol
      .find({ _id: { $in: objectIds }, requestedRole: "admin" })
      .toArray();

    if (targetRequests.length === 0) {
      return NextResponse.json(
        { error: "No matching admin requests found" },
        { status: 404 }
      );
    }

    const emails = targetRequests
      .map((r) => r.userEmail)
      .filter((e): e is string => typeof e === "string" && e.length > 0);

    const now = new Date();

    await mongoSession.withTransaction(async () => {
      if (action === "approve") {
        await requestsCol.updateMany(
          { _id: { $in: objectIds }, requestedRole: "admin" },
          {
            $set: {
              status: "approved",
              approvedBy: session.user.id,
              approvedByEmail: session.user.email,
              updatedAt: now,
            },
          },
          { session: mongoSession }
        );

        if (emails.length > 0) {
          await usersCol.updateMany(
            { email: { $in: emails }, role: { $ne: "super_admin" } },
            {
              $set: {
                role: "admin",
                status: "approved",
                approvedBy: session.user.email,
                updatedAt: now,
              },
            },
            { session: mongoSession }
          );
        }
      } else {
        // Delete request + clean up non-super-admin user, Better Auth account, and session
        const linkedUsers = emails.length
          ? await usersCol
              .find(
                { email: { $in: emails }, role: { $ne: "super_admin" } },
                { session: mongoSession }
              )
              .toArray()
          : [];

        const userObjectIds = linkedUsers.map((u) => u._id);
        const userIdStrings = [
          ...new Set([
            ...linkedUsers.map((u) => String(u._id)),
            ...targetRequests
              .map((r) => (r.userId ? String(r.userId) : ""))
              .filter(Boolean),
          ]),
        ];

        await requestsCol.deleteMany(
          { _id: { $in: objectIds }, requestedRole: "admin" },
          { session: mongoSession }
        );

        if (userObjectIds.length > 0) {
          await usersCol.deleteMany(
            { _id: { $in: userObjectIds }, role: { $ne: "super_admin" } },
            { session: mongoSession }
          );
        }

        if (userIdStrings.length > 0) {
          const allUserIds = [
            ...userObjectIds,
            ...userIdStrings,
          ];
          await accountsCol.deleteMany(
            { userId: { $in: allUserIds } },
            { session: mongoSession }
          );
          await sessionsCol.deleteMany(
            { userId: { $in: allUserIds } },
            { session: mongoSession }
          );
        }
      }
    });

    return NextResponse.json({
      ok: true,
      action,
      processedCount: targetRequests.length,
    });
  } catch (err) {
    console.error("POST /api/super-admin/admin-requests error:", err);
    return NextResponse.json(
      { error: "Failed to process admin requests" },
      { status: 500 }
    );
  } finally {
    await mongoSession.endSession();
    await client.close();
  }
}
