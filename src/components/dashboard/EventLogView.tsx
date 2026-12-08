"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  FileWarning,
  History,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import type {
  DashboardEventItem,
  EventCategory,
  EventLogResponse,
  EventSeverity,
} from "@/lib/event-log";

function formatRelativeTime(iso: string): string {
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts) || ts <= 0) return "Unknown time";
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return "Just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}

function formatExactTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime()) || d.getTime() <= 0) return "—";
  return d.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

const ROLE_META = {
  super_admin: {
    label: "Super Admin",
    badgeClass: "bg-purple-100 text-purple-800 border-purple-200",
  },
  admin: {
    label: "System Admin",
    badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-200",
  },
  moderator: {
    label: "Area Moderator",
    badgeClass: "bg-amber-100 text-amber-800 border-amber-200",
  },
} as const;

export default function EventLogView({
  initialData,
}: {
  initialData: EventLogResponse;
}) {
  const [data, setData] = useState<EventLogResponse>(initialData);
  const [categoryFilter, setCategoryFilter] = useState<"all" | EventCategory>("all");
  const [severityFilter, setSeverityFilter] = useState<"all" | EventSeverity>("all");
  const [search, setSearch] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const refreshInFlight = useRef(false);

  const refreshFeed = useCallback(async () => {
    if (refreshInFlight.current) return;
    refreshInFlight.current = true;
    setRefreshing(true);
    try {
      const res = await fetch("/api/dashboard/event-log", { cache: "no-store" });
      if (!res.ok) throw new Error(`Request failed (${res.status})`);
      const next: EventLogResponse = await res.json();
      setData(next);
      setRefreshError(null);
    } catch (error) {
      console.error("Failed to refresh dashboard event log:", error);
      setRefreshError("Could not update the event log. Check your connection or sign-in.");
    } finally {
      refreshInFlight.current = false;
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") void refreshFeed();
    };

    refreshWhenVisible();
    const intervalId = window.setInterval(refreshWhenVisible, 10_000);
    document.addEventListener("visibilitychange", refreshWhenVisible);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [refreshFeed]);

  const handleRefresh = async () => {
    await refreshFeed();
  };

  const canSeeAccessEvents = data.role === "super_admin" || data.role === "admin";
  const roleInfo = ROLE_META[data.role];

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.events.filter((ev) => {
      if (categoryFilter !== "all" && ev.category !== categoryFilter) return false;
      if (severityFilter !== "all" && ev.severity !== severityFilter) return false;
      if (!q) return true;
      return (
        ev.title.toLowerCase().includes(q) ||
        ev.description.toLowerCase().includes(q) ||
        (ev.binId && ev.binId.toLowerCase().includes(q)) ||
        (ev.zone && ev.zone.toLowerCase().includes(q)) ||
        (ev.actor && ev.actor.toLowerCase().includes(q))
      );
    });
  }, [data.events, categoryFilter, severityFilter, search]);

  const categoryTabs: Array<{ id: "all" | EventCategory; label: string; count: number }> = [
    { id: "all", label: "All Events", count: data.counts.total },
    { id: "telemetry", label: "IoT Telemetry", count: data.counts.telemetry },
    { id: "alert", label: "Critical Alerts", count: data.counts.alert },
    { id: "report", label: "Citizen Reports", count: data.counts.report },
    ...(canSeeAccessEvents
      ? [{ id: "access" as const, label: "Access & Zones", count: data.counts.access }]
      : []),
  ];

  const getEventStyle = (ev: DashboardEventItem) => {
    if (ev.severity === "critical") {
      return {
        dot: "bg-red-500",
        ring: "border-red-100 hover:border-red-200",
        iconWrap: "bg-red-50 text-red-600 border-red-200",
        badge: "bg-red-50 text-red-700 border-red-200",
        badgeText: "Critical",
        Icon: ev.category === "report" ? FileWarning : AlertTriangle,
      };
    }
    if (ev.severity === "attention") {
      return {
        dot: "bg-amber-500",
        ring: "border-amber-100 hover:border-amber-200",
        iconWrap: "bg-amber-50 text-amber-600 border-amber-200",
        badge: "bg-amber-50 text-amber-700 border-amber-200",
        badgeText: "Attention",
        Icon: ev.category === "access" ? ShieldCheck : Activity,
      };
    }
    return {
      dot: "bg-emerald-500",
      ring: "border-emerald-100 hover:border-emerald-200",
      iconWrap: "bg-emerald-50 text-emerald-700 border-emerald-200",
      badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
      badgeText: "Normal",
      Icon:
        ev.category === "access"
          ? ShieldCheck
          : ev.category === "report"
          ? CheckCircle2
          : Trash2,
    };
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white rounded-2xl border border-emerald-100 p-4 sm:p-5 shadow-xs">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-100 text-emerald-700 shrink-0">
            <History className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-emerald-950 tracking-tight">
                Event Log
              </h1>
              <span
                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${roleInfo.badgeClass}`}
              >
                {roleInfo.label}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-zinc-500 mt-0.5">
              {data.scopeLabel}
            </p>
          </div>
        </div>

        <div className="flex flex-col items-end gap-1">
          <span
            role="status"
            className={`text-[10px] ${refreshError ? "text-red-600" : "text-zinc-400"}`}
          >
            {refreshError || "Auto-updates every 10 seconds"}
          </span>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer self-start sm:self-auto"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
            <span>{refreshing ? "Refreshing..." : "Refresh Feed"}</span>
          </button>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl border border-emerald-100 p-4 shadow-xs">
          <div className="text-xs font-semibold text-zinc-500">Total Events</div>
          <div className="text-2xl font-black text-emerald-950 mt-1 font-mono">
            {data.counts.total}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-red-100 p-4 shadow-xs">
          <div className="text-xs font-semibold text-red-600">Critical Alerts</div>
          <div className="text-2xl font-black text-red-600 mt-1 font-mono">
            {data.counts.critical}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-emerald-100 p-4 shadow-xs">
          <div className="text-xs font-semibold text-zinc-500">IoT Telemetry</div>
          <div className="text-2xl font-black text-emerald-800 mt-1 font-mono">
            {data.counts.telemetry}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-emerald-100 p-4 shadow-xs">
          <div className="text-xs font-semibold text-zinc-500">
            {canSeeAccessEvents ? "Reports & Access" : "Citizen Reports"}
          </div>
          <div className="text-2xl font-black text-emerald-950 mt-1 font-mono">
            {canSeeAccessEvents
              ? data.counts.report + data.counts.access
              : data.counts.report}
          </div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-white rounded-2xl border border-emerald-100 p-4 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Category Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {categoryTabs.map((tab) => {
              const active = categoryFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategoryFilter(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                    active
                      ? "bg-emerald-600 text-white shadow-xs"
                      : "bg-emerald-50/70 text-emerald-900 hover:bg-emerald-100"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-white text-emerald-800"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search + Severity */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="flex items-center gap-1 bg-zinc-50 border border-zinc-200 rounded-xl p-1">
              {(["all", "critical", "attention", "normal"] as const).map((sev) => (
                <button
                  key={sev}
                  type="button"
                  onClick={() => setSeverityFilter(sev)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold capitalize transition-colors cursor-pointer ${
                    severityFilter === sev
                      ? "bg-white text-emerald-950 shadow-2xs"
                      : "text-zinc-500 hover:text-zinc-800"
                  }`}
                >
                  {sev}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search bin ID, zone, event..."
                className="w-full sm:w-56 pl-8 pr-3 py-1.5 rounded-xl border border-zinc-200 bg-white text-xs text-zinc-800 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-400"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Event Feed */}
      <div className="bg-white rounded-2xl border border-emerald-100 p-4 sm:p-5 shadow-xs">
        {filteredEvents.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <History className="w-8 h-8 text-emerald-300 mx-auto" />
            <p className="text-sm font-bold text-emerald-950">
              No matching events found
            </p>
            <p className="text-xs text-zinc-500">
              Try changing your filters or trigger a telemetry update in IoT Simulation.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredEvents.map((ev) => {
              const style = getEventStyle(ev);
              const Icon = style.Icon;
              return (
                <div
                  key={ev.id}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border p-3.5 transition-colors ${style.ring}`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`p-2 rounded-xl border shrink-0 mt-0.5 ${style.iconWrap}`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${style.dot}`} />
                        <h3 className="text-xs sm:text-sm font-bold text-emerald-950 break-words">
                          {ev.title}
                        </h3>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${style.badge}`}
                        >
                          {style.badgeText}
                        </span>
                        <span className="text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-600">
                          {ev.category}
                        </span>
                      </div>

                      <p className="text-xs text-zinc-600 break-words">
                        {ev.description}
                      </p>

                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-400">
                        {ev.zone && (
                          <span className="font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md">
                            {ev.zone}
                          </span>
                        )}
                        {ev.binId && (
                          <span className="font-mono text-zinc-500">{ev.binId}</span>
                        )}
                        {ev.actor && <span>· {ev.actor}</span>}
                      </div>
                    </div>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0 pl-10 sm:pl-0">
                    <div className="text-right">
                      <div className="text-xs font-bold text-emerald-950">
                        {formatRelativeTime(ev.timestamp)}
                      </div>
                      <div className="text-[10px] font-mono text-zinc-400">
                        {formatExactTime(ev.timestamp)}
                      </div>
                    </div>

                    {ev.href && (
                      <Link
                        href={ev.href}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:text-emerald-900"
                      >
                        <span>Inspect</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
