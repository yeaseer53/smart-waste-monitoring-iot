"use client";

import React, { useState, useRef, useCallback, useEffect, useMemo } from "react";
import dynamic from "next/dynamic";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle, ArrowUpRight, Pencil, Check, X } from "lucide-react";
import { PublicMapCanvasSkeleton } from "@/components/PublicPageSkeletons";

const DhakaLeafletMap = dynamic(() => import("@/components/DhakaLeafletMap"), {
  ssr: false,
  loading: () => (
    <PublicMapCanvasSkeleton className="flex-1 min-h-[260px] lg:min-h-[310px]" />
  ),
});

export interface SimBinDef {
  id: string;
  name: string;
  shortName: string;
  zone: string;
  location: string;
  lat: number;
  lng: number;
  totalDepthCm?: number;
  initialDistanceCm?: number;
}

function calcFillPercent(distanceCm: number, totalDepthCm = 100): number {
  const depth = totalDepthCm > 0 ? totalDepthCm : 100;
  const clamped = Math.max(0, Math.min(depth, distanceCm));
  return Math.round(((depth - clamped) / depth) * 100);
}

export const SIM_BINS: SimBinDef[] = [
  { id: "BIN-SIM-001", name: "Dhanmondi Lake Bin", shortName: "Dhanmondi Lake", zone: "Dhanmondi", location: "Road 27, Near Lake Park", lat: 23.7465, lng: 90.376 },
  { id: "BIN-SIM-002", name: "Gulshan Circle Bin", shortName: "Gulshan Circle", zone: "Gulshan", location: "Gulshan Avenue, Circle-1", lat: 23.7782, lng: 90.418 },
  { id: "BIN-SIM-003", name: "Mirpur 10 Bin", shortName: "Mirpur 10", zone: "Mirpur", location: "Mirpur 10 Roundabout", lat: 23.8071, lng: 90.3686 },
  { id: "BIN-SIM-004", name: "Motijheel Central Bin", shortName: "Motijheel", zone: "Motijheel", location: "Shapla Square Area", lat: 23.7289, lng: 90.4172 },
  { id: "BIN-SIM-005", name: "Uttara Sector 7 Bin", shortName: "Uttara Sector 7", zone: "Uttara", location: "Sector 7, Main Road", lat: 23.8683, lng: 90.3995 },
  { id: "BIN-SIM-006", name: "Old Dhaka Sadarghat Bin", shortName: "Old Dhaka Sadarghat", zone: "Old Dhaka", location: "Sadarghat Launch Terminal", lat: 23.7058, lng: 90.4125 },
];

interface EventLogEntry {
  id: string;
  time: string;
  text: string;
  tone: "critical" | "attention" | "sent" | "normal" | "error";
}

function nowTime() {
  return new Date().toLocaleTimeString("en-GB", { hour12: false });
}

