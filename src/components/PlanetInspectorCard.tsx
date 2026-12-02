import React, { useEffect, useState } from 'react';
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Check,
  Circle,
  Compass,
  ShieldCheck,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import {
  AEILORIA_COSMOS_PLANETS,
  AeiloriaPlanet,
  POINT_ZERO_ORIGIN,
  ReEntryGateCheck,
} from './aeiloriaCosmos';
import { PlateId } from '../data/atlasData';
import { AIDashboard } from './AIDashboard';

export type { AeiloriaPlanet };

export interface PlanetInspectorCardProps {
  planet?: AeiloriaPlanet;
  planets?: AeiloriaPlanet[];
  selectedPlanetId?: string;
  onSelectPlanet?: (planetId: string) => void;
  theme?: 'light' | 'dark';
  showAIDashboard?: boolean;
  onClose?: () => void;
  onFocusGalaxy?: (planetId: string) => void;
  onOpenPlate?: (plate: PlateId, nodeId?: string) => void;
  onDivePointZero?: (nodeId?: string) => void;
}

const RE_ENTRY_STEPS: Array<{ key: keyof ReEntryGateCheck; label: string }> = [
  { key: 'had_water', label: 'had_water' },
  { key: 'stretched', label: 'stretched' },
  { key: 'calmed_down', label: 'calmed_down' },
  { key: 'reviewed', label: 'reviewed' },
];

