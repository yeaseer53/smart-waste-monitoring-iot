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

async function verifyAdminOrSuperAdmin(client: MongoClient) {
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
  if (role !== "admin") {
    return {
      error: NextResponse.json(
        { error: "Forbidden: Admin only" },
        { status: 403 }
      ),
    };
  }

  // Resolve the Admin's assigned institution/zone (1 Admin per Zone)
  const adminInstitution =
    role === "admin"
      ? (await db.collection("institutions").findOne({ adminEmail: session.user.email })) ||
        (dbUser?.institutionId && ObjectId.isValid(String(dbUser.institutionId))
          ? await db
              .collection("institutions")
              .findOne({ _id: new ObjectId(String(dbUser.institutionId)) })
          : null)
      : null;

  return { session, db, dbUser, role, adminInstitution };
}

export async function GET() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  const client = new MongoClient(uri);
  try {
    await client.connect();
    const check = await verifyAdminOrSuperAdmin(client);
    if ("error" in check) return check.error;

    const { db, role, adminInstitution, session } = check;
    const instId = adminInstitution ? String(adminInstitution._id) : null;
    const instName = adminInstitution ? String(adminInstitution.name) : null;

    // Fetch registration requests for moderators
    const requestQuery =
      role === "admin" && instId
        ? {
            requestedRole: "moderator",
            $or: [
              { status: "pending" },
              { institutionId: instId },
              ...(instName ? [{ assignedZone: instName }] : []),
              { approvedByEmail: session.user.email },
            ],
          }
        : { requestedRole: "moderator" };

    const docs = await db
      .collection("registration_requests")
      .find(requestQuery)
      .sort({ createdAt: -1 })
      .toArray();

    // Also include moderators directly assigned to this institution via Super Admin Zone page
    const extraModsQuery =
      role === "admin" && instId
        ? {
            role: "moderator",
            $or: [
              { institutionId: instId },
              ...(instName ? [{ assignedZone: instName }] : []),
            ],
          }
        : { role: "moderator" };

    const assignedModDocs = await db
      .collection("user")
      .find(extraModsQuery)
      .toArray();

    const seenEmails = new Set(
      docs.map((d) => String(d.userEmail || "").toLowerCase()).filter(Boolean)
    );

    const requestRows = await Promise.all(
      docs.map(async (d) => {
        const lat = Number(d.location?.lat ?? 0);
        const lng = Number(d.location?.lng ?? 0);
        let address = d.location?.address || "";

        if (isRawCoordinateAddress(address) && (lat !== 0 || lng !== 0)) {
          const resolved = await reverseGeocodeLocation(lat, lng);
          if (!isRawCoordinateAddress(resolved)) {
            address = resolved;
            await db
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
          requestedRole: d.requestedRole || "moderator",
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

    const extraModRows = assignedModDocs
      .filter((m) => !seenEmails.has(String(m.email || "").toLowerCase()))
      .map((m) => ({
        id: String(m._id),
        userId: String(m._id),
        userName: (m.name as string) || "Moderator",
        userEmail: (m.email as string) || "",
        requestedRole: "moderator",
        status: "approved",
        location: {
          lat: Number(m.location?.lat ?? 0),
          lng: Number(m.location?.lng ?? 0),
          address:
            (m.location?.address as string) ||
            (m.assignedZone as string) ||
            instName ||
            "Assigned Zone",
        },
        createdAt: m.createdAt ? new Date(m.createdAt).toISOString() : null,
        updatedAt: m.updatedAt ? new Date(m.updatedAt).toISOString() : null,
      }));

    return NextResponse.json({
      requests: [...requestRows, ...extraModRows],
      zoneName: instName,
    });
  } catch (err) {
    console.error("GET /api/admin/moderator-requests error:", err);
    return NextResponse.json(
      { error: "Failed to load moderators" },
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
    return NextResponse.json(
      { error: "No valid IDs provided" },
      { status: 400 }
    );
  }

  const client = new MongoClient(uri);
  await client.connect();
  const mongoSession = client.startSession();

  try {
    const check = await verifyAdminOrSuperAdmin(client);
    if ("error" in check) return check.error;

    const { db, session, adminInstitution } = check;
    const requestsCol = db.collection("registration_requests");
    const usersCol = db.collection("user");
    const accountsCol = db.collection("account");
    const sessionsCol = db.collection("session");

    const targetRequests = await requestsCol
      .find({ _id: { $in: objectIds }, requestedRole: "moderator" })
      .toArray();

    // Also support deleting a moderator directly assigned via user._id (without a request doc)
    const directModUsers =
      action === "delete" && targetRequests.length < objectIds.length
        ? await usersCol
            .find({ _id: { $in: objectIds }, role: "moderator" })
            .toArray()
        : [];

    if (targetRequests.length === 0 && directModUsers.length === 0) {
      return NextResponse.json(
        { error: "No matching moderators found" },
        { status: 404 }
      );
    }

    const emails = [
      ...new Set([
        ...targetRequests
          .map((r) => r.userEmail)
          .filter((e): e is string => typeof e === "string" && e.length > 0),
        ...directModUsers
          .map((u) => u.email)
          .filter((e): e is string => typeof e === "string" && e.length > 0),
      ]),
    ];

    const now = new Date();
    const instPatch = adminInstitution
      ? {
          institutionId: String(adminInstitution._id),
          assignedZone: String(adminInstitution.name),
        }
      : {};

    await mongoSession.withTransaction(async () => {
      if (action === "approve") {
        await requestsCol.updateMany(
          { _id: { $in: objectIds }, requestedRole: "moderator" },
          {
            $set: {
              status: "approved",
              approvedBy: session.user.id,
              approvedByEmail: session.user.email,
              ...instPatch,
              updatedAt: now,
            },
          },
          { session: mongoSession }
        );

        if (emails.length > 0) {
          await usersCol.updateMany(
            { email: { $in: emails }, role: { $nin: ["super_admin", "admin"] } },
            {
              $set: {
                role: "moderator",
                status: "approved",
                approvedBy: session.user.email,
                ...instPatch,
                updatedAt: now,
              },
            },
            { session: mongoSession }
          );
        }
      } else {
        const linkedUsers = emails.length
          ? await usersCol
              .find(
                { email: { $in: emails }, role: { $nin: ["super_admin", "admin"] } },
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
          { _id: { $in: objectIds }, requestedRole: "moderator" },
          { session: mongoSession }
        );

        if (userObjectIds.length > 0) {
          await usersCol.deleteMany(
            { _id: { $in: userObjectIds }, role: { $nin: ["super_admin", "admin"] } },
            { session: mongoSession }
          );
        }

        if (userIdStrings.length > 0) {
          const allUserIds = [...userObjectIds, ...userIdStrings];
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
      processedCount: Math.max(targetRequests.length, directModUsers.length),
    });
  } catch (err) {
    console.error("POST /api/admin/moderator-requests error:", err);
    return NextResponse.json(
      { error: "Failed to process moderators" },
      { status: 500 }
    );
  } finally {
    await mongoSession.endSession();
    await client.close();
  }
}
