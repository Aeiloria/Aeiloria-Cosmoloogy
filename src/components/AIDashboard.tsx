import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { ATLAS_NODES, AtlasNode } from '../data/atlasData';
import { EIThresholdState, evaluateAtlasNodeEI } from '../utils/eiValidator';

export interface AIDashboardProps {
  atlasNode?: AtlasNode;
  node?: AtlasNode;
  nodeId?: string;
  compact?: boolean;
  theme?: 'light' | 'dark';
  reEntryPassedOverride?: boolean;
}

const STATE_STYLES_LIGHT: Record<
  EIThresholdState,
  { text: string; bg: string; border: string; bar: string }
> = {
  VERIFIED_RESONANCE: {
    text: 'text-[#0d5c46]',
    bg: 'bg-[#e6f4ef]',
    border: 'border-[#a7d7c5]',
    bar: '#00a8c6',
  },
  ATTUNED_SYMBIOSIS: {
    text: 'text-[#1b4d3e]',
    bg: 'bg-[#edf5f2]',
    border: 'border-[#bdd8ce]',
    bar: '#16a34a',
  },
  CALIBRATING_DRIFT: {
    text: 'text-[#8a6c16]',
    bg: 'bg-[#faf4e1]',
    border: 'border-[#e6d18a]',
    bar: '#d4af37',
  },
  CAUTIONARY_HOLD_18PLUS: {
    text: 'text-[#7e22ce]',
    bg: 'bg-[#f4ecfb]',
    border: 'border-[#d8b4fe]',
    bar: '#9333ea',
  },
  REENTRY_REVIEW: {
    text: 'text-[#9d174d]',
    bg: 'bg-[#fceaf2]',
    border: 'border-[#f5b3d0]',
    bar: '#e04098',
  },
};

const STATE_STYLES_DARK: Record<
  EIThresholdState,
  { text: string; bg: string; border: string; bar: string }
> = {
  VERIFIED_RESONANCE: {
    text: 'text-[#67f3e0]',
    bg: 'bg-[#1a5458]',
    border: 'border-[#33828a]',
    bar: '#00cfe8',
  },
  ATTUNED_SYMBIOSIS: {
    text: 'text-[#86efac]',
    bg: 'bg-[#1b5647]',
    border: 'border-[#33826c]',
    bar: '#22c55e',
  },
  CALIBRATING_DRIFT: {
    text: 'text-[#f3d168]',
    bg: 'bg-[#5c4918]',
    border: 'border-[#967725]',
    bar: '#d4af37',
  },
  CAUTIONARY_HOLD_18PLUS: {
    text: 'text-[#e9d5ff]',
    bg: 'bg-[#46256b]',
    border: 'border-[#7c46b5]',
    bar: '#a855f7',
  },
  REENTRY_REVIEW: {
    text: 'text-[#fbcfe8]',
    bg: 'bg-[#692244]',
    border: 'border-[#a8386d]',
    bar: '#e04098',
  },
};

