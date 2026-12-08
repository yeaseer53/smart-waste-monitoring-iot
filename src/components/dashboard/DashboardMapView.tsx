"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { MapPin, RefreshCw, AlertCircle, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { LeafletBinItem } from "@/components/DhakaLeafletMap";
import type { DashboardBinRow } from "@/components/dashboard/SmartBinsTable";
import {
  DashboardMapCanvasSkeleton,
  DashboardMapResultsSkeleton,
} from "@/components/dashboard/DashboardPageSkeletons";

const DhakaLeafletMap = dynamic(() => import("@/components/DhakaLeafletMap"), {
  ssr: false,
  loading: () => <DashboardMapCanvasSkeleton className="h-[460px]" />,
});

export default function DashboardMapView({
  role,
}: {
  role: "super_admin" | "admin" | "moderator";
}) {
  const [bins, setBins] = useState<DashboardBinRow[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [hasUserSelected, setHasUserSelected] = useState(false);
  const [fitTrigger, setFitTrigger] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadBins = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/dashboard/bins", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to load dustbin locations.");
        return;
      }
      const list: DashboardBinRow[] = data.bins ?? [];
      setBins(list);
      setSelectedId((prev) =>
        list.some((b) => b.binId === prev) ? prev : ""
      );
    } catch {
      setErrorMsg("Network error while loading dustbin locations.");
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
          setErrorMsg(data.error || "Failed to load dustbin locations.");
          return;
        }
        const list: DashboardBinRow[] = data.bins ?? [];
        setBins(list);
      })
      .catch(() => {
        if (active) setErrorMsg("Network error while loading dustbin locations.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const mapBins = useMemo<LeafletBinItem[]>(
    () =>
      bins.map((b) => ({
        id: b.binId,
        name: b.name,
        shortName: b.name,
        zone: b.zone,
        lat: b.latitude,
        lng: b.longitude,
        fill: b.fillLevel,
        dist: b.currentDistanceCm,
      })),
    [bins]
  );

  const sidebarBins = bins;

  const handleSelectBin = useCallback((binId: string) => {
    setSelectedId(binId);
    setHasUserSelected(true);
  }, []);

  const handleShowAllMyBins = useCallback(() => {
    setSelectedId("");
    setHasUserSelected(false);
    setFitTrigger((n) => n + 1);
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <span className="text-xs font-mono font-bold uppercase px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800">
            Live Map
          </span>
          <h1 className="text-2xl font-black text-emerald-950 mt-1.5">
            Dustbin Locations
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            {role === "moderator"
              ? "All city dustbins are visible on the map. Select one of your assigned bins to focus its location."
              : "Real-time geographic locations and fill levels of all smart dustbins."}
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
        <DashboardMapResultsSkeleton />
      ) : bins.length === 0 ? (
        <div className="rounded-3xl bg-white border border-emerald-100 p-10 text-center text-xs text-zinc-500">
          No dustbin locations found.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Map showing ALL bins, focusing on selected */}
          <div className="lg:col-span-8 bg-white rounded-3xl border border-emerald-100 shadow-sm p-3 flex flex-col h-[360px] sm:h-[440px] lg:h-[480px]">
            <DhakaLeafletMap
              bins={mapBins}
              selectedId={selectedId}
              onSelect={handleSelectBin}
              focusOnSelect={hasUserSelected}
              fitTrigger={fitTrigger}
            />
          </div>

          {/* Right Panel: Moderator's Assigned Bins / All Bins Selector */}
          <div className="lg:col-span-4 bg-white rounded-3xl border border-emerald-100 shadow-sm p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-emerald-100">
              <h2 className="text-sm font-black text-emerald-950 flex items-center gap-2">
                <Trash2 className="w-4 h-4 text-emerald-600" />
                <span>
                  {role === "moderator"
                    ? `My Bins (${sidebarBins.length})`
                    : `Locations (${sidebarBins.length})`}
                </span>
              </h2>
              <button
                type="button"
                onClick={handleShowAllMyBins}
                className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border transition-colors cursor-pointer ${
                  !hasUserSelected
                    ? "bg-emerald-600 text-white border-emerald-600"
                    : "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100"
                }`}
              >
                {role === "moderator" ? "All My Bins" : "All Locations"}
              </button>
            </div>

            {sidebarBins.length === 0 ? (
              <p className="text-xs text-zinc-500 text-center py-8">
                No dustbins are currently assigned to your account.
              </p>
            ) : (
              <div className="space-y-2 max-h-[370px] overflow-y-auto pr-1">
                {sidebarBins.map((b) => {
                  const isSelected = b.binId === selectedId;
                  const isCrit = b.fillLevel >= 80;
                  const isAttn = b.fillLevel >= 50 && b.fillLevel < 80;
                  return (
                    <button
                      key={b.id}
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
                          className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-md shrink-0 ${
                            isCrit
                              ? "bg-red-100 text-red-700"
                              : isAttn
                              ? "bg-amber-100 text-amber-800"
                              : "bg-emerald-100 text-emerald-700"
                          }`}
                        >
                          {b.fillLevel}%
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-500 flex items-center gap-1 mt-1 min-w-0">
                        <MapPin className="w-3 h-3 text-emerald-600 shrink-0" />
                        <span className="truncate">
                          {b.zone} • {b.latitude.toFixed(4)}, {b.longitude.toFixed(4)}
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
