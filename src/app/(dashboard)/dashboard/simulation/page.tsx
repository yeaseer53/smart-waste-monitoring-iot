import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import SimulationWorkspaceSection from "@/components/SimulationWorkspaceSection";
import { dashboardPageMetadata } from "@/lib/seo";

export const metadata = dashboardPageMetadata("Waste Simulation");

export default async function DashboardSimulationPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    redirect("/login");
  }

  return (
    <SimulationWorkspaceSection
      defaultEmail={session.user.email || "yeaseer53@gmail.com"}
      compact
      useDatabaseBins
    />
  );
}
