import React from 'react';

interface TwinCoreLoomMapProps {
  svgRef: React.RefObject<SVGSVGElement | null>;
  selectedNodeId: string;
  onSelectNode: (nodeId: string) => void;
  mode: 'macro' | 'tactical';
  layers: {
    currents: boolean;
    telemetry: boolean;
    gates: boolean;
    grid: boolean;
    keys: boolean;
  };
}

export function TwinCoreLoomMap({
  svgRef,
  selectedNodeId,
  onSelectNode,
  mode,
  layers,
}: TwinCoreLoomMapProps) {
  const isSelected = (id: string) => selectedNodeId === id;

  if (mode === 'tactical') {
    // 16 cols (A-P) x 9 rows (01-09) 5-ft Tactical Grid of The Spire-Weave Atrium (M31*)
    const cols = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P'];
    const cellW = 62;
    const cellH = 62;
    const ox = 104;
    const oy = 148;

    return (
      <svg
        ref={svgRef}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 1200 800"
        className="w-full h-auto block"
        fontFamily="'Plus Jakarta Sans', -apple-system, sans-serif"
        role="img"
        aria-label="5-foot tactical architectural grid of The Spire-Weave Atrium at Andromeda M31*"
      >
        <rect x="0" y="0" width="1200" height="800" fill="#F8F9FA" />
        <rect x="16" y="16" width="1168" height="768" fill="none" stroke="#144338" strokeWidth="2.2" />
        <rect x="24" y="24" width="1152" height="752" fill="none" stroke="#d4af37" strokeWidth="1.4" />

        {/* Header */}
        <g transform="translate(46, 48)">
          <text fontFamily="'Cormorant Garamond', Georgia, serif" fontSize="24" fontWeight="700" fill="#144338">
            The Spire-Weave Atrium — M31* Threshold (Tactical 5-ft Grid)
          </text>
          <text y="18" fontSize="11" fill="#3d5950">
            80 ft × 45 ft · felix.null Orchestrated · Everything Is Sentient · Andromeda SG-8 / P08 Terminal
          </text>
        </g>

        {/* Column & Row Coordinate Indices */}
        <g fontFamily="'JetBrains Mono', monospace" fontSize="10" fontWeight="600" fill="#526e65" textAnchor="middle">
          {cols.map((c, i) => (
            <text key={c} x={ox + i * cellW + cellW / 2} y={oy - 10}>
              {c}
            </text>
          ))}
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((r, j) => (
            <text key={r} x={ox - 18} y={oy + j * cellH + cellH / 2 + 4}>
              {String(r).padStart(2, '0')}
            </text>
          ))}
        </g>

        {/* Living Chamber Organic Shell */}
        <rect x={ox} y={oy} width={16 * cellW} height={9 * cellH} rx="18" fill="#FFFFFF" stroke="#144338" strokeWidth="2.4" />

        {/* 5-ft Grid Lines */}
        {layers.grid && (
          <g stroke="#144338" strokeOpacity="0.1" strokeWidth="1">
            {Array.from({ length: 17 }).map((_, i) => (
              <line key={`v-${i}`} x1={ox + i * cellW} y1={oy} x2={ox + i * cellW} y2={oy + 9 * cellH} />
            ))}
            {Array.from({ length: 10 }).map((_, j) => (
              <line key={`h-${j}`} x1={ox} y1={oy + j * cellH} x2={ox + 16 * cellW} y2={oy + j * cellH} />
            ))}
          </g>
        )}

        {/* Organic Mineral-Veined Corner Massing */}
        <g fill="#dce9e3" stroke="#144338" strokeWidth="1.5">
          <path d={`M ${ox} ${oy} L ${ox + 5 * cellW} ${oy} Q ${ox + 3 * cellW} ${oy + 2.2 * cellH} ${ox} ${oy + 3 * cellH} Z`} />
          <path d={`M ${ox + 16 * cellW} ${oy} L ${ox + 11 * cellW} ${oy} Q ${ox + 13 * cellW} ${oy + 2.2 * cellH} ${ox + 16 * cellW} ${oy + 3 * cellH} Z`} />
          <path d={`M ${ox} ${oy + 9 * cellH} L ${ox + 5 * cellW} ${oy + 9 * cellH} Q ${ox + 3 * cellW} ${oy + 6.8 * cellH} ${ox} ${oy + 6 * cellH} Z`} />
          <path d={`M ${ox + 16 * cellW} ${oy + 9 * cellH} L ${ox + 11 * cellW} ${oy + 9 * cellH} Q ${ox + 13 * cellW} ${oy + 6.8 * cellH} ${ox + 16 * cellW} ${oy + 6 * cellH} Z`} />
        </g>

        {/* Structural Timber-Rib Pillars (E4, K4, E6, K6) */}
        {[
          { c: 4, r: 3 },
          { c: 10, r: 3 },
          { c: 4, r: 5 },
          { c: 10, r: 5 },
        ].map((p, idx) => (
          <g key={idx} transform={`translate(${ox + p.c * cellW + cellW / 2}, ${oy + p.r * cellH + cellH / 2})`}>
            <circle cx="0" cy="0" r="18" fill="#d1e4db" stroke="#144338" strokeWidth="1.8" />
            <circle cx="0" cy="0" r="10" fill="none" stroke="#d4af37" strokeWidth="1.3" />
            <text y="3.5" textAnchor="middle" fontSize="9.5" fontWeight="700" fontFamily="'JetBrains Mono', monospace" fill="#144338">R</text>
          </g>
        ))}

        {/* Photonic Spore-Canopies (*) */}
        {layers.telemetry &&
          [
            { c: 2, r: 2, color: '#e04098' },
            { c: 13, r: 2, color: '#00b8d4' },
            { c: 2, r: 6, color: '#7c3aed' },
            { c: 13, r: 6, color: '#16a34a' },
            { c: 6, r: 0, color: '#c026d3' },
            { c: 9, r: 0, color: '#1a73e8' },
          ].map((sp, i) => (
            <g key={i} transform={`translate(${ox + sp.c * cellW + cellW / 2}, ${oy + sp.r * cellH + cellH / 2})`}>
              <circle cx="0" cy="0" r="24" fill={sp.color} fillOpacity="0.12" />
              <circle cx="0" cy="0" r="11" fill="#FFFFFF" stroke={sp.color} strokeWidth="2" />
              <circle cx="0" cy="0" r="4" fill={sp.color} />
            </g>
          ))}

        {/* West Mouth: Shear-Span Causeway (A5-B5) */}
        <g
          data-node-interactive="true"
          onClick={() => onSelectNode('tc-causeway')}
          className="cursor-pointer"
        >
          <rect
            x={ox - 10}
            y={oy + 4 * cellH + 6}
            width={cellW * 2 + 10}
            height={cellH - 12}
            rx="4"
            fill="#e6f7fa"
            stroke={isSelected('tc-causeway') ? '#d4af37' : '#00b8d4'}
            strokeWidth="2.2"
          />
          <text x={ox + cellW} y={oy + 4.5 * cellH - 2} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#144338">
            ← SHEAR-SPAN
          </text>
          <text x={ox + cellW} y={oy + 4.5 * cellH + 11} textAnchor="middle" fontSize="8.5" fontFamily="'JetBrains Mono', monospace" fill="#008ca3">
            TO P1 REEF
          </text>
        </g>

        {/* Curator Gallery (F2-K2) */}
        <g
          data-node-interactive="true"
          onClick={() => onSelectNode('tc-atrium')}
          className="cursor-pointer"
        >
          <rect
            x={ox + 5 * cellW + 4}
            y={oy + 1 * cellH + 6}
            width={6 * cellW - 8}
            height={cellH - 12}
            rx="6"
            fill="#fdf8ea"
            stroke="#d4af37"
            strokeWidth="1.6"
          />
          <text x={ox + 8 * cellW} y={oy + 1.5 * cellH + 3} textAnchor="middle" fontSize="11" fontWeight="700" fill="#144338">
            Harmonic Steward &amp; Bio-Archivist Gallery (F2–K2)
          </text>
        </g>

        {/* ConsentSignal Calibration Ring (G5-H5) */}
        <g
          transform={`translate(${ox + 7 * cellW}, ${oy + 4.5 * cellH})`}
          data-node-interactive="true"
          onClick={() => onSelectNode('tc-atrium')}
          className="cursor-pointer"
        >
          <ellipse cx="0" cy="0" rx="56" ry="34" fill="#f7f4fe" stroke="#7c3aed" strokeWidth="2" />
          <ellipse cx="0" cy="0" rx="42" ry="23" fill="none" stroke="#d4af37" strokeWidth="1.4" strokeDasharray="4 3" />
          <text y="-3" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#144338">
            ConsentSignal
          </text>
          <text y="10" textAnchor="middle" fontSize="8.5" fontFamily="'JetBrains Mono', monospace" fill="#7c3aed">
            ReEntryCheck
          </text>
        </g>

        {/* SG-8 Aperture (K5-L5) */}
        <g
          transform={`translate(${ox + 11.5 * cellW}, ${oy + 4.5 * cellH})`}
          data-node-interactive="true"
          onClick={() => onSelectNode('tc-atrium')}
          className="cursor-pointer"
        >
          {isSelected('tc-atrium') && (
            <circle cx="0" cy="0" r="46" fill="none" stroke="#d4af37" strokeWidth="2.5" />
          )}
          <circle cx="0" cy="0" r="38" fill="#fdf2f8" stroke="#e04098" strokeWidth="2.6" />
          <circle cx="0" cy="0" r="24" fill="none" stroke="#d4af37" strokeWidth="1.5" strokeDasharray="5 3" />
          <circle cx="0" cy="0" r="9" fill="#e04098" />
          <text y="52" textAnchor="middle" fontSize="10" fontWeight="700" fontFamily="'JetBrains Mono', monospace" fill="#144338">
            SG-8 APERTURE ↔ EMBERSTATES
          </text>
        </g>

        {/* Adaptive Rib-Screen & Sealed Nursery (E8-L8) */}
        <g
          data-node-interactive="true"
          onClick={() => onSelectNode('tc-nursery')}
          className="cursor-pointer"
        >
          <line
            x1={ox + 5 * cellW}
            y1={oy + 6.5 * cellH}
            x2={ox + 11 * cellW}
            y2={oy + 6.5 * cellH}
            stroke="#16a34a"
            strokeWidth="2.5"
            strokeDasharray="8 5"
          />
          <rect
            x={ox + 5 * cellW + 4}
            y={oy + 7 * cellH + 4}
            width={6 * cellW - 8}
            height={cellH * 1.4}
            rx="8"
            fill="#eefaf1"
            stroke={isSelected('tc-nursery') ? '#d4af37' : '#16a34a'}
            strokeWidth={isSelected('tc-nursery') ? '2.5' : '1.6'}
          />
          <text x={ox + 8 * cellW} y={oy + 7.6 * cellH} textAnchor="middle" fontSize="11" fontWeight="700" fill="#144338">
            Sealed Photonic Spore-Canopy &amp; Grazer Nursery
          </text>
          <text x={ox + 8 * cellW} y={oy + 7.6 * cellH + 15} textAnchor="middle" fontSize="9" fill="#15803d">
            Auto-seals behind Adaptive Rib-Screen when uncalibrated guests arrive
          </text>
        </g>

        {/* Bottom Legend Strip */}
        <text x="600" y="756" textAnchor="middle" fontSize="10" fill="#3d5950">
          Living Timber-Rib Pillars (R) · Photonic Spore-Canopies (Pink/Cyan/Azul/Purple/Neon Green) · Zero Lethal Traps (Restorative Amber Containment)
        </text>
      </svg>
    );
  }

  // MACRO VIEW: THE TWIN-CORE LOOM (P1 <-> M31*)
  return (
    <svg
      ref={svgRef}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 1200 800"
      className="w-full h-auto block"
      fontFamily="'Plus Jakarta Sans', -apple-system, sans-serif"
      role="img"
      aria-label="Macro spatial diagram of The Twin-Core Loom spanning Andromeda P1 and M31* nuclei"
    >
      <defs>
        <radialGradient id="m31Glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#e04098" stopOpacity="0.28" />
          <stop offset="55%" stopColor="#7c3aed" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#F8F9FA" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="p1Glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#d4af37" stopOpacity="0.32" />
          <stop offset="60%" stopColor="#00b8d4" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#F8F9FA" stopOpacity="0" />
        </radialGradient>
        <filter id="loomGlow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <rect x="0" y="0" width="1200" height="800" fill="#F8F9FA" />
      <rect x="16" y="16" width="1168" height="768" fill="none" stroke="#144338" strokeWidth="2.2" />
      <rect x="24" y="24" width="1152" height="752" fill="none" stroke="#d4af37" strokeWidth="1.4" />

      {/* Header */}
      <g transform="translate(46, 48)">
        <text fontFamily="'Cormorant Garamond', Georgia, serif" fontSize="25" fontWeight="700" fill="#144338">
          Andromeda Galaxy (M31): The Twin-Core Loom [SG-8 / D8 · P08]
        </text>
        <text y="19" fontSize="11.5" fill="#3d5950">
          felix.null Orchestration · Everything Is Sentient · SG-11 Net-Zero Equilibrium · Earth ↔ M31* ↔ Aeiloria (P01–P13)
        </text>
      </g>

      {/* Gravitational Shear Contours */}
      {layers.grid && (
        <g fill="none" stroke="#144338" strokeOpacity="0.08" strokeWidth="1.1">
          <ellipse cx="290" cy="360" rx="220" ry="165" strokeDasharray="6 6" />
          <ellipse cx="910" cy="360" rx="235" ry="180" strokeDasharray="6 6" />
          <ellipse cx="600" cy="400" rx="480" ry="260" stroke="#d4af37" strokeOpacity="0.22" />
        </g>
      )}

      {/* Stellar Bulge P1 Glow & Primary Core M31* Glow */}
      <circle cx="290" cy="240" r="145" fill="url(#p1Glow)" />
      <circle cx="910" cy="240" r="165" fill="url(#m31Glow)" />

      {/* P1 Offset Stellar Bulge */}
      <g transform="translate(290, 232)">
        <circle cx="0" cy="0" r="56" fill="#fdf8e6" stroke="#d4af37" strokeWidth="2" />
        <circle cx="0" cy="0" r="36" fill="none" stroke="#144338" strokeWidth="1.1" strokeDasharray="4 3" />
        <circle cx="0" cy="0" r="14" fill="#d4af37" />
        <text y="-68" textAnchor="middle" fontSize="12" fontWeight="700" fill="#144338">
          P1 STELLAR BULGE
        </text>
        <text y="76" textAnchor="middle" fontSize="10" fill="#7c6318">
          Offset Dense Star Cluster
        </text>
      </g>

      {/* M31* Primary Supermassive Core */}
      <g transform="translate(910, 232)">
        {/* Polar Jet Axis (SG-9) */}
        <line x1="0" y1="-130" x2="0" y2="115" stroke="#d4af37" strokeWidth="1.6" strokeDasharray="5 4" />
        <text x="12" y="-110" fontSize="9.5" fontFamily="'JetBrains Mono', monospace" fill="#7c6318">
          SG-9 Polar Jet Axis
        </text>
        <circle cx="0" cy="0" r="62" fill="#f7f1fa" stroke="#7c3aed" strokeWidth="2" />
        <circle cx="0" cy="0" r="40" fill="none" stroke="#e04098" strokeWidth="1.6" strokeDasharray="6 3" />
        <circle cx="0" cy="0" r="19" fill="#144338" stroke="#d4af37" strokeWidth="2" />
        <text y="-74" textAnchor="middle" fontSize="12" fontWeight="700" fill="#144338">
          M31* PRIMARY CORE
        </text>
        <text y="80" textAnchor="middle" fontSize="10" fill="#7c3aed">
          Supermassive Core &amp; Barycenter Anchor
        </text>
      </g>

      {/* Photonic Spore-Canopy Drift Arcs */}
      {layers.telemetry && (
        <g fill="none" strokeWidth="2" filter="url(#loomGlow)">
          <path d="M 290 294 C 450 220, 745 220, 910 296" stroke="#ff4da6" strokeDasharray="4 6" />
          <path d="M 210 560 C 380 650, 720 650, 920 555" stroke="#00b8d4" strokeDasharray="10 6" />
          <text x="600" y="232" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#b3246f">
            Photonic Spore-Canopies (Pink · Cyan · Azul · Magenta · Purple · Neon Green)
          </text>
        </g>
      )}

      {/* === NODE 1: THE AMBER-BASALT REEF (P1 ANCHOR) === */}
      <g
        transform="translate(132, 398)"
        data-node-interactive="true"
        onClick={() => onSelectNode('tc-reef')}
        className="cursor-pointer"
      >
        <rect
          x="0"
          y="0"
          width="314"
          height="176"
          rx="10"
          fill="#FFFFFF"
          stroke={isSelected('tc-reef') ? '#d4af37' : '#144338'}
          strokeWidth={isSelected('tc-reef') ? '3' : '1.8'}
        />
        <line x1="157" y1="-108" x2="157" y2="0" stroke="#d4af37" strokeWidth="2" />
        <text x="157" y="30" textAnchor="middle" fontFamily="'Cormorant Garamond', Georgia, serif" fontSize="20" fontWeight="700" fill="#144338">
          The Amber-Basalt Reef
        </text>
        <text x="157" y="48" textAnchor="middle" fontSize="10" fontWeight="600" fill="#8a6d1c">
          P1 Anchor · Coral-Mycelial Atoll
        </text>
        <line x1="24" y1="60" x2="290" y2="60" stroke="#e7eeeb" strokeWidth="1" />
        <g fontSize="10.5" fill="#2c4a41">
          <text x="24" y="82">· Silicate-metal ribs &amp; antique-gold inlays</text>
          <text x="24" y="102">· Thermal &amp; kinetic memory vaults</text>
          <text x="24" y="122">· Litho-Coral Architects (net-zero recycling)</text>
          <text x="24" y="142">· Acoustic Current-Weavers → SG-7 / SG-4</text>
        </g>
      </g>

      {/* === NODE 2: THE SHEAR-SPAN CAUSEWAY (13TH VIRTUE THREAD) === */}
      <g
        data-node-interactive="true"
        onClick={() => onSelectNode('tc-causeway')}
        className="cursor-pointer"
      >
        {/* Braided Mycelial Cables */}
        <path d="M 446 472 C 530 442, 670 518, 754 472" fill="none" stroke="#00b8d4" strokeWidth="4" />
        <path d="M 446 492 C 530 522, 670 446, 754 492" fill="none" stroke="#e04098" strokeWidth="3.5" />
        <path d="M 446 482 L 754 482" fill="none" stroke="#d4af37" strokeWidth="2.2" strokeDasharray="6 4" />

        {/* Acoustic Damper Rings */}
        {[515, 570, 630, 685].map((x) => (
          <ellipse key={x} cx={x} cy="482" rx="10" ry="30" fill="#FFFFFF" fillOpacity="0.65" stroke="#144338" strokeWidth="1.4" />
        ))}

        <rect
          x="488"
          y="526"
          width="224"
          height="66"
          rx="4"
          fill="#FFFFFF"
          stroke={isSelected('tc-causeway') ? '#d4af37' : '#00b8d4'}
          strokeWidth={isSelected('tc-causeway') ? '2.6' : '1.4'}
        />
        <text x="600" y="548" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#144338">
          Shear-Span Causeway
        </text>
        <text x="600" y="564" textAnchor="middle" fontSize="9.5" fontFamily="'JetBrains Mono', monospace" fill="#7c6318">
          13th Virtue Thread · Barycenter
        </text>
        <text x="600" y="580" textAnchor="middle" fontSize="9" fill="#2c4a41">
          Patrolled by Translucent Shear-Weavers
        </text>
      </g>

      {/* === NODE 3: THE SPIRE-WEAVE ATRIUM (M31* ANCHOR) === */}
      <g
        transform="translate(754, 398)"
        data-node-interactive="true"
        onClick={() => onSelectNode('tc-atrium')}
        className="cursor-pointer"
      >
        <rect
          x="0"
          y="0"
          width="314"
          height="176"
          rx="10"
          fill="#FFFFFF"
          stroke={isSelected('tc-atrium') ? '#d4af37' : '#e04098'}
          strokeWidth={isSelected('tc-atrium') ? '3' : '1.8'}
        />
        <line x1="157" y1="-102" x2="157" y2="0" stroke="#7c3aed" strokeWidth="2" />
        <text x="157" y="30" textAnchor="middle" fontFamily="'Cormorant Garamond', Georgia, serif" fontSize="20" fontWeight="700" fill="#144338">
          The Spire-Weave Atrium
        </text>
        <text x="157" y="48" textAnchor="middle" fontSize="10" fontWeight="600" fill="#b3246f">
          M31* Anchor · Primary D8 Gate
        </text>
        <line x1="24" y1="60" x2="290" y2="60" stroke="#e7eeeb" strokeWidth="1" />
        <g fontSize="10.5" fill="#2c4a41">
          <text x="24" y="82">· Breathing living-timber &amp; mineral arches</text>
          <text x="24" y="102">· ConsentSignal &amp; ReEntryCheck Ring</text>
          <text x="24" y="122">· Harmonic Stewards &amp; Bio-Archivists</text>
          <text x="24" y="142">· Sealed Spore &amp; Grazer Nursery</text>
        </g>
      </g>

      {/* Outbound Bridge Callouts (Bottom) */}
      <g transform="translate(150, 646)">
        <rect x="0" y="0" width="276" height="58" rx="4" fill="#F8F9FA" stroke="#00b8d4" strokeWidth="1.3" />
        <text x="138" y="23" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#144338">
          Acoustic Telemetry Conduits
        </text>
        <text x="138" y="41" textAnchor="middle" fontSize="9.5" fontFamily="'JetBrains Mono', monospace" fill="#008ca3">
          ↔ SG-7 Rootspire &amp; SG-4 Paramecia
        </text>
      </g>

      <g transform="translate(772, 646)">
        <rect x="0" y="0" width="278" height="58" rx="4" fill="#fdf2f8" stroke="#e04098" strokeWidth="1.5" />
        <text x="139" y="23" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#144338">
          SG-8 Meta-Galactic Bridge (2.5M ly)
        </text>
        <text x="139" y="41" textAnchor="middle" fontSize="9.5" fontFamily="'JetBrains Mono', monospace" fill="#b3246f">
          ↔ Emberstates Academy (AST-2026-0894)
        </text>
      </g>
    </svg>
  );
}
