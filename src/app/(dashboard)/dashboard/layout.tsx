import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { MongoClient } from "mongodb";
import type { Metadata } from "next";
import { auth } from "@/lib/auth";
import DashboardSidebar, { UserRole } from "@/components/dashboard/DashboardSidebar";
import { DashboardShellSkeleton } from "@/components/LoadingSkeletons";

export const metadata: Metadata = {
  title: {
    default: "Operations Dashboard | DustbinTracker",
    template: "%s | DustbinTracker",
  },
  description: "Private role-based DustbinTracker operations dashboard.",
  robots: {
    index: false,
    follow: false,
  },
};

async function resolveDashboardContext(
  email: string,
  fallbackRole?: string
): Promise<{
  role: UserRole | null;
  pendingAdminRequestsCount: number;
  pendingModeratorRequestsCount: number;
}> {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    const role =
      fallbackRole === "super_admin" ||
      fallbackRole === "admin" ||
      fallbackRole === "moderator"
        ? fallbackRole
        : null;
    return {
      role,
      pendingAdminRequestsCount: 0,
      pendingModeratorRequestsCount: 0,
    };
  }

  const client = new MongoClient(uri);
  try {
    await client.connect();
    const db = client.db();
    const dbUser =
      (await db.collection("user").findOne({ email })) ||
      (await db.collection("users").findOne({ email }));

    const resolvedRole = dbUser?.role ?? fallbackRole;
    const role: UserRole | null =
      resolvedRole === "super_admin" ||
      resolvedRole === "admin" ||
      resolvedRole === "moderator"
        ? resolvedRole
        : null;

    const [pendingAdminRequestsCount, pendingModeratorRequestsCount] =
      await Promise.all([
        role === "super_admin"
          ? db.collection("registration_requests").countDocuments({
              requestedRole: "admin",
              status: "pending",
            })
          : Promise.resolve(0),
        role === "admin"
          ? db.collection("registration_requests").countDocuments({
              requestedRole: "moderator",
              status: "pending",
            })
          : Promise.resolve(0),
      ]);

    return { role, pendingAdminRequestsCount, pendingModeratorRequestsCount };
  } finally {
    await client.close();
  }
}

async function AuthenticatedShell({ children }: { children: React.ReactNode }) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    redirect("/login");
  }

  const sessionRole = (session.user as { role?: string }).role;
  const {
    role,
    pendingAdminRequestsCount,
    pendingModeratorRequestsCount,
  } = await resolveDashboardContext(session.user.email, sessionRole);

  if (!role) {
    redirect("/login?error=unauthorized");
  }

  return (
    <div className="min-h-screen bg-[#f4f9f6]">
      <DashboardSidebar
        user={session.user}
        role={role}
        pendingAdminRequestsCount={pendingAdminRequestsCount}
        pendingModeratorRequestsCount={pendingModeratorRequestsCount}
      />
      <main className="lg:pl-64 min-h-screen">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">{children}</div>
      </main>
    </div>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={<DashboardShellSkeleton />}
    >
      <AuthenticatedShell>{children}</AuthenticatedShell>
    </Suspense>
  );
}