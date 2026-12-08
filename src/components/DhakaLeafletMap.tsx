"use client";

import React, { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { ExternalLink } from "lucide-react";

export interface LeafletBinItem {
  id: string;
  name: string;
  shortName: string;
  zone: string;
  lat: number;
  lng: number;
  fill: number;
  dist: number;
}

function createPinIcon(fill: number, isSelected: boolean, id: string) {
  const isCrit = fill >= 80;
  const isAttn = fill >= 50 && fill < 80;
  const accent = isCrit ? "#dc2626" : isAttn ? "#d97706" : "#059669";
  const ring = isSelected ? "0 0 0 4px rgba(6, 78, 59, 0.28)" : "0 2px 8px rgba(0,0,0,0.28)";
  const size = isSelected ? 36 : 30;
  const svgSize = isSelected ? 22 : 18;

  // Dynamic fill height inside the 14px-tall bin body (y=8 to y=22)
  const clamped = Math.max(0, Math.min(100, fill));
  const fillH = Math.max(1.5, (clamped / 100) * 13);
  const fillY = 21 - fillH;
  const clipId = `bin-pin-${id}`;

  const pulseHtml = isCrit
    ? `<span style="position:absolute;inset:-6px;border-radius:9999px;background:rgba(220,38,38,0.35);animation:ping 1.2s cubic-bezier(0,0,0.2,1) infinite;"></span>`
    : "";

  const fillingBinSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${svgSize}" height="${svgSize}" viewBox="0 0 24 24">
    <defs>
      <clipPath id="${clipId}">
        <path d="M6 8h12l-1.1 13H7.1L6 8z" />
      </clipPath>
    </defs>
    <!-- Lid & Sensor Knob -->
    <rect x="9" y="2.5" width="6" height="2" rx="1" fill="#064e3b" />
    <rect x="4" y="4.5" width="16" height="2.5" rx="1.2" fill="#064e3b" />
    <!-- Empty Bin Body -->
    <path d="M6 8h12l-1.1 13H7.1L6 8z" fill="#e2e8f0" stroke="#475569" stroke-width="1.2" stroke-linejoin="round" />
    <!-- Dynamic Proportional Fill Level -->
    <rect x="5" y="${fillY.toFixed(1)}" width="14" height="${fillH.toFixed(1)}" fill="${accent}" clip-path="url(#${clipId})" />
    <!-- Outer Bin Outline -->
    <path d="M6 8h12l-1.1 13H7.1L6 8z" fill="none" stroke="${accent}" stroke-width="1.3" stroke-linejoin="round" />
  </svg>`;

  return L.divIcon({
    className: "custom-leaflet-bin-pin",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<div style="position:relative;width:${size}px;height:${size}px;">${pulseHtml}<div style="position:relative;width:${size}px;height:${size}px;border-radius:9999px;background:#ffffff;border:2.5px solid ${accent};box-shadow:${ring};display:flex;align-items:center;justify-content:center;transition:all 0.2s ease;">${fillingBinSvg}</div></div>`,
  });
}

