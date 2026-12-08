import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { MongoClient } from "mongodb";
import { z } from "zod";
import { auth } from "@/lib/auth";

const updateProfileSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  phone: z.string().trim().max(30).optional().default(""),
  address: z.string().trim().max(200).optional().default(""),
});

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

  const parsed = updateProfileSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid input" },
      { status: 400 }
    );
  }

  const client = new MongoClient(uri);
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await client.connect();
    const db = client.db();
    const now = new Date();

    const updateDoc: Record<string, unknown> = {
      name: parsed.data.name,
      phone: parsed.data.phone,
      updatedAt: now,
    };

    if (parsed.data.address) {
      updateDoc["location.address"] = parsed.data.address;
    }

    const res = await db.collection("user").updateOne(
      { email: session.user.email },
      { $set: updateDoc }
    );

    if (res.matchedCount === 0) {
      await db.collection("users").updateOne(
        { email: session.user.email },
        { $set: updateDoc }
      );
    }

    return NextResponse.json({
      ok: true,
      name: parsed.data.name,
      phone: parsed.data.phone,
      address: parsed.data.address,
    });
  } catch (err) {
    console.error("PATCH /api/dashboard/profile error:", err);
    return NextResponse.json(
      { error: "Failed to update profile" },
      { status: 500 }
    );
  } finally {
    await client.close();
  }
}
