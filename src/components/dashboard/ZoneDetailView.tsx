"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  Building2,
  MapPin,
  ShieldCheck,
  UserCheck,
  Loader2,
  AlertCircle,
  RefreshCw,
  UserPlus,
  X,
  Trash2,
  Plus,
  MoreHorizontal,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { DashboardZoneDetailPageSkeleton } from "@/components/dashboard/DashboardPageSkeletons";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import type { InstitutionPerson, InstitutionRow } from "@/components/dashboard/InstitutionsTable";

interface ZoneDustbinItem {
  id: string;
  binId: string;
  name: string;
  zone: string;
  fillLevel: number;
}

export default function ZoneDetailView({ zoneId }: { zoneId: string }) {
  const router = useRouter();
  const [zone, setZone] = useState<InstitutionRow | null>(null);
  const [approvedAdmins, setApprovedAdmins] = useState<InstitutionPerson[]>([]);
  const [availableModerators, setAvailableModerators] = useState<InstitutionPerson[]>([]);
  const [zoneDustbins, setZoneDustbins] = useState<ZoneDustbinItem[]>([]);
  const [availableDustbins, setAvailableDustbins] = useState<ZoneDustbinItem[]>([]);
  const [selectedModEmail, setSelectedModEmail] = useState("");
  const [selectedBinId, setSelectedBinId] = useState("");
  const [loading, setLoading] = useState(true);
  const [assigningAdmin, setAssigningAdmin] = useState(false);
  const [updatingMod, setUpdatingMod] = useState(false);
  const [updatingBin, setUpdatingBin] = useState(false);
  const [confirmMod, setConfirmMod] = useState<InstitutionPerson | null>(null);
  const [confirmBin, setConfirmBin] = useState<ZoneDustbinItem | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const reloadZone = useCallback(async () => {
    try {
      const res = await fetch(`/api/super-admin/institutions/${zoneId}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to load zone details.");
        return;
      }
      setZone(data.zone ?? null);
      setApprovedAdmins(data.approvedAdmins ?? []);
      setAvailableModerators(data.availableModerators ?? []);
      setZoneDustbins(data.zoneDustbins ?? []);
      setAvailableDustbins(data.availableDustbins ?? []);
      setErrorMsg(null);
    } catch {
      setErrorMsg("Network error while loading zone details.");
    } finally {
      setLoading(false);
    }
  }, [zoneId]);

  useEffect(() => {
    let active = true;
    fetch(`/api/super-admin/institutions/${zoneId}`, { cache: "no-store" })
      .then(async (res) => ({ ok: res.ok, data: await res.json() }))
      .then(({ ok, data }) => {
        if (!active) return;
        if (!ok) {
          setErrorMsg(data.error || "Failed to load zone details.");
          return;
        }
        setZone(data.zone ?? null);
        setApprovedAdmins(data.approvedAdmins ?? []);
        setAvailableModerators(data.availableModerators ?? []);
        setZoneDustbins(data.zoneDustbins ?? []);
        setAvailableDustbins(data.availableDustbins ?? []);
      })
      .catch(() => {
        if (active) setErrorMsg("Network error while loading zone details.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [zoneId]);

  const handleAssignAdmin = async (adminEmail: string) => {
    if (!zone) return;
    setAssigningAdmin(true);
    try {
      const res = await fetch("/api/super-admin/institutions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ institutionId: zone.id, adminEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to update zone admin.");
        return;
      }
      toast.success("Zone admin updated.");
      await reloadZone();
    } finally {
      setAssigningAdmin(false);
    }
  };

  const handleAddModerator = async () => {
    if (!zone || !selectedModEmail) return;
    setUpdatingMod(true);
    try {
      const res = await fetch(`/api/super-admin/institutions/${zone.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add_moderator",
          moderatorEmail: selectedModEmail,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to add moderator.");
        return;
      }
      toast.success("Moderator added to zone.");
      setSelectedModEmail("");
      await reloadZone();
    } finally {
      setUpdatingMod(false);
    }
  };

  const handleRemoveModerator = async (moderatorEmail: string) => {
    if (!zone) return;
    setUpdatingMod(true);
    try {
      const res = await fetch(`/api/super-admin/institutions/${zone.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "remove_moderator",
          moderatorEmail,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to remove moderator.");
        setConfirmMod(null);
        return;
      }
      toast.success("Moderator removed from zone.");
      setConfirmMod(null);
      await reloadZone();
    } finally {
      setUpdatingMod(false);
    }
  };

  const handleAssignDustbin = async () => {
    if (!zone || !selectedBinId) return;
    setUpdatingBin(true);
    try {
      const res = await fetch(`/api/super-admin/institutions/${zone.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "assign_dustbin",
          binId: selectedBinId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to assign dustbin.");
        return;
      }
      toast.success(`Dustbin ${selectedBinId} added to zone.`);
      setSelectedBinId("");
      await reloadZone();
    } finally {
      setUpdatingBin(false);
    }
  };

  const handleUnassignDustbin = async (binId: string) => {
    if (!zone) return;
    setUpdatingBin(true);
    try {
      const res = await fetch(`/api/super-admin/institutions/${zone.id}`, {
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
      toast.success(`Dustbin ${binId} removed from zone.`);
      setConfirmBin(null);
      await reloadZone();
    } finally {
      setUpdatingBin(false);
    }
  };

  if (loading) {
    return <DashboardZoneDetailPageSkeleton />;
  }

  if (errorMsg || !zone) {
    return (
      <div className="space-y-4">
        <Link
          href="/dashboard/institutions"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Zones</span>
        </Link>
        <div
          role="alert"
          className="flex items-center gap-2 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg || "Zone not found."}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <Link
            href="/dashboard/institutions"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800 mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Zones</span>
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
              <Building2 className="w-3 h-3" />
              <span>{zone.type}</span>
            </span>
          </div>
          <h1 className="text-2xl font-black text-emerald-950 mt-1.5">
            {zone.name}
          </h1>
          <p className="text-xs text-zinc-600 mt-1 flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>{zone.location.address}</span>
            <span className="font-mono text-zinc-400">
              ({zone.location.lat.toFixed(4)}, {zone.location.lng.toFixed(4)})
            </span>
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={reloadZone}
          className="h-10 self-start sm:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Assigned Admin Card */}
        <div className="bg-white rounded-3xl border border-emerald-100 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-black uppercase tracking-wider text-emerald-950 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Assigned Admin</span>
            </h2>
            {assigningAdmin && (
              <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
            )}
          </div>

          {zone.admin ? (
            <div className="rounded-2xl bg-emerald-50/50 border border-emerald-100 p-4 space-y-1.5">
              <p className="text-base font-bold text-emerald-950">
                {zone.admin.name}
              </p>
              <p className="text-xs font-mono text-zinc-600">{zone.admin.email}</p>
              <p className="text-xs text-emerald-800 flex items-center gap-1 pt-1">
                <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>{zone.admin.locationAddress || zone.location.address}</span>
              </p>
            </div>
          ) : (
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3">
              No admin assigned to this zone yet.
            </p>
          )}

          <div className="space-y-1.5 pt-1">
            <label
              htmlFor="zone-assign-admin"
              className="text-xs font-bold text-emerald-950/80"
            >
              Assign / Change Admin
            </label>
            <select
              id="zone-assign-admin"
              value={zone.admin?.email ?? ""}
              disabled={assigningAdmin}
              onChange={(e) => handleAssignAdmin(e.target.value)}
              className="w-full h-11 rounded-2xl border border-emerald-200 bg-[#f7faf8] px-3.5 text-xs font-medium text-emerald-950 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="">-- Unassigned --</option>
              {approvedAdmins.map((adm) => (
                <option key={adm.id} value={adm.email}>
                  {adm.name} ({adm.email})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Area Moderators Card */}
        <div className="bg-white rounded-3xl border border-emerald-100 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-black uppercase tracking-wider text-emerald-950 flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-emerald-600" />
              <span>Area Moderators ({zone.moderators.length})</span>
            </h2>
            {updatingMod && (
              <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
            )}
          </div>

          {/* Select & Add Moderator */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <select
              aria-label="Select moderator to add"
              value={selectedModEmail}
              disabled={updatingMod || availableModerators.length === 0}
              onChange={(e) => setSelectedModEmail(e.target.value)}
              className="w-full sm:flex-1 h-10 rounded-xl border border-emerald-200 bg-[#f7faf8] px-3 text-xs font-medium text-emerald-950 focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:opacity-60"
            >
              <option value="">
                {availableModerators.length === 0
                  ? "-- No available moderators --"
                  : "-- Select moderator to add --"}
              </option>
              {availableModerators.map((mod) => (
                <option key={mod.id} value={mod.email}>
                  {mod.name} ({mod.email})
                </option>
              ))}
            </select>
            <Button
              type="button"
              size="sm"
              disabled={!selectedModEmail || updatingMod}
              onClick={handleAddModerator}
              className="h-10 shrink-0"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Add</span>
            </Button>
          </div>

          {zone.moderators.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-emerald-200 bg-[#f7faf8] p-6 text-center text-xs text-zinc-500">
              No moderators are currently assigned to this zone.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {zone.moderators.map((mod) => (
                <div
                  key={mod.id}
                  className="rounded-2xl border border-emerald-100 bg-[#f7faf8] px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-emerald-950 truncate">
                      {mod.name}
                    </p>
                    <p className="text-xs font-mono text-zinc-500 truncate">
                      {mod.email}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] font-medium text-emerald-800 bg-white px-2.5 py-1 rounded-xl border border-emerald-100">
                      {mod.locationAddress}
                    </span>
                    <button
                      type="button"
                      disabled={updatingMod}
                      onClick={() => setConfirmMod(mod)}
                      aria-label={`Remove ${mod.name}`}
                      className="p-1.5 rounded-lg text-zinc-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Zone Dustbins Table Card */}
      <div className="bg-white rounded-3xl border border-emerald-100 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-emerald-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-sm font-black uppercase tracking-wider text-emerald-950 flex items-center gap-2">
            <Trash2 className="w-4 h-4 text-emerald-600" />
            <span>Zone Dustbins ({zoneDustbins.length})</span>
          </h2>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
            <select
              aria-label="Select dustbin to add to zone"
              value={selectedBinId}
              disabled={updatingBin || availableDustbins.length === 0}
              onChange={(e) => setSelectedBinId(e.target.value)}
              className="w-full sm:w-64 h-10 rounded-xl border border-emerald-200 bg-[#f7faf8] px-3 text-xs font-medium text-emerald-950 focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:opacity-60"
            >
              <option value="">
                {availableDustbins.length === 0
                  ? "-- No available dustbins --"
                  : "-- Select dustbin to add --"}
              </option>
              {availableDustbins.map((b) => (
                <option key={b.id} value={b.binId}>
                  {b.binId} — {b.name} ({b.zone})
                </option>
              ))}
            </select>
            <Button
              type="button"
              size="sm"
              disabled={!selectedBinId || updatingBin}
              onClick={handleAssignDustbin}
              className="h-10 shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Bin</span>
            </Button>
          </div>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Dustbin</TableHead>
              <TableHead>Zone</TableHead>
              <TableHead>Fill Level</TableHead>
              <TableHead className="text-right">
                <span className="sr-only">Action</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {zoneDustbins.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="h-28 text-center text-xs text-zinc-500">
                  No dustbins are currently assigned to this zone. Select a dustbin above to link it here.
                </TableCell>
              </TableRow>
            ) : (
              zoneDustbins.map((b) => {
                const isCrit = b.fillLevel >= 80;
                const isAttn = b.fillLevel >= 50 && b.fillLevel < 80;
                const barColor = isCrit
                  ? "bg-red-600"
                  : isAttn
                  ? "bg-amber-500"
                  : "bg-emerald-600";

                return (
                  <TableRow
                    key={b.id}
                    onClick={() =>
                      router.push(
                        `/dashboard/bins/${encodeURIComponent(b.binId)}`
                      )
                    }
                    className="cursor-pointer"
                  >
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-bold text-emerald-950">{b.name}</span>
                        <span className="text-[11px] font-mono text-emerald-700 mt-0.5">
                          {b.binId}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs font-medium text-zinc-600">
                      {b.zone}
                    </TableCell>
                    <TableCell>
                      <div className="w-32 space-y-1">
                        <span className="text-xs font-mono font-bold text-emerald-950">
                          {b.fillLevel}%
                        </span>
                        <div className="w-full h-1.5 rounded-full bg-zinc-200 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${barColor}`}
                            style={{ width: `${Math.min(100, Math.max(0, b.fillLevel))}%` }}
                          />
                        </div>
                      </div>
                    </TableCell>
                    <TableCell
                      className="text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            disabled={updatingBin}
                            aria-label={`Actions for ${b.binId}`}
                          >
                            <MoreHorizontal className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onSelect={() => setConfirmBin(b)}
                            className="text-red-600 focus:text-red-700 focus:bg-red-50"
                          >
                            <Trash2 className="w-4 h-4" />
                            <span>Delete from Zone</span>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Confirmation Modal for Removing Dustbin from Zone */}
      <AlertDialog
        open={Boolean(confirmBin)}
        onOpenChange={(open) => {
          if (!open && !updatingBin) setConfirmBin(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Dustbin from Zone?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove{" "}
              <strong className="font-mono text-emerald-950">
                {confirmBin?.binId} ({confirmBin?.name})
              </strong>{" "}
              from <strong>{zone.name}</strong>?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={updatingBin}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={updatingBin}
              onClick={(e) => {
                e.preventDefault();
                if (confirmBin) handleUnassignDustbin(confirmBin.binId);
              }}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {updatingBin ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Deleting...</span>
                </>
              ) : (
                "Confirm Delete"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Confirmation Modal for Removing Moderator from Zone */}
      <AlertDialog
        open={Boolean(confirmMod)}
        onOpenChange={(open) => {
          if (!open && !updatingMod) setConfirmMod(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Moderator from Zone?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove{" "}
              <strong className="text-emerald-950">{confirmMod?.name}</strong> (
              <span className="font-mono">{confirmMod?.email}</span>) from{" "}
              <strong>{zone.name}</strong>?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={updatingMod}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={updatingMod}
              onClick={(e) => {
                e.preventDefault();
                if (confirmMod) handleRemoveModerator(confirmMod.email);
              }}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {updatingMod ? (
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