export default function DhakaLeafletMap({
  bins,
  selectedId,
  onSelect,
  focusOnSelect = false,
  fitBinIds,
  fitTrigger = 0,
}: {
  bins: LeafletBinItem[];
  selectedId: string;
  onSelect: (id: string) => void;
  focusOnSelect?: boolean;
  fitBinIds?: string[];
  fitTrigger?: number;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Record<string, L.Marker>>({});
  const onSelectRef = useRef(onSelect);
  const hasFittedRef = useRef(false);
  const lastFitTriggerRef = useRef(fitTrigger);

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [23.78, 90.398],
      zoom: 11,
      zoomControl: true,
      attributionControl: false,
    });

    // 100% free OpenStreetMap street tiles (Bangla & English local labels)
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
    }).addTo(map);

    mapRef.current = map;

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
    });
    resizeObserver.observe(containerRef.current);

    return () => {
      resizeObserver.disconnect();
      map.remove();
      mapRef.current = null;
      markersRef.current = {};
    };
  }, []);

  // Sync markers whenever bins or selectedId change
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const currentIds = new Set(bins.map((b) => b.id));
    Object.keys(markersRef.current).forEach((id) => {
      if (!currentIds.has(id)) {
        markersRef.current[id].remove();
        delete markersRef.current[id];
      }
    });

    bins.forEach((bin) => {
      const isSelected = bin.id === selectedId;
      const icon = createPinIcon(bin.fill, isSelected, bin.id);
      const existing = markersRef.current[bin.id];

      if (existing) {
        existing.setLatLng([bin.lat, bin.lng]);
        existing.setIcon(icon);
        existing.setZIndexOffset(isSelected ? 500 : 0);
        existing.setTooltipContent(
          `<span style="font-weight:700;font-size:11px;">${bin.zone}: ${bin.fill}% (${bin.dist} cm)</span>`
        );
      } else {
        const marker = L.marker([bin.lat, bin.lng], {
          icon,
          zIndexOffset: isSelected ? 500 : 0,
        }).addTo(map);

        marker.bindTooltip(
          `<span style="font-weight:700;font-size:11px;">${bin.zone}: ${bin.fill}% (${bin.dist} cm)</span>`,
          { direction: "top", offset: [0, -8] }
        );

        marker.on("click", () => {
          onSelectRef.current(bin.id);
        });

        markersRef.current[bin.id] = marker;
      }
    });

    const shouldRefit =
      !hasFittedRef.current || lastFitTriggerRef.current !== fitTrigger;

    if (focusOnSelect && selectedId) {
      const target = bins.find((b) => b.id === selectedId);
      if (target) {
        map.invalidateSize();
        map.setView([target.lat, target.lng], 15, { animate: true });
        markersRef.current[target.id]?.openTooltip();
      }
    } else if (shouldRefit && bins.length > 0) {
      const fitSet = fitBinIds && fitBinIds.length > 0 ? new Set(fitBinIds) : null;
      const targetBins = fitSet ? bins.filter((b) => fitSet.has(b.id)) : bins;
      if (targetBins.length > 0) {
        hasFittedRef.current = true;
        lastFitTriggerRef.current = fitTrigger;
        map.invalidateSize();
        Object.values(markersRef.current).forEach((m) => m.closeTooltip());
        if (targetBins.length === 1) {
          map.setView([targetBins[0].lat, targetBins[0].lng], 14, { animate: true });
        } else {
          const bounds = L.latLngBounds(
            targetBins.map((b) => [b.lat, b.lng] as [number, number])
          );
          map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14, animate: true });
        }
      }
    }
  }, [bins, selectedId, focusOnSelect, fitBinIds, fitTrigger]);

  const activeBin = bins.find((b) => b.id === selectedId) || bins[0];

  return (
    <div className="relative flex-1 min-h-[260px] lg:min-h-[310px] w-full rounded-xl border border-emerald-100 overflow-hidden bg-[#f2f7f4]">
      <div ref={containerRef} className="w-full h-full z-0" />

      {/* Top-Left Live Map Pill */}
      <div className="pointer-events-none absolute top-2.5 left-12 z-[400] bg-white/90 backdrop-blur-xs border border-emerald-200 px-2.5 py-0.5 rounded-full text-[10px] font-black tracking-widest text-emerald-950 uppercase shadow-2xs">
        LIVE MAP
      </div>

      {/* Bottom-Right Open in Google Maps Link for Selected Bin */}
      {activeBin && (
        <a
          href={`https://www.google.com/maps?q=${activeBin.lat},${activeBin.lng}`}
          target="_blank"
          rel="noopener noreferrer"
          className="absolute bottom-2 right-2 z-[400] inline-flex items-center gap-1 bg-white/95 hover:bg-white border border-emerald-200 px-2.5 py-1 rounded-lg text-[10px] font-bold text-emerald-800 shadow-xs transition-colors"
        >
          <span>Google Maps</span>
          <ExternalLink className="w-2.5 h-2.5" />
        </a>
      )}
    </div>
  );
}
