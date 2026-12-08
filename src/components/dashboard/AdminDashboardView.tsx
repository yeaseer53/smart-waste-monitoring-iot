// src/components/dashboard/AdminDashboardView.tsx
"use client";

import Link from "next/link";
import {
  Building2,
  ShieldCheck,
  Trash2,
  FileWarning,
  Users,
  MapPin,
  Activity,
  ArrowUpRight,
  AlertTriangle,
  Plus,
} from "lucide-react";
import type { DashboardOverviewData } from "@/lib/dashboard-overview";

interface DashboardUser {
  id: string;
  name: string;
  email: string;
  image?: string | null;
}

export default function AdminDashboardView({
  user,
  role = "admin",
  overview,
}: {
  user: DashboardUser;
  role?: "super_admin" | "admin";
  overview: DashboardOverviewData;
}) {
  const isSuperAdmin = role === "super_admin";
  const { stats, topBins, recentReports, zones, zoneName } = overview;

  const kpiCards = isSuperAdmin
    ? [
        {
          label: "Total Zones",
          value: stats.totalZones,
          sub: "Cities & institutions",
          href: "/dashboard/institutions",
          icon: Building2,
          tone: "bg-purple-50 text-purple-700 border-purple-200",
        },
        {
          label: "Pending Admin Requests",
          value: stats.pendingAdminRequests,
          sub: "Awaiting review",
          href: "/dashboard/admin-requests",
          icon: ShieldCheck,
          tone: "bg-amber-50 text-amber-700 border-amber-200",
        },
        {
          label: "All Smart Bins",
          value: stats.totalBins,
          sub: `${stats.criticalBins} critical (≥80%)`,
          href: "/dashboard/bins",
          icon: Trash2,
          tone: "bg-emerald-50 text-emerald-700 border-emerald-200",
        },
        {
          label: "Active Reports (72h)",
          value: stats.activeReports,
          sub: `${stats.pendingReports} pending`,
          href: "/dashboard/reports",
          icon: FileWarning,
          tone: "bg-red-50 text-red-700 border-red-200",
        },
      ]
    : [
        {
          label: "Zone Dustbins",
          value: stats.totalBins,
          sub: `${stats.criticalBins} critical (≥80%)`,
          href: "/dashboard/bins",
          icon: Trash2,
          tone: "bg-emerald-50 text-emerald-700 border-emerald-200",
        },
        {
          label: "Zone Moderators",
          value: stats.activeModerators,
          sub: "Active in your zone",
          href: "/dashboard/moderator-requests",
          icon: Users,
          tone: "bg-teal-50 text-teal-700 border-teal-200",
        },
        {
          label: "Pending Mod Requests",
          value: stats.pendingModeratorRequests,
          sub: "Awaiting approval",
          href: "/dashboard/moderator-requests",
          icon: ShieldCheck,
          tone: "bg-amber-50 text-amber-700 border-amber-200",
        },
        {
          label: "Zone Reports (72h)",
          value: stats.activeReports,
          sub: `${stats.pendingReports} pending`,
          href: "/dashboard/reports",
          icon: FileWarning,
          tone: "bg-red-50 text-red-700 border-red-200",
        },
      ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`text-xs font-mono font-bold uppercase px-2.5 py-1 rounded-full ${
                isSuperAdmin
                  ? "bg-purple-100 text-purple-800"
                  : "bg-emerald-100 text-emerald-800"
              }`}
            >
              {isSuperAdmin ? "Super Admin Console" : "System Admin Console"}
            </span>
            {!isSuperAdmin && zoneName && (
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-white border border-emerald-200 text-emerald-900">
                Zone: {zoneName}
              </span>
            )}
          </div>
          <h1 className="text-2xl font-black text-emerald-950 mt-1.5">
            Welcome, {user.name}
          </h1>
          <p className="text-xs font-mono text-zinc-500">{user.email}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isSuperAdmin ? (
            <Link
              href="/dashboard/institutions/create"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Zone</span>
            </Link>
          ) : (
            <Link
              href="/dashboard/map"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-colors"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>Open Zone Map</span>
            </Link>
          )}
          <Link
            href="/dashboard/simulation"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold transition-colors"
          >
            <Activity className="w-3.5 h-3.5 text-blue-600" />
            <span>IoT Simulation</span>
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              href={card.href}
              className="group bg-white rounded-3xl border border-emerald-100 p-5 shadow-xs hover:border-emerald-300 hover:shadow-md transition-all flex flex-col justify-between gap-3"
            >
              <div className="flex items-center justify-between">
                <span className={`p-2.5 rounded-2xl border ${card.tone}`}>
                  <Icon className="w-4 h-4" />
                </span>
                <ArrowUpRight className="w-4 h-4 text-zinc-400 group-hover:text-emerald-700 transition-colors" />
              </div>
              <div>
                <p className="text-2xl font-black text-emerald-950">
                  {card.value}
                </p>
                <p className="text-xs font-bold text-emerald-950/80 mt-0.5">
                  {card.label}
                </p>
                <p className="text-[11px] text-zinc-500 mt-0.5">{card.sub}</p>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Priority Dustbins */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-emerald-100 shadow-xs p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-emerald-100">
            <div>
              <h2 className="text-sm font-black uppercase tracking-wider text-emerald-950 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <span>
                  {isSuperAdmin ? "Highest Fill Dustbins" : "Zone Dustbins Status"}
                </span>
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Click any dustbin to inspect details and citizen reports.
              </p>
            </div>
            <Link
              href="/dashboard/bins"
              className="text-xs font-bold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1"
            >
              <span>View all</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {topBins.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-emerald-200 bg-[#f7faf8] p-8 text-center text-xs text-zinc-500">
              {isSuperAdmin
                ? "No smart dustbins found."
                : "No dustbins are linked to your zone yet."}
            </div>
          ) : (
            <div className="space-y-3">
              {topBins.map((bin) => {
                const isCrit = bin.fillLevel >= 80;
                const isAttn = bin.fillLevel >= 50 && bin.fillLevel < 80;
                const barColor = isCrit
                  ? "bg-red-600"
                  : isAttn
                  ? "bg-amber-500"
                  : "bg-emerald-600";

                return (
                  <Link
                    key={bin.id}
                    href={`/dashboard/bins/${encodeURIComponent(bin.binId)}`}
                    className="block rounded-2xl border border-emerald-100 bg-[#f7faf8] hover:border-emerald-300 hover:bg-emerald-50/40 p-3.5 transition-all"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <div className="min-w-0">
                        <span className="text-xs font-bold text-emerald-950 truncate block">
                          {bin.name}
                        </span>
                        <span className="text-[11px] font-mono text-zinc-500">
                          {bin.binId} • {bin.zone}
                        </span>
                      </div>
                      <span
                        className={`text-xs font-mono font-bold px-2.5 py-0.5 rounded-lg shrink-0 ${
                          isCrit
                            ? "bg-red-100 text-red-700"
                            : isAttn
                            ? "bg-amber-100 text-amber-800"
                            : "bg-emerald-100 text-emerald-700"
                        }`}
                      >
                        {bin.fillLevel}%
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-zinc-200 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${barColor}`}
                        style={{ width: `${Math.min(100, Math.max(0, bin.fillLevel))}%` }}
                      />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Zones Overview (Super Admin) or Recent Reports (Admin) */}
        <div className="lg:col-span-5 bg-white rounded-3xl border border-emerald-100 shadow-xs p-5 space-y-4">
          {isSuperAdmin ? (
            <>
              <div className="flex items-center justify-between pb-3 border-b border-emerald-100">
                <div>
                  <h2 className="text-sm font-black uppercase tracking-wider text-emerald-950 flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-purple-600" />
                    <span>Zones & Admins</span>
                  </h2>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Each zone is managed by 1 assigned Admin.
                  </p>
                </div>
                <Link
                  href="/dashboard/institutions"
                  className="text-xs font-bold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1"
                >
                  <span>All zones</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {zones.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-emerald-200 bg-[#f7faf8] p-8 text-center text-xs text-zinc-500">
                  No zones created yet.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {zones.map((z) => (
                    <Link
                      key={z.id}
                      href={`/dashboard/institutions/${z.id}`}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-100 bg-[#f7faf8] hover:border-emerald-300 px-3.5 py-2.5 transition-all"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-emerald-950 truncate">
                          {z.name}
                        </p>
                        <p className="text-[11px] text-zinc-500 truncate">
                          {z.type}
                        </p>
                      </div>
                      <span
                        className={`text-[11px] font-mono px-2 py-0.5 rounded-lg shrink-0 ${
                          z.adminEmail
                            ? "bg-emerald-100 text-emerald-800 font-semibold"
                            : "bg-amber-100 text-amber-800 font-semibold"
                        }`}
                      >
                        {z.adminEmail ? "Assigned" : "Unassigned"}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </>
          ) : (
            <>
              <div className="flex items-center justify-between pb-3 border-b border-emerald-100">
                <div>
                  <h2 className="text-sm font-black uppercase tracking-wider text-emerald-950 flex items-center gap-2">
                    <FileWarning className="w-4 h-4 text-amber-600" />
                    <span>Recent Zone Reports</span>
                  </h2>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Active citizen reports (auto-expire after 72h).
                  </p>
                </div>
                <Link
                  href="/dashboard/reports"
                  className="text-xs font-bold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1"
                >
                  <span>Report</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {recentReports.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-emerald-200 bg-[#f7faf8] p-8 text-center text-xs text-zinc-500">
                  No recent citizen reports in your zone.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {recentReports.map((r) => (
                    <Link
                      key={r.id}
                      href={`/dashboard/bins/${encodeURIComponent(r.dustbinId)}`}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-100 bg-[#f7faf8] hover:border-emerald-300 px-3.5 py-2.5 transition-all"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-emerald-950 truncate">
                          {r.problemCategory}
                        </p>
                        <p className="text-[11px] font-mono text-zinc-500">
                          {r.dustbinId}
                        </p>
                      </div>
                      <span className="text-[11px] font-bold capitalize px-2 py-0.5 rounded-lg bg-amber-100 text-amber-800 shrink-0">
                        {r.status}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
