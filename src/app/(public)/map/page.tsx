"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  MapPin,
  Search,
  RefreshCw,
  AlertCircle,
  Trash2,
  QrCode,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import type { LeafletBinItem } from "@/components/DhakaLeafletMap";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  PublicMapCanvasSkeleton,
  PublicMapResultsSkeleton,
} from "@/components/PublicPageSkeletons";

const DhakaLeafletMap = dynamic(() => import("@/components/DhakaLeafletMap"), {
  ssr: false,
  loading: () => <PublicMapCanvasSkeleton className="h-[500px]" />,
});

interface ApiBin {
  _id?: string;
  binId: string;
  name: string;
  zone: string;
  latitude: number;
  longitude: number;
  currentDistanceCm?: number;
  fillLevel: number;
  status?: string;
  updatedAt?: string;
}

export default function PublicMapPage() {
  const [bins, setBins] = useState<ApiBin[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "CRITICAL" | "ATTENTION" | "NORMAL">("ALL");
  const [selectedId, setSelectedId] = useState("");
  const [hasUserSelected, setHasUserSelected] = useState(false);
  const [fitTrigger, setFitTrigger] = useState(0);

  const loadBins = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/bins", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.error || "Failed to load dustbins from database.");
        return;
      }
      setBins(data.bins ?? []);
    } catch {
      setErrorMsg("Network error while loading live map.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/bins", { cache: "no-store" })
      .then(async (res) => ({ ok: res.ok, data: await res.json() }))
      .then(({ ok, data }) => {
        if (!active) return;
        if (!ok || !data.success) {
          setErrorMsg(data.error || "Failed to load dustbins from database.");
          return;
        }
        setBins(data.bins ?? []);
      })
      .catch(() => {
        if (active) setErrorMsg("Network error while loading live map.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredBins = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bins.filter((b) => {
      const matchesSearch =
        !q ||
        b.name.toLowerCase().includes(q) ||
        b.binId.toLowerCase().includes(q) ||
        b.zone.toLowerCase().includes(q);
      let matchesStatus = true;
      if (statusFilter === "CRITICAL") matchesStatus = b.fillLevel >= 80;
      else if (statusFilter === "ATTENTION")
        matchesStatus = b.fillLevel >= 50 && b.fillLevel < 80;
      else if (statusFilter === "NORMAL") matchesStatus = b.fillLevel < 50;
      return matchesSearch && matchesStatus;
    });
  }, [bins, searchQuery, statusFilter]);

  const mapBins = useMemo<LeafletBinItem[]>(
    () =>
      filteredBins.map((b) => ({
        id: b.binId,
        name: b.name,
        shortName: b.name,
        zone: b.zone,
        lat: b.latitude,
        lng: b.longitude,
        fill: b.fillLevel,
        dist: Number(b.currentDistanceCm ?? Math.max(2, 100 - b.fillLevel)),
      })),
    [filteredBins]
  );

  const selectedBin = useMemo(
    () => filteredBins.find((b) => b.binId === selectedId) ?? null,
    [filteredBins, selectedId]
  );

  const handleSelectBin = useCallback((binId: string) => {
    setSelectedId(binId);
    setHasUserSelected(true);
  }, []);

  const handleShowAll = useCallback(() => {
    setSelectedId("");
    setHasUserSelected(false);
    setFitTrigger((n) => n + 1);
  }, []);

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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
            <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
            <span>Live Database Map</span>
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-emerald-950 mt-2">
            Public Smart Dustbin Map
          </h1>
          <p className="text-xs sm:text-sm text-zinc-600 mt-1">
            Real-time locations and fill levels of all registered smart dustbins.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={loadBins}
          disabled={loading}
          className="h-10 self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>Refresh</span>
        </Button>
      </div>

      {/* Filters Bar */}
      <div className="bg-white rounded-3xl border border-emerald-100 shadow-xs p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { key: "ALL", label: `All (${counts.total})` },
            { key: "CRITICAL", label: `Critical (${counts.critical})` },
            { key: "ATTENTION", label: `Attention (${counts.attention})` },
            { key: "NORMAL", label: `Normal (${counts.normal})` },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setStatusFilter(tab.key as typeof statusFilter);
                setHasUserSelected(false);
                setFitTrigger((n) => n + 1);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                statusFilter === tab.key
                  ? "bg-emerald-600 text-white border-emerald-600"
                  : "bg-[#f7faf8] text-emerald-950 border-emerald-100 hover:bg-emerald-50"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-emerald-700/60 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search bin ID, name, or zone..."
            aria-label="Search public dustbins"
            className="pl-10 h-10 rounded-xl"
          />
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2 p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {loading ? (
        <PublicMapResultsSkeleton />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Map */}
          <div className="lg:col-span-8 bg-white rounded-3xl border border-emerald-100 shadow-sm p-3 flex flex-col gap-3 min-h-[380px] sm:min-h-[460px] lg:min-h-[500px]">
            <DhakaLeafletMap
              bins={mapBins}
              selectedId={selectedId}
              onSelect={handleSelectBin}
              focusOnSelect={hasUserSelected}
              fitTrigger={fitTrigger}
            />

            {/* Selected Bin Strip */}
            {selectedBin && (
              <div className="rounded-2xl border border-emerald-100 bg-[#f7faf8] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono font-bold text-emerald-700">
                      {selectedBin.binId}
                    </span>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-white border border-emerald-200 text-emerald-900">
                      {selectedBin.fillLevel}% Full
                    </span>
                  </div>
                  <p className="text-sm font-bold text-emerald-950 truncate mt-0.5">
                    {selectedBin.name}
                  </p>
                  <p className="text-xs text-zinc-500">
                    {selectedBin.zone} • {selectedBin.latitude.toFixed(4)},{" "}
                    {selectedBin.longitude.toFixed(4)}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button asChild size="sm" variant="outline" className="h-9">
                    <Link href={`/report?binId=${encodeURIComponent(selectedBin.binId)}`}>
                      <QrCode className="w-3.5 h-3.5" />
                      <span>Report Issue</span>
                    </Link>
                  </Button>
                  <Button asChild size="sm" className="h-9">
                    <a
                      href={`https://www.google.com/maps?q=${selectedBin.latitude},${selectedBin.longitude}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <span>Directions</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Right List */}
          <div className="lg:col-span-4 bg-white rounded-3xl border border-emerald-100 shadow-sm p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-emerald-100">
              <h2 className="text-sm font-black text-emerald-950 flex items-center gap-2">
                <Trash2 className="w-4 h-4 text-emerald-600" />
                <span>Smart Bins ({filteredBins.length})</span>
              </h2>
              <button
                type="button"
                onClick={handleShowAll}
                className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border transition-colors cursor-pointer ${
                  !hasUserSelected
                    ? "bg-emerald-600 text-white border-emerald-600"
                    : "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100"
                }`}
              >
                All Bins
              </button>
            </div>

            {filteredBins.length === 0 ? (
              <p className="text-xs text-zinc-500 text-center py-8">
                No dustbins match your filter.
              </p>
            ) : (
              <div className="space-y-2 max-h-[440px] overflow-y-auto pr-1">
                {filteredBins.map((b) => {
                  const isSelected = b.binId === selectedId;
                  const isCrit = b.fillLevel >= 80;
                  const isAttn = b.fillLevel >= 50 && b.fillLevel < 80;
                  return (
                    <button
                      key={b._id || b.binId}
                      type="button"
                      onClick={() => handleSelectBin(b.binId)}
                      className={`w-full text-left rounded-2xl border p-3 transition-all cursor-pointer ${
                        isSelected
                          ? "border-emerald-500 bg-emerald-50/80 shadow-xs"
                          : "border-emerald-100 bg-[#f7faf8] hover:bg-emerald-50/40"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-emerald-950 truncate">
                          {b.name}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-mono font-bold px-2 py-0.5 rounded-md shrink-0 ${
                            isCrit
                              ? "bg-red-100 text-red-700"
                              : isAttn
                              ? "bg-amber-100 text-amber-800"
                              : "bg-emerald-100 text-emerald-700"
                          }`}
                        >
                          {isCrit ? (
                            <AlertCircle className="w-3 h-3" />
                          ) : isAttn ? (
                            <AlertTriangle className="w-3 h-3" />
                          ) : (
                            <CheckCircle2 className="w-3 h-3" />
                          )}
                          <span>{b.fillLevel}%</span>
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-500 flex items-center gap-1 mt-1">
                        <MapPin className="w-3 h-3 text-emerald-600 shrink-0" />
                        <span className="truncate">
                          {b.binId} • {b.zone}
                        </span>
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