export const PlanetInspectorCard: React.FC<PlanetInspectorCardProps> = ({
  planet: directPlanet,
  planets = AEILORIA_COSMOS_PLANETS,
  selectedPlanetId,
  onSelectPlanet,
  theme = 'light',
  showAIDashboard = true,
  onClose,
  onFocusGalaxy,
  onOpenPlate,
  onDivePointZero,
}) => {
  const [internalId, setInternalId] = useState<string>(
    directPlanet?.id ?? selectedPlanetId ?? planets[0]?.id ?? 'P01'
  );
  const [reEntryOverrides, setReEntryOverrides] = useState<
    Record<string, Partial<ReEntryGateCheck>>
  >({});
  const [tickPhase, setTickPhase] = useState<number>(0);

  // Subtle organic telemetry micro-drift (respects prefers-reduced-motion)
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const interval = window.setInterval(() => {
      setTickPhase((prev) => (prev + 1) % 360);
    }, 2400);
    return () => window.clearInterval(interval);
  }, []);

  const activeId = directPlanet?.id ?? selectedPlanetId ?? internalId;
  const planet =
    directPlanet ?? planets.find((item) => item.id === activeId) ?? planets[0];

  const handleChange = (nextId: string) => {
    if (!selectedPlanetId) {
      setInternalId(nextId);
    }
    onSelectPlanet?.(nextId);
  };

  if (!planet) {
    return null;
  }

  const { steward, biomeTelemetry, covenantStatus } = planet;
  const overrides = reEntryOverrides[planet.id] ?? {};
  const effectiveReEntry: ReEntryGateCheck = {
    had_water: overrides.had_water ?? covenantStatus.reEntryCheck.had_water,
    stretched: overrides.stretched ?? covenantStatus.reEntryCheck.stretched,
    calmed_down: overrides.calmed_down ?? covenantStatus.reEntryCheck.calmed_down,
    reviewed: overrides.reviewed ?? covenantStatus.reEntryCheck.reviewed,
  };
  const passedCount = Object.values(effectiveReEntry).filter(Boolean).length;
  const allReEntryPassed = passedCount === RE_ENTRY_STEPS.length;

  const effectiveSignal =
    covenantStatus.consentSignal === 'WARDED' && allReEntryPassed
      ? 'CONSENTED'
      : !allReEntryPassed
      ? 'WARDED'
      : covenantStatus.consentSignal;

  const toggleCheck = (key: keyof ReEntryGateCheck) => {
    setReEntryOverrides((prev) => ({
      ...prev,
      [planet.id]: {
        ...(prev[planet.id] ?? {}),
        [key]: !effectiveReEntry[key],
      },
    }));
  };

  // Gentle deterministic harmonic telemetry drift
  const phaseRad = ((tickPhase + planet.indexNumber * 29) * Math.PI) / 180;
  const liveHz = biomeTelemetry.mycelialResonanceHz + Math.sin(phaseRad) * 0.3;
  const liveMoisture = Math.min(
    100,
    Math.max(0, biomeTelemetry.moistureEquilibriumPct + Math.cos(phaseRad) * 0.2)
  );
  const liveThermal = biomeTelemetry.thermalDeltaC + Math.sin(phaseRad * 0.7) * 0.05;

  const isDark = theme === 'dark';

  const cardSurface = isDark
    ? 'bg-[#174857]/96 text-[#F8F9FA] border-[#d4af37]/55 shadow-[0_12px_32px_rgba(23,72,87,0.42)]'
    : 'bg-[#F8F9FA] text-[#144338] border-[#d4af37] shadow-[0_8px_24px_rgba(20,82,68,0.08)]';
  const accentText = isDark ? 'text-[#f3d168]' : 'text-[#7c6318]';
  const mutedText = isDark ? 'text-[#b7dce0]' : 'text-[#48665c]';
  const bodyText = isDark ? 'text-[#e3f2f4]' : 'text-[#244038]';
  const dividerBorder = isDark ? 'border-[#2e6b7c]' : 'border-[#d4af37]/40';
  const innerSurface = isDark
    ? 'bg-[#1f5969] border-[#317182]'
    : 'bg-[#FFFFFF] border-[#d4af37]/45';
  const selectSurface = isDark
    ? 'bg-[#1f5969] text-[#F8F9FA] border-[#d4af37]/65'
    : 'bg-[#FFFFFF] text-[#144338] border-[#d4af37]';

  const signalColor =
    effectiveSignal === 'CONSENTED'
      ? isDark
        ? 'text-[#34d399]'
        : 'text-[#15803d]'
      : isDark
      ? 'text-[#f59e0b]'
      : 'text-[#b45309]';

  return (
    <section
      aria-label={`Aeiloria Planet Inspector: ${planet.name}`}
      className={`rounded-md border p-4 flex flex-col gap-3.5 ${cardSurface}`}
    >
      {/* Top Row: Planet Selector + Point 0 Origin Anchor + Optional Close */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor={`aeiloria-planet-select-${theme}`}
            className={`text-[11px] font-semibold tracking-wide inline-flex items-center gap-1.5 ${accentText}`}
          >
            <Compass className="w-3.5 h-3.5 shrink-0" />
            <span>Cosmos Planet · Orbiting {POINT_ZERO_ORIGIN.name}</span>
          </label>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close planet inspector"
              className={`p-1 transition-colors cursor-pointer shrink-0 ${
                isDark
                  ? 'text-[#b7dce0] hover:text-[#F8F9FA]'
                  : 'text-[#526e65] hover:text-[#144338]'
              }`}
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {!directPlanet && planets.length > 1 && (
          <select
            id={`aeiloria-planet-select-${theme}`}
            value={planet.id}
            onChange={(e) => handleChange(e.target.value)}
            className={`w-full rounded border px-2.5 py-1.5 text-xs font-semibold focus:outline-none cursor-pointer ${selectSurface}`}
          >
            {planets.map((item) => (
              <option key={item.id} value={item.id}>
                {item.id} · {item.name} ({item.starGateAnchor} · {item.steward.name})
              </option>
            ))}
          </select>
        )}

        <div className={`text-[11px] leading-snug ${mutedText}`}>
          Origin Core: {POINT_ZERO_ORIGIN.ocean} · Triquel &amp; Whisperwoods (separate islands)
        </div>
      </div>

      {/* Section 1: Star Gate / Virtue Anchor & Planet Identity */}
      <header className={`border-y py-2.5 flex flex-col gap-1.5 ${dividerBorder}`}>
        <div className="flex items-baseline justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <svg
              aria-hidden="true"
              viewBox="0 0 10 10"
              className="w-2.5 h-2.5 shrink-0"
            >
              <circle cx="5" cy="5" r="5" fill={planet.accentColor} />
            </svg>
            <h2 className="font-serif text-xl font-semibold leading-tight truncate">
              {planet.name}
            </h2>
          </div>
          <span
            className={`text-[11px] font-mono tabular-nums font-semibold whitespace-nowrap shrink-0 ${accentText}`}
          >
            {planet.id} · {planet.starGateAnchor}
          </span>
        </div>

        <div className={`text-xs font-medium flex flex-wrap items-center gap-1.5 ${bodyText}`}>
          <Sparkles className={`w-3.5 h-3.5 shrink-0 ${accentText}`} />
          <span>{planet.virtueOrGateLabel}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono text-[11px]">{planet.partikiHarmonicBand}</span>
        </div>

        <div className={`text-[11px] leading-relaxed ${mutedText}`}>{planet.cosmicRole}</div>

        <div className={`text-[11px] font-mono leading-snug pt-0.5 ${bodyText}`}>
          <span className={mutedText}>M31* Relay: </span>
          <span>{planet.andromedaLink}</span>
        </div>
      </header>

      {/* Section 2: Round Table Steward */}
      <div className={`rounded border px-3 py-2.5 flex flex-col gap-0.5 ${innerSurface}`}>
        <div
          className={`text-[11px] font-semibold tracking-wide inline-flex items-center gap-1.5 ${mutedText}`}
        >
          <UserCheck className={`w-3.5 h-3.5 shrink-0 ${accentText}`} />
          <span>Round Table Steward</span>
        </div>
        <div className="text-sm font-semibold leading-snug mt-0.5">{steward.name}</div>
        {steward.alternateDesignation && (
          <div className={`text-[11px] font-medium italic ${accentText}`}>
            {steward.alternateDesignation}
          </div>
        )}
        <div className={`text-xs leading-snug ${bodyText}`}>{steward.role}</div>
      </div>

      {/* Section 3: Sentient Non-Human Biome & Live Telemetry */}
      <div className="flex flex-col gap-1.5">
        <div
          className={`text-[11px] font-semibold tracking-wide inline-flex items-center gap-1.5 ${mutedText}`}
        >
          <Activity className={`w-3.5 h-3.5 shrink-0 ${accentText}`} />
          <span>Sentient Biome &amp; Telemetry</span>
        </div>
        <p className={`text-xs leading-relaxed ${bodyText}`}>{biomeTelemetry.primaryBiome}</p>
        <p className={`text-[11px] leading-relaxed ${mutedText}`}>
          {planet.nonHumanArchitectureNotes}
        </p>

        <div className="grid grid-cols-2 gap-1.5 mt-1">
          <div className={`rounded border px-2.5 py-1.5 ${innerSurface}`}>
            <div className={`text-[10px] ${mutedText}`}>Mycelial Resonance</div>
            <div className="text-xs font-mono tabular-nums font-semibold">
              {liveHz.toFixed(1)} Hz
            </div>
          </div>
          <div className={`rounded border px-2.5 py-1.5 ${innerSurface}`}>
            <div className={`text-[10px] ${mutedText}`}>Moisture Equilibrium</div>
            <div className="text-xs font-mono tabular-nums font-semibold">
              {liveMoisture.toFixed(1)}%
            </div>
          </div>
          <div className={`rounded border px-2.5 py-1.5 ${innerSurface}`}>
            <div className={`text-[10px] ${mutedText}`}>Thermal Delta</div>
            <div className="text-xs font-mono tabular-nums font-semibold">
              {liveThermal >= 0 ? '+' : ''}
              {liveThermal.toFixed(2)}°C
            </div>
          </div>
          <div className={`rounded border px-2.5 py-1.5 ${innerSurface}`}>
            <div className={`text-[10px] ${mutedText}`}>SG-11 Net-Zero Index</div>
            <div className="text-xs font-mono tabular-nums font-semibold">
              {biomeTelemetry.netZeroBalanceIndex.toFixed(2)}
            </div>
          </div>
        </div>
      </div>

      {/* Section 4: Dual-Layer Covenant Status & Veyr 4-Part ReEntryCheck */}
      <div className={`rounded border p-3 flex flex-col gap-2 ${innerSurface}`}>
        <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <ShieldCheck className="w-3.5 h-3.5 text-[#d4af37] shrink-0" />
            <span>Dual-Layer Covenant · {covenantStatus.covenantCode}</span>
          </span>
          <span className={`font-semibold whitespace-nowrap ${signalColor}`}>
            {effectiveSignal}
          </span>
        </div>

        <div className={`flex items-center justify-between gap-2 text-[11px] font-mono ${bodyText}`}>
          <span>
            Freedom Lock:{' '}
            <strong className="font-semibold">{covenantStatus.molecularFreedomLock}</strong>
          </span>
          <span className={`tabular-nums ${mutedText}`}>
            {passedCount}/{RE_ENTRY_STEPS.length} verified
          </span>
        </div>

        <div className="flex flex-col gap-1">
          <div className={`text-[10px] ${mutedText}`}>
            Veyr ReEntryCheck (toggle steps to verify gate readiness)
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {RE_ENTRY_STEPS.map(({ key, label }) => {
              const passed = effectiveReEntry[key];
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => toggleCheck(key)}
                  aria-pressed={passed}
                  className={`inline-flex items-center gap-1.5 px-2 py-1 rounded border text-[10px] font-mono font-semibold transition-colors cursor-pointer text-left ${
                    passed
                      ? isDark
                        ? 'bg-[#1b6659] border-[#34d399]/70 text-[#F8F9FA]'
                        : 'bg-[#145244] border-[#145244] text-[#F8F9FA]'
                      : isDark
                      ? 'bg-[#174857] border-[#d4af37]/60 text-[#f3d168]'
                      : 'bg-[#F8F9FA] border-[#145244]/35 text-[#144338]'
                  }`}
                >
                  {passed ? (
                    <Check className="w-3 h-3 shrink-0 text-[#d4af37]" />
                  ) : (
                    <Circle className="w-3 h-3 shrink-0" />
                  )}
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Companion felix.null EI Resonance Validator */}
      {showAIDashboard && (
        <AIDashboard
          nodeId={planet.linkedNodeId}
          compact
          theme={theme}
          reEntryPassedOverride={allReEntryPassed}
        />
      )}

      {/* Optional Cross-View Navigation Actions */}
      {(onFocusGalaxy || onOpenPlate || onDivePointZero) && (
        <div className={`pt-2.5 border-t flex flex-wrap items-center gap-2 ${dividerBorder}`}>
          {onDivePointZero && (
            <button
              type="button"
              onClick={() => onDivePointZero(planet.linkedNodeId)}
              className="w-full inline-flex items-center justify-between px-3 py-1.5 rounded bg-[#00cfe8] text-[#144338] text-xs font-semibold hover:bg-[#3adcf0] transition-colors cursor-pointer"
            >
              <span>Dive Into Point 0 · Paramecia 3D</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
          {onFocusGalaxy && (
            <button
              type="button"
              onClick={() => onFocusGalaxy(planet.id)}
              className={`flex-1 inline-flex items-center justify-between px-3 py-1.5 rounded text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                isDark
                  ? 'bg-[#d4af37] text-[#144338] hover:bg-[#e2c258]'
                  : 'bg-[#145244] text-[#F8F9FA] hover:bg-[#1a6655]'
              }`}
            >
              <span>Focus {planet.id} in 3D Galaxy</span>
              <ArrowUpRight
                className={`w-3.5 h-3.5 ml-1 ${isDark ? 'text-[#144338]' : 'text-[#d4af37]'}`}
              />
            </button>
          )}
          {onOpenPlate && (
            <button
              type="button"
              onClick={() => onOpenPlate(planet.linkedPlate, planet.linkedNodeId)}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                isDark
                  ? 'border-[#d4af37]/60 bg-[#226373] text-[#F8F9FA] hover:border-[#d4af37]'
                  : 'border-[#145244]/25 bg-[#FFFFFF] text-[#144338] hover:bg-[#edf3f1]'
              }`}
            >
              <span>Linked Plate</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#d4af37]" />
            </button>
          )}
        </div>
      )}
    </section>
  );
};

export default PlanetInspectorCard;
