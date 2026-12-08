import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getRoleScopedEventLogs } from "@/lib/event-log";
import EventLogView from "@/components/dashboard/EventLogView";
import { dashboardPageMetadata } from "@/lib/seo";

export const metadata = dashboardPageMetadata("Event Log");

export default async function DashboardEventLogPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user?.email) {
    redirect("/login");
  }

  const fallbackRole = (session.user as { role?: string }).role;
  const data = await getRoleScopedEventLogs(session.user.email, fallbackRole);

  if (!data) {
    redirect("/dashboard");
  }

  return <EventLogView initialData={data} />;
}
