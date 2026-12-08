import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import { MongoClient } from "mongodb";

interface ZoneSeed {
  name: string;
  type: string;
  location: { lat: number; lng: number; address: string };
}

interface DustbinSeed {
  binId: string;
  name: string;
  zone: string;
  latitude: number;
  longitude: number;
  fillLevel: number;
  moderatorEmail?: string;
}

const ZONES: ZoneSeed[] = [
  {
    name: "Dhanmondi",
    type: "Residential Area",
    location: { lat: 23.7465, lng: 90.376, address: "Dhanmondi 27, Dhaka" },
  },
  {
    name: "Uttara Sector 7",
    type: "Residential Area",
    location: { lat: 23.8683, lng: 90.3995, address: "Uttara Sector 7, Dhaka" },
  },
  {
    name: "Mirpur 10",
    type: "Commercial Zone",
    location: { lat: 23.8071, lng: 90.3686, address: "Mirpur 10, Dhaka" },
  },
  {
    name: "Gulshan",
    type: "Commercial Zone",
    location: { lat: 23.7925, lng: 90.4158, address: "Gulshan 2, Dhaka" },
  },
  {
    name: "BUET Campus",
    type: "University / Campus",
    location: { lat: 23.7266, lng: 90.3926, address: "Polashi, Dhaka" },
  },
  {
    name: "Motijheel",
    type: "Commercial Zone",
    location: { lat: 23.7289, lng: 90.4172, address: "Motijheel, Dhaka" },
  },
];

const DUSTBINS: DustbinSeed[] = [
  { binId: "BIN-DHK-101", name: "Dhanmondi Lake Walkway Bin", zone: "Dhanmondi", latitude: 23.7461, longitude: 90.3742, fillLevel: 82, moderatorEmail: "demo.moderator@dustbintracker.org" },
  { binId: "BIN-DHK-102", name: "Dhanmondi 27 Plaza Bin", zone: "Dhanmondi", latitude: 23.7514, longitude: 90.3779, fillLevel: 64, moderatorEmail: "demo.moderator@dustbintracker.org" },
  { binId: "BIN-DHK-104", name: "Sector 7 Corner Smart Bin", zone: "Uttara Sector 7", latitude: 23.8698, longitude: 90.3982, fillLevel: 73 },
  { binId: "BIN-DHK-105", name: "Uttara Sector 7 Park Bin", zone: "Uttara Sector 7", latitude: 23.8669, longitude: 90.4011, fillLevel: 28 },
  { binId: "BIN-DHK-108", name: "Mirpur-10 Circle West Bin", zone: "Mirpur 10", latitude: 23.8069, longitude: 90.3687, fillLevel: 35 },
  { binId: "BIN-DHK-109", name: "Mirpur-10 Metro North Bin", zone: "Mirpur 10", latitude: 23.8084, longitude: 90.3696, fillLevel: 88 },
  { binId: "BIN-DHK-112", name: "Gulshan-2 Avenue Park Bin", zone: "Gulshan", latitude: 23.7925, longitude: 90.4158, fillLevel: 45 },
  { binId: "BIN-DHK-113", name: "Gulshan-1 Circle Smart Bin", zone: "Gulshan", latitude: 23.7782, longitude: 90.418, fillLevel: 64 },
  { binId: "BIN-BUET-201", name: "BUET Central Cafeteria Bin", zone: "BUET Campus", latitude: 23.7266, longitude: 90.3926, fillLevel: 58 },
  { binId: "BIN-BUET-202", name: "BUET ECE Building Bin", zone: "BUET Campus", latitude: 23.7279, longitude: 90.3889, fillLevel: 21 },
  { binId: "BIN-MTJ-301", name: "Motijheel Shapla Square Bin", zone: "Motijheel", latitude: 23.7289, longitude: 90.4172, fillLevel: 85 },
  { binId: "BIN-MTJ-302", name: "Motijheel Dilkusha Gate Bin", zone: "Motijheel", latitude: 23.7263, longitude: 90.4201, fillLevel: 39 },
];