export function useWasteSimulation(
  recipientEmail: string,
  options?: {
    bins?: SimBinDef[];
    syncToDb?: boolean;
    isLoading?: boolean;
  }
) {
  const activeBins = options?.bins ?? SIM_BINS;
  const syncToDb = options?.syncToDb ?? false;
  const isLoading = options?.isLoading ?? false;

  const [distances, setDistances] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    activeBins.forEach((b) => {
      initial[b.id] = b.initialDistanceCm ?? 70;
    });
    return initial;
  });
  const [selectedId, setSelectedId] = useState<string>(activeBins[0]?.id ?? "");
  const [stageTimes, setStageTimes] = useState<Record<string, string>>({
    sensor: "Ready",
    esp: "Ready",
    wifi: "Ready",
    db: "Ready",
    mail: "Ready",
  });
  const [logs, setLogs] = useState<EventLogEntry[]>([
    {
      id: "init-1",
      time: "Ready",
      text: `Simulation armed for ${recipientEmail}`,
      tone: "normal",
    },
  ]);

  // Track which bins have already dispatched an email in their current critical state
  const sentMapRef = useRef<Record<string, boolean>>({});
  const syncTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const lastBinsKeyRef = useRef<string>("");
  const lastRemoteDistancesRef = useRef<Record<string, number>>({});

  const binsKey = useMemo(
    () => activeBins.map((b) => b.id).join("|"),
    [activeBins]
  );

  useEffect(() => {
    const binsChanged = binsKey !== lastBinsKeyRef.current;
    lastBinsKeyRef.current = binsKey;

    const changedDistances: Record<string, number> = {};
    const nextRemoteDistances: Record<string, number> = {};
    activeBins.forEach((b) => {
      const dist = b.initialDistanceCm ?? 70;
      nextRemoteDistances[b.id] = dist;
      if (
        !(b.id in lastRemoteDistancesRef.current) ||
        lastRemoteDistancesRef.current[b.id] !== dist
      ) {
        changedDistances[b.id] = dist;
      }

      if (!(b.id in lastRemoteDistancesRef.current)) {
        sentMapRef.current[b.id] =
          calcFillPercent(dist, b.totalDepthCm) >= 80;
      }
    });
    lastRemoteDistancesRef.current = nextRemoteDistances;

    setDistances((prev) => {
      if (
        Object.keys(changedDistances).length === 0 &&
        Object.keys(prev).length === activeBins.length
      ) {
        return prev;
      }

      const next: Record<string, number> = {};
      activeBins.forEach((b) => {
        const remoteDistance = b.initialDistanceCm ?? 70;
        next[b.id] = b.id in changedDistances
          ? changedDistances[b.id]
          : prev[b.id] ?? remoteDistance;
      });
      return next;
    });

    if (binsChanged) {
      setSelectedId((prev) =>
        activeBins.some((b) => b.id === prev) ? prev : activeBins[0]?.id ?? ""
      );
    }
  }, [activeBins, binsKey]);

  useEffect(() => {
    const timers = syncTimersRef.current;
    return () => {
      Object.values(timers).forEach((t) => clearTimeout(t));
    };
  }, []);

  const pushLog = useCallback((text: string, tone: EventLogEntry["tone"]) => {
    const t = nowTime();
    setLogs((prev) => [
      { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, time: t, text, tone },
      ...prev.slice(0, 24),
    ]);
  }, []);

  const syncSingleToDb = useCallback(
    (bin: SimBinDef, distanceCm: number) => {
      if (!syncToDb) return;
      if (syncTimersRef.current[bin.id]) {
        clearTimeout(syncTimersRef.current[bin.id]);
      }
      syncTimersRef.current[bin.id] = setTimeout(() => {
        fetch("/api/dashboard/bins", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "simulate_telemetry",
            binId: bin.id,
            distanceCm,
          }),
        })
          .then(async (response) => {
            const result: { ok?: boolean; error?: string } = await response
              .json()
              .catch(() => ({}));
            if (!response.ok || !result.ok) {
              throw new Error(
                result.error || `Database update failed (${response.status})`
              );
            }
            const dbTime = nowTime();
            setStageTimes((prev) => ({ ...prev, wifi: dbTime, db: dbTime }));
          })
          .catch((error: unknown) => {
            pushLog(
              `Database sync failed (${bin.shortName}): ${
                error instanceof Error ? error.message : "Network error"
              }`,
              "error"
            );
          });
      }, 300);
    },
    [pushLog, syncToDb]
  );

  const triggerAlertDispatch = useCallback(
    (bin: SimBinDef, distanceCm: number, fill: number) => {
      const t = nowTime();
      setStageTimes((prev) => ({ ...prev, sensor: t, esp: t, wifi: t, db: t }));
      pushLog(`${bin.shortName} reached ${fill}% — Critical`, "critical");

      fetch("/api/simulation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          binId: bin.id,
          binName: bin.name,
          zone: bin.zone,
          distanceCm,
          recipientEmail,
        }),
      })
        .then(async (response) => {
          const result: { success?: boolean; error?: string } = await response
            .json()
            .catch(() => ({}));
          const mailTime = nowTime();
          setStageTimes((prev) => ({ ...prev, mail: mailTime }));
          if (response.ok && result.success) {
            pushLog(`Email sent to ${recipientEmail} ✓`, "sent");
          } else {
            sentMapRef.current[bin.id] = false;
            pushLog(
              `Email failed (${bin.shortName}): ${
                result.error || `Request failed (${response.status})`
              }`,
              "error"
            );
          }
        })
        .catch((error: unknown) => {
          pushLog(
            `Network error sending alert for ${bin.shortName}: ${
              error instanceof Error ? error.message : "Unknown error"
            }`,
            "error"
          );
        });
    },
    [pushLog, recipientEmail]
  );

  const updateSingleDistance = useCallback(
    (bin: SimBinDef, newDist: number) => {
      setSelectedId(bin.id);
      setDistances((prev) => ({ ...prev, [bin.id]: newDist }));

      const fill = calcFillPercent(newDist, bin.totalDepthCm);
      const t = nowTime();
      setStageTimes((prev) => ({ ...prev, sensor: t, esp: t }));
      syncSingleToDb(bin, newDist);

      if (fill >= 80) {
        if (!sentMapRef.current[bin.id]) {
          sentMapRef.current[bin.id] = true;
          triggerAlertDispatch(bin, newDist, fill);
        }
      } else {
        sentMapRef.current[bin.id] = false;
        if (fill >= 50 && fill < 80) {
          setLogs((prev) => {
            if (prev[0]?.text.startsWith(`${bin.shortName} ${fill}%`)) return prev;
            return [
              {
                id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                time: t,
                text: `${bin.zone} ${fill}% — Attention`,
                tone: "attention",
              },
              ...prev.slice(0, 24),
            ];
          });
        }
      }
    },
    [syncSingleToDb, triggerAlertDispatch]
  );

  const handleBulkAction = useCallback(
    (mode: "fill" | "empty" | "random") => {
      if (activeBins.length === 0) return;
      const next: Record<string, number> = {};
      const bulkUpdates: Array<{ binId: string; distanceCm: number }> = [];
      const t = nowTime();
      setStageTimes((prev) => ({ ...prev, sensor: t, esp: t, wifi: t, db: t }));

      activeBins.forEach((bin) => {
        const depth = bin.totalDepthCm && bin.totalDepthCm > 0 ? bin.totalDepthCm : 100;
        let dist = Math.round(depth * 0.7);
        if (mode === "fill") dist = Math.round(depth * 0.12);
        else if (mode === "empty") dist = Math.round(depth * 0.85);
        else dist = Math.floor(Math.random() * Math.max(10, Math.round(depth * 0.81))) + Math.round(depth * 0.1);

        next[bin.id] = dist;
        bulkUpdates.push({ binId: bin.id, distanceCm: dist });
        const fill = calcFillPercent(dist, depth);
        if (fill >= 80) {
          if (!sentMapRef.current[bin.id]) {
            sentMapRef.current[bin.id] = true;
            if (mode === "random" || bin.id === selectedId) {
              triggerAlertDispatch(bin, dist, fill);
            }
          }
        } else {
          sentMapRef.current[bin.id] = false;
        }
      });

      setDistances(next);
      if (syncToDb && bulkUpdates.length > 0) {
        fetch("/api/dashboard/bins", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "simulate_bulk_telemetry",
            updates: bulkUpdates,
          }),
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((res) => {
            if (res?.ok) {
              const dbTime = nowTime();
              setStageTimes((prev) => ({ ...prev, db: dbTime }));
              pushLog(`Synced ${bulkUpdates.length} dustbins to MongoDB Atlas`, "normal");
            }
          })
          .catch(() => {
            // Silent fallback
          });
      }

      if (mode === "fill") {
        pushLog(`All ${activeBins.length} nodes set to Critical (88%)`, "critical");
      } else if (mode === "empty") {
        pushLog(`All ${activeBins.length} nodes emptied (15%)`, "normal");
      } else {
        pushLog("Simulated random daily waste levels", "attention");
      }
    },
    [activeBins, pushLog, selectedId, syncToDb, triggerAlertDispatch]
  );

  const selectedBin = activeBins.find((b) => b.id === selectedId) || activeBins[0];

  return {
    bins: activeBins,
    isLoading,
    syncToDb,
    distances,
    selectedId,
    setSelectedId,
    selectedBin,
    stageTimes,
    logs,
    pushLog,
    updateSingleDistance,
    handleBulkAction,
  };
}

