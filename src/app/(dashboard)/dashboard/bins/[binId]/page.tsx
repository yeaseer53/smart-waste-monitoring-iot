import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { MongoClient } from "mongodb";
import { auth } from "@/lib/auth";
import BinDetailView from "@/components/dashboard/BinDetailView";
import { dashboardPageMetadata } from "@/lib/seo";

export const metadata = dashboardPageMetadata("Dustbin Details");

async function isAuthorized(email: string, fallbackRole?: string): Promise<boolean> {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    return (
      fallbackRole === "super_admin" ||
      fallbackRole === "admin" ||
      fallbackRole === "moderator"
    );
  }

  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db();
    const dbUser =
      (await db.collection("user").findOne({ email })) ||
      (await db.collection("users").findOne({ email }));
    const resolved = dbUser?.role ?? fallbackRole;
    return (
      resolved === "super_admin" ||
      resolved === "admin" ||
      resolved === "moderator"
    );
  } finally {
    await client.close();
  }
}

export default async function BinDetailPage({
  params,
}: {
  params: Promise<{ binId: string }>;
}) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    redirect("/login");
  }

  const sessionRole = (session.user as { role?: string }).role;
  const allowed = await isAuthorized(session.user.email, sessionRole);

  if (!allowed) {
    redirect("/login?error=unauthorized");
  }

  const { binId } = await params;
  return <BinDetailView binId={binId} />;
}
