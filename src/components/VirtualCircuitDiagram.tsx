"use client";

import React, { memo } from "react";
import { motion } from "framer-motion";

/**
 * Interactive Split Hardware Lab:
 * - Left: Precision Wokwi ESP32 + HC-SR04 + Dual LED SVG circuit (matches hardware/wokwi/diagram.json)
 * - Right: Interactive Smart Waste Container + Vertical Distance Slider (synced live with selected node)
 */
const VirtualCircuitDiagram = memo(function VirtualCircuitDiagram({
  distanceCm,
  onDistanceChange,
}: {
  distanceCm: number;
  onDistanceChange: (val: number) => void;
}) {
  const fillPercent = Math.max(0, Math.min(100, 100 - distanceCm));
  const isCritical = fillPercent >= 80;

  const wasteHeightPx = Math.max(8, (fillPercent / 100) * 150);
  const barHex = isCritical ? "#dc2626" : "#059669";

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
      {/* LEFT SIDE: Precision SVG Circuit Diagram */}
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        whileInView={{ opacity: 1, y: 0, scale: 1 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.45, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
        className="lg:col-span-8 bg-[#f7faf8] rounded-xl p-2 sm:p-3 flex items-center justify-center overflow-x-auto"
      >
          <svg
            viewBox="0 0 820 380"
            className="w-full h-auto min-w-[540px] select-none"
            role="img"
            aria-label="ESP32 and HC-SR04 Smart Waste Virtual Circuit Diagram"
          >
            <defs>
              <filter id="glowRed" x="-60%" y="-60%" width="220%" height="220%">
                <feGaussianBlur stdDeviation="7" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <filter id="glowGreen" x="-60%" y="-60%" width="220%" height="220%">
                <feGaussianBlur stdDeviation="7" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <pattern id="transducerGrid" width="6" height="6" patternUnits="userSpaceOnUse">
                <rect width="6" height="6" fill="#334155" />
                <circle cx="3" cy="3" r="1.4" fill="#94a3b8" />
              </pattern>
            </defs>

            <rect width="820" height="380" rx="14" fill="#f7faf8" />

            {/* 1. HC-SR04 ULTRASONIC SENSOR (Top Left) */}
            <g transform="translate(115, 24)">
              <rect x="0" y="0" width="210" height="92" rx="10" fill="#1d4ed8" stroke="#1e3a8a" strokeWidth="2" />
              <circle cx="12" cy="12" r="4" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1" />
              <circle cx="198" cy="12" r="4" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1" />
              <circle cx="12" cy="80" r="4" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1" />
              <circle cx="198" cy="80" r="4" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1" />
              <rect x="85" y="10" width="40" height="14" rx="7" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.2" />

              <circle cx="46" cy="46" r="29" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="2" />
              <circle cx="46" cy="46" r="21" fill="url(#transducerGrid)" stroke="#475569" strokeWidth="1.5" />
              <circle cx="164" cy="46" r="29" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="2" />
              <circle cx="164" cy="46" r="21" fill="url(#transducerGrid)" stroke="#475569" strokeWidth="1.5" />

              <text x="105" y="46" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="800" fontFamily="monospace">
                HC-SR04
              </text>

              {/* 4 Header Pins spaced cleanly: VCC(76), TRIG(96), ECHO(116), GND(136) */}
              {[
                { x: 76, label: "VCC" },
                { x: 96, label: "TRIG" },
                { x: 116, label: "ECHO" },
                { x: 136, label: "GND" },
              ].map((pin) => (
                <g key={pin.label}>
                  <text
                    x={pin.x}
                    y="79"
                    textAnchor="middle"
                    fill="#dbeafe"
                    fontSize="6.5"
                    fontWeight="700"
                    fontFamily="monospace"
                  >
                    {pin.label}
                  </text>
                  <rect x={pin.x - 2.5} y="88" width="5" height="14" rx="1" fill="#eab308" stroke="#a16207" strokeWidth="0.8" />
                </g>
              ))}
            </g>

            {/* Animated Ultrasonic Pulse Arcs */}
            <motion.g
              animate={{ opacity: [0.25, 0.9, 0.25], scale: [0.95, 1.04, 0.95] }}
              transition={{ repeat: Infinity, duration: 1.8, ease: "easeInOut" }}
              style={{ transformOrigin: "82px 70px" }}
            >
              <path d="M 88 52 Q 72 70 88 88" fill="none" stroke="#0284c7" strokeWidth="2" strokeLinecap="round" />
              <path d="M 78 44 Q 56 70 78 96" fill="none" stroke="#38bdf8" strokeWidth="1.8" strokeLinecap="round" strokeDasharray="3 3" />
            </motion.g>
            <text x="58" y="114" textAnchor="middle" fill="#0369a1" fontSize="9.5" fontWeight="700">
              40kHz Sonar
            </text>

            {/* 2. WIRING: HC-SR04 -> ESP32 */}
            <path d="M 191 126 L 191 150 L 145 150 L 145 210 L 295 210" fill="none" stroke="#dc2626" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
            <path d="M 211 126 L 211 165 L 165 165 L 165 240 L 295 240" fill="none" stroke="#2563eb" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
            <path d="M 231 126 L 231 180 L 185 180 L 185 270 L 295 270" fill="none" stroke="#16a34a" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
            <path d="M 251 126 L 251 300 L 295 300" fill="none" stroke="#1e293b" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />

            {/* 3. ESP32 DEVKIT BOARD */}
            <g transform="translate(295, 160)">
              <rect x="0" y="0" width="150" height="190" rx="10" fill="#1e293b" stroke="#0f172a" strokeWidth="2" />
              <rect x="35" y="6" width="80" height="24" rx="4" fill="#0f172a" />
              <path
                d="M 45 24 L 45 12 L 58 12 L 58 24 L 71 24 L 71 12 L 84 12 L 84 24 L 97 24 L 97 12 L 105 12"
                fill="none"
                stroke="#eab308"
                strokeWidth="2"
              />
              <rect x="30" y="38" width="90" height="92" rx="6" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.5" />
              <text x="75" y="82" textAnchor="middle" fill="#1e293b" fontSize="14" fontWeight="900" fontFamily="monospace">
                ESP32
              </text>
              <text x="75" y="98" textAnchor="middle" fill="#475569" fontSize="8.5" fontWeight="700" fontFamily="monospace">
                Wi-Fi + MCU
              </text>
              <rect x="20" y="152" width="18" height="14" rx="3" fill="#475569" />
              <text x="29" y="176" textAnchor="middle" fill="#94a3b8" fontSize="7" fontWeight="700">EN</text>
              <rect x="57" y="166" width="36" height="24" rx="3" fill="#94a3b8" stroke="#64748b" strokeWidth="1.2" />
              <rect x="112" y="152" width="18" height="14" rx="3" fill="#475569" />
              <text x="121" y="176" textAnchor="middle" fill="#94a3b8" fontSize="7" fontWeight="700">BOOT</text>

              {[
                { y: 50, label: "5V", color: "#dc2626" },
                { y: 80, label: "GPIO 5", color: "#2563eb" },
                { y: 110, label: "GPIO 18", color: "#16a34a" },
                { y: 140, label: "GND", color: "#1e293b" },
              ].map((p) => (
                <g key={p.label}>
                  <circle cx="8" cy={p.y} r="4.5" fill="#facc15" stroke="#854d0e" strokeWidth="1.2" />
                  <text x="-10" y={p.y - 6} textAnchor="end" fill={p.color} fontSize="10" fontWeight="800" fontFamily="monospace">
                    {p.label}
                  </text>
                </g>
              ))}

              {[
                { y: 50, label: "GPIO 2", color: "#dc2626" },
                { y: 85, label: "GPIO 4", color: "#16a34a" },
                { y: 140, label: "GND", color: "#1e293b" },
              ].map((p) => (
                <g key={p.label}>
                  <circle cx="142" cy={p.y} r="4.5" fill="#facc15" stroke="#854d0e" strokeWidth="1.2" />
                  <text x="160" y={p.y - 7} textAnchor="start" fill={p.color} fontSize="10" fontWeight="800" fontFamily="monospace">
                    {p.label}
                  </text>
                </g>
              ))}
            </g>

            {/* 4. WIRING: ESP32 -> RESISTORS -> STATUS LEDS */}
            <path d="M 445 210 L 505 210 L 505 110 L 545 110" fill="none" stroke="#dc2626" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
            <line x1="595" y1="110" x2="645" y2="110" stroke="#dc2626" strokeWidth="3" />
            <line x1="445" y1="245" x2="545" y2="245" stroke="#16a34a" strokeWidth="3" strokeLinecap="round" />
            <line x1="595" y1="245" x2="645" y2="245" stroke="#16a34a" strokeWidth="3" />
            <path d="M 445 300 L 665 300 L 665 265" fill="none" stroke="#1e293b" strokeWidth="3" strokeLinejoin="round" />
            <path d="M 520 300 L 520 142 L 665 142 L 665 130" fill="none" stroke="#1e293b" strokeWidth="2.5" strokeLinejoin="round" />
            <circle cx="520" cy="300" r="4" fill="#1e293b" />

            {/* 5. 220Ω RESISTORS */}
            {[
              { y: 110, label: "220Ω" },
              { y: 245, label: "220Ω" },
            ].map((r, idx) => (
              <g key={idx} transform={`translate(545, ${r.y - 9})`}>
                <rect x="0" y="0" width="50" height="18" rx="6" fill="#fef3c7" stroke="#d97706" strokeWidth="1.5" />
                <rect x="10" y="0" width="5" height="18" fill="#dc2626" />
                <rect x="20" y="0" width="5" height="18" fill="#dc2626" />
                <rect x="30" y="0" width="5" height="18" fill="#78350f" />
                <rect x="40" y="0" width="4" height="18" fill="#eab308" />
                <text x="25" y="-5" textAnchor="middle" fill="#64748b" fontSize="8.5" fontWeight="700" fontFamily="monospace">
                  {r.label}
                </text>
              </g>
            ))}

            {/* 6. RED LED */}
            <g transform="translate(640, 72)">
              <line x1="10" y1="38" x2="10" y2="30" stroke="#94a3b8" strokeWidth="3" />
              <line x1="25" y1="58" x2="25" y2="30" stroke="#94a3b8" strokeWidth="3" />
              {isCritical && (
                <motion.circle
                  cx="17.5"
                  cy="16"
                  r="24"
                  fill="#ef4444"
                  opacity={0.35}
                  animate={{ scale: [1, 1.25, 1], opacity: [0.25, 0.5, 0.25] }}
                  transition={{ repeat: Infinity, duration: 1 }}
                />
              )}
              <path
                d="M 5 30 L 5 16 A 12.5 12.5 0 0 1 30 16 L 30 30 Z"
                fill={isCritical ? "#ef4444" : "#fca5a5"}
                stroke="#b91c1c"
                strokeWidth="1.5"
                filter={isCritical ? "url(#glowRed)" : undefined}
                opacity={isCritical ? 1 : 0.45}
              />
              <rect x="2" y="28" width="31" height="5" rx="2" fill="#dc2626" opacity={isCritical ? 1 : 0.5} />
              <rect x="45" y="2" width="120" height="42" rx="10" fill={isCritical ? "#fef2f2" : "#f8fafc"} stroke={isCritical ? "#fca5a5" : "#e2e8f0"} strokeWidth="1.5" />
              <text x="105" y="19" textAnchor="middle" fill={isCritical ? "#b91c1c" : "#64748b"} fontSize="11" fontWeight="800">
                Red LED {isCritical ? "(ON)" : "(OFF)"}
              </text>
              <text x="105" y="34" textAnchor="middle" fill={isCritical ? "#dc2626" : "#94a3b8"} fontSize="10" fontWeight="700" fontFamily="monospace">
                ≥ 80% Critical
              </text>
            </g>

            {/* 7. GREEN LED */}
            <g transform="translate(640, 207)">
              <line x1="10" y1="38" x2="10" y2="30" stroke="#94a3b8" strokeWidth="3" />
              <line x1="25" y1="58" x2="25" y2="30" stroke="#94a3b8" strokeWidth="3" />
              {!isCritical && (
                <motion.circle
                  cx="17.5"
                  cy="16"
                  r="24"
                  fill="#10b981"
                  opacity={0.35}
                  animate={{ scale: [1, 1.2, 1], opacity: [0.25, 0.45, 0.25] }}
                  transition={{ repeat: Infinity, duration: 1.8 }}
                />
              )}
              <path
                d="M 5 30 L 5 16 A 12.5 12.5 0 0 1 30 16 L 30 30 Z"
                fill={!isCritical ? "#10b981" : "#86efac"}
                stroke="#047857"
                strokeWidth="1.5"
                filter={!isCritical ? "url(#glowGreen)" : undefined}
                opacity={!isCritical ? 1 : 0.4}
              />
              <rect x="2" y="28" width="31" height="5" rx="2" fill="#059669" opacity={!isCritical ? 1 : 0.45} />
              <rect x="45" y="2" width="120" height="42" rx="10" fill={!isCritical ? "#ecfdf5" : "#f8fafc"} stroke={!isCritical ? "#6ee7b7" : "#e2e8f0"} strokeWidth="1.5" />
              <text x="105" y="19" textAnchor="middle" fill={!isCritical ? "#065f46" : "#64748b"} fontSize="11" fontWeight="800">
                Green LED {!isCritical ? "(ON)" : "(OFF)"}
              </text>
              <text x="105" y="34" textAnchor="middle" fill={!isCritical ? "#059669" : "#94a3b8"} fontSize="10" fontWeight="700" fontFamily="monospace">
                &lt; 80% Normal
              </text>
            </g>
          </svg>
        </motion.div>

        {/* RIGHT SIDE: Interactive Smart Container + Vertical Distance Slider */}
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.98 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.45, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-4 bg-[#f7faf8] rounded-xl p-4 flex flex-col items-center justify-center"
        >
          <div className="flex items-center justify-center gap-6 sm:gap-8 w-full">
            {/* Smart Container Visual */}
            <div className="relative flex flex-col items-center">
              {/* Top Lid + Ultrasonic Sensor Pod */}
              <div className="relative z-10 flex flex-col items-center">
                <div className="w-10 h-5 rounded-t-lg bg-emerald-950 flex items-center justify-center gap-1.5 px-1.5 shadow-xs">
                  <span className="w-2 h-2 rounded-full bg-emerald-300" />
                  <span className="w-2 h-2 rounded-full bg-emerald-300" />
                </div>
                <div className="w-36 sm:w-40 h-3 rounded-full bg-emerald-900 shadow-sm" />
              </div>

              {/* Transparent Container Body */}
              <div
                className="relative w-32 sm:w-36 h-44 bg-gradient-to-b from-zinc-50 to-zinc-100/90 border-2 border-t-0 border-emerald-200 rounded-b-2xl overflow-hidden flex items-end justify-center shadow-inner"
                style={{ clipPath: "polygon(0 0, 100% 0, 91% 100%, 9% 100%)" }}
              >
                {/* Downward Ultrasonic Sonar Waves from Sensor */}
                <motion.div
                  animate={{ opacity: [0.2, 0.75, 0.2], y: [0, 6, 0] }}
                  transition={{ repeat: Infinity, duration: 1.4, ease: "easeInOut" }}
                  className="absolute top-1 left-1/2 -translate-x-1/2 flex flex-col items-center gap-0.5 pointer-events-none z-10"
                >
                  <span className="w-6 h-1.5 border-b-2 border-sky-400/70 rounded-b-full" />
                  <span className="w-9 h-2 border-b-2 border-sky-400/50 rounded-b-full" />
                </motion.div>

                {/* Animated Realistic Waste Heap */}
                <motion.div
                  animate={{ height: `${wasteHeightPx}px` }}
                  transition={{ type: "spring", stiffness: 130, damping: 18 }}
                  className="relative w-full overflow-hidden"
                >
                  {/* Realistic Trash Pile SVG Texture */}
                  <svg
                    viewBox="0 0 140 160"
                    preserveAspectRatio="none"
                    className="w-full h-full block"
                  >
                    <defs>
                      <linearGradient id="trashHeapGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={isCritical ? "#991b1b" : "#57534e"} />
                        <stop offset="45%" stopColor={isCritical ? "#7f1d1d" : "#44403c"} />
                        <stop offset="100%" stopColor={isCritical ? "#450a0a" : "#292524"} />
                      </linearGradient>
                    </defs>

                    {/* Uneven Organic Trash Mound Base */}
                    <path
                      d="M 0 14 Q 18 4 36 12 T 72 8 T 108 13 T 140 7 L 140 160 L 0 160 Z"
                      fill="url(#trashHeapGrad)"
                    />

                    {/* Crushed Plastic Water Bottle */}
                    <g transform="translate(18, 22) rotate(-18)">
                      <rect x="0" y="6" width="26" height="12" rx="3" fill="#bae6fd" fillOpacity="0.85" stroke="#7dd3fc" strokeWidth="1" />
                      <rect x="26" y="9" width="5" height="6" rx="1" fill="#0284c7" />
                      <line x1="7" y1="7" x2="7" y2="17" stroke="#e0f2fe" strokeWidth="1" />
                      <line x1="16" y1="7" x2="16" y2="17" stroke="#e0f2fe" strokeWidth="1" />
                    </g>

                    {/* Crumpled White Paper Ball 1 */}
                    <polygon
                      points="72,14 86,10 94,20 88,30 74,28 67,20"
                      fill="#f5f5f4"
                      stroke="#d6d3d1"
                      strokeWidth="1"
                    />
                    <path d="M 74 16 L 83 22 L 88 15" fill="none" stroke="#a8a29e" strokeWidth="0.9" />

                    {/* Crushed Soda Can */}
                    <g transform="translate(96, 36) rotate(24)">
                      <rect x="0" y="0" width="22" height="13" rx="2.5" fill="#ef4444" stroke="#fca5a5" strokeWidth="0.8" />
                      <rect x="0" y="0" width="4" height="13" rx="1" fill="#e2e8f0" />
                      <rect x="18" y="0" width="4" height="13" rx="1" fill="#cbd5e1" />
                    </g>

                    {/* Kraft Cardboard Box Scrap */}
                    <g transform="translate(14, 58) rotate(12)">
                      <rect x="0" y="0" width="34" height="22" rx="2" fill="#d97706" fillOpacity="0.85" stroke="#b45309" strokeWidth="1" />
                      <line x1="0" y1="11" x2="34" y2="11" stroke="#92400e" strokeWidth="0.9" />
                    </g>

                    {/* Yellow Organic / Food Wrapper */}
                    <polygon
                      points="60,48 78,43 85,57 68,64 56,56"
                      fill="#facc15"
                      fillOpacity="0.88"
                      stroke="#eab308"
                      strokeWidth="0.8"
                    />

                    {/* Crumpled Newspaper / Bag */}
                    <polygon
                      points="90,74 114,68 122,86 104,96 86,88"
                      fill="#e7e5e4"
                      fillOpacity="0.8"
                      stroke="#a8a29e"
                      strokeWidth="0.9"
                    />
                    <line x1="94" y1="78" x2="112" y2="75" stroke="#78716c" strokeWidth="1" />
                    <line x1="95" y1="84" x2="110" y2="82" stroke="#78716c" strokeWidth="1" />

                    {/* Green Plastic Bag / Leaf Bits */}
                    <ellipse cx="38" cy="104" rx="18" ry="11" fill="#10b981" fillOpacity="0.65" />
                    <polygon
                      points="68,108 92,102 98,120 76,126"
                      fill="#a8a29e"
                      fillOpacity="0.7"
                    />

                    {/* Bottom Dense Trash Layer */}
                    <rect x="0" y="128" width="140" height="32" fill="#1c1917" fillOpacity="0.55" />
                    <circle cx="28" cy="136" r="8" fill="#57534e" />
                    <circle cx="66" cy="142" r="10" fill="#44403c" />
                    <circle cx="106" cy="138" r="9" fill="#78716c" fillOpacity="0.7" />
                  </svg>

                  {/* Critical Red Alert Overlay Tint when >= 80% */}
                  {isCritical && (
                    <div className="absolute inset-0 bg-red-600/20 pointer-events-none animate-pulse" />
                  )}
                </motion.div>

                {/* Crisp Percentage Pill Badge */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-lg font-black font-mono shadow-sm backdrop-blur-xs border ${
                      isCritical
                        ? "bg-red-50/90 text-red-700 border-red-300"
                        : "bg-white/90 text-emerald-950 border-emerald-200"
                    }`}
                  >
                    {fillPercent}%
                  </span>
                </div>
              </div>

              {/* Distance Badge Indicator */}
              <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-mono font-bold text-emerald-900">
                <span>Sensor gap:</span>
                <span className={isCritical ? "text-red-600" : "text-emerald-700"}>
                  {distanceCm} cm
                </span>
              </div>
            </div>

            {/* Vertical Distance Slider */}
            <div className="flex items-center gap-2.5 h-52 select-none">
              {/* Scale Labels (100 cm top, 20 cm critical line, 2 cm bottom) */}
              <div className="relative h-full flex flex-col justify-between text-[10px] font-mono font-bold text-zinc-400 text-right py-0.5">
                <span>100 cm</span>
                <span
                  className="absolute right-0 text-red-600 font-black"
                  style={{ top: "81.6%", transform: "translateY(-50%)" }}
                >
                  20 cm
                </span>
                <span>2 cm</span>
              </div>

              {/* Simple Thin Vertical Slider (Matching Top Sliders) */}
              <div className="relative w-6 h-full flex items-center justify-center">
                <input
                  type="range"
                  min={2}
                  max={100}
                  value={102 - distanceCm}
                  onChange={(e) => onDistanceChange(Math.max(5, Math.min(95, 102 - Number(e.target.value))))}
                  aria-label="Sensor distance in cm"
                  aria-valuetext={`${fillPercent}% full, ${distanceCm} cm distance`}
                  style={{
                    background: `linear-gradient(to right, ${barHex} ${fillPercent}%, #e4e4e7 ${fillPercent}%)`,
                  }}
                  className={`absolute w-52 h-1.5 rounded-full appearance-none cursor-ns-resize -rotate-90 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:shadow-xs [&::-moz-range-thumb]:w-3.5 [&::-moz-range-thumb]:h-3.5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 ${
                    isCritical
                      ? "accent-red-600 [&::-webkit-slider-thumb]:bg-red-600 [&::-moz-range-thumb]:bg-red-600"
                      : "accent-emerald-600 [&::-webkit-slider-thumb]:bg-emerald-600 [&::-moz-range-thumb]:bg-emerald-600"
                  }`}
                />
              </div>
            </div>
          </div>
        </motion.div>
      </div>
  );
});

export default VirtualCircuitDiagram;