function EIResonanceRadar({
  values,
  accentColor,
  isDark,
  size,
}: {
  values: { shortLabel: string; value: number; color: string }[];
  accentColor: string;
  isDark: boolean;
  size: number;
}) {
  const cx = 110;
  const cy = 94;
  const maxR = 60;
  const count = values.length;

  const pointAt = (index: number, ratio: number): [number, number] => {
    const angle = -Math.PI / 2 + (index / count) * Math.PI * 2;
    return [cx + Math.cos(angle) * maxR * ratio, cy + Math.sin(angle) * maxR * ratio];
  };

  const ringPolygons = [0.35, 0.68, 1.0].map((r) =>
    values.map((_, idx) => pointAt(idx, r).join(',')).join(' ')
  );

  const dataPolygon = values
    .map((v, idx) => pointAt(idx, Math.max(0.12, v.value / 100)).join(','))
    .join(' ');

  return (
    <svg
      viewBox="0 0 220 188"
      width={size}
      height={Math.round((size * 188) / 220)}
      className="mx-auto block shrink-0"
      role="img"
      aria-label="5-axis Emotional Intelligence Resonance Radar"
    >
      {ringPolygons.map((pts, i) => (
        <polygon
          key={i}
          points={pts}
          fill="none"
          stroke={isDark ? '#1e4a3d' : '#cfe0d9'}
          strokeWidth={i === 2 ? '1.15' : '0.85'}
          strokeDasharray={i === 1 ? '2.5 2.5' : undefined}
        />
      ))}

      {values.map((v, idx) => {
        const [x2, y2] = pointAt(idx, 1.0);
        return (
          <line
            key={v.shortLabel}
            x1={cx}
            y1={cy}
            x2={x2}
            y2={y2}
            stroke={isDark ? '#1c4438' : '#d6e4de'}
            strokeWidth="0.9"
          />
        );
      })}

      <polygon
        points={dataPolygon}
        fill={accentColor}
        fillOpacity={isDark ? 0.24 : 0.16}
        stroke={accentColor}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />

      {values.map((v, idx) => {
        const [vx, vy] = pointAt(idx, Math.max(0.12, v.value / 100));
        const [lx, ly] = pointAt(idx, 1.24);
        return (
          <g key={v.shortLabel}>
            <circle
              cx={vx}
              cy={vy}
              r="3.2"
              fill={v.color}
              stroke={isDark ? '#174857' : '#FFFFFF'}
              strokeWidth="1.2"
            />
            <text
              x={lx}
              y={ly + 3}
              textAnchor="middle"
              fill={isDark ? '#b7d4cb' : '#325248'}
              fontSize="8.8"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            >
              {v.shortLabel}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function AIDashboard({
  atlasNode,
  node,
  nodeId,
  compact = false,
  theme = 'light',
  reEntryPassedOverride,
}: AIDashboardProps) {
  const resolvedNode: AtlasNode = useMemo(() => {
    if (atlasNode) return atlasNode;
    if (node) return node;
    if (nodeId && ATLAS_NODES[nodeId]) return ATLAS_NODES[nodeId];
    return ATLAS_NODES['whisperwoods-island'];
  }, [atlasNode, node, nodeId]);

  const [phaseSec, setPhaseSec] = useState<number>(0);
  const [driftPerturbation, setDriftPerturbation] = useState<number>(0);
  const [liveSampling, setLiveSampling] = useState<boolean>(true);

  useEffect(() => {
    setDriftPerturbation(0);
  }, [resolvedNode.id]);

  // Smooth 1Hz live telemetry cadence when active
  useEffect(() => {
    if (!liveSampling) return;
    const id = window.setInterval(() => {
      setPhaseSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [liveSampling]);

  const result = useMemo(
    () => evaluateAtlasNodeEI(resolvedNode, phaseSec, driftPerturbation, reEntryPassedOverride),
    [resolvedNode, phaseSec, driftPerturbation, reEntryPassedOverride]
  );

  const isDark = theme === 'dark';
  const accent = isDark ? STATE_STYLES_DARK[result.state] : STATE_STYLES_LIGHT[result.state];

  const dimensionRows = [
    {
      label: 'Consent Clarity',
      shortLabel: 'CONSENT',
      value: result.dimensions.consentClarity,
      color: '#00a8c6',
    },
    {
      label: 'Empathic Reciprocity',
      shortLabel: 'EMPATHY',
      value: result.dimensions.empathicReciprocity,
      color: '#16a34a',
    },
    {
      label: 'Restorative Steadiness',
      shortLabel: 'REPAIR',
      value: result.dimensions.restorativeAccountability,
      color: '#9333ea',
    },
    {
      label: 'SG-11 Net-Zero Balance',
      shortLabel: 'SG-11',
      value: result.dimensions.harmonicEquilibrium,
      color: '#d4af37',
    },
    {
      label: 'Temporal Coherence',
      shortLabel: 'PHASE',
      value: result.dimensions.temporalCoherence,
      color: '#1a73e8',
    },
  ];

  return (
    <section
      aria-label="Emotional Intelligence Resonance Dashboard"
      className={`rounded-md border ${
        isDark
          ? 'border-[#317182] bg-[#174857] text-[#F8F9FA]'
          : 'border-[#dce5e1] bg-[#F8F9FA] text-[#144338]'
      } ${compact ? 'p-3 space-y-2.5' : 'p-4 space-y-3.5'}`}
    >
      {/* Archival Header & State Code */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider">
            <Activity className={`w-3.5 h-3.5 ${isDark ? 'text-[#00cfe8]' : 'text-[#0088a3]'}`} />
            <span className={isDark ? 'text-[#b7dce0]' : 'text-[#526e65]'}>
              EI Resonance Validator
            </span>
          </div>
          <div
            className={`font-serif text-sm font-semibold truncate mt-0.5 ${
              isDark ? 'text-[#F8F9FA]' : 'text-[#144338]'
            }`}
          >
            {resolvedNode.name}
          </div>
        </div>

        <span
          title={result.stateLabel}
          className={`px-2 py-0.5 rounded border text-[10px] font-mono font-semibold whitespace-nowrap shrink-0 ${accent.bg} ${accent.border} ${accent.text}`}
        >
          {result.state}
        </span>
      </div>

      {/* Composite Score & State Summary */}
      <div
        className={`rounded border px-3 py-2 ${
          isDark ? 'border-[#317182] bg-[#1f5969]' : 'border-[#e4ece9] bg-[#FFFFFF]'
        }`}
      >
        <div className="flex items-baseline justify-between gap-2">
          <span className={`text-[11px] ${isDark ? 'text-[#b7dce0]' : 'text-[#526e65]'}`}>
            {result.stateLabel}
          </span>
          <div className="flex items-baseline gap-2 font-mono tabular-nums">
            <span className={`text-lg font-bold ${isDark ? 'text-[#F8F9FA]' : 'text-[#144338]'}`}>
              {result.compositeScore}
              <span className={`text-xs font-normal ${isDark ? 'text-[#a3cfd4]' : 'text-[#6a837b]'}`}>
                /100
              </span>
            </span>
            <span className={`text-[10px] ${isDark ? 'text-[#f3d168]' : 'text-[#8a6c16]'}`}>
              {result.orchestrator.netZeroEquilibrium}
            </span>
          </div>
        </div>
        <div
          className={`mt-1.5 h-1.5 w-full rounded overflow-hidden ${
            isDark ? 'bg-[#2a6d7e]' : 'bg-[#e6efec]'
          }`}
        >
          <div
            className="h-full transition-all duration-300"
            style={{
              width: `${result.compositeScore}%`,
              backgroundColor: accent.bar,
            }}
          />
        </div>
      </div>

      {/* 5-Axis SVG EI Resonance Radar */}
      <div
        className={`rounded border py-1.5 ${
          isDark ? 'border-[#317182] bg-[#1f5969]/90' : 'border-[#e4ece9] bg-[#FFFFFF]'
        }`}
      >
        <EIResonanceRadar
          values={dimensionRows}
          accentColor={accent.bar}
          isDark={isDark}
          size={compact ? 172 : 206}
        />
      </div>

      {/* 5 EI Telemetry Dimension Readouts */}
      <div className={compact ? 'space-y-1.5' : 'space-y-2'}>
        {dimensionRows.map((row) => (
          <div key={row.label} className="space-y-0.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className={isDark ? 'text-[#cfe8eb]' : 'text-[#3d5950]'}>{row.label}</span>
              <span
                className={`font-mono tabular-nums font-medium ${
                  isDark ? 'text-[#F8F9FA]' : 'text-[#144338]'
                }`}
              >
                {row.value}
              </span>
            </div>
            <div
              className={`h-1 w-full rounded overflow-hidden ${
                isDark ? 'bg-[#2a6d7e]' : 'bg-[#e3ece9]'
              }`}
            >
              <div
                className="h-full transition-all duration-300"
                style={{ width: `${row.value}%`, backgroundColor: row.color }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* felix.null Orchestrator Status Panel */}
      <div
        className={`rounded border p-2.5 space-y-2 ${
          isDark ? 'border-[#317182] bg-[#1f5969]' : 'border-[#e4ece9] bg-[#FFFFFF]'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] font-mono font-semibold">
            <Cpu className={`w-3.5 h-3.5 ${isDark ? 'text-[#f3d168]' : 'text-[#8a6c16]'}`} />
            <span className={isDark ? 'text-[#F8F9FA]' : 'text-[#144338]'}>
              {result.orchestrator.layer} Orchestrator
            </span>
          </div>
          <span
            className={`text-[10px] font-mono ${
              result.orchestrator.status === 'REENTRY_HOLD'
                ? 'text-[#e04098]'
                : isDark
                ? 'text-[#5eead4]'
                : 'text-[#0d5c46]'
            }`}
          >
            {result.orchestrator.status}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-1.5 text-[10px] font-mono">
          <div className="flex items-center gap-1.5">
            {result.consentSignalVerified ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-[#16a34a] shrink-0" />
            ) : (
              <AlertTriangle className="w-3.5 h-3.5 text-[#e04098] shrink-0" />
            )}
            <span className={isDark ? 'text-[#cfe3dc]' : 'text-[#244038]'}>
              ConsentSignal: {result.orchestrator.consentSignal}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            {result.reEntryCheckPassed ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-[#16a34a] shrink-0" />
            ) : (
              <AlertTriangle className="w-3.5 h-3.5 text-[#e04098] shrink-0" />
            )}
            <span className={isDark ? 'text-[#cfe3dc]' : 'text-[#244038]'}>
              ReEntryCheck: {result.orchestrator.reEntryCheck}
            </span>
          </div>
        </div>

        <div
          className={`flex items-center gap-1.5 pt-1.5 border-t text-[10px] font-mono ${
            isDark ? 'border-[#14332a] text-[#8cb8aa]' : 'border-[#edf3f1] text-[#4c6960]'
          }`}
        >
          <ShieldCheck className={`w-3.5 h-3.5 shrink-0 ${isDark ? 'text-[#d4af37]' : 'text-[#8a6c16]'}`} />
          <span className="truncate">{result.orchestrator.molecularFreedomLock}</span>
        </div>
      </div>

      {/* Advisory Readout (Full Mode) */}
      {!compact && (
        <p className={`text-[11px] leading-relaxed ${isDark ? 'text-[#9ec7ba]' : 'text-[#3d5950]'}`}>
          {result.advisoryNote}
        </p>
      )}

      {/* Interactive Controls: Live Telemetry Toggle + Drift Perturbation Test */}
      <div className="flex items-center justify-between gap-2 pt-0.5">
        <button
          type="button"
          onClick={() => setLiveSampling((prev) => !prev)}
          className={`px-2 py-1 rounded border text-[10px] font-mono transition-colors cursor-pointer whitespace-nowrap ${
            isDark
              ? 'border-[#387f91] bg-[#236576] text-[#e3f2f4] hover:border-[#d4af37]'
              : 'border-[#c8d8d2] bg-[#FFFFFF] text-[#244038] hover:border-[#145244]'
          }`}
        >
          {liveSampling ? 'Pause Feed' : 'Resume Feed'}
        </button>

        <button
          type="button"
          onClick={() => setDriftPerturbation((prev) => (prev === 0 ? 12 : prev === 12 ? 26 : 0))}
          className={`inline-flex items-center gap-1 px-2 py-1 rounded border text-[10px] font-mono transition-colors cursor-pointer whitespace-nowrap ${
            driftPerturbation > 0
              ? isDark
                ? 'border-[#e04098] bg-[#692244] text-[#fbcfe8]'
                : 'border-[#e04098] bg-[#fceaf2] text-[#9d174d]'
              : isDark
              ? 'border-[#387f91] bg-[#236576] text-[#e3f2f4] hover:border-[#d4af37]'
              : 'border-[#c8d8d2] bg-[#FFFFFF] text-[#244038] hover:border-[#145244]'
          }`}
        >
          <RefreshCw className="w-3 h-3" />
          <span>
            {driftPerturbation === 0
              ? 'Test Drift'
              : driftPerturbation === 12
              ? 'Escalate Drift'
              : 'Restore Nominal'}
          </span>
        </button>
      </div>
    </section>
  );
}
