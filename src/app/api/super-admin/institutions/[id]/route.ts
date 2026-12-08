import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { MongoClient, ObjectId } from "mongodb";
import { z } from "zod";
import { auth } from "@/lib/auth";
import {
  isRawCoordinateAddress,
  reverseGeocodeLocation,
} from "@/lib/reverse-geocode";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid zone ID" }, { status: 400 });
  }

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  const client = new MongoClient(uri);
  try {
    await client.connect();
    const session = await auth.api.getSession({
      headers: await headers(),
    });
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const db = client.db();
    const dbUser =
      (await db.collection("user").findOne({ email: session.user.email })) ||
      (await db.collection("users").findOne({ email: session.user.email }));

    const role = dbUser?.role ?? (session.user as { role?: string }).role;
    if (role !== "super_admin") {
      return NextResponse.json({ error: "Forbidden: Super Admin only" }, { status: 403 });
    }

    const inst = await db
      .collection("institutions")
      .findOne({ _id: new ObjectId(id) });

    if (!inst) {
      return NextResponse.json({ error: "Zone not found" }, { status: 404 });
    }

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

    const [adminDocs, moderatorDocs, allBinDocs] = await Promise.all([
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
      db
        .collection("dustbins")
        .find({})
        .project({ _id: 1, binId: 1, name: 1, zone: 1, fillLevel: 1, institutionId: 1 })
        .sort({ binId: 1 })
        .toArray(),
    ]);

    const approvedAdmins = adminDocs.map((a) => ({
      id: String(a._id),
      name: (a.name as string) || "Admin",
      email: (a.email as string) || "",
      locationAddress: (a.location?.address as string) || (a.assignedZone as string) || "",
    }));

    const assignedAdminDoc =
      adminDocs.find(
        (a) =>
          (inst.adminEmail && a.email === inst.adminEmail) ||
          (a.institutionId && String(a.institutionId) === id)
      ) || null;

    const instNameLower = String(inst.name || "").toLowerCase();
    const addrLower = address.toLowerCase();

    const moderators = moderatorDocs
      .filter((m) => {
        if (m.institutionId && String(m.institutionId) === id) return true;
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

    const assignedIds = new Set(moderators.map((m) => m.id));
    const availableModerators = moderatorDocs
      .filter((m) => !assignedIds.has(String(m._id)))
      .map((m) => ({
        id: String(m._id),
        name: (m.name as string) || "Moderator",
        email: (m.email as string) || "",
        locationAddress:
          (m.location?.address as string) || (m.assignedZone as string) || "",
      }));

    const serializeBin = (b: Record<string, unknown>) => ({
      id: String(b._id),
      binId: String(b.binId || ""),
      name: String(b.name || ""),
      zone: String(b.zone || ""),
      fillLevel: Number(b.fillLevel ?? 0),
    });

    const zoneDustbins = allBinDocs
      .filter((b) => String(b.institutionId || "") === id)
      .map((b) => serializeBin(b));

    const availableDustbins = allBinDocs
      .filter((b) => String(b.institutionId || "") !== id)
      .map((b) => serializeBin(b));

    return NextResponse.json({
      zone: {
        id,
        name: (inst.name as string) || "Unnamed Zone",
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
        moderators,
        createdAt: inst.createdAt ? new Date(inst.createdAt).toISOString() : null,
      },
      approvedAdmins,
      availableModerators,
      zoneDustbins,
      availableDustbins,
    });
  } catch (err) {
    console.error("GET /api/super-admin/institutions/[id] error:", err);
    return NextResponse.json({ error: "Failed to load zone details" }, { status: 500 });
  } finally {
    await client.close();
  }
}

const patchZoneSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("add_moderator"),
    moderatorEmail: z.string().trim().email(),
  }),
  z.object({
    action: z.literal("remove_moderator"),
    moderatorEmail: z.string().trim().email(),
  }),
  z.object({
    action: z.literal("assign_dustbin"),
    binId: z.string().trim().min(1),
  }),
  z.object({
    action: z.literal("unassign_dustbin"),
    binId: z.string().trim().min(1),
  }),
]);

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid zone ID" }, { status: 400 });
  }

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

  const parsed = patchZoneSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid payload" },
      { status: 400 }
    );
  }

  const client = new MongoClient(uri);
  try {
    await client.connect();
    const session = await auth.api.getSession({
      headers: await headers(),
    });
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const db = client.db();
    const dbUser =
      (await db.collection("user").findOne({ email: session.user.email })) ||
      (await db.collection("users").findOne({ email: session.user.email }));

    const role = dbUser?.role ?? (session.user as { role?: string }).role;
    if (role !== "super_admin") {
      return NextResponse.json({ error: "Forbidden: Super Admin only" }, { status: 403 });
    }

    const inst = await db
      .collection("institutions")
      .findOne({ _id: new ObjectId(id) });

    if (!inst) {
      return NextResponse.json({ error: "Zone not found" }, { status: 404 });
    }

    const now = new Date();
    if (parsed.data.action === "add_moderator") {
      const modRes = await db.collection("user").updateOne(
        { email: parsed.data.moderatorEmail, role: "moderator" },
        {
          $set: {
            institutionId: id,
            assignedZone: inst.name,
            updatedAt: now,
          },
        }
      );
      if (modRes.matchedCount === 0) {
        return NextResponse.json(
          { error: "Approved moderator not found" },
          { status: 404 }
        );
      }
    } else if (parsed.data.action === "remove_moderator") {
      await db.collection("user").updateOne(
        { email: parsed.data.moderatorEmail, role: "moderator" },
        {
          $unset: { institutionId: "" },
          $set: { assignedZone: "", updatedAt: now },
        }
      );
    } else if (parsed.data.action === "assign_dustbin") {
      await db.collection("dustbins").updateOne(
        { binId: parsed.data.binId },
        { $set: { institutionId: id, updatedAt: now } }
      );
    } else {
      await db.collection("dustbins").updateOne(
        { binId: parsed.data.binId, institutionId: id },
        { $unset: { institutionId: "" }, $set: { updatedAt: now } }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("PATCH /api/super-admin/institutions/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to update zone moderators" },
      { status: 500 }
    );
  } finally {
    await client.close();
  }
}
