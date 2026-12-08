import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { MongoClient } from "mongodb";
import { auth } from "@/lib/auth";
import ModeratorDetailView from "@/components/dashboard/ModeratorDetailView";
import { dashboardPageMetadata } from "@/lib/seo";

export const metadata = dashboardPageMetadata("Moderator Request Details");

async function isAdminOrSuperAdmin(
  email: string,
  fallbackRole?: string
): Promise<boolean> {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    return fallbackRole === "admin" || fallbackRole === "super_admin";
  }

  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db();
    const dbUser =
      (await db.collection("user").findOne({ email })) ||
      (await db.collection("users").findOne({ email }));
    const resolved = dbUser?.role ?? fallbackRole;
    return resolved === "admin" || resolved === "super_admin";
  } finally {
    await client.close();
  }
}

export default async function ModeratorDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    redirect("/login");
  }

  const sessionRole = (session.user as { role?: string }).role;
  const allowed = await isAdminOrSuperAdmin(session.user.email, sessionRole);

  if (!allowed) {
    redirect("/dashboard");
  }

  const { id } = await params;
  return <ModeratorDetailView moderatorId={id} />;
}
