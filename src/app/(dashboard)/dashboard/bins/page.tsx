import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { MongoClient } from "mongodb";
import { auth } from "@/lib/auth";
import SmartBinsTable from "@/components/dashboard/SmartBinsTable";
import { dashboardPageMetadata } from "@/lib/seo";

export const metadata = dashboardPageMetadata("Dustbin Management");

type UserRole = "super_admin" | "admin" | "moderator";

async function resolveUserRole(
  email: string,
  fallbackRole?: string
): Promise<UserRole | null> {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    return fallbackRole === "super_admin" ||
      fallbackRole === "admin" ||
      fallbackRole === "moderator"
      ? fallbackRole
      : null;
  }

  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db();
    const dbUser =
      (await db.collection("user").findOne({ email })) ||
      (await db.collection("users").findOne({ email }));
    const resolved = dbUser?.role ?? fallbackRole;
    return resolved === "super_admin" ||
      resolved === "admin" ||
      resolved === "moderator"
      ? resolved
      : null;
  } finally {
    await client.close();
  }
}

export default async function DashboardBinsPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    redirect("/login");
  }

  const sessionRole = (session.user as { role?: string }).role;
  const role = await resolveUserRole(session.user.email, sessionRole);

  if (!role) {
    redirect("/login?error=unauthorized");
  }

  return <SmartBinsTable role={role} />;
}
