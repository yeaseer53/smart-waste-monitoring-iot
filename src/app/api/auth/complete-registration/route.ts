import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { MongoClient } from "mongodb";
import { auth } from "@/lib/auth";

const ALLOWED_REQUEST_ROLES = ["moderator", "admin"] as const;
type AllowedRequestRole = (typeof ALLOWED_REQUEST_ROLES)[number];

export async function POST(req: NextRequest) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const { accountType, location } = body as {
    accountType?: string;
    location?: { lat?: number; lng?: number; address?: string };
  };

  // Super admin বা অন্য কোনো রোল strictly ব্লক করা হলো
  if (!accountType || !ALLOWED_REQUEST_ROLES.includes(accountType as AllowedRequestRole)) {
    return NextResponse.json(
      { error: "Invalid account type. Choose Moderator or Admin." },
      { status: 400 }
    );
  }

  if (
    !location ||
    typeof location.lat !== "number" ||
    Number.isNaN(location.lat) ||
    typeof location.lng !== "number" ||
    Number.isNaN(location.lng)
  ) {
    return NextResponse.json(
      { error: "Please select a valid location on the map." },
      { status: 400 }
    );
  }

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    return NextResponse.json(
      { error: "Database URI missing" },
      { status: 500 }
    );
  }

  const client = new MongoClient(uri);
  const mongoSession = client.startSession();

  try {
    await client.connect();
    const db = client.db();
    const usersCol = db.collection("user");
    const requestsCol = db.collection("registration_requests");

    const email = session.user.email.toLowerCase();
    const existingUser = await usersCol.findOne({ email });

    // ইতিমধ্যে approved role থাকলে তা overwrite করা হবে না
    if (
      existingUser?.role === "super_admin" ||
      (existingUser?.role === "admin" && existingUser?.status === "approved") ||
      (existingUser?.role === "moderator" && existingUser?.status === "approved")
    ) {
      return NextResponse.json({
        ok: true,
        alreadyApproved: true,
      });
    }

    const cleanLocation = {
      lat: Number(location.lat.toFixed(6)),
      lng: Number(location.lng.toFixed(6)),
      address:
        location.address?.trim() ||
        `${Number(location.lat.toFixed(6))}, ${Number(location.lng.toFixed(6))}`,
    };

    const now = new Date();
    const approverRoleNeeded =
      accountType === "admin" ? "super_admin" : "admin";

    await mongoSession.withTransaction(async () => {
      await usersCol.updateOne(
        { email },
        {
          $set: {
            email,
            name: session.user.name,
            image: session.user.image ?? null,
            role: "pending",
            status: "pending",
            requestedRole: accountType,
            location: cleanLocation,
            approvedBy: null,
            updatedAt: now,
          },
          $setOnInsert: {
            createdAt: now,
          },
        },
        { upsert: true, session: mongoSession }
      );

      await requestsCol.updateOne(
        { userEmail: email },
        {
          $set: {
            userId: session.user.id,
            userEmail: email,
            userName: session.user.name,
            requestedRole: accountType,
            requiredApproverRole: approverRoleNeeded,
            location: cleanLocation,
            status: "pending",
            approvedBy: null,
            approvedByEmail: null,
            updatedAt: now,
          },
          $setOnInsert: {
            createdAt: now,
          },
        },
        { upsert: true, session: mongoSession }
      );
    });

    return NextResponse.json({
      ok: true,
      status: "pending",
      requestedRole: accountType,
    });
  } catch (err) {
    console.error("Registration transaction failed:", err);
    return NextResponse.json(
      { error: "Transaction failed. Could not create pending account." },
      { status: 500 }
    );
  } finally {
    await mongoSession.endSession();
    await client.close();
  }
}