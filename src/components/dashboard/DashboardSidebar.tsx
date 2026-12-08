"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Trash2,
  FileWarning,
  Activity,
  MapPin,
  UserRound,
  ChevronRight,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  Building2,
  UserCheck,
  History,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";

export type UserRole = "super_admin" | "admin" | "moderator";

interface SidebarUser {
  id: string;
  name: string;
  email: string;
  image?: string | null;
}

export default function DashboardSidebar({
  user,
  role,
  pendingAdminRequestsCount = 0,
  pendingModeratorRequestsCount = 0,
}: {
  user: SidebarUser;
  role: UserRole;
  pendingAdminRequestsCount?: number;
  pendingModeratorRequestsCount?: number;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const navItems = [
    {
      label: "Overview",
      href: "/dashboard",
      icon: LayoutDashboard,
      roles: ["super_admin", "admin", "moderator"] as UserRole[],
    },
    {
      label: "Smart Bins",
      href: "/dashboard/bins",
      icon: Trash2,
      roles: ["super_admin", "admin", "moderator"] as UserRole[],
    },
    {
      label: "Citizen Reports",
      href: "/dashboard/reports",
      icon: FileWarning,
      roles: ["super_admin", "admin", "moderator"] as UserRole[],
    },
    {
      label: "Moderators",
      href: "/dashboard/moderator-requests",
      icon: UserCheck,
      roles: ["admin"] as UserRole[],
    },
    {
      label: "Admin Requests",
      href: "/dashboard/admin-requests",
      icon: ShieldCheck,
      roles: ["super_admin"] as UserRole[], // শুধু Super Admin দেখতে পাবে
    },
    {
      label: "Zones",
      href: "/dashboard/institutions",
      icon: Building2,
      roles: ["super_admin"] as UserRole[], // শুধু Super Admin দেখতে পাবে
    },
    {
      label: "IoT Simulation",
      href: "/dashboard/simulation",
      icon: Activity,
      roles: ["super_admin", "admin", "moderator"] as UserRole[],
    },
    {
      label: "Live Map",
      href: "/dashboard/map",
      icon: MapPin,
      roles: ["super_admin", "admin", "moderator"] as UserRole[],
    },
    {
      label: "Event Log",
      href: "/dashboard/event-log",
      icon: History,
      roles: ["super_admin", "admin", "moderator"] as UserRole[],
    },
    {
      label: "My Profile",
      href: "/dashboard/profile",
      icon: UserRound,
      roles: ["super_admin", "admin", "moderator"] as UserRole[],
    },
  ].filter((item) => item.roles.includes(role));

  const handleSignOut = async () => {
    setSigningOut(true);
    await authClient.signOut({
      fetchOptions: {
        onSuccess: () => {
          router.push("/login");
          router.refresh();
        },
      },
    });
  };

  const roleBadgeConfig: Record<
    UserRole,
    { label: string; className: string }
  > = {
    super_admin: {
      label: "Super Admin",
      className: "bg-purple-100 text-purple-800",
    },
    admin: {
      label: "System Admin",
      className: "bg-emerald-100 text-emerald-800",
    },
    moderator: {
      label: "Area Moderator",
      className: "bg-amber-100 text-amber-800",
    },
  };

  const badge = roleBadgeConfig[role];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-emerald-100 w-64 select-none">
      {/* Brand Header */}
      <div className="px-5 py-5 border-b border-emerald-100 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 focus:outline-none">
          <Image
            src="/DustbinTracker%20Smart%20Waste%20Logo.png"
            alt="DustbinTracker"
            width={150}
            height={50}
            className="h-9 w-auto object-contain"
            priority
          />
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-zinc-500 hover:bg-emerald-50"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Role Badge */}
      <div className="px-5 pt-4 pb-2">
        <div
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono font-bold uppercase tracking-wide ${badge.className}`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>{badge.label}</span>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                isActive
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "text-emerald-950/75 hover:bg-emerald-50 hover:text-emerald-950"
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {((item.href === "/dashboard/admin-requests" &&
                pendingAdminRequestsCount > 0) ||
                (item.href === "/dashboard/moderator-requests" &&
                  pendingModeratorRequestsCount > 0)) && (
                <span
                  className={`min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 ${
                    isActive
                      ? "bg-white text-emerald-900"
                      : "bg-emerald-100 text-emerald-800"
                  }`}
                >
                  {item.href === "/dashboard/admin-requests"
                    ? pendingAdminRequestsCount
                    : pendingModeratorRequestsCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Bottom User Profile & Logout */}
      <div className="p-3.5 border-t border-emerald-100 space-y-2.5">
        <p className="px-1 text-[10px] font-bold uppercase tracking-[0.16em] text-zinc-400">
          Account
        </p>
        <Link
          href="/dashboard/profile"
          onClick={() => setMobileOpen(false)}
          aria-current={pathname.startsWith("/dashboard/profile") ? "page" : undefined}
          className={`group flex items-center gap-3 rounded-2xl border p-3 transition-colors ${
            pathname.startsWith("/dashboard/profile")
              ? "border-emerald-200 bg-emerald-50"
              : "border-emerald-100 bg-white hover:border-emerald-200 hover:bg-emerald-50/70"
          }`}
        >
          {user.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={user.image}
              alt={user.name || "User"}
              className="w-10 h-10 rounded-full object-cover border border-emerald-200 shrink-0"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-emerald-600 text-white font-bold text-sm flex items-center justify-center shrink-0 shadow-xs">
              {(user.name || user.email || "U").charAt(0).toUpperCase()}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-wide text-emerald-700">
              My Profile
            </p>
            <p className="text-xs font-black text-emerald-950 truncate">
              {user.name || "User"}
            </p>
            <p className="text-[10px] font-mono text-zinc-500 truncate">
              {user.email}
            </p>
          </div>
          <ChevronRight className="w-4 h-4 shrink-0 text-emerald-500 transition-transform group-hover:translate-x-0.5" />
        </Link>

        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          className="w-full flex items-center justify-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-red-100 text-xs font-bold text-red-700 bg-red-50 hover:border-red-200 hover:bg-red-100 disabled:opacity-60 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>{signingOut ? "Signing out..." : "Sign Out"}</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Top Drawer Trigger */}
      <div className="lg:hidden sticky top-0 z-30 flex items-center justify-between bg-white border-b border-emerald-100 px-4 py-3">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="p-2 rounded-xl border border-emerald-200 text-emerald-950 hover:bg-emerald-50"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <span className="text-sm font-black text-emerald-950">DustbinTracker</span>
        <span
          className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-full uppercase ${badge.className}`}
        >
          {role.replace("_", " ")}
        </span>
      </div>

      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block fixed inset-y-0 left-0 z-30">
        {sidebarContent}
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/30 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}