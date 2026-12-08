"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  Trash2,
  MapPin,
  CheckCircle2,
  Clock,
  Loader2,
  AlertCircle,
  RefreshCw,
  Plus,
  X,
  UserCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { DashboardModeratorDetailPageSkeleton } from "@/components/dashboard/DashboardPageSkeletons";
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

interface ModeratorProfile {
  id: string;
  userId: string;
  name: string;
  email: string;
  status: string;
  assignedZone: string;
  locationAddress: string;
}

interface DustbinItem {
  id: string;
  binId: string;
  name: string;
  zone: string;
  fillLevel: number;
  status: string;
  moderatorEmail: string | null;
}

export default function ModeratorDetailView({
  moderatorId,
}: {
  moderatorId: string;
}) {
  const [moderator, setModerator] = useState<ModeratorProfile | null>(null);
  const [assignedDustbins, setAssignedDustbins] = useState<DustbinItem[]>([]);
  const [availableDustbins, setAvailableDustbins] = useState<DustbinItem[]>([]);
  const [selectedBinId, setSelectedBinId] = useState("");
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [confirmBin, setConfirmBin] = useState<DustbinItem | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const reloadData = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/moderators/${moderatorId}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to load moderator.");
        return;
      }
      setModerator(data.moderator ?? null);
      setAssignedDustbins(data.assignedDustbins ?? []);
      setAvailableDustbins(data.availableDustbins ?? []);
      setErrorMsg(null);
    } catch {
      setErrorMsg("Network error while loading moderator.");
    } finally {
      setLoading(false);
    }
  }, [moderatorId]);

  useEffect(() => {
    let active = true;
    fetch(`/api/admin/moderators/${moderatorId}`, { cache: "no-store" })
      .then(async (res) => ({ ok: res.ok, data: await res.json() }))
      .then(({ ok, data }) => {
        if (!active) return;
        if (!ok) {
          setErrorMsg(data.error || "Failed to load moderator.");
          return;
        }
        setModerator(data.moderator ?? null);
        setAssignedDustbins(data.assignedDustbins ?? []);
        setAvailableDustbins(data.availableDustbins ?? []);
      })
      .catch(() => {
        if (active) setErrorMsg("Network error while loading moderator.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [moderatorId]);

  const handleAssignBin = async () => {
    if (!selectedBinId) return;
    setUpdating(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/admin/moderators/${moderatorId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "assign_dustbin",
          binId: selectedBinId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "Failed to assign dustbin.";
        setErrorMsg(msg);
        toast.error(msg);
        return;
      }
      toast.success(`Dustbin ${selectedBinId} assigned.`);
      setSelectedBinId("");
      await reloadData();
    } finally {
      setUpdating(false);
    }
  };

  const handleUnassignBin = async (binId: string) => {
    setUpdating(true);
    try {
      const res = await fetch(`/api/admin/moderators/${moderatorId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "unassign_dustbin",
          binId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to remove dustbin.");
        setConfirmBin(null);
        return;
      }
      toast.success(`Dustbin ${binId} removed.`);
      setConfirmBin(null);
      await reloadData();
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return <DashboardModeratorDetailPageSkeleton />;
  }

  if (errorMsg || !moderator) {
    return (
      <div className="space-y-4">
        <Link
          href="/dashboard/moderator-requests"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Moderators</span>
        </Link>
        <div
          role="alert"
          className="flex items-center gap-2 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg || "Moderator not found."}</span>
        </div>
      </div>
    );
  }

  const isApproved = moderator.status === "approved";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <Link
            href="/dashboard/moderator-requests"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800 mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Moderators</span>
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-[11px] font-bold ring-1 ring-inset ${
                isApproved
                  ? "bg-emerald-50 text-emerald-700 ring-emerald-600/20"
                  : "bg-amber-50 text-amber-800 ring-amber-600/20"
              }`}
            >
              {isApproved ? (
                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
              ) : (
                <Clock className="w-3 h-3 text-amber-600" />
              )}
              <span>{isApproved ? "Approved Moderator" : "Pending"}</span>
            </span>
            {moderator.assignedZone && (
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                Zone: {moderator.assignedZone}
              </span>
            )}
          </div>
          <h1 className="text-2xl font-black text-emerald-950 mt-1.5 flex items-center gap-2">
            <UserCheck className="w-6 h-6 text-emerald-600" />
            <span>{moderator.name}</span>
          </h1>
          <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-600 mt-1">
            <span className="font-mono">{moderator.email}</span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-emerald-600" />
              {moderator.locationAddress}
            </span>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={reloadData}
          className="h-10 self-start sm:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh</span>
        </Button>
      </div>

      {/* Dustbin Assignment Card */}
      <div className="bg-white rounded-3xl border border-emerald-100 shadow-sm p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-emerald-100">
          <div>
            <h2 className="text-base font-black text-emerald-950 flex items-center gap-2">
              <Trash2 className="w-4 h-4 text-emerald-600" />
              <span>Assigned Dustbins ({assignedDustbins.length})</span>
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Select which smart dustbins this moderator is responsible for monitoring and emptying.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
            <select
              aria-label="Select dustbin to assign"
              value={selectedBinId}
              disabled={updating || availableDustbins.length === 0}
              onChange={(e) => setSelectedBinId(e.target.value)}
              className="w-full sm:w-64 h-10 rounded-xl border border-emerald-200 bg-[#f7faf8] px-3 text-xs font-medium text-emerald-950 focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:opacity-60"
            >
              <option value="">
                {availableDustbins.length === 0
                  ? "-- No available dustbins --"
                  : "-- Select dustbin to assign --"}
              </option>
              {availableDustbins.map((bin) => (
                <option key={bin.id} value={bin.binId}>
                  {bin.binId} — {bin.name} ({bin.zone})
                </option>
              ))}
            </select>
            <Button
              type="button"
              size="sm"
              disabled={!selectedBinId || updating}
              onClick={handleAssignBin}
              className="h-10 shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Assign</span>
            </Button>
          </div>
        </div>

        {assignedDustbins.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-emerald-200 bg-[#f7faf8] p-8 text-center text-xs text-zinc-500">
            No dustbins are currently assigned to this moderator. Select a dustbin above to assign it.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {assignedDustbins.map((bin) => {
              const isCrit = bin.fillLevel >= 80;
              const isAttn = bin.fillLevel >= 50 && bin.fillLevel < 80;
              return (
                <div
                  key={bin.id}
                  className="rounded-2xl border border-emerald-100 bg-[#f7faf8] p-4 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <span className="text-[11px] font-mono font-bold text-emerald-700">
                      {bin.binId}
                    </span>
                    <p className="text-sm font-bold text-emerald-950 truncate">
                      {bin.name}
                    </p>
                    <p className="text-xs text-zinc-500 truncate">{bin.zone}</p>
                    <span
                      className={`inline-block mt-1 px-2 py-0.5 rounded-md text-[11px] font-bold ${
                        isCrit
                          ? "bg-red-100 text-red-700"
                          : isAttn
                          ? "bg-amber-100 text-amber-800"
                          : "bg-emerald-100 text-emerald-700"
                      }`}
                    >
                      Fill: {bin.fillLevel}%
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={updating}
                    onClick={() => setConfirmBin(bin)}
                    aria-label={`Remove ${bin.binId}`}
                    className="p-1.5 rounded-lg text-zinc-400 hover:text-red-600 hover:bg-red-50 transition-colors shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Confirmation Modal for Unassigning Dustbin */}
      <AlertDialog
        open={Boolean(confirmBin)}
        onOpenChange={(open) => {
          if (!open && !updating) setConfirmBin(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Dustbin from Moderator?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove{" "}
              <strong className="font-mono text-emerald-950">
                {confirmBin?.binId} ({confirmBin?.name})
              </strong>{" "}
              from <strong>{moderator.name}</strong>? It will become unassigned.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={updating}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={updating}
              onClick={(e) => {
                e.preventDefault();
                if (confirmBin) handleUnassignBin(confirmBin.binId);
              }}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {updating ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Removing...</span>
                </>
              ) : (
                "Confirm Remove"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
