"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
  useReactTable,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  flexRender,
  type ColumnDef,
} from "@tanstack/react-table";
import {
  Trash2,
  Search,
  RefreshCw,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Loader2,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DashboardTableRowsSkeleton } from "@/components/dashboard/DashboardPageSkeletons";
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

export interface DashboardBinRow {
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
  lastReportedAt: string | null;
}

export default function SmartBinsTable({
  role,
}: {
  role: "super_admin" | "admin" | "moderator";
}) {
  const router = useRouter();
  const [bins, setBins] = useState<DashboardBinRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [globalFilter, setGlobalFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "critical" | "attention" | "normal">("all");
  const [confirmBin, setConfirmBin] = useState<DashboardBinRow | null>(null);
  const [updating, setUpdating] = useState(false);

  const reloadBins = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/dashboard/bins", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to load smart bins.");
        return;
      }
      setBins(data.bins ?? []);
    } catch {
      setErrorMsg("Network error while loading smart bins.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/dashboard/bins", { cache: "no-store" })
      .then(async (res) => ({ ok: res.ok, data: await res.json() }))
      .then(({ ok, data }) => {
        if (!active) return;
        if (!ok) {
          setErrorMsg(data.error || "Failed to load smart bins.");
          return;
        }
        setBins(data.bins ?? []);
      })
      .catch(() => {
        if (active) setErrorMsg("Network error while loading smart bins.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleMarkEmptied = async (binId: string) => {
    setUpdating(true);
    setErrorMsg(null);
    setFeedbackMsg(null);
    try {
      const res = await fetch("/api/dashboard/bins", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "mark_emptied", binId }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "Failed to update bin.";
        setErrorMsg(msg);
        toast.error(msg);
        setConfirmBin(null);
        return;
      }
      const msg = `Dustbin ${binId} marked as emptied (0%).`;
      setFeedbackMsg(msg);
      toast.success(msg);
      setConfirmBin(null);
      await reloadBins();
    } catch {
      setErrorMsg("Network error while updating dustbin.");
      toast.error("Network error while updating dustbin.");
    } finally {
      setUpdating(false);
    }
  };

  const filteredByStatus = useMemo(() => {
    if (statusFilter === "all") return bins;
    return bins.filter((b) => {
      if (statusFilter === "critical") return b.fillLevel >= 80;
      if (statusFilter === "attention") return b.fillLevel >= 50 && b.fillLevel < 80;
      return b.fillLevel < 50;
    });
  }, [bins, statusFilter]);

  const counts = useMemo(() => {
    let critical = 0;
    let attention = 0;
    let normal = 0;
    bins.forEach((b) => {
      if (b.fillLevel >= 80) critical++;
      else if (b.fillLevel >= 50) attention++;
      else normal++;
    });
    return { total: bins.length, critical, attention, normal };
  }, [bins]);

  const columns = useMemo<ColumnDef<DashboardBinRow>[]>(
    () => [
      {
        accessorKey: "name",
        header: "Dustbin",
        cell: ({ row }) => (
          <div className="flex flex-col">
            <span className="font-bold text-emerald-950">{row.original.name}</span>
            <span className="text-[11px] font-mono text-emerald-700 mt-0.5">
              {row.original.binId}
            </span>
          </div>
        ),
      },
      {
        accessorKey: "zone",
        header: "Zone / Coordinates",
        cell: ({ row }) => (
          <div className="flex items-start gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-emerald-950">
                {row.original.zone}
              </p>
              <p className="text-[11px] font-mono text-zinc-500 mt-0.5">
                {row.original.latitude.toFixed(4)}, {row.original.longitude.toFixed(4)}
              </p>
            </div>
          </div>
        ),
      },
      {
        accessorKey: "fillLevel",
        header: "Fill Level",
        cell: ({ row }) => {
          const fill = row.original.fillLevel;
          const isCrit = fill >= 80;
          const isAttn = fill >= 50 && fill < 80;
          const barColor = isCrit
            ? "bg-red-600"
            : isAttn
            ? "bg-amber-500"
            : "bg-emerald-600";

          return (
            <div className="w-36 space-y-1">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="font-bold text-emerald-950">{fill}%</span>
                <span className="text-[11px] text-zinc-500">
                  {row.original.currentDistanceCm} cm
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-zinc-200 overflow-hidden">
                <div
                  className={`h-full rounded-full ${barColor}`}
                  style={{ width: `${Math.min(100, Math.max(0, fill))}%` }}
                />
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => {
          const fill = row.original.fillLevel;
          const isCrit = fill >= 80;
          const isAttn = fill >= 50 && fill < 80;
          return (
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-[11px] font-bold ring-1 ring-inset whitespace-nowrap ${
                isCrit
                  ? "bg-red-50 text-red-700 ring-red-600/20"
                  : isAttn
                  ? "bg-amber-50 text-amber-800 ring-amber-600/20"
                  : "bg-emerald-50 text-emerald-700 ring-emerald-600/20"
              }`}
            >
              {isCrit ? (
                <AlertCircle className="w-3 h-3 text-red-600 shrink-0" />
              ) : isAttn ? (
                <AlertTriangle className="w-3 h-3 text-amber-600 shrink-0" />
              ) : (
                <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
              )}
              <span>{isCrit ? "Critical" : isAttn ? "Attention" : "Normal"}</span>
            </span>
          );
        },
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => (
          <div
            className="flex justify-end"
            onClick={(e) => e.stopPropagation()}
          >
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={row.original.fillLevel === 0}
              onClick={() => setConfirmBin(row.original)}
              className="h-8 text-xs"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Mark Emptied</span>
            </Button>
          </div>
        ),
      },
    ],
    []
  );

  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: filteredByStatus,
    columns,
    getRowId: (row) => row.id,
    state: { globalFilter },
    onGlobalFilterChange: setGlobalFilter,
    globalFilterFn: (row, _col, filterValue) => {
      const q = String(filterValue).toLowerCase().trim();
      if (!q) return true;
      const r = row.original;
      return (
        r.name.toLowerCase().includes(q) ||
        r.binId.toLowerCase().includes(q) ||
        r.zone.toLowerCase().includes(q)
      );
    },
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: { pageSize: 10 },
    },
  });

  const filteredCount = table.getFilteredRowModel().rows.length;
  const pageIndex = table.getState().pagination.pageIndex;
  const pageCount = Math.max(1, table.getPageCount());

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <span className="text-xs font-mono font-bold uppercase px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800">
            {role === "moderator" ? "My Assigned Dustbins" : "All Smart Dustbins"}
          </span>
          <h1 className="text-2xl font-black text-emerald-950 mt-1.5">
            Smart Bins
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            {role === "moderator"
              ? "Monitor fill levels and mark your assigned dustbins as emptied after collection."
              : "Monitor smart waste bin fill levels across zones."}
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={reloadBins}
          disabled={loading}
          className="h-10 self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>Refresh</span>
        </Button>
      </div>

      {/* Summary Pills */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { key: "all", label: "Total Bins", value: counts.total, color: "text-emerald-950" },
          { key: "critical", label: "Critical (≥80%)", value: counts.critical, color: "text-red-600" },
          { key: "attention", label: "Attention (50–79%)", value: counts.attention, color: "text-amber-600" },
          { key: "normal", label: "Normal (<50%)", value: counts.normal, color: "text-emerald-600" },
        ].map((card) => (
          <button
            key={card.key}
            type="button"
            onClick={() => {
              setStatusFilter(card.key as typeof statusFilter);
              table.setPageIndex(0);
            }}
            className={`text-left rounded-2xl border p-4 transition-all cursor-pointer ${
              statusFilter === card.key
                ? "bg-emerald-50/70 border-emerald-400 shadow-xs"
                : "bg-white border-emerald-100 hover:bg-emerald-50/30"
            }`}
          >
            <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
              {card.label}
            </p>
            <p className={`text-2xl font-black mt-1 ${card.color}`}>
              {card.value}
            </p>
          </button>
        ))}
      </div>

      {/* Table Card */}
      <div className="bg-white rounded-3xl border border-emerald-100 shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-emerald-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
            <Trash2 className="w-4 h-4 text-emerald-600" />
            <span>{filteredCount} Dustbin(s)</span>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-emerald-700/60 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              type="search"
              value={globalFilter}
              onChange={(e) => {
                setGlobalFilter(e.target.value);
                table.setPageIndex(0);
              }}
              placeholder="Search bin ID, name, or zone..."
              aria-label="Search smart bins"
              className="pl-10 h-10 rounded-xl"
            />
          </div>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mx-5 mt-4 flex items-center gap-2 p-3 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {feedbackMsg && (
          <div
            role="status"
            className="mx-5 mt-4 flex items-center gap-2 p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{feedbackMsg}</span>
          </div>
        )}

        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id}>
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {loading ? (
              <DashboardTableRowsSkeleton
                columnCount={columns.length}
                label="Loading smart bins"
              />
            ) : table.getRowModel().rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-36 text-center text-xs text-zinc-500">
                  {role === "moderator"
                    ? "No dustbins are currently assigned to your account."
                    : "No smart bins found."}
                </TableCell>
              </TableRow>
            ) : (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  onClick={() =>
                    router.push(
                      `/dashboard/bins/${encodeURIComponent(row.original.binId)}`
                    )
                  }
                  className="cursor-pointer"
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        <div className="px-5 py-3.5 border-t border-emerald-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-zinc-600">
          <div>
            Showing{" "}
            <span className="font-bold text-emerald-950">
              {table.getRowModel().rows.length}
            </span>{" "}
            of{" "}
            <span className="font-bold text-emerald-950">{filteredCount}</span>{" "}
            dustbin(s) • 10 per page
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </Button>
            <span className="font-mono font-bold text-emerald-950 px-2">
              Page {pageIndex + 1} / {pageCount}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      <AlertDialog
        open={Boolean(confirmBin)}
        onOpenChange={(open) => {
          if (!open && !updating) setConfirmBin(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Mark Dustbin as Emptied?</AlertDialogTitle>
            <AlertDialogDescription>
              Confirm that{" "}
              <strong className="font-mono text-emerald-950">
                {confirmBin?.binId} ({confirmBin?.name})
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
                if (confirmBin) handleMarkEmptied(confirmBin.binId);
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
