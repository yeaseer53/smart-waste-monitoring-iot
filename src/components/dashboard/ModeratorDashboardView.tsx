// src/components/dashboard/ModeratorDashboardView.tsx
"use client";

import Link from "next/link";
import {
  Trash2,
  AlertTriangle,
  CheckCircle2,
  FileWarning,
  MapPin,
  Activity,
  ArrowUpRight,
} from "lucide-react";
import type { DashboardOverviewData } from "@/lib/dashboard-overview";

interface DashboardUser {
  id: string;
  name: string;
  email: string;
  image?: string | null;
}

export default function ModeratorDashboardView({
  user,
  overview,
}: {
  user: DashboardUser;
  overview: DashboardOverviewData;
}) {
  const { stats, topBins, recentReports, zoneName } = overview;

  const kpiCards = [
    {
      label: "My Assigned Bins",
      value: stats.totalBins,
      sub: "Under your control",
      href: "/dashboard/bins",
      icon: Trash2,
      tone: "bg-emerald-50 text-emerald-700 border-emerald-200",
    },
    {
      label: "Critical Bins (≥80%)",
      value: stats.criticalBins,
      sub: "Needs collection now",
      href: "/dashboard/bins",
      icon: AlertTriangle,
      tone: "bg-red-50 text-red-700 border-red-200",
    },
    {
      label: "Normal Bins (<50%)",
      value: stats.normalBins,
      sub: `${stats.attentionBins} attention (50–79%)`,
      href: "/dashboard/bins",
      icon: CheckCircle2,
      tone: "bg-teal-50 text-teal-700 border-teal-200",
    },
    {
      label: "Pending Reports (72h)",
      value: stats.pendingReports,
      sub: `${stats.activeReports} active total`,
      href: "/dashboard/bins",
      icon: FileWarning,
      tone: "bg-amber-50 text-amber-700 border-amber-200",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-mono font-bold uppercase px-2.5 py-1 rounded-full bg-amber-100 text-amber-800">
              Area Moderator
            </span>
            {zoneName && (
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
          <Link
            href="/dashboard/map"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-colors"
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>My Bin Map</span>
          </Link>
          <Link
            href="/dashboard/simulation"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold transition-colors"
          >
            <Activity className="w-3.5 h-3.5 text-blue-600" />
            <span>IoT Simulation</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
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

      {/* Main Split: My Dustbins Queue + Recent Reports */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-3xl border border-emerald-100 shadow-xs p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-emerald-100">
            <div>
              <h2 className="text-sm font-black uppercase tracking-wider text-emerald-950 flex items-center gap-2">
                <Trash2 className="w-4 h-4 text-emerald-600" />
                <span>My Dustbins Priority Queue</span>
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Click any bin to view its citizen reports or mark it emptied.
              </p>
            </div>
            <Link
              href="/dashboard/bins"
              className="text-xs font-bold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1"
            >
              <span>All my bins</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {topBins.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-emerald-200 bg-[#f7faf8] p-8 text-center text-xs text-zinc-500">
              No dustbins are currently assigned to your account.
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

        <div className="lg:col-span-5 bg-white rounded-3xl border border-emerald-100 shadow-xs p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-emerald-100">
            <div>
              <h2 className="text-sm font-black uppercase tracking-wider text-emerald-950 flex items-center gap-2">
                <FileWarning className="w-4 h-4 text-amber-600" />
                <span>Reports on My Bins</span>
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Citizen issues reported in the last 72 hours.
              </p>
            </div>
            <Link
              href="/dashboard/reports"
              className="text-xs font-bold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1"
            >
              <span>Submit</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recentReports.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-emerald-200 bg-[#f7faf8] p-8 text-center text-xs text-zinc-500">
              No active citizen reports on your dustbins.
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
        </div>
      </div>
    </div>
  );
}
