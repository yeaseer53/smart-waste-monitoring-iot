"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MapPin, Crosshair } from "lucide-react";
import { reverseGeocodeLocation } from "@/lib/reverse-geocode";

export interface SelectedLocation {
  lat: number;
  lng: number;
  address: string;
}

interface LocationPickerMapProps {
  value: SelectedLocation | null;
  onChange: (loc: SelectedLocation) => void;
}

// ডিফল্ট সেন্টার: ঢাকা, বাংলাদেশ
const DEFAULT_CENTER: [number, number] = [23.8103, 90.4125];

export default function LocationPickerMap({
  value,
  onChange,
}: LocationPickerMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.CircleMarker | null>(null);
  const [locating, setLocating] = useState(false);

  const updatePoint = async (lat: number, lng: number, label?: string) => {
    const roundedLat = Number(lat.toFixed(6));
    const roundedLng = Number(lng.toFixed(6));

    if (mapInstanceRef.current) {
      mapInstanceRef.current.setView([roundedLat, roundedLng], 14);

      if (!markerRef.current) {
        markerRef.current = L.circleMarker([roundedLat, roundedLng], {
          radius: 9,
          color: "#059669",
          weight: 3,
          fillColor: "#10b981",
          fillOpacity: 0.85,
        }).addTo(mapInstanceRef.current);
      } else {
        markerRef.current.setLatLng([roundedLat, roundedLng]);
      }
    }

    onChange({
      lat: roundedLat,
      lng: roundedLng,
      address: label || `Lat ${roundedLat}, Lng ${roundedLng}`,
    });

    if (!label) {
      const resolved = await reverseGeocodeLocation(roundedLat, roundedLng);
      onChange({
        lat: roundedLat,
        lng: roundedLng,
        address: resolved,
      });
    }
  };

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const initialLat = value?.lat ?? DEFAULT_CENTER[0];
    const initialLng = value?.lng ?? DEFAULT_CENTER[1];

    const map = L.map(mapContainerRef.current).setView(
      [initialLat, initialLng],
      12
    );

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);

    if (value) {
      markerRef.current = L.circleMarker([value.lat, value.lng], {
        radius: 9,
        color: "#059669",
        weight: 3,
        fillColor: "#10b981",
        fillOpacity: 0.85,
      }).addTo(map);
    }

    map.on("click", (e: L.LeafletMouseEvent) => {
      updatePoint(e.latlng.lat, e.latlng.lng);
    });

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        updatePoint(pos.coords.latitude, pos.coords.longitude);
        setLocating(false);
      },
      () => {
        setLocating(false);
      }
    );
  };

  return (
    <div className="w-full space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-bold text-emerald-950 flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5 text-emerald-600" />
          <span>Select Area / Location on Map</span>
        </label>
        <button
          type="button"
          onClick={handleUseCurrentLocation}
          disabled={locating}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
        >
          <Crosshair className="w-3 h-3" />
          <span>{locating ? "Locating..." : "Use My Location"}</span>
        </button>
      </div>

      <div
        ref={mapContainerRef}
        className="w-full h-56 rounded-2xl border border-emerald-200 overflow-hidden z-0"
      />

      <p className="text-[11px] font-mono text-emerald-950/65">
        {value
          ? `Selected: ${value.address} (${value.lat}, ${value.lng})`
          : "Click anywhere on the map to set your location."}
      </p>
    </div>
  );
}