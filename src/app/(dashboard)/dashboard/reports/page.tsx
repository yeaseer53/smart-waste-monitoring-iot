import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import CitizenReportSection from "@/components/CitizenReportSection";
import { dashboardPageMetadata } from "@/lib/seo";

export const metadata = dashboardPageMetadata("Citizen Reports");

export default async function DashboardReportsPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    redirect("/login");
  }

  return <CitizenReportSection compact />;
}