const DEMO_ACCOUNTS = [
  {
    name: "Demo Super Admin",
    email: "yeaser53@gmail.com",
    role: "super_admin",
    assignedZone: "",
  },
  {
    name: "Demo System Admin",
    email: "demo.admin@dustbintracker.org",
    role: "admin",
    assignedZone: "Dhanmondi",
  },
  {
    name: "Demo Area Moderator",
    email: "demo.moderator@dustbintracker.org",
    role: "moderator",
    assignedZone: "Dhanmondi",
  },
] as const;

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI is not set in .env.local");
  }

  const client = new MongoClient(uri);
  await client.connect();

  try {
    const db = client.db();
    const instCol = db.collection("institutions");
    const binsCol = db.collection("dustbins");
    const usersCol = db.collection("user");
    const reportsCol = db.collection("reports");
    const now = new Date();

    const zoneIdMap = new Map<string, string>();
    let zonesCreated = 0;

    for (const z of ZONES) {
      const res = await instCol.updateOne(
        { name: z.name },
        {
          $setOnInsert: {
            name: z.name,
            type: z.type,
            location: z.location,
            adminEmail: z.name === "Dhanmondi" ? "demo.admin@dustbintracker.org" : null,
            createdBy: "seed:zones",
            createdAt: now,
          },
          $set: { updatedAt: now },
        },
        { upsert: true }
      );
      if (res.upsertedId) zonesCreated++;
      const doc = await instCol.findOne({ name: z.name }, { projection: { _id: 1 } });
      if (doc) zoneIdMap.set(z.name, String(doc._id));
    }

    const dhanmondiId = zoneIdMap.get("Dhanmondi") ?? null;

    // Assign Demo System Admin to Dhanmondi if Dhanmondi currently has no admin
    if (dhanmondiId) {
      await instCol.updateOne(
        { name: "Dhanmondi", $or: [{ adminEmail: null }, { adminEmail: "" }, { adminEmail: { $exists: false } }] },
        { $set: { adminEmail: "demo.admin@dustbintracker.org", updatedAt: now } }
      );
    }

    // Remove legacy demo.superadmin@dustbintracker.org if present
    const legacySuper = await usersCol.findOne({
      email: "demo.superadmin@dustbintracker.org",
    });
    if (legacySuper) {
      await db
        .collection("account")
        .deleteMany({ userId: { $in: [legacySuper._id, String(legacySuper._id)] } });
      await db
        .collection("session")
        .deleteMany({ userId: { $in: [legacySuper._id, String(legacySuper._id)] } });
      await usersCol.deleteOne({ _id: legacySuper._id });
    }

    // Create / ensure 3 Demo Accounts with Better Auth credentials
    const { auth } = await import("@/lib/auth");
    const { hashPassword } = await import("better-auth/crypto");
    const accountsCol = db.collection("account");
    const demoPassword = process.env.DEMO_ACCOUNT_PASSWORD || "Demo@1234";

    for (const acc of DEMO_ACCOUNTS) {
      let existing = await usersCol.findOne({ email: acc.email });
      if (!existing) {
        await auth.api.signUpEmail({
          body: {
            name: acc.name,
            email: acc.email,
            password: demoPassword,
          },
        });
        existing = await usersCol.findOne({ email: acc.email });
      }

      if (existing?._id) {
        const hasCred = await accountsCol.findOne({
          userId: { $in: [existing._id, String(existing._id)] },
          providerId: "credential",
        });
        if (!hasCred) {
          const hashedPassword = await hashPassword(demoPassword);
          await accountsCol.insertOne({
            accountId: String(existing._id),
            providerId: "credential",
            userId: existing._id,
            password: hashedPassword,
            createdAt: now,
            updatedAt: now,
          });
        }
      }

      await usersCol.updateOne(
        { email: acc.email },
        {
          $set: {
            role: acc.role,
            status: "approved",
            isDemo: true,
            assignedZone: acc.assignedZone,
            ...(acc.assignedZone === "Dhanmondi" && dhanmondiId
              ? { institutionId: dhanmondiId }
              : {}),
            location: {
              lat: 23.7465,
              lng: 90.376,
              address: "Dhanmondi 27, Dhaka",
            },
            updatedAt: now,
          },
        }
      );
    }

    let binsCreated = 0;
    for (const b of DUSTBINS) {
      const status =
        b.fillLevel >= 80 ? "critical" : b.fillLevel >= 50 ? "attention" : "normal";
      const currentDistanceCm = Math.max(2, 100 - b.fillLevel);
      const institutionId = zoneIdMap.get(b.zone) ?? null;

      const res = await binsCol.updateOne(
        { binId: b.binId },
        {
          $setOnInsert: {
            binId: b.binId,
            name: b.name,
            zone: b.zone,
            latitude: b.latitude,
            longitude: b.longitude,
            totalDepthCm: 100,
            currentDistanceCm,
            fillLevel: b.fillLevel,
            status,
            isAnomaly: false,
            lastReportedAt: now,
            createdAt: now,
          },
          $set: {
            ...(institutionId ? { institutionId } : {}),
            ...(b.moderatorEmail ? { moderatorEmail: b.moderatorEmail } : {}),
            updatedAt: now,
          },
        },
        { upsert: true }
      );
      if (res.upsertedId) binsCreated++;
    }

    // Seed sample citizen reports for Dhanmondi demo bins if none exist
    const existingReports = await reportsCol.countDocuments({
      dustbinId: { $in: ["BIN-DHK-101", "BIN-DHK-102"] },
    });
    if (existingReports === 0) {
      await reportsCol.insertMany([
        {
          dustbinId: "BIN-DHK-101",
          problemCategory: "Dustbin is Overflowing (Full)",
          status: "pending",
          reportedAt: now,
          createdAt: now,
          updatedAt: now,
        },
        {
          dustbinId: "BIN-DHK-102",
          problemCategory: "Foul / Severe Odor",
          status: "investigating",
          reportedAt: now,
          createdAt: now,
          updatedAt: now,
        },
      ]);
    }

    console.log(
      `Seed complete: ${zonesCreated} new zone(s), ${binsCreated} new dustbin(s), 3 demo accounts ready.`
    );
  } finally {
    await client.close();
  }
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