export default function InteractiveSimWorkspace({
  sim,
  recipientEmail,
  onEmailChange,
  onViewCircuit,
}: {
  sim: ReturnType<typeof useWasteSimulation>;
  recipientEmail: string;
  onEmailChange: (newEmail: string) => void;
  onViewCircuit: () => void;
}) {
  const [isEditingEmail, setIsEditingEmail] = useState(false);
  const [draftEmail, setDraftEmail] = useState(recipientEmail);
  const [emailError, setEmailError] = useState(false);

  const {
    bins,
    isLoading,
    syncToDb,
    distances,
    selectedId,
    setSelectedId,
    selectedBin,
    stageTimes,
    logs,
    pushLog,
    updateSingleDistance,
    handleBulkAction,
  } = sim;

  const [fitTrigger, setFitTrigger] = useState(0);
  const lastBinSignatureRef = useRef("");
  const binSignature = useMemo(() => bins.map((b) => b.id).join("|"), [bins]);
  useEffect(() => {
    if (syncToDb && binSignature && binSignature !== lastBinSignatureRef.current) {
      lastBinSignatureRef.current = binSignature;
      setFitTrigger((n) => n + 1);
    }
  }, [binSignature, syncToDb]);

  const selectedDepth = selectedBin?.totalDepthCm && selectedBin.totalDepthCm > 0 ? selectedBin.totalDepthCm : 100;
  const selectedDist = selectedBin ? (distances[selectedBin.id] ?? 70) : 70;
  const selectedFill = calcFillPercent(selectedDist, selectedDepth);
  const selectedCritical = selectedFill >= 80;
  const selectedAttention = selectedFill >= 50 && selectedFill < 80;

  // SVG circular gauge math
  const radius = 28;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (selectedFill / 100) * circumference;

  const gaugeStroke = selectedCritical
    ? "#dc2626"
    : selectedAttention
    ? "#d97706"
    : "#059669";

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="max-w-7xl mx-auto px-4 pb-8 space-y-3"
    >
      {/* ── Top Workspace Header Bar ── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <h2 className="text-xl sm:text-2xl font-black text-emerald-950 tracking-tight">
          Interactive IoT Waste Simulation
        </h2>

        <div className="flex flex-wrap items-center gap-2.5">
          {isEditingEmail ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const trimmed = draftEmail.trim();
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
                  setEmailError(true);
                  return;
                }
                setEmailError(false);
                onEmailChange(trimmed);
                setIsEditingEmail(false);
                pushLog(`Alert email updated to ${trimmed}`, "normal");
              }}
              className={`inline-flex items-center gap-1.5 bg-white border rounded-full pl-3.5 pr-1.5 py-1 text-xs shadow-sm ${
                emailError ? "border-red-400 ring-2 ring-red-100" : "border-emerald-400 ring-2 ring-emerald-100"
              }`}
            >
              <span className="text-zinc-500 font-medium hidden sm:inline">Alert email:</span>
              <input
                type="email"
                autoFocus
                value={draftEmail}
                onChange={(e) => {
                  setDraftEmail(e.target.value);
                  if (emailError) setEmailError(false);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    setDraftEmail(recipientEmail);
                    setEmailError(false);
                    setIsEditingEmail(false);
                  }
                }}
                placeholder="name@example.com"
                className="w-44 sm:w-52 font-mono font-bold text-emerald-950 focus:outline-none text-xs bg-transparent"
              />
              <button
                type="submit"
                className="p-1 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white transition-colors cursor-pointer"
                title="Save email"
              >
                <Check className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setDraftEmail(recipientEmail);
                  setEmailError(false);
                  setIsEditingEmail(false);
                }}
                className="p-1 rounded-full bg-zinc-100 hover:bg-zinc-200 text-zinc-600 transition-colors cursor-pointer"
                title="Cancel"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </form>
          ) : (
            <div className="inline-flex items-center gap-2 bg-white border border-emerald-200 rounded-full px-3.5 py-1.5 text-xs shadow-2xs">
              <span className="text-zinc-500 font-medium">Alert email:</span>
              <button
                type="button"
                onClick={() => {
                  setDraftEmail(recipientEmail);
                  setIsEditingEmail(true);
                }}
                className="inline-flex items-center gap-1.5 font-mono font-bold text-emerald-950 hover:text-emerald-700 transition-colors cursor-pointer group"
                title="Click to change alert email"
              >
                <span>{recipientEmail}</span>
                <Pencil className="w-3 h-3 text-zinc-400 group-hover:text-emerald-600 transition-colors" />
              </button>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[11px]">
                <CheckCircle className="w-3 h-3 text-emerald-600" />
                Alerts armed
              </span>
              <span className="text-[10px] text-zinc-500">
                One alert per critical cycle; lower below 80% to re-arm.
              </span>
            </div>
          )}

          <div className="inline-flex items-center px-3.5 py-1.5 rounded-full bg-red-50 border border-red-200 text-red-700 font-mono font-bold text-xs">
            ≥ 80% full (≤ 20 cm) = Critical
          </div>
        </div>
      </div>

      {/* ── Live 5-Stage Telemetry Timeline Strip ── */}
      <div className="bg-white rounded-2xl border border-emerald-100 shadow-sm px-4 py-2.5 overflow-x-auto">
        <div className="flex items-center justify-between min-w-[620px] gap-2">
          {[
            { label: "HC-SR04", time: stageTimes.sensor },
            { label: "ESP32", time: stageTimes.esp },
            { label: "WiFi POST", time: stageTimes.wifi },
            { label: "MongoDB Atlas", time: stageTimes.db },
            { label: "Resend", time: stageTimes.mail },
          ].map((stage, idx, arr) => (
            <React.Fragment key={stage.label}>
              <div className="flex flex-col">
                <span className="text-xs font-black text-emerald-950">{stage.label}</span>
                <span className="text-[11px] font-mono text-zinc-400">{stage.time}</span>
              </div>
              {idx < arr.length - 1 && (
                <div className="flex-1 flex items-center px-2">
                  <div className="relative w-full h-[2px] bg-emerald-100 rounded-full overflow-visible">
                    <motion.span
                      animate={{
                        left: ["0%", "96%"],
                        opacity: [0, 1, 1, 0],
                      }}
                      transition={{
                        repeat: Infinity,
                        duration: 1.8,
                        delay: idx * 0.25,
                        ease: "linear",
                        times: [0, 0.15, 0.85, 1],
                      }}
                      className="absolute top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-emerald-600 shadow-xs"
                    />
                  </div>
                </div>
              )}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* ── Main 3-Column Interactive Dashboard ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
        {/* LEFT COLUMN (4 cols): 6 Interactive Nodes + Bulk Controls */}
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.45, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-4 bg-white rounded-2xl border border-emerald-100 shadow-sm p-3.5 flex flex-col justify-between gap-2.5"
        >
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-black text-emerald-950">
                Nodes ({isLoading ? "..." : bins.length})
              </h3>
              <span className="text-[11px] font-semibold text-zinc-400">
                {syncToDb ? "Live DB Sync" : "Drag any slider"}
              </span>
            </div>

            {isLoading ? (
              <div className="space-y-2 py-2">
                {[1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="h-12 rounded-xl bg-emerald-50/70 border border-emerald-100 animate-pulse"
                  />
                ))}
              </div>
            ) : bins.length === 0 ? (
              <div className="rounded-xl border border-dashed border-emerald-200 bg-emerald-50/40 p-4 text-center text-xs text-emerald-900">
                No dustbins assigned under your account or zone yet.
              </div>
            ) : (
            <div className="space-y-1 max-h-[340px] overflow-y-auto pr-1">
              {bins.map((bin) => {
                const depth = bin.totalDepthCm && bin.totalDepthCm > 0 ? bin.totalDepthCm : 100;
                const dist = distances[bin.id] ?? Math.round(depth * 0.7);
                const fill = calcFillPercent(dist, depth);
                const isCrit = fill >= 80;
                const isAttn = fill >= 50 && fill < 80;
                const isSelected = selectedId === bin.id;

                const barHex = isCrit
                  ? "#dc2626"
                  : isAttn
                  ? "#d97706"
                  : "#059669";
                const textColor = isCrit
                  ? "text-red-600"
                  : isAttn
                  ? "text-amber-600"
                  : "text-emerald-800";
                const cardRing = isSelected
                  ? isCrit
                    ? "border-red-300 bg-red-50/35 ring-1 ring-red-200"
                    : "border-emerald-300 bg-emerald-50/35 ring-1 ring-emerald-200"
                  : "border-transparent hover:border-emerald-100 hover:bg-zinc-50/60";

                return (
                  <div
                    key={bin.id}
                    onClick={() => setSelectedId(bin.id)}
                    className={`rounded-xl border px-2.5 py-1.5 transition-all cursor-pointer ${cardRing}`}
                  >
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-bold text-emerald-950 truncate pr-2">
                        {bin.shortName}
                      </span>
                      <span className={`font-mono font-black shrink-0 ${textColor}`}>
                        {fill}% · {dist} cm
                      </span>
                    </div>

                    {/* Single-Line Interactive Fill & Distance Slider */}
                    <input
                      type="range"
                      min={5}
                      max={95}
                      value={fill}
                      onChange={(e) => {
                        const pct = Number(e.target.value);
                        const nextDist = Math.round(depth - (pct / 100) * depth);
                        updateSingleDistance(bin, nextDist);
                      }}
                      aria-label={`${bin.name} distance`}
                      aria-valuetext={`${fill}% full, ${dist} cm distance`}
                      style={{
                        background: `linear-gradient(to right, ${barHex} ${fill}%, #e4e4e7 ${fill}%)`,
                      }}
                      className={`w-full h-1.5 rounded-full appearance-none cursor-ew-resize [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:shadow-xs [&::-moz-range-thumb]:w-3.5 [&::-moz-range-thumb]:h-3.5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 ${
                        isCrit
                          ? "accent-red-600 [&::-webkit-slider-thumb]:bg-red-600 [&::-moz-range-thumb]:bg-red-600"
                          : isAttn
                          ? "accent-amber-500 [&::-webkit-slider-thumb]:bg-amber-500 [&::-moz-range-thumb]:bg-amber-500"
                          : "accent-emerald-600 [&::-webkit-slider-thumb]:bg-emerald-600 [&::-moz-range-thumb]:bg-emerald-600"
                      }`}
                    />
                  </div>
                );
              })}
            </div>
            )}
          </div>

          {/* Bulk Action Buttons (Public Simulation only) */}
          {!syncToDb && (
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-emerald-50">
              <button
                type="button"
                onClick={() => handleBulkAction("fill")}
                className="px-2 py-1.5 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 text-xs font-bold transition-colors cursor-pointer"
              >
                Fill all
              </button>
              <button
                type="button"
                onClick={() => handleBulkAction("empty")}
                className="px-2 py-1.5 rounded-xl border border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 text-xs font-bold transition-colors cursor-pointer"
              >
                Empty all
              </button>
              <button
                type="button"
                onClick={() => handleBulkAction("random")}
                className="px-2 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
              >
                Random day
              </button>
            </div>
          )}
        </motion.div>

        {/* CENTER COLUMN (5 cols): DHAKA Map + Circular Gauge + LED Status */}
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.45, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-5 bg-white rounded-2xl border border-emerald-100 shadow-sm p-3.5 flex flex-col justify-between gap-3"
        >
          {/* Interactive Real Dhaka Leaflet Map */}
          <DhakaLeafletMap
            bins={bins.map((bin) => {
              const depth = bin.totalDepthCm && bin.totalDepthCm > 0 ? bin.totalDepthCm : 100;
              const dist = distances[bin.id] ?? Math.round(depth * 0.7);
              const fill = calcFillPercent(dist, depth);
              return { ...bin, dist, fill };
            })}
            selectedId={selectedId}
            onSelect={setSelectedId}
            fitBinIds={syncToDb ? bins.map((b) => b.id) : undefined}
            fitTrigger={fitTrigger}
          />

          {/* Bottom Gauge + Selected Node Details + LED Status */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-1 pt-0.5">
            <div className="flex items-center gap-3">
              {/* Circular Gauge */}
              <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
                <svg className="w-16 h-16 -rotate-90" viewBox="0 0 72 72">
                  <circle
                    cx="36"
                    cy="36"
                    r={radius}
                    fill="none"
                    stroke="#f1f5f9"
                    strokeWidth="6.5"
                  />
                  <motion.circle
                    cx="36"
                    cy="36"
                    r={radius}
                    fill="none"
                    stroke={gaugeStroke}
                    strokeWidth="6.5"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    animate={{ strokeDashoffset }}
                    transition={{ type: "spring", stiffness: 120, damping: 18 }}
                  />
                </svg>
                <span
                  className="absolute text-sm font-black font-mono"
                  style={{ color: gaugeStroke }}
                >
                  {selectedFill}%
                </span>
              </div>

              {/* Selected Node Text */}
              <div>
                <h4 className="text-sm font-black text-emerald-950 leading-tight">
                  {selectedBin ? selectedBin.name : "No bin selected"}
                </h4>
                <div className="text-[10px] font-mono text-zinc-400">
                  {selectedBin ? selectedBin.id : "—"}
                </div>
                <div className="text-[11px] font-bold text-zinc-700 mt-1">
                  Distance <span className="font-mono">{selectedDist} cm</span>
                </div>
                <div className="text-[10px] font-mono text-zinc-400">
                  ({selectedDepth} - {selectedDist}) / {selectedDepth} = {selectedFill}%
                </div>
              </div>
            </div>

            {/* LED Indicators + View Circuit */}
            <div className="flex sm:flex-col items-center sm:items-start gap-2.5 sm:gap-1 self-stretch sm:self-center justify-between bg-zinc-50/70 sm:bg-transparent px-2.5 py-2 sm:p-0 rounded-xl">
              <div className="flex items-center gap-1.5 text-[11px] font-bold">
                <span
                  className={`w-2 h-2 rounded-full ${
                    selectedCritical
                      ? "bg-red-600 shadow-[0_0_8px_#dc2626] animate-pulse"
                      : "bg-red-200"
                  }`}
                />
                <span className={selectedCritical ? "text-red-700" : "text-zinc-400"}>
                  Red {selectedCritical ? "ON" : "OFF"}
                </span>
              </div>

              <div className="flex items-center gap-1.5 text-[11px] font-bold">
                <span
                  className={`w-2 h-2 rounded-full ${
                    !selectedCritical
                      ? "bg-emerald-500 shadow-[0_0_8px_#10b981]"
                      : "bg-emerald-200"
                  }`}
                />
                <span className={!selectedCritical ? "text-emerald-700" : "text-zinc-400"}>
                  Green {!selectedCritical ? "ON" : "OFF"}
                </span>
              </div>

              <button
                type="button"
                onClick={onViewCircuit}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:text-emerald-900 sm:mt-0.5 cursor-pointer"
              >
                <span>View circuit</span>
                <ArrowUpRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        </motion.div>

        {/* RIGHT COLUMN (3 cols): Full-Height Live Event Log */}
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.45, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-3 bg-white rounded-2xl border border-emerald-100 shadow-sm p-3.5 flex flex-col"
        >
          <div className="flex items-center gap-2 mb-2.5 shrink-0">
            <h3 className="text-sm font-black text-emerald-950">Event log</h3>
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          </div>

          <div className="space-y-1.5 flex-1 min-h-[260px] max-h-[380px] overflow-y-auto overflow-x-hidden pr-1">
            <AnimatePresence initial={false}>
              {logs.map((entry) => {
                const color =
                  entry.tone === "critical"
                    ? "text-red-600"
                    : entry.tone === "attention"
                    ? "text-amber-600"
                    : entry.tone === "sent"
                    ? "text-emerald-700 font-semibold"
                    : entry.tone === "error"
                    ? "text-red-500"
                    : "text-zinc-600";

                return (
                  <motion.div
                    key={entry.id}
                    initial={{ opacity: 0, x: 8 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="text-[11px] leading-snug flex items-start gap-2"
                  >
                    <span className="font-mono text-zinc-400 shrink-0">{entry.time}</span>
                    <span className={color}>{entry.text}</span>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}
