import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { MongoClient } from "mongodb";
import { auth } from "@/lib/auth";
import AdminRequestsTable from "@/components/dashboard/AdminRequestsTable";
import { dashboardPageMetadata } from "@/lib/seo";

export const metadata = dashboardPageMetadata("Moderator Requests");

async function isAdminOnly(
  email: string,
  fallbackRole?: string
): Promise<boolean> {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    return fallbackRole === "admin";
  }

  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db();
    const dbUser =
      (await db.collection("user").findOne({ email })) ||
      (await db.collection("users").findOne({ email }));
    const resolved = dbUser?.role ?? fallbackRole;
    return resolved === "admin";
  } finally {
    await client.close();
  }
}

export default async function ModeratorRequestsPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    redirect("/login");
  }

  const sessionRole = (session.user as { role?: string }).role;
  const allowed = await isAdminOnly(session.user.email, sessionRole);

  if (!allowed) {
    redirect("/dashboard");
  }

  return (
    <AdminRequestsTable
      apiEndpoint="/api/admin/moderator-requests"
      roleLabel="Moderator"
      badgeText="Zone Moderators"
      badgeClassName="bg-emerald-100 text-emerald-800"
      title="Moderators"
      description="View active moderators under your institution and approve or remove moderator applications."
      rowClickBasePath="/dashboard/moderator-requests"
    />
  );
}
