import React from 'react';
import { REALMSPACE_NODES, RealmspaceNode } from '../../data/realmspaceData';

export interface GreatWheelLayers {
  reflections: boolean;
  transitive: boolean;
  inner: boolean;
  outer: boolean;
  farRealm: boolean;
}

interface GreatWheelMapProps {
  svgRef: React.RefObject<SVGSVGElement | null>;
  selectedNodeId: string;
  onSelectNode: (id: string) => void;
  layers: GreatWheelLayers;
}

export function GreatWheelMap({
  svgRef,
  selectedNodeId,
  onSelectNode,
  layers,
}: GreatWheelMapProps) {
  const cx = 600;
  const cy = 408;

  const isSelected = (id: string) => selectedNodeId === id;
  const outerPlanes: RealmspaceNode[] = REALMSPACE_NODES.filter(
    (n) => n.category === 'Outer Plane' && typeof n.wheelAngleDeg === 'number'
  );

  const outerRadius = 292;

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 1200 800"
      className="w-full h-full select-none"
      role="img"
      aria-label="Forgotten Realms 5e Great Wheel and Realmspace Cosmology Map"
    >
      <defs>
        <radialGradient id="gwPaperGrad" cx="50%" cy="50%" r="58%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="72%" stopColor="#F8F9FA" />
          <stop offset="100%" stopColor="#EDF2F0" />
        </radialGradient>
        <radialGradient id="astralWash" cx="50%" cy="50%" r="50%">
          <stop offset="55%" stopColor="#1d4ed8" stopOpacity="0.03" />
          <stop offset="85%" stopColor="#1d4ed8" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#1d4ed8" stopOpacity="0.02" />
        </radialGradient>
      </defs>

      {/* Archival Ground */}
      <rect x="0" y="0" width="1200" height="800" fill="#F8F9FA" />
      <rect x="20" y="20" width="1160" height="760" fill="url(#gwPaperGrad)" />

      {/* Double Archival Border */}
      <rect x="16" y="16" width="1168" height="768" fill="none" stroke="#144338" strokeWidth="2.2" />
      <rect x="24" y="24" width="1152" height="752" fill="none" stroke="#d4af37" strokeWidth="1.2" />

      {/* Title Header (Top-Left) */}
      <g transform="translate(42, 54)">
        <text
          fontFamily="'Cormorant Garamond', Georgia, serif"
          fontSize="24"
          fontWeight="700"
          fill="#144338"
        >
          Realmspace &amp; The Great Wheel
        </text>
        <text y="18" fontSize="11" fill="#3d5950">
          Forgotten Realms 5e Cosmology · Isolated Reference Plate (Separate from Aeiloria)
        </text>
      </g>

      {/* === 5. FAR REALM OUTER RIM (OUTSIDE THE GREAT WHEEL) === */}
      {layers.farRealm && (
        <g
          data-node-interactive="true"
          onClick={() => onSelectNode('far-realm')}
          className="cursor-pointer"
        >
          <ellipse
            cx={cx}
            cy={cy}
            rx="532"
            ry="346"
            fill="none"
            stroke={isSelected('far-realm') ? '#be185d' : '#9d174d'}
            strokeWidth={isSelected('far-realm') ? '3' : '1.4'}
            strokeDasharray="10 6 3 6"
            strokeOpacity={isSelected('far-realm') ? '0.95' : '0.45'}
          />
          <text
            x={cx}
            y="47"
            textAnchor="middle"
            fontSize="10"
            fontWeight="700"
            letterSpacing="2.8"
            fill="#9d174d"
          >
            THE FAR REALM · OUTSIDE THE GREAT WHEEL COSMOLOGY (ABERRANT RIFTS)
          </text>
        </g>
      )}

      {/* === 2. ASTRAL SEA EXPANSE RING === */}
      {layers.transitive && (
        <g
          data-node-interactive="true"
          onClick={() => onSelectNode('astral')}
          className="cursor-pointer"
        >
          <circle
            cx={cx}
            cy={cy}
            r="254"
            fill="url(#astralWash)"
            stroke={isSelected('astral') ? '#1d4ed8' : '#1d4ed8'}
            strokeWidth={isSelected('astral') ? '2.6' : '1'}
            strokeOpacity={isSelected('astral') ? '0.9' : '0.35'}
            strokeDasharray="6 4"
          />
          <text
            x={cx + 158}
            y={cy - 188}
            fontSize="9.5"
            fontWeight="700"
            letterSpacing="1.1"
            fill="#1d4ed8"
          >
            ASTRAL SEA · COLOR POOLS
          </text>
        </g>
      )}

      {/* === 3. INNER PLANES RING (ELEMENTAL + ENERGY ENVELOPE) === */}
      {layers.inner && (
        <g>
          {/* Positive & Negative Energy Envelope */}
          <circle
            cx={cx}
            cy={cy}
            r="196"
            fill="none"
            stroke={isSelected('energy-planes') ? '#a16207' : '#d4af37'}
            strokeWidth={isSelected('energy-planes') ? '2.6' : '1.2'}
            strokeDasharray="4 4"
            data-node-interactive="true"
            onClick={() => onSelectNode('energy-planes')}
            className="cursor-pointer"
          />
          {/* Elemental Chaos Rim */}
          <circle
            cx={cx}
            cy={cy}
            r="166"
            fill="none"
            stroke={isSelected('elem-chaos') ? '#d97706' : '#b45309'}
            strokeWidth={isSelected('elem-chaos') ? '2.6' : '1.1'}
            strokeOpacity="0.6"
            data-node-interactive="true"
            onClick={() => onSelectNode('elem-chaos')}
            className="cursor-pointer"
          />

          {/* Four Cardinal Elemental Planes */}
          {[
            { id: 'elem-air', label: 'AIR', x: cx, y: cy - 166, color: '#0284c7' },
            { id: 'elem-fire', label: 'FIRE', x: cx + 166, y: cy, color: '#dc2626' },
            { id: 'elem-earth', label: 'EARTH', x: cx, y: cy + 166, color: '#78350f' },
            { id: 'elem-water', label: 'WATER', x: cx - 166, y: cy, color: '#0369a1' },
          ].map((el) => (
            <g
              key={el.id}
              transform={`translate(${el.x}, ${el.y})`}
              data-node-interactive="true"
              onClick={() => onSelectNode(el.id)}
              className="cursor-pointer"
            >
              <circle
                r="21"
                fill="#FFFFFF"
                stroke={isSelected(el.id) ? '#d4af37' : el.color}
                strokeWidth={isSelected(el.id) ? '3' : '1.6'}
              />
              <text
                y="3.5"
                textAnchor="middle"
                fontSize="8.5"
                fontWeight="700"
                fontFamily="'JetBrains Mono', monospace"
                fill={el.color}
              >
                {el.label}
              </text>
            </g>
          ))}

          {/* Energy & Chaos Clickable Labels */}
          <g
            transform={`translate(${cx - 142}, ${cy - 134})`}
            data-node-interactive="true"
            onClick={() => onSelectNode('energy-planes')}
            className="cursor-pointer"
          >
            <rect
              x="-58"
              y="-12"
              width="116"
              height="22"
              rx="4"
              fill="#FFFFFF"
              stroke={isSelected('energy-planes') ? '#d4af37' : '#cbd5d1'}
              strokeWidth={isSelected('energy-planes') ? '2' : '1'}
            />
            <text y="3" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#8a6d1c">
              + / − ENERGY PLANES
            </text>
          </g>

          <g
            transform={`translate(${cx + 142}, ${cy + 134})`}
            data-node-interactive="true"
            onClick={() => onSelectNode('elem-chaos')}
            className="cursor-pointer"
          >
            <rect
              x="-56"
              y="-12"
              width="112"
              height="22"
              rx="4"
              fill="#FFFFFF"
              stroke={isSelected('elem-chaos') ? '#d4af37' : '#d97706'}
              strokeWidth={isSelected('elem-chaos') ? '2' : '1'}
            />
            <text y="3" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#b45309">
              ELEMENTAL CHAOS
            </text>
          </g>
        </g>
      )}

      {/* === 2B. BORDER / DEEP ETHEREAL RING === */}
      {layers.transitive && (
        <g
          data-node-interactive="true"
          onClick={() => onSelectNode('ethereal')}
          className="cursor-pointer"
        >
          <circle
            cx={cx}
            cy={cy}
            r="116"
            fill="#0e7490"
            fillOpacity="0.05"
            stroke={isSelected('ethereal') ? '#0e7490' : '#0e7490'}
            strokeWidth={isSelected('ethereal') ? '2.6' : '1.2'}
            strokeDasharray="3 3"
          />
          <text
            x={cx}
            y={cy - 101}
            textAnchor="middle"
            fontSize="8.5"
            fontWeight="700"
            letterSpacing="0.8"
            fill="#0e7490"
          >
            ETHEREAL PLANE
          </text>
        </g>
      )}

      {/* === 1. PARALLEL REFLECTIONS: FEYWILD, SHADOWFELL & ABEIR === */}
      {layers.reflections && (
        <g>
          {/* Feywild Echo (Left) */}
          <g
            transform={`translate(${cx - 68}, ${cy})`}
            data-node-interactive="true"
            onClick={() => onSelectNode('feywild')}
            className="cursor-pointer"
          >
            <circle
              r="34"
              fill="#dcfce7"
              fillOpacity="0.85"
              stroke={isSelected('feywild') ? '#d4af37' : '#16a34a'}
              strokeWidth={isSelected('feywild') ? '3' : '1.6'}
            />
            <text y="-2" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#14532d">
              Feywild
            </text>
            <text y="10" textAnchor="middle" fontSize="7.5" fill="#166534">
              Faerie Echo
            </text>
          </g>

          {/* Shadowfell Mirror (Right) */}
          <g
            transform={`translate(${cx + 68}, ${cy})`}
            data-node-interactive="true"
            onClick={() => onSelectNode('shadowfell')}
            className="cursor-pointer"
          >
            <circle
              r="34"
              fill="#ede9fe"
              fillOpacity="0.9"
              stroke={isSelected('shadowfell') ? '#d4af37' : '#4c1d95'}
              strokeWidth={isSelected('shadowfell') ? '3' : '1.6'}
            />
            <text y="-2" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#3b0764">
              Shadowfell
            </text>
            <text y="10" textAnchor="middle" fontSize="7.5" fill="#4c1d95">
              Shadow Mirror
            </text>
          </g>

          {/* Abeir Twin World (South Overlapping Orbit) */}
          <g
            transform={`translate(${cx}, ${cy + 66})`}
            data-node-interactive="true"
            onClick={() => onSelectNode('abeir')}
            className="cursor-pointer"
          >
            <ellipse
              rx="42"
              ry="20"
              fill="#fef3c7"
              fillOpacity="0.92"
              stroke={isSelected('abeir') ? '#144338' : '#b45309'}
              strokeWidth={isSelected('abeir') ? '2.6' : '1.5'}
              strokeDasharray="4 2"
            />
            <text y="3" textAnchor="middle" fontSize="9" fontWeight="700" fill="#78350f">
              Abeir (Twin)
            </text>
          </g>
        </g>
      )}

      {/* === PRIME MATERIAL CORE: TORIL & REALMSPACE === */}
      <g
        transform={`translate(${cx}, ${cy})`}
        data-node-interactive="true"
        onClick={() => onSelectNode('toril-realmspace')}
        className="cursor-pointer"
      >
        <circle
          r="40"
          fill="#144338"
          stroke={isSelected('toril-realmspace') ? '#d4af37' : '#1b6b5c'}
          strokeWidth={isSelected('toril-realmspace') ? '3.5' : '2'}
        />
        <circle r="33" fill="none" stroke="#d4af37" strokeWidth="1" strokeOpacity="0.55" />
        <text
          y="-3"
          textAnchor="middle"
          fontFamily="'Cormorant Garamond', Georgia, serif"
          fontSize="16"
          fontWeight="700"
          fill="#F8F9FA"
        >
          Toril
        </text>
        <text
          y="12"
          textAnchor="middle"
          fontSize="8"
          fontFamily="'JetBrains Mono', monospace"
          fill="#d4af37"
        >
          REALMSPACE
        </text>
      </g>

      {/* === 4. THE 16 ALIGNMENT-BASED OUTER PLANES WHEEL === */}
      {layers.outer && (
        <g>
          {/* Great Wheel Brass Rim */}
          <circle
            cx={cx}
            cy={cy}
            r={outerRadius}
            fill="none"
            stroke="#144338"
            strokeWidth="1.6"
            strokeOpacity="0.35"
          />
          <circle
            cx={cx}
            cy={cy}
            r={outerRadius - 12}
            fill="none"
            stroke="#d4af37"
            strokeWidth="1"
            strokeOpacity="0.45"
          />

          {/* 16 Clickable Outer Plane Nodes */}
          {outerPlanes.map((plane) => {
            const rad = ((plane.wheelAngleDeg! - 90) * Math.PI) / 180;
            const px = cx + Math.cos(rad) * outerRadius;
            const py = cy + Math.sin(rad) * outerRadius;
            const labelDist = outerRadius + 30;
            const lx = cx + Math.cos(rad) * labelDist;
            const ly = cy + Math.sin(rad) * labelDist;
            const anchor =
              Math.abs(Math.cos(rad)) < 0.15
                ? 'middle'
                : Math.cos(rad) > 0
                ? 'start'
                : 'end';
            const selected = isSelected(plane.id);

            return (
              <g
                key={plane.id}
                data-node-interactive="true"
                onClick={() => onSelectNode(plane.id)}
                className="cursor-pointer"
              >
                <line
                  x1={cx + Math.cos(rad) * 254}
                  y1={cy + Math.sin(rad) * 254}
                  x2={px}
                  y2={py}
                  stroke={selected ? '#d4af37' : '#94a3b8'}
                  strokeWidth={selected ? '2' : '0.8'}
                  strokeOpacity="0.5"
                />
                <circle
                  cx={px}
                  cy={py}
                  r={selected ? '16' : '12.5'}
                  fill="#FFFFFF"
                  stroke={selected ? '#d4af37' : plane.accentColor}
                  strokeWidth={selected ? '3.2' : '2'}
                />
                <circle cx={px} cy={py} r="4.5" fill={plane.accentColor} />
                <text
                  x={lx}
                  y={ly - 1}
                  textAnchor={anchor}
                  fontSize="10"
                  fontWeight={selected ? '700' : '600'}
                  fill={selected ? '#144338' : '#244038'}
                >
                  {plane.name.replace(' (Baator)', '').replace(' (Arvandor)', '')}
                </text>
                <text
                  x={lx}
                  y={ly + 10}
                  textAnchor={anchor}
                  fontSize="8"
                  fontFamily="'JetBrains Mono', monospace"
                  fill="#64748b"
                >
                  {plane.alignmentOrBand.split(' ')[0]}
                </text>
              </g>
            );
          })}
        </g>
      )}

      {/* === SIDE HUB CALLOUTS: SIGIL & OUTLANDS, FUGUE PLANE, STAIRCASE & YGGDRASIL === */}
      {/* Left Top: Sigil & The Outlands */}
      <g
        transform="translate(42, 166)"
        data-node-interactive="true"
        onClick={() => onSelectNode('sigil-outlands')}
        className="cursor-pointer"
      >
        <rect
          width="192"
          height="96"
          rx="5"
          fill="#FFFFFF"
          stroke={isSelected('sigil-outlands') ? '#d4af37' : '#144338'}
          strokeWidth={isSelected('sigil-outlands') ? '2.6' : '1.4'}
        />
        <text
          x="14"
          y="24"
          fontFamily="'Cormorant Garamond', Georgia, serif"
          fontSize="16"
          fontWeight="700"
          fill="#144338"
        >
          Sigil &amp; The Outlands
        </text>
        <text x="14" y="40" fontSize="9.5" fontFamily="'JetBrains Mono', monospace" fill="#8a6d1c">
          CITY OF DOORS · HUB
        </text>
        <text x="14" y="58" fontSize="9" fill="#3d5950">
          Keyed doors to Waterdeep,
        </text>
        <text x="14" y="72" fontSize="9" fill="#3d5950">
          Silverymoon, Candlekeep &amp;
        </text>
        <text x="14" y="86" fontSize="9" fill="#3d5950">
          all 16 Outer Planes.
        </text>
      </g>

      {/* Left Bottom: Infinite Staircase & Yggdrasil */}
      {layers.transitive && (
        <g
          transform="translate(42, 558)"
          data-node-interactive="true"
          onClick={() => onSelectNode('staircase-yggdrasil')}
          className="cursor-pointer"
        >
          <rect
            width="192"
            height="92"
            rx="5"
            fill="#FFFFFF"
            stroke={isSelected('staircase-yggdrasil') ? '#d4af37' : '#8a6d1c'}
            strokeWidth={isSelected('staircase-yggdrasil') ? '2.6' : '1.4'}
          />
          <text
            x="14"
            y="24"
            fontFamily="'Cormorant Garamond', Georgia, serif"
            fontSize="15"
            fontWeight="700"
            fill="#144338"
          >
            Staircase &amp; Yggdrasil
          </text>
          <text x="14" y="40" fontSize="9" fontFamily="'JetBrains Mono', monospace" fill="#8a6d1c">
            TRANSITIVE CONDUITS
          </text>
          <text x="14" y="58" fontSize="9" fill="#3d5950">
            Bypasses standard Astral sea:
          </text>
          <text x="14" y="72" fontSize="9" fill="#3d5950">
            Candlekeep, Ysgard &amp; Arborea.
          </text>
        </g>
      )}

      {/* Right Bottom: The Fugue Plane */}
      <g
        transform="translate(966, 558)"
        data-node-interactive="true"
        onClick={() => onSelectNode('fugue-plane')}
        className="cursor-pointer"
      >
        <rect
          width="192"
          height="92"
          rx="5"
          fill="#FFFFFF"
          stroke={isSelected('fugue-plane') ? '#d4af37' : '#64748b'}
          strokeWidth={isSelected('fugue-plane') ? '2.6' : '1.4'}
        />
        <text
          x="14"
          y="24"
          fontFamily="'Cormorant Garamond', Georgia, serif"
          fontSize="16"
          fontWeight="700"
          fill="#144338"
        >
          The Fugue Plane
        </text>
        <text x="14" y="40" fontSize="9" fontFamily="'JetBrains Mono', monospace" fill="#475569">
          CRYSTAL SPIRE · KELEMVOR
        </text>
        <text x="14" y="58" fontSize="9" fill="#3d5950">
          Neutral Astral threshold where
        </text>
        <text x="14" y="72" fontSize="9" fill="#3d5950">
          mortal souls await judgment.
        </text>
      </g>

      {/* Right Top: Legend / Alignment Axis */}
      <g transform="translate(966, 166)">
        <rect width="192" height="96" rx="5" fill="#F8F9FA" stroke="#dce5e1" strokeWidth="1.2" />
        <text x="14" y="22" fontSize="10" fontWeight="700" fill="#144338">
          Great Wheel Compass
        </text>
        <text x="14" y="40" fontSize="9" fill="#15803d">
          North · Upper Planes (Good)
        </text>
        <text x="14" y="55" fontSize="9" fill="#991b1b">
          South · Lower Planes (Evil)
        </text>
        <text x="14" y="70" fontSize="9" fill="#b45309">
          West · Lawful (Mechanus)
        </text>
        <text x="14" y="85" fontSize="9" fill="#0284c7">
          East · Chaotic (Limbo)
        </text>
      </g>
    </svg>
  );
}
