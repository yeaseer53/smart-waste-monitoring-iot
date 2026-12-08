"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useReactTable,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  flexRender,
  type ColumnDef,
} from "@tanstack/react-table";
import {
  Building2,
  MapPin,
  Search,
  RefreshCw,
  Plus,
  Users,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  ArrowUpRight,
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

export interface InstitutionPerson {
  id: string;
  name: string;
  email: string;
  locationAddress: string;
}

export interface InstitutionRow {
  id: string;
  name: string;
  type: string;
  location: {
    lat: number;
    lng: number;
    address: string;
  };
  admin: InstitutionPerson | null;
  moderators: InstitutionPerson[];
  createdAt: string | null;
}

export default function InstitutionsTable() {
  const router = useRouter();
  const [institutions, setInstitutions] = useState<InstitutionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [globalFilter, setGlobalFilter] = useState("");

  const fetchInstitutions = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/super-admin/institutions", {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to load zones.");
        return;
      }
      setInstitutions(data.institutions ?? []);
    } catch {
      setErrorMsg("Network error while loading zones.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInstitutions();
  }, [fetchInstitutions]);

  const columns = useMemo<ColumnDef<InstitutionRow>[]>(
    () => [
      {
        accessorKey: "name",
        header: "Zone / Institution",
        cell: ({ row }) => (
          <div className="flex flex-col">
            <span className="font-bold text-emerald-950">
              {row.original.name}
            </span>
            <span className="text-[11px] font-medium text-emerald-700/80 mt-0.5">
              {row.original.type}
            </span>
          </div>
        ),
      },
      {
        id: "location",
        accessorFn: (row) => row.location.address,
        header: "Location",
        cell: ({ row }) => (
          <div className="flex items-start gap-1.5 max-w-[230px]">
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
        id: "admin",
        accessorFn: (row) => row.admin?.name || "Unassigned",
        header: "Assigned Admin",
        cell: ({ row }) =>
          row.original.admin ? (
            <div className="flex flex-col">
              <span className="text-xs font-bold text-emerald-950">
                {row.original.admin.name}
              </span>
              <span className="text-[11px] font-mono text-zinc-500 mt-0.5">
                {row.original.admin.email}
              </span>
            </div>
          ) : (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg text-[11px] font-bold bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-600/20">
              Unassigned
            </span>
          ),
      },
      {
        id: "moderators",
        header: "Moderators",
        cell: ({ row }) => (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-[11px] font-bold bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
            <Users className="w-3 h-3" />
            <span>{row.original.moderators.length}</span>
          </span>
        ),
      },
      {
        id: "open",
        header: () => <span className="sr-only">Open</span>,
        cell: () => (
          <div className="flex justify-end text-emerald-700">
            <ArrowUpRight className="w-4 h-4" />
          </div>
        ),
      },
    ],
    []
  );

  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: institutions,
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
        r.type.toLowerCase().includes(q) ||
        r.location.address.toLowerCase().includes(q) ||
        (r.admin?.name.toLowerCase().includes(q) ?? false) ||
        (r.admin?.email.toLowerCase().includes(q) ?? false)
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
      {/* Top Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <span className="text-xs font-mono font-bold uppercase px-2.5 py-1 rounded-full bg-purple-100 text-purple-800">
            Super Admin Only
          </span>
          <h1 className="text-2xl font-black text-emerald-950 mt-1.5">
            Zones & Institutions
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            Click any zone row to open its details page with Admin and Moderators info.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={fetchInstitutions}
            disabled={loading}
            className="h-10"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </Button>
          <Button asChild size="sm" className="h-10">
            <Link href="/dashboard/institutions/create">
              <Plus className="w-4 h-4" />
              <span>Create Zone</span>
            </Link>
          </Button>
        </div>
      </div>

      {/* Table Card */}
      <div className="bg-white rounded-3xl border border-emerald-100 shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-emerald-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
            <Building2 className="w-4 h-4 text-emerald-600" />
            <span>{filteredCount} Zone(s)</span>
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
              placeholder="Search zone, city, or admin..."
              aria-label="Search zones"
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
                label="Loading zones"
              />
            ) : table.getRowModel().rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-36 text-center text-xs text-zinc-500">
                  No zones found. Click &ldquo;Create Zone&rdquo; to add one.
                </TableCell>
              </TableRow>
            ) : (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  onClick={() =>
                    router.push(`/dashboard/institutions/${row.original.id}`)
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
            zone(s) • 10 per page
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
    </div>
  );
}
