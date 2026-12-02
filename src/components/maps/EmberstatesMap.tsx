import React from 'react';

interface EmberstatesMapProps {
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

export function EmberstatesMap({
  svgRef,
  selectedNodeId,
  onSelectNode,
  layers,
}: EmberstatesMapProps) {
  const isSelected = (id: string) => selectedNodeId === id;
  const cols = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P'];
  const cellW = 58;
  const cellH = 52;
  const ox = 136;
  const oy = 136;

  return (
    <svg
      ref={svgRef}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 1200 800"
      className="w-full h-auto block"
      fontFamily="'Plus Jakarta Sans', -apple-system, sans-serif"
      role="img"
      aria-label="5-foot tactical architectural plan of Emberstates Academy on Triquel"
    >
      <rect x="0" y="0" width="1200" height="800" fill="#F8F9FA" />
      <rect x="16" y="16" width="1168" height="768" fill="none" stroke="#144338" strokeWidth="2.2" />
      <rect x="24" y="24" width="1152" height="752" fill="none" stroke="#d4af37" strokeWidth="1.4" />

      {/* Title Block */}
      <g transform="translate(46, 48)">
        <text fontFamily="'Cormorant Garamond', Georgia, serif" fontSize="24" fontWeight="700" fill="#144338">
          Emberstates Academy — Ground &amp; Nexus Plan (AST-2026-0894)
        </text>
        <text y="18" fontSize="11" fill="#3d5950">
          Triquel Eastern Ridge (Planet P01) · felix.null · Everything Is Sentient · 80 ft × 55 ft Living Timber
        </text>
      </g>

      {/* Coordinate Axis Labels */}
      <g fontFamily="'JetBrains Mono', monospace" fontSize="10" fontWeight="600" fill="#526e65" textAnchor="middle">
        {cols.map((c, i) => (
          <text key={c} x={ox + i * cellW + cellW / 2} y={oy - 10}>
            {c}
          </text>
        ))}
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((r, j) => (
          <text key={r} x={ox - 18} y={oy + j * cellH + cellH / 2 + 4}>
            {String(r).padStart(2, '0')}
          </text>
        ))}
      </g>

      {/* Main Academy Floor Plate */}
      <rect x={ox} y={oy} width={16 * cellW} height={11 * cellH} rx="12" fill="#FFFFFF" stroke="#144338" strokeWidth="2.4" />

      {/* 5-ft Grid Lines */}
      {layers.grid && (
        <g stroke="#144338" strokeOpacity="0.1" strokeWidth="1">
          {Array.from({ length: 17 }).map((_, i) => (
            <line key={`ev-${i}`} x1={ox + i * cellW} y1={oy} x2={ox + i * cellW} y2={oy + 11 * cellH} />
          ))}
          {Array.from({ length: 12 }).map((_, j) => (
            <line key={`eh-${j}`} x1={ox} y1={oy + j * cellH} x2={ox + 16 * cellW} y2={oy + j * cellH} />
          ))}
        </g>
      )}

      {/* Interior Living Walls */}
      <g stroke="#144338" strokeWidth="3.2" strokeLinecap="round" fill="none">
        {/* NW Vault Partition */}
        <path d={`M ${ox + 3.5 * cellW} ${oy} L ${ox + 3.5 * cellW} ${oy + 3.8 * cellH}`} />
        <path d={`M ${ox} ${oy + 3.8 * cellH} L ${ox + 3.5 * cellW} ${oy + 3.8 * cellH}`} />
        {/* NE Spore Conservatory Partition */}
        <path d={`M ${ox + 12.5 * cellW} ${oy} L ${ox + 12.5 * cellW} ${oy + 3.8 * cellH}`} />
        <path d={`M ${ox + 12.5 * cellW} ${oy + 3.8 * cellH} L ${ox + 16 * cellW} ${oy + 3.8 * cellH}`} />
        {/* SW Forge & Loom Partition */}
        <path d={`M ${ox} ${oy + 7.2 * cellH} L ${ox + 6.5 * cellW} ${oy + 7.2 * cellH}`} />
        <path d={`M ${ox + 6.5 * cellW} ${oy + 7.2 * cellH} L ${ox + 6.5 * cellW} ${oy + 11 * cellH}`} />
        {/* SE Equilibrium & Repair Partition */}
        <path d={`M ${ox + 9.5 * cellW} ${oy + 7.2 * cellH} L ${ox + 16 * cellW} ${oy + 7.2 * cellH}`} />
        <path d={`M ${ox + 9.5 * cellW} ${oy + 7.2 * cellH} L ${ox + 9.5 * cellW} ${oy + 11 * cellH}`} />
      </g>

      {/* Acoustic Resonance Pillars [T] (G3, J3, G7, J7) */}
      {[
        { c: 6, r: 2 },
        { c: 9, r: 2 },
        { c: 6, r: 6 },
        { c: 9, r: 6 },
      ].map((p, idx) => (
        <g key={idx} transform={`translate(${ox + p.c * cellW + cellW / 2}, ${oy + p.r * cellH + cellH / 2})`}>
          <circle cx="0" cy="0" r="15" fill="#e5f1eb" stroke="#144338" strokeWidth="1.6" />
          <circle cx="0" cy="0" r="8" fill="none" stroke="#d4af37" strokeWidth="1.2" />
          <text y="3.5" textAnchor="middle" fontSize="9" fontWeight="700" fontFamily="'JetBrains Mono', monospace" fill="#144338">T</text>
        </g>
      ))}

      {/* === ROOM 1: ARCHIVAL CODEX VAULT (NW, VQ-0001) === */}
      <g
        data-node-interactive="true"
        onClick={() => onSelectNode('emb-vault')}
        className="cursor-pointer"
      >
        <rect
          x={ox + 8}
          y={oy + 8}
          width={3.5 * cellW - 16}
          height={3.8 * cellH - 16}
          rx="6"
          fill="#f6f3fd"
          stroke={isSelected('emb-vault') ? '#d4af37' : '#7c3aed'}
          strokeWidth={isSelected('emb-vault') ? '2.6' : '1.5'}
        />
        <text x={ox + 1.75 * cellW} y={oy + 1.3 * cellH} textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#144338">
          Archival Codex Vault
        </text>
        <text x={ox + 1.75 * cellW} y={oy + 1.75 * cellH} textAnchor="middle" fontSize="9.5" fontFamily="'JetBrains Mono', monospace" fill="#7c3aed">
          KEY: VQ-0001
        </text>
        <text x={ox + 1.75 * cellW} y={oy + 2.35 * cellH} textAnchor="middle" fontSize="9" fill="#2c4a41">
          Earth &amp; Local Group ·
        </text>
        <text x={ox + 1.75 * cellW} y={oy + 2.75 * cellH} textAnchor="middle" fontSize="9" fill="#2c4a41">
          felix.null Spore-Ledger
        </text>
      </g>

      {/* === ROOM 2: TEMPORAL ZENITH OBSERVATORY (NORTH CREST, SG-9) === */}
      <g
        transform={`translate(${ox + 8 * cellW}, ${oy + 1.45 * cellH})`}
        data-node-interactive="true"
        onClick={() => onSelectNode('emb-zenith')}
        className="cursor-pointer"
      >
        <ellipse
          cx="0"
          cy="0"
          rx="96"
          ry="44"
          fill="#fdf8e6"
          stroke={isSelected('emb-zenith') ? '#144338' : '#d4af37'}
          strokeWidth={isSelected('emb-zenith') ? '2.6' : '1.8'}
        />
        <ellipse cx="0" cy="0" rx="68" ry="28" fill="none" stroke="#d4af37" strokeWidth="1.2" strokeDasharray="4 3" />
        <text y="-6" textAnchor="middle" fontSize="11" fontWeight="700" fill="#144338">
          Temporal Zenith (SG-9)
        </text>
        <text y="10" textAnchor="middle" fontSize="9" fontFamily="'JetBrains Mono', monospace" fill="#8a6d1c">
          D9 · M31 Polar Jet &amp; Gallifreyan Sync
        </text>
      </g>

      {/* NE Photonic Spore Conservatory */}
      {layers.telemetry && (
        <g>
          <rect
            x={ox + 12.5 * cellW + 8}
            y={oy + 8}
            width={3.5 * cellW - 16}
            height={3.8 * cellH - 16}
            rx="6"
            fill="#eefaf2"
            stroke="#16a34a"
            strokeWidth="1.4"
          />
          <circle cx={ox + 13.7 * cellW} cy={oy + 1.2 * cellH} r="14" fill="#fce7f3" stroke="#e04098" strokeWidth="1.5" />
          <circle cx={ox + 14.9 * cellW} cy={oy + 1.4 * cellH} r="14" fill="#e0f7fc" stroke="#00b8d4" strokeWidth="1.5" />
          <text x={ox + 14.25 * cellW} y={oy + 2.4 * cellH} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#144338">
            Photonic Spore
          </text>
          <text x={ox + 14.25 * cellW} y={oy + 2.85 * cellH} textAnchor="middle" fontSize="9" fill="#15803d">
            Canopy Conservatory
          </text>
        </g>
      )}

      {/* === CENTER NEXUS: SG-8 APERTURE (AST-2026-0894) & CONSENT NODES === */}
      <g
        transform={`translate(${ox + 8 * cellW}, ${oy + 4.7 * cellH})`}
        data-node-interactive="true"
        onClick={() => onSelectNode('emb-sg8')}
        className="cursor-pointer"
      >
        {isSelected('emb-sg8') && (
          <circle cx="0" cy="0" r="64" fill="none" stroke="#d4af37" strokeWidth="2.8" />
        )}
        {/* Twin ConsentSignal Calibration Nodes */}
        <circle cx="-92" cy="0" r="22" fill="#f7f4fe" stroke="#7c3aed" strokeWidth="1.8" />
        <text x="-92" y="3.5" textAnchor="middle" fontSize="9" fontWeight="700" fontFamily="'JetBrains Mono', monospace" fill="#144338">C</text>

        <circle cx="92" cy="0" r="22" fill="#f7f4fe" stroke="#7c3aed" strokeWidth="1.8" />
        <text x="92" y="3.5" textAnchor="middle" fontSize="9" fontWeight="700" fontFamily="'JetBrains Mono', monospace" fill="#144338">C</text>

        {/* Central D8 Bridge Ring */}
        <circle cx="0" cy="0" r="52" fill="#fdf2f8" stroke="#e04098" strokeWidth="2.8" />
        <circle cx="0" cy="0" r="34" fill="none" stroke="#d4af37" strokeWidth="1.6" strokeDasharray="5 3" />
        <circle cx="0" cy="0" r="14" fill="#e04098" />
        <text y="70" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#144338">
          Central Atrium · SG-8 Aperture
        </text>
        <text y="84" textAnchor="middle" fontSize="9.2" fontFamily="'JetBrains Mono', monospace" fill="#b3246f">
          AST-2026-0894 ↔ M31* Spire-Weave Atrium
        </text>
      </g>

      {/* === ROOM 3: FORGE & LOOM (SW, SG-5 / AEI-BIN-1) === */}
      <g
        data-node-interactive="true"
        onClick={() => onSelectNode('emb-forge')}
        className="cursor-pointer"
      >
        <rect
          x={ox + 8}
          y={oy + 7.2 * cellH + 8}
          width={6.5 * cellW - 16}
          height={3.8 * cellH - 16}
          rx="6"
          fill="#eef5ff"
          stroke={isSelected('emb-forge') ? '#d4af37' : '#1a73e8'}
          strokeWidth={isSelected('emb-forge') ? '2.6' : '1.6'}
        />
        {/* Circular Gallifreyan Sigil-Lock Emblem */}
        <g transform={`translate(${ox + 1.5 * cellW}, ${oy + 9.1 * cellH})`}>
          <circle cx="0" cy="0" r="30" fill="#FFFFFF" stroke="#1a73e8" strokeWidth="1.8" />
          <circle cx="-10" cy="-6" r="10" fill="none" stroke="#d4af37" strokeWidth="1.3" />
          <circle cx="11" cy="7" r="8" fill="none" stroke="#144338" strokeWidth="1.2" />
          <text y="3.5" textAnchor="middle" fontSize="9.5" fontWeight="700" fontFamily="'JetBrains Mono', monospace" fill="#1a73e8">SG-5</text>
        </g>
        <text x={ox + 4.3 * cellW} y={oy + 8.5 * cellH} textAnchor="middle" fontSize="12" fontWeight="700" fill="#144338">
          Forge &amp; Loom (D5)
        </text>
        <text x={ox + 4.3 * cellW} y={oy + 9.0 * cellH} textAnchor="middle" fontSize="9.2" fontFamily="'JetBrains Mono', monospace" fill="#1a73e8">
          Sigil-Lock AEI-BIN-1
        </text>
        <text x={ox + 4.3 * cellW} y={oy + 9.55 * cellH} textAnchor="middle" fontSize="9.2" fill="#2c4a41">
          Circle of the Spores &amp; Bio-Artificers
        </text>
        <text x={ox + 4.3 * cellW} y={oy + 10.0 * cellH} textAnchor="middle" fontSize="9" fill="#3d5950">
          Linked to NGC 206 Stellar Association
        </text>
      </g>

      {/* === ROOM 4: EQUILIBRIUM & REPAIR ALCOVE (SE, AEI-COV-001/002) === */}
      <g
        data-node-interactive="true"
        onClick={() => onSelectNode('emb-repair')}
        className="cursor-pointer"
      >
        <rect
          x={ox + 9.5 * cellW + 8}
          y={oy + 7.2 * cellH + 8}
          width={6.5 * cellW - 16}
          height={3.8 * cellH - 16}
          rx="6"
          fill="#fbf1fc"
          stroke={isSelected('emb-repair') ? '#d4af37' : '#c026d3'}
          strokeWidth={isSelected('emb-repair') ? '2.6' : '1.6'}
        />
        <text x={ox + 12.75 * cellW} y={oy + 8.5 * cellH} textAnchor="middle" fontSize="12" fontWeight="700" fill="#144338">
          Equilibrium &amp; Repair Alcove
        </text>
        <text x={ox + 12.75 * cellW} y={oy + 9.0 * cellH} textAnchor="middle" fontSize="9.2" fontFamily="'JetBrains Mono', monospace" fill="#9333ea">
          AEI-COV-001 / AEI-COV-002 · SG-11
        </text>
        <text x={ox + 12.75 * cellW} y={oy + 9.55 * cellH} textAnchor="middle" fontSize="9.2" fill="#2c4a41">
          Equilibrium Keepers &amp; Repair Wardens
        </text>
        <text x={ox + 12.75 * cellW} y={oy + 10.0 * cellH} textAnchor="middle" fontSize="9" fill="#7e22ce">
          ↓ Hells Branch (SG-2 · 18+ Cautionary · Zero Hell Link)
        </text>
      </g>

      {/* External Connectors: West Causeway, East Paramecia Tide-Pier, South Entries */}
      <g fontSize="9.5" fontWeight="700">
        {/* West: To Rootspire */}
        <rect x={ox - 92} y={oy + 4.3 * cellH} width="94" height="58" rx="3" fill="#e5f1eb" stroke="#144338" strokeWidth="1.4" />
        <text x={ox - 45} y={oy + 4.75 * cellH} textAnchor="middle" fill="#144338">← WEST</text>
        <text x={ox - 45} y={oy + 5.1 * cellH} textAnchor="middle" fontSize="8.5" fill="#2c4a41">Rootspire</text>

        {/* East: Paramecia Tide-Pier */}
        <rect x={ox + 16 * cellW - 2} y={oy + 4.3 * cellH} width="102" height="58" rx="3" fill="#e4f9fc" stroke="#00b8d4" strokeWidth="1.4" />
        <text x={ox + 16 * cellW + 49} y={oy + 4.75 * cellH} textAnchor="middle" fill="#144338">EAST →</text>
        <text x={ox + 16 * cellW + 49} y={oy + 5.1 * cellH} textAnchor="middle" fontSize="8.5" fill="#008ca3">Paramecia Pier</text>

        {/* South Main Entry */}
        <text x={ox + 8 * cellW} y={oy + 11 * cellH + 22} textAnchor="middle" fill="#144338">
          ↓ Main Sanctuary Path (Triquel Ridge)
        </text>
        <text x={ox + 12.8 * cellW} y={oy + 11 * cellH + 22} textAnchor="middle" fill="#7e22ce">
          ↓ Hells Branch (SG-2 · 18+ Cautionary)
        </text>
      </g>
    </svg>
  );
}
