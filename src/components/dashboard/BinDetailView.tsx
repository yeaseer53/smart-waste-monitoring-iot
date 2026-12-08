"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  Trash2,
  MapPin,
  FileWarning,
  CheckCircle2,
  Clock,
  AlertCircle,
  Loader2,
  RefreshCw,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { DashboardBinDetailPageSkeleton } from "@/components/dashboard/DashboardPageSkeletons";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface BinInfo {
  id: string;
  binId: string;
  name: string;
  zone: string;
  latitude: number;
  longitude: number;
  totalDepthCm: number;
  currentDistanceCm: number;
  fillLevel: number;
  status: string;
  moderatorEmail: string | null;
}

interface CitizenReportItem {
  id: string;
  dustbinId: string;
  problemCategory: string;
  status: string;
  reportedAt: string | null;
}

export default function BinDetailView({ binId }: { binId: string }) {
  const [bin, setBin] = useState<BinInfo | null>(null);
  const [reports, setReports] = useState<CitizenReportItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [confirmEmptyOpen, setConfirmEmptyOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const encodedId = encodeURIComponent(binId);

  const reloadData = useCallback(async () => {
    try {
      const res = await fetch(`/api/dashboard/bins/${encodedId}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to load dustbin reports.");
        return;
      }
      setBin(data.bin ?? null);
      setReports(data.reports ?? []);
      setErrorMsg(null);
    } catch {
      setErrorMsg("Network error while loading dustbin reports.");
    } finally {
      setLoading(false);
    }
  }, [encodedId]);

  useEffect(() => {
    let active = true;
    fetch(`/api/dashboard/bins/${encodedId}`, { cache: "no-store" })
      .then(async (res) => ({ ok: res.ok, data: await res.json() }))
      .then(({ ok, data }) => {
        if (!active) return;
        if (!ok) {
          setErrorMsg(data.error || "Failed to load dustbin reports.");
          return;
        }
        setBin(data.bin ?? null);
        setReports(data.reports ?? []);
      })
      .catch(() => {
        if (active) setErrorMsg("Network error while loading dustbin reports.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [encodedId]);

  const handleMarkEmptied = async () => {
    setUpdating(true);
    try {
      const res = await fetch(`/api/dashboard/bins/${encodedId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "mark_emptied" }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to update bin.");
        setConfirmEmptyOpen(false);
        return;
      }
      toast.success(`Dustbin ${binId} marked as emptied.`);
      setConfirmEmptyOpen(false);
      await reloadData();
    } finally {
      setUpdating(false);
    }
  };

  const handleUpdateReportStatus = async (
    reportId: string,
    status: "pending" | "investigating" | "resolved"
  ) => {
    setUpdating(true);
    try {
      const res = await fetch(`/api/dashboard/bins/${encodedId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_report_status",
          reportId,
          status,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to update report status.");
        return;
      }
      toast.success(`Report marked as ${status}.`);
      await reloadData();
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return <DashboardBinDetailPageSkeleton />;
  }

  if (errorMsg || !bin) {
    return (
      <div className="space-y-4">
        <Link
          href="/dashboard/bins"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Smart Bins</span>
        </Link>
        <div
          role="alert"
          className="flex items-center gap-2 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg || "Dustbin not found."}</span>
        </div>
      </div>
    );
  }

  const isCrit = bin.fillLevel >= 80;
  const isAttn = bin.fillLevel >= 50 && bin.fillLevel < 80;
  const barColor = isCrit
    ? "bg-red-600"
    : isAttn
    ? "bg-amber-500"
    : "bg-emerald-600";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <Link
            href="/dashboard/bins"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800 mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Smart Bins</span>
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
              {bin.binId}
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                isCrit
                  ? "bg-red-100 text-red-700"
                  : isAttn
                  ? "bg-amber-100 text-amber-800"
                  : "bg-emerald-100 text-emerald-700"
              }`}
            >
              {bin.fillLevel}% Full
            </span>
          </div>
          <h1 className="text-2xl font-black text-emerald-950 mt-1.5 flex items-center gap-2">
            <Trash2 className="w-6 h-6 text-emerald-600" />
            <span>{bin.name}</span>
          </h1>
          <p className="text-xs text-zinc-600 mt-1 flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>{bin.zone}</span>
            <span className="font-mono text-zinc-400">
              ({bin.latitude.toFixed(4)}, {bin.longitude.toFixed(4)})
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={reloadData}
            className="h-10"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={bin.fillLevel === 0}
            onClick={() => setConfirmEmptyOpen(true)}
            className="h-10"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Mark Emptied</span>
          </Button>
        </div>
      </div>

      {/* Fill Level Card */}
      <div className="bg-white rounded-3xl border border-emerald-100 shadow-sm p-5 space-y-2.5">
        <div className="flex items-center justify-between text-xs font-bold text-emerald-950">
          <span>Current Ultrasonic Fill Level</span>
          <span className="font-mono">
            {bin.fillLevel}% ({bin.currentDistanceCm} cm sensor gap)
          </span>
        </div>
        <div className="w-full h-2.5 rounded-full bg-zinc-200 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${barColor}`}
            style={{ width: `${Math.min(100, Math.max(0, bin.fillLevel))}%` }}
          />
        </div>
      </div>

      {/* Citizen Reports List */}
      <div className="bg-white rounded-3xl border border-emerald-100 shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-emerald-100">
          <div>
            <h2 className="text-base font-black text-emerald-950 flex items-center gap-2">
              <FileWarning className="w-4 h-4 text-amber-600" />
              <span>Citizen Reports ({reports.length})</span>
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Public QR / manual citizen issues reported for {bin.binId}.
            </p>
          </div>
        </div>

        {reports.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-emerald-200 bg-[#f7faf8] p-8 text-center text-xs text-zinc-500">
            No citizen reports have been submitted for this dustbin yet.
          </div>
        ) : (
          <div className="space-y-3">
            {reports.map((rep) => {
              const isResolved = rep.status === "resolved";
              const isInvestigating = rep.status === "investigating";
              const timeStr = rep.reportedAt
                ? new Date(rep.reportedAt).toLocaleString("en-US", {
                    month: "short",
                    day: "numeric",
                    hour: "numeric",
                    minute: "2-digit",
                  })
                : "Recently";

              return (
                <div
                  key={rep.id}
                  className="rounded-2xl border border-emerald-100 bg-[#f7faf8] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[11px] font-bold ring-1 ring-inset ${
                          isResolved
                            ? "bg-emerald-50 text-emerald-700 ring-emerald-600/20"
                            : isInvestigating
                            ? "bg-blue-50 text-blue-700 ring-blue-600/20"
                            : "bg-amber-50 text-amber-800 ring-amber-600/20"
                        }`}
                      >
                        {isResolved ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : (
                          <Clock className="w-3 h-3" />
                        )}
                        <span className="capitalize">{rep.status}</span>
                      </span>
                      <span className="text-[11px] font-mono text-zinc-500">
                        {timeStr}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-emerald-950">
                      {rep.problemCategory}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={updating || isInvestigating || isResolved}
                      onClick={() =>
                        handleUpdateReportStatus(rep.id, "investigating")
                      }
                      className="h-8 text-xs"
                    >
                      Investigating
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      disabled={updating || isResolved}
                      onClick={() => handleUpdateReportStatus(rep.id, "resolved")}
                      className="h-8 text-xs"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Mark Resolved</span>
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Confirmation Modal */}
      <AlertDialog
        open={confirmEmptyOpen}
        onOpenChange={(open) => {
          if (!updating) setConfirmEmptyOpen(open);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Mark Dustbin as Emptied?</AlertDialogTitle>
            <AlertDialogDescription>
              Confirm that{" "}
              <strong className="font-mono text-emerald-950">
                {bin.binId} ({bin.name})
              </strong>{" "}
              has been collected and emptied. Its fill level will reset to{" "}
              <strong>0% (Normal)</strong>.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={updating}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={updating}
              onClick={(e) => {
                e.preventDefault();
                handleMarkEmptied();
              }}
            >
              {updating ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Updating...</span>
                </>
              ) : (
                "Confirm Emptied"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
