import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { MongoClient, ObjectId } from "mongodb";
import { z } from "zod";
import { auth } from "@/lib/auth";
import {
  isRawCoordinateAddress,
  reverseGeocodeLocation,
} from "@/lib/reverse-geocode";

const createInstitutionBodySchema = z.object({
  name: z.string().trim().min(2).max(80),
  type: z.string().trim().min(2).max(50),
  adminEmail: z.string().trim().email().optional().or(z.literal("")),
  location: z.object({
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
    address: z.string().min(1),
  }),
});

const patchInstitutionBodySchema = z.object({
  institutionId: z.string().min(1),
  adminEmail: z.string().trim().email().or(z.literal("")),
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

    const { db } = check;
    const [instDocs, adminDocs, moderatorDocs] = await Promise.all([
      db.collection("institutions").find({}).sort({ createdAt: -1 }).toArray(),
      db
        .collection("user")
        .find({ role: "admin" })
        .project({ _id: 1, name: 1, email: 1, location: 1, assignedZone: 1, institutionId: 1 })
        .toArray(),
      db
        .collection("user")
        .find({ role: "moderator" })
        .project({ _id: 1, name: 1, email: 1, location: 1, assignedZone: 1, institutionId: 1 })
        .toArray(),
    ]);

    const approvedAdmins = adminDocs.map((a) => ({
      id: String(a._id),
      name: (a.name as string) || "Admin",
      email: (a.email as string) || "",
      locationAddress: (a.location?.address as string) || (a.assignedZone as string) || "",
    }));

    const institutions = await Promise.all(
      instDocs.map(async (inst) => {
        const instId = String(inst._id);
        const lat = Number(inst.location?.lat ?? 0);
        const lng = Number(inst.location?.lng ?? 0);
        let address = (inst.location?.address as string) || "";

        if (isRawCoordinateAddress(address) && (lat !== 0 || lng !== 0)) {
          const resolved = await reverseGeocodeLocation(lat, lng);
          if (!isRawCoordinateAddress(resolved)) {
            address = resolved;
            await db
              .collection("institutions")
              .updateOne({ _id: inst._id }, { $set: { "location.address": resolved } })
              .catch(() => {});
          }
        }

        const assignedAdminDoc =
          adminDocs.find(
            (a) =>
              (inst.adminEmail && a.email === inst.adminEmail) ||
              (a.institutionId && String(a.institutionId) === instId)
          ) || null;

        const instNameLower = String(inst.name || "").toLowerCase();
        const addrLower = address.toLowerCase();

        const matchedModerators = moderatorDocs
          .filter((m) => {
            if (m.institutionId && String(m.institutionId) === instId) return true;
            const zone = String(m.assignedZone || m.location?.address || "").toLowerCase();
            return (
              zone.length > 0 &&
              (zone.includes(instNameLower) ||
                instNameLower.includes(zone) ||
                (addrLower && zone.includes(addrLower.split(",")[0])))
            );
          })
          .map((m) => ({
            id: String(m._id),
            name: (m.name as string) || "Moderator",
            email: (m.email as string) || "",
            locationAddress:
              (m.location?.address as string) || (m.assignedZone as string) || "Assigned Zone",
          }));

        return {
          id: instId,
          name: (inst.name as string) || "Unnamed Institution",
          type: (inst.type as string) || "City / Municipality",
          location: {
            lat,
            lng,
            address: address || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
          },
          admin: assignedAdminDoc
            ? {
                id: String(assignedAdminDoc._id),
                name: (assignedAdminDoc.name as string) || "Admin",
                email: (assignedAdminDoc.email as string) || "",
                locationAddress:
                  (assignedAdminDoc.location?.address as string) ||
                  (assignedAdminDoc.assignedZone as string) ||
                  address,
              }
            : null,
          moderators: matchedModerators,
          createdAt: inst.createdAt ? new Date(inst.createdAt).toISOString() : null,
        };
      })
    );

    return NextResponse.json({ institutions, approvedAdmins });
  } catch (err) {
    console.error("GET /api/super-admin/institutions error:", err);
    return NextResponse.json(
      { error: "Failed to load institutions" },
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

  const parsed = createInstitutionBodySchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid institution data" },
      { status: 400 }
    );
  }

  const client = new MongoClient(uri);
  try {
    await client.connect();
    const check = await verifySuperAdmin(client);
    if ("error" in check) return check.error;

    const { db, session } = check;
    const { name, type, adminEmail, location } = parsed.data;
    const lat = Number(location.lat.toFixed(6));
    const lng = Number(location.lng.toFixed(6));

    let address = location.address.trim();
    if (isRawCoordinateAddress(address)) {
      address = await reverseGeocodeLocation(lat, lng);
    }

    const now = new Date();
    const result = await db.collection("institutions").insertOne({
      name,
      type,
      location: { lat, lng, address },
      adminEmail: adminEmail || null,
      createdBy: session.user.email,
      createdAt: now,
      updatedAt: now,
    });

    if (adminEmail) {
      await db.collection("user").updateOne(
        { email: adminEmail, role: "admin" },
        {
          $set: {
            institutionId: String(result.insertedId),
            assignedZone: name,
            updatedAt: now,
          },
        }
      );
    }

    return NextResponse.json({ ok: true, id: String(result.insertedId) });
  } catch (err) {
    console.error("POST /api/super-admin/institutions error:", err);
    return NextResponse.json(
      { error: "Failed to create institution" },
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

  const parsed = patchInstitutionBodySchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid payload" },
      { status: 400 }
    );
  }

  const { institutionId, adminEmail } = parsed.data;
  if (!ObjectId.isValid(institutionId)) {
    return NextResponse.json({ error: "Invalid institution ID" }, { status: 400 });
  }

  const client = new MongoClient(uri);
  try {
    await client.connect();
    const check = await verifySuperAdmin(client);
    if ("error" in check) return check.error;

    const { db } = check;
    const inst = await db
      .collection("institutions")
      .findOne({ _id: new ObjectId(institutionId) });

    if (!inst) {
      return NextResponse.json({ error: "Institution not found" }, { status: 404 });
    }

    const now = new Date();
    await db.collection("institutions").updateOne(
      { _id: new ObjectId(institutionId) },
      { $set: { adminEmail: adminEmail || null, updatedAt: now } }
    );

    if (adminEmail) {
      await db.collection("user").updateOne(
        { email: adminEmail, role: "admin" },
        {
          $set: {
            institutionId,
            assignedZone: inst.name,
            updatedAt: now,
          },
        }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("PATCH /api/super-admin/institutions error:", err);
    return NextResponse.json(
      { error: "Failed to assign admin" },
      { status: 500 }
    );
  } finally {
    await client.close();
  }
}
