import { MongoClient, ObjectId } from "mongodb";
import * as dotenv from "dotenv";

// Load environment variables from .env.local
dotenv.config({ path: ".env.local" });

const uri = process.env.MONGODB_URI;

if (!uri) {
  console.error("❌ Error: MONGODB_URI is not defined in .env.local");
  process.exit(1);
}

const DEMO_SUPER_ADMIN_EMAIL = "yeaser53@gmail.com";
const PRESERVED_DEMO_EMAILS = [
  DEMO_SUPER_ADMIN_EMAIL,
  "demo.admin@dustbintracker.org",
  "demo.moderator@dustbintracker.org",
];

async function seedSuperAdmin() {
  const client = new MongoClient(uri as string);

  try {
    await client.connect();
    console.log("✅ Connected to MongoDB");

    const db = client.db();
    const usersCol = db.collection("user");
    const accountsCol = db.collection("account");
    const sessionsCol = db.collection("session");
    const verificationsCol = db.collection("verification");
    const now = new Date();

    // 1. Delete previous demo super admin & all other real (non-demo) accounts properly
    const usersToDelete = await usersCol
      .find({
        email: { $nin: PRESERVED_DEMO_EMAILS },
      })
      .toArray();

    if (usersToDelete.length > 0) {
      const idVariants: Array<ObjectId | string> = [];
      for (const u of usersToDelete) {
        idVariants.push(u._id);
        idVariants.push(String(u._id));
      }

      const accDel = await accountsCol.deleteMany({
        userId: { $in: idVariants },
      });
      const sessDel = await sessionsCol.deleteMany({
        userId: { $in: idVariants },
      });
      const userDel = await usersCol.deleteMany({
        _id: { $in: usersToDelete.map((u) => u._id) },
      });

      // Clear adminEmail on zones if it pointed to a deleted real user
      const deletedEmails = usersToDelete
        .map((u) => String(u.email || ""))
        .filter(Boolean);
      if (deletedEmails.length > 0) {
        await db.collection("institutions").updateMany(
          { adminEmail: { $in: deletedEmails } },
          { $set: { adminEmail: null, updatedAt: now } }
        );
        await verificationsCol.deleteMany({
          identifier: { $in: deletedEmails },
        });
      }

      console.log(
        `🧹 Removed ${userDel.deletedCount} non-demo/old user(s), ${accDel.deletedCount} account(s), ${sessDel.deletedCount} session(s)`
      );
    }

    // 2. Ensure yeaser53@gmail.com is both Super Admin and Demo Super Admin
    const demoPassword = process.env.DEMO_ACCOUNT_PASSWORD || "Demo@1234";
    const { auth } = await import("@/lib/auth");
    const { hashPassword } = await import("better-auth/crypto");

    let superUser = await usersCol.findOne({ email: DEMO_SUPER_ADMIN_EMAIL });
    if (!superUser) {
      await auth.api.signUpEmail({
        body: {
          name: "Demo Super Admin",
          email: DEMO_SUPER_ADMIN_EMAIL,
          password: demoPassword,
        },
      });
      superUser = await usersCol.findOne({ email: DEMO_SUPER_ADMIN_EMAIL });
    }

    await usersCol.updateOne(
      { email: DEMO_SUPER_ADMIN_EMAIL },
      {
        $set: {
          name: "Demo Super Admin",
          email: DEMO_SUPER_ADMIN_EMAIL,
          role: "super_admin",
          status: "approved",
          isDemo: true,
          emailVerified: true,
          updatedAt: now,
        },
        $setOnInsert: {
          createdAt: now,
        },
      },
      { upsert: true }
    );

    if (superUser?._id) {
      const hasCredential = await accountsCol.findOne({
        userId: { $in: [superUser._id, String(superUser._id)] },
        providerId: "credential",
      });

      if (!hasCredential) {
        const hashedPassword = await hashPassword(demoPassword);
        await accountsCol.insertOne({
          accountId: String(superUser._id),
          providerId: "credential",
          userId: superUser._id,
          password: hashedPassword,
          createdAt: now,
          updatedAt: now,
        });
        console.log(`🔑 Added credential login for ${DEMO_SUPER_ADMIN_EMAIL}`);
      }
    }

    console.log(
      `🎉 Super Admin & Demo Super Admin ready: ${DEMO_SUPER_ADMIN_EMAIL} (role: super_admin, isDemo: true)`
    );
  } catch (error) {
    console.error("❌ Seed failed:", error);
    process.exit(1);
  } finally {
    await client.close();
  }
  process.exit(0);
}

seedSuperAdmin();
