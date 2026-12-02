import React from 'react';

interface ParameciaMapProps {
  svgRef: React.RefObject<SVGSVGElement | null>;
  selectedNodeId: string;
  onSelectNode: (nodeId: string) => void;
  layers: {
    currents: boolean;
    telemetry: boolean;
    gates: boolean;
    grid: boolean;
    keys: boolean;
  };
}

export function ParameciaMap({
  svgRef,
  selectedNodeId,
  onSelectNode,
  layers,
}: ParameciaMapProps) {
  const isSelected = (id: string) => selectedNodeId === id;

  return (
    <svg
      ref={svgRef}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 1200 800"
      className="w-full h-auto block"
      fontFamily="'Plus Jakarta Sans', -apple-system, sans-serif"
      role="img"
      aria-label="Axonometric regional map of Paramecia showing Triquel and Whisperwoods as separate islands"
    >
      <defs>
        <radialGradient id="parameciaSea" cx="50%" cy="48%" r="58%">
          <stop offset="0%" stopColor="#e6f7f5" />
          <stop offset="60%" stopColor="#f0f6f5" />
          <stop offset="100%" stopColor="#F8F9FA" />
        </radialGradient>

        <linearGradient id="triquelLand" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#e5f1eb" />
          <stop offset="55%" stopColor="#d1e4db" />
          <stop offset="100%" stopColor="#bdd6ca" />
        </linearGradient>

        <linearGradient id="triquelCliff" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#89ab9c" />
          <stop offset="100%" stopColor="#4f7465" />
        </linearGradient>

        <linearGradient id="whisperLand" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#e4f5ea" />
          <stop offset="60%" stopColor="#cce8d6" />
          <stop offset="100%" stopColor="#b4d9c2" />
        </linearGradient>

        <linearGradient id="whisperCliff" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#7ba88d" />
          <stop offset="100%" stopColor="#446d55" />
        </linearGradient>

        <linearGradient id="rootspireGrad" x1="0%" y1="100%" x2="0%" y2="0%">
          <stop offset="0%" stopColor="#144338" />
          <stop offset="45%" stopColor="#266351" />
          <stop offset="80%" stopColor="#7c3aed" />
          <stop offset="100%" stopColor="#e04098" />
        </linearGradient>

        <linearGradient id="trenchGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#144338" stopOpacity="0.06" />
          <stop offset="50%" stopColor="#144338" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#144338" stopOpacity="0.06" />
        </linearGradient>

        <filter id="bioGlow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="3.2" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Luminous Off-White Base — Zero #000000 */}
      <rect x="0" y="0" width="1200" height="800" fill="#F8F9FA" />
      <rect x="26" y="26" width="1148" height="748" fill="url(#parameciaSea)" />

      {/* Subtle Axonometric Two-Point Grid */}
      {layers.grid && (
        <g stroke="#144338" strokeOpacity="0.065" strokeWidth="1">
          <path d="M 28 190 L 1172 440" />
          <path d="M 28 310 L 1172 560" />
          <path d="M 28 430 L 1172 680" />
          <path d="M 28 550 L 960 772" />
          <path d="M 220 28 L 1172 250" />
          <path d="M 28 650 L 1172 400" />
          <path d="M 28 530 L 1172 280" />
          <path d="M 28 410 L 1172 160" />
          <path d="M 28 290 L 920 28" />
          <path d="M 280 772 L 1172 550" />
        </g>
      )}

      {/* Double Cartographic Border (#144338 + #d4af37) */}
      <rect x="16" y="16" width="1168" height="768" fill="none" stroke="#144338" strokeWidth="2.2" />
      <rect x="24" y="24" width="1152" height="752" fill="none" stroke="#d4af37" strokeWidth="1.4" />
      <g fill="#F8F9FA" stroke="#d4af37" strokeWidth="1.4">
        <circle cx="24" cy="24" r="7" />
        <circle cx="1176" cy="24" r="7" />
        <circle cx="24" cy="776" r="7" />
        <circle cx="1176" cy="776" r="7" />
        <circle cx="24" cy="24" r="2.5" fill="#144338" stroke="none" />
        <circle cx="1176" cy="24" r="2.5" fill="#144338" stroke="none" />
        <circle cx="24" cy="776" r="2.5" fill="#144338" stroke="none" />
        <circle cx="1176" cy="776" r="2.5" fill="#144338" stroke="none" />
      </g>

      {/* Title Cartouche (Top Left) */}
      <g transform="translate(42, 42)">
        <rect x="0" y="0" width="490" height="72" rx="3" fill="#F8F9FA" fillOpacity="0.94" stroke="#d4af37" strokeWidth="1.3" />
        <text x="16" y="27" fontFamily="'Cormorant Garamond', Georgia, serif" fontSize="22" fontWeight="700" letterSpacing="0.8" fill="#144338">
          POINT 0 · PARAMECIA LIVING WORLD
        </text>
        <text x="16" y="46" fontSize="11.5" fontWeight="600" letterSpacing="0.6" fill="#1b4d3e">
          Paramecia Ocean — Triquel &amp; Whisperwoods (Separate Islands)
        </text>
        <text x="16" y="62" fontSize="10" fill="#7c6318">
          Orchestrated by felix.null · Everything Is Sentient · SG-11 Net-Zero Equilibrium
        </text>
      </g>

      {/* D1-D12 + 13th Virtue Harmonic Frequency Scale (Top Right) */}
      <g transform="translate(612, 42)">
        <rect x="0" y="0" width="546" height="58" rx="3" fill="#F8F9FA" fillOpacity="0.94" stroke="#144338" strokeWidth="1.1" />
        <text x="14" y="18" fontSize="9.5" fontWeight="700" letterSpacing="0.7" fill="#144338">
          KATHARA HARMONIC SPECTRUM (D1–D12 + 13TH VIRTUE)
        </text>
        <line x1="14" y1="32" x2="532" y2="32" stroke="#d4af37" strokeWidth="1.4" />
        <g fontSize="9" fontWeight="600" fontFamily="'JetBrains Mono', monospace" textAnchor="middle" fill="#144338">
          {[
            { label: 'D1', x: 26, c: '#144338' },
            { label: 'D2', x: 66, c: '#9333ea' },
            { label: 'D3', x: 106, c: '#16a34a' },
            { label: 'D4', x: 146, c: '#00b8d4' },
            { label: 'D5', x: 186, c: '#1a73e8' },
            { label: 'D6', x: 226, c: '#7c3aed' },
            { label: 'D7', x: 266, c: '#c026d3' },
            { label: 'D8', x: 306, c: '#e04098' },
            { label: 'D9', x: 346, c: '#d4af37' },
            { label: 'D10', x: 386, c: '#00b8d4' },
            { label: 'D11', x: 426, c: '#1b4d3e' },
            { label: 'D12', x: 466, c: '#144338' },
          ].map((tick) => (
            <g key={tick.label}>
              <line x1={tick.x} y1="26" x2={tick.x} y2="38" stroke={tick.c} strokeWidth="2.2" />
              <text x={tick.x} y="50" fill="#2c4a41">{tick.label}</text>
            </g>
          ))}
          <circle cx="512" cy="32" r="6" fill="#d4af37" stroke="#144338" strokeWidth="1.2" />
          <text x="512" y="50" fill="#7c6318" fontWeight="700">13V</text>
        </g>
      </g>

      {/* Clickable Ocean Hit Area */}
      <g
        data-node-interactive="true"
        onClick={() => onSelectNode('paramecia-sea')}
        className="cursor-pointer"
      >
        <text
          x="590"
          y="144"
          textAnchor="middle"
          fontFamily="'Cormorant Garamond', Georgia, serif"
          fontSize="21"
          fontWeight="700"
          letterSpacing="9"
          fill="#144338"
          fillOpacity="0.34"
        >
          PARAMECIA · SENTIENT PRIMORDIAL OCEAN
        </text>
      </g>

      {/* BIOLUMINESCENT OCEAN CURRENTS (SG-4) */}
      {layers.currents && (
        <g fill="none" strokeLinecap="round" filter="url(#bioGlow)">
          {/* Northern Pelagic Sweep */}
          <path
            d="M 65 255 C 235 190, 420 215, 595 195 C 760 175, 950 140, 1135 170"
            stroke="#00cfe8"
            strokeWidth="3.2"
            strokeOpacity="0.72"
            strokeDasharray="16 8 4 8"
          />
          {/* Central Strait Current separating Triquel & Whisperwoods */}
          <path
            d="M 520 690 C 565 565, 585 450, 610 340 C 632 245, 675 180, 745 130"
            stroke="#1a73e8"
            strokeWidth="2.8"
            strokeOpacity="0.62"
            strokeDasharray="18 9"
          />
          {/* Equatorial Bioluminescent Current */}
          <path
            d="M 68 555 C 240 605, 455 565, 608 455 C 745 355, 920 530, 1132 480"
            stroke="#22c55e"
            strokeWidth="2.6"
            strokeOpacity="0.62"
            strokeDasharray="12 9"
          />
          {/* Southern Abyssal Undercurrent */}
          <path
            d="M 110 685 C 330 725, 540 685, 765 620 C 920 575, 1030 595, 1135 565"
            stroke="#00b8d4"
            strokeWidth="2.2"
            strokeOpacity="0.48"
            strokeDasharray="8 10"
          />
        </g>
      )}

      {/* MYCELIAL & BIO-ACOUSTIC TELEMETRY ARCS BETWEEN THE TWO SEPARATE ISLANDS */}
      {layers.telemetry && (
        <g fill="none" strokeLinecap="round" filter="url(#bioGlow)">
          <path
            d="M 412 422 C 530 392, 665 372, 792 385"
            stroke="#ff4da6"
            strokeWidth="2.4"
            strokeDasharray="5 6"
          />
          <path
            d="M 305 335 C 505 268, 695 275, 868 330"
            stroke="#7c3aed"
            strokeWidth="2"
            strokeDasharray="4 7"
          />
          <path
            d="M 455 468 C 585 478, 705 455, 815 415"
            stroke="#c026d3"
            strokeWidth="1.8"
            strokeOpacity="0.78"
            strokeDasharray="3 6"
          />
          <text
            x="632"
            y="348"
            textAnchor="middle"
            fontSize="9.5"
            fontWeight="600"
            fill="#8b1e68"
            letterSpacing="0.4"
          >
            felix.null Live Bio-Acoustic &amp; Mycelial Telemetry Across Open Sea
          </text>
        </g>
      )}

      {/* === OCEAN ANCHOR: SG-10 PELAGIC STANDING WAVE WELL (NORTH) === */}
      {layers.gates && (
        <g
          transform="translate(598, 206)"
          data-node-interactive="true"
          onClick={() => onSelectNode('paramecia-sg10')}
          className="cursor-pointer"
        >
          {isSelected('paramecia-sg10') && (
            <ellipse cx="0" cy="0" rx="64" ry="29" fill="none" stroke="#d4af37" strokeWidth="2.5" />
          )}
          <ellipse cx="0" cy="0" rx="54" ry="22" fill="#e0f7fc" fillOpacity="0.72" stroke="#00b8d4" strokeWidth="1.8" />
          <ellipse cx="0" cy="0" rx="35" ry="14" fill="none" stroke="#d4af37" strokeWidth="1.4" strokeDasharray="4 3" />
          <ellipse cx="0" cy="0" rx="16" ry="7" fill="#1a73e8" fillOpacity="0.25" stroke="#1a73e8" strokeWidth="1.5" />
          <circle cx="0" cy="0" r="3.5" fill="#144338" />
          <text x="0" y="-28" textAnchor="middle" fontSize="10.5" fontWeight="700" fontFamily="'JetBrains Mono', monospace" fill="#144338">
            SG-10 (D10)
          </text>
          <text x="0" y="36" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#1b4d3e">
            Pelagic Standing Wave Well
          </text>
        </g>
      )}

      {/* === OCEAN ANCHOR: SG-4 ASTRAL-TIDAL CURRENT NODE (CENTRAL STRAIT) === */}
      {layers.gates && (
        <g
          transform="translate(612, 448)"
          data-node-interactive="true"
          onClick={() => onSelectNode('paramecia-sg4')}
          className="cursor-pointer"
        >
          {isSelected('paramecia-sg4') && (
            <circle cx="0" cy="0" r="24" fill="none" stroke="#d4af37" strokeWidth="2.4" />
          )}
          <circle cx="0" cy="0" r="16" fill="#e4f9fc" fillOpacity="0.9" stroke="#00b8d4" strokeWidth="2" />
          <circle cx="0" cy="0" r="9" fill="none" stroke="#1a73e8" strokeWidth="1.4" strokeDasharray="3 2" />
          <circle cx="0" cy="0" r="3.5" fill="#00a8c6" />
          <text x="0" y="30" textAnchor="middle" fontSize="10" fontWeight="700" fontFamily="'JetBrains Mono', monospace" fill="#144338">
            SG-4 (D4)
          </text>
          <text x="0" y="42" textAnchor="middle" fontSize="9" fill="#1b4d3e">
            Astral-Tidal Drift · AEI-BIN-1
          </text>
        </g>
      )}

      {/* === OCEAN ANCHOR: SG-1 ABYSSAL TELLURIC TRENCH (SOUTH) === */}
      {layers.gates && (
        <g
          transform="translate(555, 675)"
          data-node-interactive="true"
          onClick={() => onSelectNode('paramecia-sg1')}
          className="cursor-pointer"
        >
          {isSelected('paramecia-sg1') && (
            <ellipse cx="0" cy="0" rx="94" ry="28" fill="none" stroke="#d4af37" strokeWidth="2.4" />
          )}
          <path
            d="M -86 0 C -45 -18, 45 -18, 86 0 C 45 20, -45 20, -86 0 Z"
            fill="url(#trenchGrad)"
            stroke="#144338"
            strokeWidth="1.4"
            strokeDasharray="6 4"
          />
          <path d="M -52 0 C -20 -8, 20 -8, 52 0 C 20 8, -20 8, -52 0 Z" fill="#144338" fillOpacity="0.22" />
          <text x="0" y="-22" textAnchor="middle" fontSize="10" fontWeight="700" fontFamily="'JetBrains Mono', monospace" fill="#144338">
            SG-1 (D1) · ABYSSAL TRENCH
          </text>
          <text x="0" y="30" textAnchor="middle" fontSize="9" fill="#3d5950">
            Telluric Sub-Strata Grounding · Non-Navigable
          </text>
        </g>
      )}

      {/* =====================================================================
          ISLAND 1: TRIQUEL (LEFT / SOUTHWEST THIRD — DISTINCT ISLAND)
         ===================================================================== */}
      <g id="island-triquel">
        {/* Littoral Shoal Ripples */}
        <path
          d="M 88 455 C 90 365, 165 290, 295 276 C 415 262, 515 322, 535 415 C 555 505, 480 618, 345 642 C 215 664, 86 545, 88 455 Z"
          fill="none"
          stroke="#00b8d4"
          strokeWidth="1.2"
          strokeOpacity="0.45"
          strokeDasharray="6 5"
        />
        <path
          d="M 102 452 C 106 372, 178 306, 296 292 C 408 280, 500 335, 518 418 C 536 498, 468 602, 342 624 C 222 644, 99 535, 102 452 Z"
          fill="none"
          stroke="#144338"
          strokeWidth="1"
          strokeOpacity="0.22"
        />

        {/* Axonometric Elevated Cliff Base (2-point thickness) */}
        <path
          d="M 118 456 C 122 530, 224 624, 340 606 C 448 590, 508 498, 500 426 L 500 446 C 508 518, 448 610, 340 626 C 224 644, 122 550, 118 476 Z"
          fill="url(#triquelCliff)"
          stroke="#144338"
          strokeWidth="1.4"
        />

        {/* Main Island Landmass */}
        <path
          data-node-interactive="true"
          onClick={() => onSelectNode('triquel-island')}
          className="cursor-pointer"
          d="M 118 456 C 122 376, 190 315, 296 304 C 398 294, 486 346, 500 426 C 508 498, 448 590, 340 606 C 224 624, 122 530, 118 456 Z"
          fill="url(#triquelLand)"
          stroke={isSelected('triquel-island') ? '#d4af37' : '#144338'}
          strokeWidth={isSelected('triquel-island') ? '3' : '2'}
        />

        {/* Subtle Topographic Contours on Triquel */}
        <path
          d="M 164 446 C 174 388, 225 344, 300 336 C 378 328, 444 370, 454 430 C 460 482, 412 548, 336 562 C 254 576, 158 504, 164 446 Z"
          fill="none"
          stroke="#144338"
          strokeWidth="1"
          strokeOpacity="0.24"
        />
        <path
          d="M 218 436 C 226 396, 260 368, 304 364 C 350 360, 392 388, 396 426 C 400 462, 366 504, 322 512 C 272 522, 214 474, 218 436 Z"
          fill="none"
          stroke="#d4af37"
          strokeWidth="1.1"
          strokeOpacity="0.55"
        />

        {/* Island 1 Title Banner */}
        <g
          transform="translate(152, 262)"
          data-node-interactive="true"
          onClick={() => onSelectNode('triquel-island')}
          className="cursor-pointer"
        >
          <rect x="0" y="0" width="168" height="32" rx="2" fill="#F8F9FA" fillOpacity="0.95" stroke="#144338" strokeWidth="1.2" />
          <text x="84" y="15" textAnchor="middle" fontFamily="'Cormorant Garamond', Georgia, serif" fontSize="16" fontWeight="700" letterSpacing="2" fill="#144338">
            TRIQUEL
          </text>
          <text x="84" y="26" textAnchor="middle" fontSize="8.5" fontWeight="600" fill="#7c6318" letterSpacing="0.8">
            ISLAND I · PARAMECIA
          </text>
        </g>

        {/* Internal Living Mycelial Pathways on Triquel */}
        <g fill="none" stroke="#144338" strokeWidth="1.5" strokeOpacity="0.45" strokeDasharray="4 3">
          <path d="M 294 405 C 340 412, 378 418, 415 416" />
          <path d="M 294 432 C 296 478, 308 518, 326 550" />
          <path d="M 418 446 C 402 492, 368 532, 344 552" />
        </g>

        {/* --- LANDMARK 1A: ROOTSPIRE (CENTRAL VERTICAL SPINE, SG-6 / SG-7 / 13V) --- */}
        <g
          transform="translate(292, 412)"
          data-node-interactive="true"
          onClick={() => onSelectNode('triquel-rootspire')}
          className="cursor-pointer"
        >
          {isSelected('triquel-rootspire') && (
            <ellipse cx="0" cy="-22" rx="44" ry="66" fill="none" stroke="#d4af37" strokeWidth="2.4" strokeDasharray="5 3" />
          )}
          {/* 13th Virtue Vertical Axis Ray */}
          <line x1="0" y1="-108" x2="0" y2="34" stroke="#d4af37" strokeWidth="1.8" strokeDasharray="4 3" />
          {/* Organic Root Buttresses */}
          <path d="M -32 16 C -16 6, -8 -10, 0 -82 C 8 -10, 16 6, 32 16 C 14 22, -14 22, -32 16 Z" fill="url(#rootspireGrad)" stroke="#144338" strokeWidth="1.5" />
          {/* Crystalline-Wood Spiral Ribs */}
          <path d="M -14 10 C -8 -16, -5 -42, 0 -80 C 5 -42, 8 -16, 14 10" fill="none" stroke="#d4af37" strokeWidth="1.2" />
          {/* SG-6 Lower Heartwood Ring */}
          <ellipse cx="0" cy="-14" rx="22" ry="8" fill="none" stroke="#7c3aed" strokeWidth="2" filter="url(#bioGlow)" />
          {/* SG-7 Crown Spire Halo */}
          <ellipse cx="0" cy="-76" rx="18" ry="7" fill="#fdf2f8" fillOpacity="0.65" stroke="#c026d3" strokeWidth="2" filter="url(#bioGlow)" />
          <circle cx="0" cy="-82" r="4.5" fill="#e04098" stroke="#144338" strokeWidth="1" />

          <text x="-38" y="-56" textAnchor="end" fontSize="11.5" fontWeight="700" fill="#144338">
            Rootspire
          </text>
          <text x="-38" y="-43" textAnchor="end" fontSize="9" fontFamily="'JetBrains Mono', monospace" fill="#7c3aed">
            SG-6 · SG-7 · 13V
          </text>
          {layers.keys && (
            <text x="-38" y="-31" textAnchor="end" fontSize="8.5" fill="#3d5950">
              Mycelial Phase-Root
            </text>
          )}
        </g>

        {/* --- LANDMARK 1B: EMBERSTATES ACADEMY (EASTERN RIDGE, SG-8 / SG-5 / SG-9) --- */}
        <g
          transform="translate(422, 424)"
          data-node-interactive="true"
          onClick={() => onSelectNode('triquel-emberstates')}
          className="cursor-pointer"
        >
          {isSelected('triquel-emberstates') && (
            <circle cx="0" cy="0" r="40" fill="none" stroke="#d4af37" strokeWidth="2.5" />
          )}
          {/* Living Woven Organic Domes (Zero sci-fi metal) */}
          <ellipse cx="0" cy="4" rx="30" ry="18" fill="#f7fbf9" stroke="#144338" strokeWidth="1.5" />
          {/* Circular Gallifreyan Sigil-Lock Rings */}
          <circle cx="0" cy="0" r="24" fill="none" stroke="#d4af37" strokeWidth="1.4" />
          <circle cx="-11" cy="-6" r="8" fill="#fdf2f8" stroke="#e04098" strokeWidth="1.5" />
          <circle cx="12" cy="-5" r="7" fill="#eff6ff" stroke="#1a73e8" strokeWidth="1.5" />
          <circle cx="0" cy="8" r="9" fill="#faf5ff" stroke="#7c3aed" strokeWidth="1.5" />
          {/* SG-8 Core Beacon */}
          <circle cx="0" cy="0" r="5" fill="#e04098" stroke="#144338" strokeWidth="1.2" filter="url(#bioGlow)" />

          <rect x="-46" y="-44" width="142" height="31" rx="2" fill="#F8F9FA" fillOpacity="0.92" stroke="#d4af37" strokeWidth="1" />
          <text x="25" y="-30" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#144338">
            Emberstates Academy
          </text>
          <text x="25" y="-18" textAnchor="middle" fontSize="8.5" fontFamily="'JetBrains Mono', monospace" fill="#b3246f">
            SG-8 · AST-2026-0894
          </text>
          {layers.keys && (
            <text x="24" y="34" textAnchor="middle" fontSize="8.5" fill="#2c4a41">
              SG-5 · SG-9 · Gallifreyan Lock
            </text>
          )}
        </g>

        {/* --- LANDMARK 1C: HELLS BRANCH (SOUTHERN GEOTHERMAL ROOT-CAVERNS, SG-2) --- */}
        <g
          transform="translate(328, 558)"
          data-node-interactive="true"
          onClick={() => onSelectNode('triquel-hells-branch')}
          className="cursor-pointer"
        >
          {isSelected('triquel-hells-branch') && (
            <ellipse cx="0" cy="0" rx="44" ry="24" fill="none" stroke="#d4af37" strokeWidth="2.4" />
          )}
          <path
            d="M -34 2 C -22 -14, 22 -14, 34 2 C 20 16, -20 16, -34 2 Z"
            fill="#f4eaf8"
            stroke="#144338"
            strokeWidth="1.5"
          />
          <path d="M -22 2 C -10 -7, 10 -7, 22 2 C 10 9, -10 9, -22 2 Z" fill="#c026d3" fillOpacity="0.22" stroke="#9333ea" strokeWidth="1.4" />
          <circle cx="0" cy="2" r="4" fill="#c026d3" stroke="#144338" strokeWidth="1" />
          <text x="0" y="29" textAnchor="middle" fontSize="11" fontWeight="700" fill="#144338">
            Hells Branch (18+ Cautionary)
          </text>
          <text x="0" y="41" textAnchor="middle" fontSize="8.8" fontFamily="'JetBrains Mono', monospace" fill="#7e22ce">
            SG-2 (D2 · P02) · Zero Hell Connection
          </text>
          {layers.keys && (
            <text x="0" y="53" textAnchor="middle" fontSize="8.5" fill="#3d5950">
              Mature 18+ Cautionary · AEI-COV-001/002
            </text>
          )}
        </g>
      </g>

      {/* =====================================================================
          ISLAND 2: WHISPERWOODS (RIGHT / NORTHEAST THIRD — SEPARATE ISLAND!)
         ===================================================================== */}
      <g id="island-whisperwoods">
        {/* Distinct Open-Water Littoral Shoals */}
        <path
          d="M 738 378 C 745 288, 838 228, 955 232 C 1068 236, 1142 308, 1138 398 C 1134 486, 1036 550, 918 548 C 804 546, 730 462, 738 378 Z"
          fill="none"
          stroke="#22c55e"
          strokeWidth="1.3"
          strokeOpacity="0.48"
          strokeDasharray="6 5"
        />
        <path
          d="M 754 380 C 760 298, 845 244, 952 248 C 1056 252, 1124 316, 1120 396 C 1116 476, 1026 534, 918 532 C 814 530, 748 456, 754 380 Z"
          fill="none"
          stroke="#144338"
          strokeWidth="1"
          strokeOpacity="0.22"
        />

        {/* Axonometric Cliff Base */}
        <path
          d="M 770 384 C 774 454, 834 514, 922 516 C 1020 518, 1102 464, 1104 396 L 1104 416 C 1102 484, 1020 538, 922 536 C 834 534, 774 474, 770 404 Z"
          fill="url(#whisperCliff)"
          stroke="#144338"
          strokeWidth="1.4"
        />

        {/* Main Separate Island Landmass */}
        <path
          data-node-interactive="true"
          onClick={() => onSelectNode('whisperwoods-island')}
          className="cursor-pointer"
          d="M 770 384 C 774 310, 852 260, 950 264 C 1044 268, 1106 326, 1104 396 C 1102 464, 1020 518, 922 516 C 834 514, 774 454, 770 384 Z"
          fill="url(#whisperLand)"
          stroke={isSelected('whisperwoods-island') ? '#d4af37' : '#144338'}
          strokeWidth={isSelected('whisperwoods-island') ? '3' : '2'}
        />

        {/* Island 2 Title Banner */}
        <g
          transform="translate(860, 212)"
          data-node-interactive="true"
          onClick={() => onSelectNode('whisperwoods-island')}
          className="cursor-pointer"
        >
          <rect x="0" y="0" width="184" height="32" rx="2" fill="#F8F9FA" fillOpacity="0.95" stroke="#144338" strokeWidth="1.2" />
          <text x="92" y="15" textAnchor="middle" fontFamily="'Cormorant Garamond', Georgia, serif" fontSize="16" fontWeight="700" letterSpacing="1.8" fill="#144338">
            WHISPERWOODS
          </text>
          <text x="92" y="26" textAnchor="middle" fontSize="8.5" fontWeight="600" fill="#15803d" letterSpacing="0.8">
            ISLAND II · SEPARATE SANCTUARY
          </text>
        </g>

        {/* Living Canopy Clusters & Hügelkultur Terraces */}
        <g
          data-node-interactive="true"
          onClick={() => onSelectNode('whisperwoods-island')}
          className="cursor-pointer"
        >
          {/* Hügelkultur Sanctuary Mounds */}
          <ellipse cx="855" cy="435" rx="34" ry="15" fill="#d9f0e0" stroke="#144338" strokeWidth="1.1" />
          <ellipse cx="855" cy="431" rx="22" ry="9" fill="none" stroke="#16a34a" strokeWidth="1.2" />
          <ellipse cx="1015" cy="432" rx="36" ry="16" fill="#e9f5ec" stroke="#144338" strokeWidth="1.1" />
          <ellipse cx="1015" cy="428" rx="22" ry="9" fill="none" stroke="#d4af37" strokeWidth="1.2" />

          {/* Wildlife Corridor Winding Spine */}
          <path
            d="M 816 392 C 865 362, 922 396, 976 376 C 1018 360, 1054 388, 1068 412"
            fill="none"
            stroke="#16a34a"
            strokeWidth="2.2"
            strokeDasharray="4 4"
          />

          {/* Sentient Luminous Organic Canopy Crowns (Pink, Purple, Neon Green) */}
          {[
            { cx: 834, cy: 344, r: 24, stroke: '#16a34a', fill: '#dcfce7' },
            { cx: 882, cy: 318, r: 26, stroke: '#7c3aed', fill: '#f3e8ff' },
            { cx: 992, cy: 318, r: 25, stroke: '#e04098', fill: '#fce7f3' },
            { cx: 1044, cy: 356, r: 22, stroke: '#16a34a', fill: '#dcfce7' },
            { cx: 938, cy: 462, r: 20, stroke: '#7c3aed', fill: '#f3e8ff' },
          ].map((tree, idx) => (
            <g key={idx}>
              <circle cx={tree.cx} cy={tree.cy} r={tree.r} fill={tree.fill} fillOpacity="0.82" stroke="#144338" strokeWidth="1.2" />
              <circle cx={tree.cx} cy={tree.cy} r={tree.r * 0.56} fill="none" stroke={tree.stroke} strokeWidth="1.5" />
              <circle cx={tree.cx} cy={tree.cy} r="3" fill={tree.stroke} />
            </g>
          ))}

          {/* SG-3 (D3 Physical-Ecological) Aperture */}
          <g transform="translate(942, 384)">
            <circle cx="0" cy="0" r="24" fill="#F8F9FA" fillOpacity="0.9" stroke="#16a34a" strokeWidth="2.2" filter="url(#bioGlow)" />
            <circle cx="0" cy="0" r="15" fill="none" stroke="#d4af37" strokeWidth="1.5" strokeDasharray="4 2" />
            <circle cx="0" cy="0" r="6" fill="#e04098" stroke="#144338" strokeWidth="1.2" />
            <text x="0" y="-30" textAnchor="middle" fontSize="11" fontWeight="700" fontFamily="'JetBrains Mono', monospace" fill="#144338">
              SG-3 (D3)
            </text>
          </g>

          {/* Portal Key Callout Box on Whisperwoods */}
          {layers.keys && (
            <g transform="translate(796, 476)">
              <rect x="0" y="0" width="286" height="32" rx="2" fill="#F8F9FA" fillOpacity="0.94" stroke="#16a34a" strokeWidth="1.2" />
              <text x="143" y="13" textAnchor="middle" fontSize="9.2" fontWeight="700" fill="#144338">
                Shire Project Biomes · Hügelkultur Guilds
              </text>
              <text x="143" y="25" textAnchor="middle" fontSize="8.8" fontFamily="'JetBrains Mono', monospace" fill="#15803d">
                Key: Bio-Acoustic Spore-Chord + ConsentSignal
              </text>
            </g>
          )}
        </g>
      </g>

      {/* =====================================================================
          SPECIALIZED TIDAL COMPASS ROSE (AEI-BIN-1) IN OPEN WATER
         ===================================================================== */}
      <g transform="translate(625, 560)">
        <circle cx="0" cy="0" r="46" fill="#F8F9FA" fillOpacity="0.82" stroke="#d4af37" strokeWidth="1.5" />
        <circle cx="0" cy="0" r="36" fill="none" stroke="#144338" strokeWidth="1" strokeDasharray="2 3" />
        <circle cx="0" cy="0" r="18" fill="none" stroke="#00b8d4" strokeWidth="1.1" />
        {/* 8-point antique-gold & emerald rose */}
        <polygon points="0,-42 6,-6 0,0 -6,-6" fill="#144338" />
        <polygon points="0,42 6,6 0,0 -6,6" fill="#d4af37" />
        <polygon points="42,0 6,6 0,0 6,-6" fill="#144338" />
        <polygon points="-42,0 -6,6 0,0 -6,-6" fill="#d4af37" />
        <polygon points="26,-26 4,-1 0,0 1,-4" fill="#d4af37" />
        <polygon points="-26,-26 -1,-4 0,0 -4,-1" fill="#144338" />
        <polygon points="26,26 1,4 0,0 4,1" fill="#144338" />
        <polygon points="-26,26 -4,1 0,0 -1,4" fill="#d4af37" />
        <circle cx="0" cy="0" r="4" fill="#F8F9FA" stroke="#144338" strokeWidth="1.4" />
        <text x="0" y="-50" textAnchor="middle" fontSize="10" fontWeight="700" fill="#144338">N</text>
        <text x="0" y="60" textAnchor="middle" fontSize="8.5" fontFamily="'JetBrains Mono', monospace" fill="#7c6318">
          AEI-BIN-1 TIDAL ROSE
        </text>
      </g>

      {/* =====================================================================
          CARTOGRAPHIC LEGEND (BOTTOM RIGHT)
         ===================================================================== */}
      <g transform="translate(762, 606)">
        <rect x="0" y="0" width="396" height="150" rx="3" fill="#F8F9FA" fillOpacity="0.95" stroke="#144338" strokeWidth="1.2" />
        <line x1="0" y1="28" x2="396" y2="28" stroke="#d4af37" strokeWidth="1.2" />
        <text x="14" y="18" fontSize="10.5" fontWeight="700" letterSpacing="0.8" fill="#144338">
          CARTOGRAPHIC LEGEND · SEPARATE GEOGRAPHIC ENTITIES
        </text>

        <g fontSize="9.8" fill="#2c4a41">
          <rect x="14" y="40" width="14" height="10" rx="1" fill="#d1e4db" stroke="#144338" strokeWidth="1.2" />
          <text x="36" y="49"><tspan fontWeight="700" fill="#144338">Triquel (Island I):</tspan> Rootspire, Emberstates, Hells Branch</text>

          <rect x="14" y="61" width="14" height="10" rx="1" fill="#cce8d6" stroke="#16a34a" strokeWidth="1.2" />
          <text x="36" y="70"><tspan fontWeight="700" fill="#144338">Whisperwoods (Island II):</tspan> Separate island · Shire Biomes (SG-3)</text>

          <line x1="14" y1="88" x2="28" y2="88" stroke="#00b8d4" strokeWidth="2.6" strokeDasharray="5 3" />
          <text x="36" y="91"><tspan fontWeight="700" fill="#144338">Paramecia Ocean:</tspan> Sentient sea currents (SG-1, SG-4, SG-10)</text>

          <line x1="14" y1="109" x2="28" y2="109" stroke="#ff4da6" strokeWidth="2.2" strokeDasharray="3 3" />
          <text x="36" y="112"><tspan fontWeight="700" fill="#144338">Mycelial Telemetry:</tspan> Inter-island bio-acoustic link</text>

          <circle cx="21" cy="131" r="4.5" fill="#e04098" stroke="#d4af37" strokeWidth="1.3" />
          <text x="36" y="134"><tspan fontWeight="700" fill="#144338">Star Gate Conduit:</tspan> ConsentSignal &amp; Dual-Layer Covenant gated</text>
        </g>
      </g>

      {/* Bottom Left Scale & Canon Note */}
      <g transform="translate(42, 718)">
        <rect x="0" y="0" width="468" height="38" rx="2" fill="#F8F9FA" fillOpacity="0.94" stroke="#d4af37" strokeWidth="1.1" />
        <text x="12" y="16" fontSize="9.5" fontWeight="700" fill="#144338">
          felix.null CANON · EVERYTHING IS SENTIENT · NON-HUMAN LIVING ARCHITECTURE
        </text>
        <text x="12" y="30" fontSize="8.8" fill="#3d5950">
          ConsentSignal · ReEntryCheck · Zero new creation until molecular freedom is defined · SG-11 Net-Zero
        </text>
      </g>
    </svg>
  );
}
