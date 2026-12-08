import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { MongoClient } from "mongodb";
import { auth } from "@/lib/auth";
import { getDashboardOverview } from "@/lib/dashboard-overview";
import ProfileView from "@/components/dashboard/ProfileView";
import { dashboardPageMetadata } from "@/lib/seo";

export const metadata = dashboardPageMetadata("My Profile");

export default async function ProfilePage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user?.email) {
    redirect("/login");
  }

  let name = session.user.name || "User";
  let role = (session.user as { role?: string }).role || "pending";
  let status = "approved";
  let isDemo = Boolean((session.user as { isDemo?: boolean }).isDemo);
  let assignedZone = "";
  let address = "";
  let phone = "";
  let createdAt: string | null = null;

  const uri = process.env.MONGODB_URI;
  if (uri) {
    const client = new MongoClient(uri);
    try {
      await client.connect();
      const db = client.db();
      const dbUser =
        (await db.collection("user").findOne({ email: session.user.email })) ||
        (await db.collection("users").findOne({ email: session.user.email }));
      if (dbUser) {
        name = String(dbUser.name || name);
        role = String(dbUser.role || role);
        status = String(dbUser.status || "approved");
        isDemo = Boolean(dbUser.isDemo);
        assignedZone = String(dbUser.assignedZone || "");
        address = String(dbUser.location?.address || "");
        phone = String(dbUser.phone || "");
        createdAt = dbUser.createdAt
          ? new Date(dbUser.createdAt).toLocaleDateString("en-US", {
              year: "numeric",
              month: "short",
              day: "numeric",
            })
          : null;
      }
    } finally {
      await client.close();
    }
  }

  const overview = await getDashboardOverview(session.user.email, role);
  const stats = {
    binsCount: overview.data?.stats.totalBins ?? 0,
    criticalBins: overview.data?.stats.criticalBins ?? 0,
    activeReports: overview.data?.stats.activeReports ?? 0,
  };

  return (
    <ProfileView
      initial={{
        name,
        email: session.user.email,
        image: session.user.image || null,
        role,
        status,
        isDemo,
        assignedZone,
        address,
        phone,
        createdAt,
        stats,
      }}
    />
  );
}
