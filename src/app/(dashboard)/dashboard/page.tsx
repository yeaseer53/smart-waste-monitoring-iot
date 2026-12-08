import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getDashboardOverview } from "@/lib/dashboard-overview";
import { DashboardOverviewSkeleton } from "@/components/dashboard/DashboardPageSkeletons";
import AdminDashboardView from "@/components/dashboard/AdminDashboardView";
import ModeratorDashboardView from "@/components/dashboard/ModeratorDashboardView";
import { dashboardPageMetadata } from "@/lib/seo";

export const metadata = dashboardPageMetadata("Overview");

async function DashboardContent() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    redirect("/login");
  }

  const sessionRole = (session.user as { role?: string }).role;
  const { role, data } = await getDashboardOverview(
    session.user.email,
    sessionRole
  );

  if (!role || !data) {
    redirect("/login?error=unauthorized");
  }

  if (role === "super_admin" || role === "admin") {
    return (
      <AdminDashboardView
        user={session.user}
        role={role}
        overview={data}
      />
    );
  }

  return <ModeratorDashboardView user={session.user} overview={data} />;
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardOverviewSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}
