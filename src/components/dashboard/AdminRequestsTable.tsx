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
  type RowSelectionState,
} from "@tanstack/react-table";
import {
  Search,
  MoreHorizontal,
  CheckCircle2,
  Trash2,
  MapPin,
  Loader2,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Users,
  Clock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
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

export interface AdminRequestRow {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  requestedRole: string;
  status: string;
  location: {
    lat: number;
    lng: number;
    address: string;
  };
  createdAt: string | null;
  updatedAt: string | null;
}

const MAX_BULK_SELECT = 50;

function formatRelativeAge(isoDate: string): string {
  const diffMs = Math.max(0, Date.now() - new Date(isoDate).getTime());
  const totalMins = Math.floor(diffMs / 60000);
  if (totalMins < 1) return "just now";
  if (totalMins < 60) return `${totalMins} min${totalMins === 1 ? "" : "s"} ago`;

  const totalHours = Math.floor(totalMins / 60);
  const remMins = totalMins % 60;
  if (totalHours < 24) {
    const hrPart = `${totalHours} hr${totalHours === 1 ? "" : "s"}`;
    return remMins > 0
      ? `${hrPart} ${remMins} min${remMins === 1 ? "" : "s"} ago`
      : `${hrPart} ago`;
  }

  const days = Math.floor(totalHours / 24);
  const remHours = totalHours % 24;
  const dayPart = `${days} day${days === 1 ? "" : "s"}`;
  return remHours > 0
    ? `${dayPart} ${remHours} hr${remHours === 1 ? "" : "s"} ago`
    : `${dayPart} ago`;
}

interface ConfirmState {
  open: boolean;
  action: "approve" | "delete";
  targets: AdminRequestRow[];
}

export interface AdminRequestsTableProps {
  apiEndpoint?: string;
  roleLabel?: "Admin" | "Moderator";
  badgeText?: string;
  badgeClassName?: string;
  title?: string;
  description?: string;
  rowClickBasePath?: string;
}

export default function AdminRequestsTable({
  apiEndpoint = "/api/super-admin/admin-requests",
  roleLabel = "Admin",
  badgeText = "Super Admin Only",
  badgeClassName = "bg-purple-100 text-purple-800",
  title = "Admin Registration Requests",
  description = "Approve or delete pending admin account applications.",
  rowClickBasePath,
}: AdminRequestsTableProps = {}) {
  const roleLower = roleLabel.toLowerCase();
  const router = useRouter();
  const [requests, setRequests] = useState<AdminRequestRow[]>([]);
  const [zoneName, setZoneName] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [globalFilter, setGlobalFilter] = useState("");
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [processing, setProcessing] = useState(false);
  const [confirmState, setConfirmState] = useState<ConfirmState>({
    open: false,
    action: "approve",
    targets: [],
  });

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(apiEndpoint, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || `Failed to load ${roleLower} requests.`);
        return;
      }
      setRequests(data.requests ?? []);
      setZoneName(data.zoneName ?? null);
      setRowSelection({});
    } catch {
      setErrorMsg(`Network error while loading ${roleLower} requests.`);
    } finally {
      setLoading(false);
    }
  }, [apiEndpoint, roleLower]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const handleConfirmAction = async () => {
    if (confirmState.targets.length === 0) return;
    setProcessing(true);
    setErrorMsg(null);
    setFeedbackMsg(null);

    try {
      const res = await fetch(apiEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: confirmState.action,
          ids: confirmState.targets.map((t) => t.id),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "Action failed.";
        setErrorMsg(msg);
        toast.error(msg);
        setConfirmState({ open: false, action: "approve", targets: [] });
        return;
      }

      const successText =
        confirmState.action === "approve"
          ? `Approved ${data.processedCount} ${roleLower} request(s).`
          : `Deleted ${data.processedCount} ${roleLower} request(s).`;
      setFeedbackMsg(successText);
      toast.success(successText);
      setConfirmState({ open: false, action: "approve", targets: [] });
      await fetchRequests();
      router.refresh();
    } catch {
      setErrorMsg("Network error while processing request.");
      toast.error("Network error while processing request.");
    } finally {
      setProcessing(false);
    }
  };

  const openConfirm = useCallback(
    (action: "approve" | "delete", targets: AdminRequestRow[]) => {
      setConfirmState({
        open: true,
        action,
        targets: targets.slice(0, MAX_BULK_SELECT),
      });
    },
    []
  );

  const selectedRowsData = useMemo(() => {
    return requests.filter((r) => rowSelection[r.id]);
  }, [requests, rowSelection]);

  const selectedCount = selectedRowsData.length;

  const columns = useMemo<ColumnDef<AdminRequestRow>[]>(
    () => [
      {
        id: "select",
        header: ({ table }) => {
          const allFilteredRows = table.getFilteredRowModel().rows;
          const allSelected =
            allFilteredRows.length > 0 &&
            allFilteredRows
              .slice(0, MAX_BULK_SELECT)
              .every((r) => Boolean(rowSelection[r.original.id]));
          const someSelected = selectedCount > 0 && !allSelected;

          return (
            <Checkbox
              aria-label="Select up to 50 admin requests"
              checked={allSelected ? true : someSelected ? "indeterminate" : false}
              onCheckedChange={(checked) => {
                if (!checked) {
                  setRowSelection({});
                  return;
                }
                const next: RowSelectionState = {};
                allFilteredRows.slice(0, MAX_BULK_SELECT).forEach((row) => {
                  next[row.original.id] = true;
                });
                setRowSelection(next);
              }}
            />
          );
        },
        cell: ({ row }) => {
          const isSelected = Boolean(rowSelection[row.original.id]);
          const limitReached = !isSelected && selectedCount >= MAX_BULK_SELECT;
          return (
            <div onClick={(e) => e.stopPropagation()}>
              <Checkbox
                aria-label={`Select ${row.original.userName}`}
                checked={isSelected}
                disabled={limitReached}
                onCheckedChange={(checked) => {
                  setRowSelection((prev) => {
                    const next = { ...prev };
                    if (checked) {
                      if (Object.keys(next).filter((k) => next[k]).length >= MAX_BULK_SELECT) {
                        return prev;
                      }
                      next[row.original.id] = true;
                    } else {
                      delete next[row.original.id];
                    }
                    return next;
                  });
                }}
              />
            </div>
          );
        },
      },
      {
        accessorKey: "userName",
        header: "Name",
        cell: ({ row }) => (
          <div className="flex flex-col">
            <span className="font-bold text-emerald-950">
              {row.original.userName}
            </span>
            <span className="font-mono text-xs text-zinc-500 mt-0.5">
              {row.original.userEmail}
            </span>
          </div>
        ),
      },
      {
        id: "location",
        accessorFn: (row) => row.location.address,
        header: "Location",
        cell: ({ row }) => (
          <div className="flex items-start gap-1.5 max-w-[240px]">
            <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p
                title={row.original.location.address}
                className="text-xs font-medium text-emerald-950 truncate"
              >
                {row.original.location.address}
              </p>
              <p className="text-[11px] font-mono text-zinc-500 mt-0.5 whitespace-nowrap">
                {row.original.location.lat.toFixed(4)}, {row.original.location.lng.toFixed(4)}
              </p>
            </div>
          </div>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => {
          const isApproved = row.original.status === "approved";
          return (
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-[11px] font-bold tracking-wide ring-1 ring-inset whitespace-nowrap ${
                isApproved
                  ? "bg-emerald-50/90 text-emerald-700 ring-emerald-600/20"
                  : "bg-amber-50/90 text-amber-800 ring-amber-600/20"
              }`}
            >
              {isApproved ? (
                <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
              ) : (
                <Clock className="w-3 h-3 text-amber-600 shrink-0" />
              )}
              <span>{isApproved ? "Approved" : "Pending"}</span>
            </span>
          );
        },
      },
      {
        id: "time",
        accessorFn: (row) => row.updatedAt || row.createdAt || "",
        header: "Last Updated",
        cell: ({ row }) => {
          const isApproved = row.original.status === "approved";
          const rawTime = row.original.updatedAt || row.original.createdAt;
          if (!rawTime) {
            return <span className="text-xs text-zinc-400">—</span>;
          }
          const relativeAge = formatRelativeAge(rawTime);
          const exactTime = new Date(rawTime).toLocaleString("en-US", {
            month: "short",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit",
          });
          const timePrefix =
            isApproved ||
            (row.original.updatedAt &&
              row.original.createdAt &&
              row.original.updatedAt !== row.original.createdAt)
              ? "Updated"
              : "Submitted";

          return (
            <span
              title={exactTime}
              className="text-xs font-medium text-zinc-600 whitespace-nowrap"
            >
              {timePrefix} {relativeAge}
            </span>
          );
        },
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => {
          const item = row.original;
          const isApproved = item.status === "approved";
          return (
            <div
              className="flex justify-end"
              onClick={(e) => e.stopPropagation()}
            >
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Actions for ${item.userName}`}
                  >
                    <MoreHorizontal className="w-4 h-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    disabled={isApproved}
                    onSelect={() => openConfirm("approve", [item])}
                    className="text-emerald-700 focus:text-emerald-800 focus:bg-emerald-50"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{isApproved ? "Already Approved" : `Approve ${roleLabel}`}</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onSelect={() => openConfirm("delete", [item])}
                    className="text-red-600 focus:text-red-700 focus:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Delete Request</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        },
      },
    ],
    [openConfirm, roleLabel, rowSelection, selectedCount]
  );

  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: requests,
    columns,
    getRowId: (row) => row.id,
    state: {
      globalFilter,
      rowSelection,
    },
    onGlobalFilterChange: setGlobalFilter,
    onRowSelectionChange: setRowSelection,
    globalFilterFn: (row, _columnId, filterValue) => {
      const q = String(filterValue).toLowerCase().trim();
      if (!q) return true;
      const r = row.original;
      return (
        r.userName.toLowerCase().includes(q) ||
        r.userEmail.toLowerCase().includes(q) ||
        r.location.address.toLowerCase().includes(q) ||
        r.status.toLowerCase().includes(q)
      );
    },
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: {
        pageSize: 10,
      },
    },
  });

  const filteredCount = table.getFilteredRowModel().rows.length;
  const pageIndex = table.getState().pagination.pageIndex;
  const pageCount = Math.max(1, table.getPageCount());

  return (
    <div className="space-y-6">
      {/* Top Page Header with Refresh on the right */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`text-xs font-mono font-bold uppercase px-2.5 py-1 rounded-full ${badgeClassName}`}>
              {badgeText}
            </span>
            {zoneName && (
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                Zone: {zoneName}
              </span>
            )}
          </div>
          <h1 className="text-2xl font-black text-emerald-950 mt-1.5">
            {title}
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            {description}
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={fetchRequests}
          disabled={loading}
          className="h-10 self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>Refresh</span>
        </Button>
      </div>

      <div className="bg-white rounded-3xl border border-emerald-100 shadow-sm overflow-hidden">
      {/* Table Toolbar: Count Summary & Searchbar */}
      <div className="p-4 sm:p-5 border-b border-emerald-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
          <Users className="w-4 h-4 text-emerald-600" />
          <span>{filteredCount} Request(s)</span>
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
            placeholder="Search name, email, or location..."
            aria-label="Search admin requests"
            className="pl-10 h-10 rounded-xl"
          />
        </div>
      </div>

      {/* Alerts */}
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

      {/* TanStack Table */}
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
              label={`Loading ${roleLower} requests`}
            />
          ) : table.getRowModel().rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={columns.length} className="h-36 text-center text-xs text-zinc-500">
                No admin requests found.
              </TableCell>
            </TableRow>
          ) : (
            table.getRowModel().rows.map((row) => (
              <TableRow
                key={row.id}
                data-state={rowSelection[row.original.id] ? "selected" : undefined}
                onClick={
                  rowClickBasePath
                    ? () => router.push(`${rowClickBasePath}/${row.original.id}`)
                    : undefined
                }
                className={rowClickBasePath ? "cursor-pointer" : undefined}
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

      {/* Pagination Footer (10 per page) */}
      <div className="px-5 py-3.5 border-t border-emerald-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-zinc-600">
        <div>
          Showing{" "}
          <span className="font-bold text-emerald-950">
            {table.getRowModel().rows.length}
          </span>{" "}
          of{" "}
          <span className="font-bold text-emerald-950">{filteredCount}</span>{" "}
          request(s) • 10 per page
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

      {/* Floating Bottom Bulk Action Bar (Max 50 at once) */}
      {selectedCount > 0 && (
        <div
          role="region"
          aria-label="Bulk selection actions"
          className="fixed bottom-5 left-1/2 lg:left-[calc(50%+8rem)] -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-2xl rounded-2xl bg-white/95 backdrop-blur-md border border-emerald-200 shadow-2xl shadow-emerald-950/15 px-4 py-3 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-950">
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white font-mono">
              {selectedCount} / {MAX_BULK_SELECT}
            </span>
            <span>user(s) selected for bulk action</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={() => openConfirm("approve", selectedRowsData)}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Approve Selected ({selectedCount})</span>
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => openConfirm("delete", selectedRowsData)}
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete Selected ({selectedCount})</span>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setRowSelection({})}
            >
              Clear
            </Button>
          </div>
        </div>
      )}

      {/* Confirmation Modal (Radix AlertDialog) */}
      <AlertDialog
        open={confirmState.open}
        onOpenChange={(open) =>
          !processing && setConfirmState((prev) => ({ ...prev, open }))
        }
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirmState.action === "approve"
                ? `Approve ${confirmState.targets.length} ${roleLabel} Request(s)?`
                : `Delete ${confirmState.targets.length} ${roleLabel} Request(s)?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmState.action === "approve" ? (
                <>
                  The selected user(s) will be promoted to <strong>{roleLabel}</strong> and granted dashboard access:
                </>
              ) : (
                <>
                  This will permanently remove the selected registration request(s) and unapproved account record(s):
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="max-h-36 overflow-y-auto rounded-2xl bg-emerald-50/50 border border-emerald-100 p-3 space-y-1.5">
            {confirmState.targets.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between gap-2 text-xs"
              >
                <span className="font-bold text-emerald-950 truncate">
                  {t.userName}
                </span>
                <span className="font-mono text-[11px] text-zinc-500 truncate">
                  {t.userEmail}
                </span>
              </div>
            ))}
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={processing}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={processing}
              onClick={(e) => {
                e.preventDefault();
                handleConfirmAction();
              }}
              className={
                confirmState.action === "delete"
                  ? "bg-red-600 hover:bg-red-700 text-white"
                  : undefined
              }
            >
              {processing ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Processing...</span>
                </>
              ) : confirmState.action === "approve" ? (
                "Confirm Approve"
              ) : (
                "Confirm Delete"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      </div>
    </div>
  );
}
