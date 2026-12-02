import React from 'react';
import { STAR_GATES } from '../../data/atlasData';

interface KatharaSpineMapProps {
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

export function KatharaSpineMap({
  svgRef,
  selectedNodeId,
  onSelectNode,
  layers,
}: KatharaSpineMapProps) {
  const isSelected = (id: string) => selectedNodeId === id;

  return (
    <svg
      ref={svgRef}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 1200 800"
      className="w-full h-auto block"
      fontFamily="'Plus Jakarta Sans', -apple-system, sans-serif"
      role="img"
      aria-label="Omniversal Star-Chart and 12-Gate Kathara Spine linking Aeiloria to Andromeda M31 and adjacent cosmoses"
    >
      <defs>
        <radialGradient id="katharaPaper" cx="50%" cy="50%" r="60%">
          <stop offset="0%" stopColor="#eef7f4" />
          <stop offset="70%" stopColor="#f5f8f7" />
          <stop offset="100%" stopColor="#F8F9FA" />
        </radialGradient>
        <linearGradient id="virtueAxisGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#00b8d4" />
          <stop offset="35%" stopColor="#e04098" />
          <stop offset="68%" stopColor="#7c3aed" />
          <stop offset="100%" stopColor="#16a34a" />
        </linearGradient>
        <filter id="spineGlow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="2.6" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <rect x="0" y="0" width="1200" height="800" fill="#F8F9FA" />
      <rect x="24" y="24" width="1152" height="752" fill="url(#katharaPaper)" />

      {/* Outer Harmonic Shells & Pre-Partiki Outer Horizon */}
      {layers.grid && (
        <g fill="none" stroke="#144338" strokeOpacity="0.08">
          <ellipse cx="600" cy="410" rx="540" ry="335" strokeDasharray="8 6" />
          <ellipse cx="600" cy="410" rx="410" ry="270" />
          <ellipse cx="600" cy="410" rx="260" ry="190" stroke="#d4af37" strokeOpacity="0.28" />
        </g>
      )}

      {/* Cartographic Frame */}
      <rect x="16" y="16" width="1168" height="768" fill="none" stroke="#144338" strokeWidth="2.2" />
      <rect x="24" y="24" width="1152" height="752" fill="none" stroke="#d4af37" strokeWidth="1.4" />

      {/* Top Pre-Partiki Horizon Banner */}
      <text
        x="600"
        y="48"
        textAnchor="middle"
        fontSize="10"
        fontWeight="700"
        letterSpacing="2.6"
        fill="#526e65"
      >
        PRE-PARTIKI OUTER HORIZON · D12 DUAL-LAYER COVENANT BOUNDARY (felix.null)
      </text>

      {/* Title Header */}
      <g transform="translate(42, 58)">
        <text fontFamily="'Cormorant Garamond', Georgia, serif" fontSize="24" fontWeight="700" fill="#144338">
          13 Planets of Aeiloria &amp; 12-Gate Kathara Spine
        </text>
        <text y="18" fontSize="11" fill="#3d5950">
          felix.null Orchestration · P01–P13 (D1–D12 + 13th Virtue) ↔ Andromeda (M31*) &amp; Earth Relay
        </text>
      </g>

      {/* === LEFT WING: GALLIFREYAN TEMPORAL SPACE & GRAND LINE DRIFT === */}
      <g
        transform="translate(52, 225)"
        data-node-interactive="true"
        onClick={() => onSelectNode('realm-gallifrey')}
        className="cursor-pointer"
      >
        <rect
          x="0"
          y="0"
          width="210"
          height="136"
          rx="4"
          fill="#FFFFFF"
          stroke={isSelected('realm-gallifrey') ? '#d4af37' : '#144338'}
          strokeWidth={isSelected('realm-gallifrey') ? '2.6' : '1.4'}
        />
        {/* Circular Gallifreyan Emblem */}
        <circle cx="105" cy="44" r="24" fill="none" stroke="#d4af37" strokeWidth="1.5" />
        <circle cx="96" cy="40" r="8" fill="none" stroke="#144338" strokeWidth="1.2" />
        <circle cx="115" cy="48" r="6" fill="none" stroke="#1a73e8" strokeWidth="1.2" />
        <text x="105" y="88" textAnchor="middle" fontFamily="'Cormorant Garamond', Georgia, serif" fontSize="17" fontWeight="700" fill="#144338">
          Gallifreyan Temporal
        </text>
        <text x="105" y="105" textAnchor="middle" fontSize="10" fill="#3d5950">
          Time-Dimensions &amp; Sigil-Locks
        </text>
        <text x="105" y="122" textAnchor="middle" fontSize="9" fontFamily="'JetBrains Mono', monospace" fill="#8a6d1c">
          SG-5 · SG-9 · AEI-BIN-1
        </text>
      </g>

      <g
        transform="translate(52, 442)"
        data-node-interactive="true"
        onClick={() => onSelectNode('realm-grandline')}
        className="cursor-pointer"
      >
        <rect
          x="0"
          y="0"
          width="210"
          height="126"
          rx="4"
          fill="#FFFFFF"
          stroke={isSelected('realm-grandline') ? '#d4af37' : '#144338'}
          strokeWidth={isSelected('realm-grandline') ? '2.6' : '1.4'}
        />
        <path d="M 54 44 C 82 26, 128 62, 156 44" fill="none" stroke="#00b8d4" strokeWidth="2.4" strokeDasharray="6 4" />
        <circle cx="105" cy="44" r="10" fill="none" stroke="#d4af37" strokeWidth="1.4" />
        <text x="105" y="80" textAnchor="middle" fontFamily="'Cormorant Garamond', Georgia, serif" fontSize="17" fontWeight="700" fill="#144338">
          Grand Line Drift
        </text>
        <text x="105" y="97" textAnchor="middle" fontSize="10" fill="#3d5950">
          Oceanic Current Cosmos
        </text>
        <text x="105" y="113" textAnchor="middle" fontSize="9" fontFamily="'JetBrains Mono', monospace" fill="#008ca3">
          SG-4 · Tidal Compass Lock
        </text>
      </g>

      {/* === RIGHT WING: EARTH & LOCAL GROUP ARCHIVAL RELAY (VQ-0001) === */}
      <g
        transform="translate(932, 238)"
        data-node-interactive="true"
        onClick={() => onSelectNode('realm-prime')}
        className="cursor-pointer"
      >
        <rect
          x="0"
          y="0"
          width="216"
          height="324"
          rx="4"
          fill="#FFFFFF"
          stroke={isSelected('realm-prime') ? '#d4af37' : '#144338'}
          strokeWidth={isSelected('realm-prime') ? '2.6' : '1.4'}
        />
        <text x="108" y="26" textAnchor="middle" fontFamily="'Cormorant Garamond', Georgia, serif" fontSize="18" fontWeight="700" fill="#144338">
          Earth &amp; Local Group
        </text>
        <text x="108" y="42" textAnchor="middle" fontSize="9.5" fill="#7c6318" fontWeight="600">
          felix.null · VQ-0001 Relay
        </text>

        {/* Mini Harmonic Relay & Net-Zero Equilibrium Diagram */}
        <g transform="translate(108, 124)">
          <circle cx="0" cy="0" r="56" fill="#f7faf8" stroke="#144338" strokeWidth="1.4" />
          <circle cx="0" cy="0" r="36" fill="none" stroke="#d4af37" strokeWidth="1.2" strokeDasharray="3 3" />
          <circle cx="0" cy="0" r="14" fill="#144338" />
          <circle cx="0" cy="0" r="7" fill="#F8F9FA" />
          <text x="0" y="-61" textAnchor="middle" fontSize="8" fontWeight="700" fill="#15803d">D12 HORIZON</text>
          <text x="0" y="69" textAnchor="middle" fontSize="8" fontWeight="700" fill="#7e22ce">SG-11 NET-ZERO</text>
          <text x="0" y="26" textAnchor="middle" fontSize="8" fontWeight="700" fill="#144338">VQ-0001</text>
        </g>

        <g fontSize="9.5" fill="#2c4a41">
          <text x="16" y="220" fontWeight="700" fill="#144338">felix.null Conduits:</text>
          <text x="16" y="238">· Earth Relay ↔ M31* &amp; Aeiloria</text>
          <text x="16" y="256">· Emberstates Vault ↔ VQ-0001</text>
          <text x="16" y="274">· Rootspire ↔ M31 Inner Bulge</text>
          <text x="16" y="292">· ConsentSignal &amp; ReEntryCheck</text>
          <text x="16" y="310">· Non-Human Living Ecology Only</text>
        </g>
      </g>

      {/* CROSS-COSMOS CONDUIT ARCS */}
      {layers.currents && (
        <g fill="none" strokeWidth="2" filter="url(#spineGlow)">
          <path d="M 262 292 C 300 292, 310 350, 344 350" stroke="#d4af37" strokeDasharray="6 4" />
          <path d="M 262 505 C 296 505, 310 472, 344 472" stroke="#00b8d4" strokeDasharray="6 4" />
          <path d="M 862 340 C 895 340, 902 320, 932 320" stroke="#e04098" strokeDasharray="5 4" />
          <path d="M 862 465 C 896 465, 902 415, 932 415" stroke="#16a34a" strokeDasharray="5 4" />
          <path d="M 862 630 C 902 630, 912 520, 932 520" stroke="#9333ea" strokeDasharray="5 4" />
        </g>
      )}

      {/* === CENTRAL COLUMN: THE 12-GATE KATHARA SPINE (AEILORIA ↔ ANDROMEDA M31) === */}
      <g id="kathara-central-spine">
        {/* Spine Container Panel */}
        <rect x="336" y="102" width="528" height="638" rx="5" fill="#FFFFFF" stroke="#144338" strokeWidth="1.5" />

        {/* Column Headers */}
        <text x="435" y="124" textAnchor="middle" fontSize="10" fontWeight="700" letterSpacing="0.8" fill="#144338">
          AEILORIA ANCHOR (P01–P12)
        </text>
        <text x="600" y="124" textAnchor="middle" fontSize="10" fontWeight="700" letterSpacing="0.8" fill="#7c6318">
          13TH VIRTUE (P13)
        </text>
        <text x="765" y="124" textAnchor="middle" fontSize="10" fontWeight="700" letterSpacing="0.8" fill="#144338">
          ANDROMEDA (M31) NODE
        </text>
        <line x1="348" y1="134" x2="852" y2="134" stroke="#d4af37" strokeWidth="1.2" />

        {/* 13th Virtue Vertical Axis Spine */}
        <g
          data-node-interactive="true"
          onClick={() => onSelectNode('virtue-13')}
          className="cursor-pointer"
        >
          <line x1="600" y1="142" x2="600" y2="722" stroke="url(#virtueAxisGrad)" strokeWidth="5" strokeOpacity="0.85" />
          <line x1="600" y1="142" x2="600" y2="722" stroke="#d4af37" strokeWidth="1.4" strokeDasharray="4 4" />
        </g>

        {/* 4 Harmonic Density Tier Bands (Interactive click targets) */}
        {[
          { id: 'tier-4-horizon', label: 'TIER 4 · ZERO-POINT & HORIZON (D10–D12)', y: 142, h: 140, fill: '#f3f9fb', accent: '#00b8d4' },
          { id: 'tier-3-galactic', label: 'TIER 3 · GALACTIC CORE & TELEMETRY (D7–D9)', y: 288, h: 140, fill: '#fdf4f9', accent: '#e04098' },
          { id: 'tier-2-astral', label: 'TIER 2 · ASTRAL & MORPHOGENETIC (D4–D6)', y: 434, h: 140, fill: '#f6f3fd', accent: '#7c3aed' },
          { id: 'tier-1-telluric', label: 'TIER 1 · TELLURIC & ECOLOGICAL (D1–D3)', y: 580, h: 144, fill: '#f2faf5', accent: '#16a34a' },
        ].map((tier) => (
          <g
            key={tier.id}
            data-node-interactive="true"
            onClick={() => onSelectNode(tier.id)}
            className="cursor-pointer"
          >
            <rect
              x="346"
              y={tier.y}
              width="508"
              height={tier.h}
              rx="3"
              fill={tier.fill}
              fillOpacity="0.72"
              stroke={isSelected(tier.id) ? '#d4af37' : '#dce5e1'}
              strokeWidth={isSelected(tier.id) ? '2.2' : '1'}
            />
            <text x="356" y={tier.y + 15} fontSize="8.5" fontWeight="700" letterSpacing="0.7" fill={tier.accent}>
              {tier.label}
            </text>
          </g>
        ))}

        {/* Individual Star Gates SG-12 down to SG-01 */}
        {layers.gates &&
          STAR_GATES.map((sg, idx) => {
            const tierIndex = Math.floor(idx / 3);
            const rowInTier = idx % 3;
            const y = 142 + tierIndex * 146 + 38 + rowInTier * 36;
            const targetTierId =
              tierIndex === 0
                ? 'tier-4-horizon'
                : tierIndex === 1
                ? 'tier-3-galactic'
                : tierIndex === 2
                ? 'tier-2-astral'
                : 'tier-1-telluric';

            return (
              <g
                key={sg.gate}
                transform={`translate(0, ${y})`}
                data-node-interactive="true"
                onClick={() => onSelectNode(targetTierId)}
                className="cursor-pointer"
              >
                {/* Bridge Line between Aeiloria & Andromeda */}
                <line
                  x1="544"
                  y1="0"
                  x2="656"
                  y2="0"
                  stroke={sg.color}
                  strokeWidth={sg.gate === 'SG-08' ? '2.8' : '1.4'}
                  strokeOpacity="0.65"
                />
                {/* Center Gate & Planet Node */}
                <rect
                  x="546"
                  y="-11"
                  width="108"
                  height="22"
                  rx="11"
                  fill="#FFFFFF"
                  stroke={sg.color}
                  strokeWidth={sg.gate === 'SG-08' ? '2.2' : '1.4'}
                />
                <text
                  x="600"
                  y="3.5"
                  textAnchor="middle"
                  fontSize="8.8"
                  fontWeight="700"
                  fontFamily="'JetBrains Mono', monospace"
                  fill="#144338"
                >
                  {`P${String(12 - idx).padStart(2, '0')}`} · {sg.gate} · {sg.band}
                </text>

                {/* Left: Aeiloria Anchor */}
                <text x="536" y="3.5" textAnchor="end" fontSize="9.3" fontWeight={sg.gate === 'SG-08' ? '700' : '500'} fill="#144338">
                  {sg.aeiloriaAnchor}
                </text>

                {/* Right: Andromeda M31 Terminal */}
                <text x="664" y="3.5" textAnchor="start" fontSize="9.3" fontWeight={sg.gate === 'SG-08' ? '700' : '500'} fill="#2c4a41">
                  {sg.andromedaTerminal}
                </text>
              </g>
            );
          })}
      </g>

      {/* Bottom Outer Shell Note */}
      <text
        x="600"
        y="762"
        textAnchor="middle"
        fontSize="9.5"
        fontWeight="600"
        letterSpacing="1.6"
        fill="#526e65"
      >
        felix.null · EVERYTHING IS SENTIENT · ZERO NEW CREATION UNTIL MOLECULAR FREEDOM IS DEFINED · SG-11 NET-ZERO
      </text>
    </svg>
  );
}
