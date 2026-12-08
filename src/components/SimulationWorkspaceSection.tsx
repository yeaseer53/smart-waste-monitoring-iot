"use client";

import React, { useState, useRef, useCallback, useEffect } from "react";
import dynamic from "next/dynamic";
import { motion, MotionConfig } from "framer-motion";
import { Cpu, ExternalLink } from "lucide-react";
import InteractiveSimWorkspace, {
  useWasteSimulation,
  type SimBinDef,
} from "@/components/InteractiveSimWorkspace";
import { SimulationCircuitSkeleton } from "@/components/PublicPageSkeletons";

const VirtualCircuitDiagram = dynamic(
  () => import("@/components/VirtualCircuitDiagram"),
  {
    loading: () => <SimulationCircuitSkeleton />,
  }
);

export default function SimulationWorkspaceSection({
  defaultEmail = "yeaseer53@gmail.com",
  compact = false,
  useDatabaseBins = false,
}: {
  defaultEmail?: string;
  compact?: boolean;
  useDatabaseBins?: boolean;
}) {
  const [sharedEmail, setSharedEmail] = useState(defaultEmail);
  const [dbBins, setDbBins] = useState<SimBinDef[]>([]);
  const [isLoadingBins, setIsLoadingBins] = useState(useDatabaseBins);
  const [binsError, setBinsError] = useState<string | null>(null);

  useEffect(() => {
    if (!useDatabaseBins) return;
    let active = true;
    let inFlight = false;

    const refreshBins = async () => {
      if (inFlight || document.visibilityState !== "visible") return;
      inFlight = true;
      try {
        const response = await fetch("/api/dashboard/bins", { cache: "no-store" });
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || `Request failed (${response.status})`);
        }
        const rows = Array.isArray(data?.bins) ? data.bins : [];
        const mapped: SimBinDef[] = rows.map(
          (b: {
            binId: string;
            name: string;
            zone: string;
            latitude: number;
            longitude: number;
            totalDepthCm?: number;
            currentDistanceCm?: number;
          }) => ({
            id: b.binId,
            name: b.name || b.binId,
            shortName: b.name || b.binId,
            zone: b.zone || "Dhaka",
            location: b.zone || "Dhaka",
            lat: Number(b.latitude ?? 23.7465),
            lng: Number(b.longitude ?? 90.376),
            totalDepthCm: Number(b.totalDepthCm ?? 100),
            initialDistanceCm: Number(b.currentDistanceCm ?? 70),
          })
        );
        if (active) {
          setDbBins(mapped);
          setBinsError(null);
        }
      } catch (error) {
        console.error("Failed to refresh simulation dustbins:", error);
        if (active) {
          setBinsError(
            error instanceof Error
              ? error.message
              : "Could not refresh simulation dustbins."
          );
        }
      } finally {
        inFlight = false;
        if (active) setIsLoadingBins(false);
      }
    };

    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") void refreshBins();
    };

    refreshWhenVisible();
    const intervalId = window.setInterval(refreshWhenVisible, 10_000);
    document.addEventListener("visibilitychange", refreshWhenVisible);

    return () => {
      active = false;
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [useDatabaseBins]);

  const sim = useWasteSimulation(
    sharedEmail,
    useDatabaseBins
      ? { bins: dbBins, syncToDb: true, isLoading: isLoadingBins }
      : undefined
  );
  const circuitSectionRef = useRef<HTMLElement>(null);

  const scrollToCircuit = useCallback(() => {
    circuitSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const handleCircuitDistanceChange = useCallback(
    (val: number) => {
      if (sim.selectedBin) {
        sim.updateSingleDistance(sim.selectedBin, val);
      }
    },
    [sim]
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className={compact ? "space-y-4 overflow-x-hidden" : "min-h-screen bg-[#f7faf8] overflow-x-hidden"}>
        {useDatabaseBins && binsError && (
          <p
            role="status"
            className="mx-auto max-w-7xl px-4 text-xs font-semibold text-red-600"
          >
            Simulation data refresh failed: {binsError}
          </p>
        )}
        {/* ── Top: Interactive 3-Column Simulator & Live Map Workspace ── */}
        <div className={compact ? "pb-2" : "pt-6 pb-4"}>
          <InteractiveSimWorkspace
            sim={sim}
            recipientEmail={sharedEmail}
            onEmailChange={setSharedEmail}
            onViewCircuit={scrollToCircuit}
          />
        </div>

        {/* ── Bottom Section: Hardware Practice Lab Synced With Selected Node ── */}
        <section
          ref={circuitSectionRef}
          className={compact ? "pb-6" : "max-w-7xl mx-auto px-4 pb-12"}
        >
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="bg-white rounded-2xl border border-emerald-100 shadow-sm p-4 sm:p-5 space-y-3"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-emerald-50">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700">
                  <Cpu className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-black text-emerald-950 flex flex-wrap items-center gap-2">
                    <span>Smart Bin Simulator — Live Circuit Control</span>
                    <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                      Synced:{" "}
                      {sim.selectedBin
                        ? `${sim.selectedBin.name} (${sim.selectedBin.id})`
                        : "No bin selected"}
                    </span>
                  </h2>
                  <p className="text-[11px] text-zinc-500">
                    Select any node above to inspect or control its ESP32 + HC-SR04 circuit and trash depth live.
                  </p>
                </div>
              </div>

              <a
                href="https://wokwi.com/projects/479030344144504833"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 self-start sm:self-auto px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-xs font-bold text-emerald-800 transition-colors"
              >
                <span>Practice on Wokwi</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            <VirtualCircuitDiagram
              distanceCm={sim.distances[sim.selectedId] ?? 70}
              onDistanceChange={handleCircuitDistanceChange}
            />

            {/* Quick Pinout Reference Strip */}
            <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-mono">
              <span className="px-2.5 py-1 rounded-lg bg-red-50 text-red-700 border border-red-200 font-bold">
                VCC → 5V
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 font-bold">
                TRIG → GPIO 5
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">
                ECHO → GPIO 18
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-red-50 text-red-700 border border-red-200 font-bold">
                Red LED → GPIO 2 (220Ω)
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">
                Green LED → GPIO 4 (220Ω)
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-zinc-100 text-zinc-700 border border-zinc-200 font-bold">
                GND → GND
              </span>
            </div>
          </motion.div>
        </section>
      </div>
    </MotionConfig>
  );
}
