import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { getRoleScopedEventLogs } from "@/lib/event-log";

export async function GET() {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const fallbackRole = (session.user as { role?: string }).role;
    const data = await getRoleScopedEventLogs(session.user.email, fallbackRole);
    if (!data) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    return NextResponse.json(data);
  } catch (err) {
    console.error("GET /api/dashboard/event-log error:", err);
    return NextResponse.json(
      { error: "Failed to load event logs" },
      { status: 500 }
    );
  }
}
