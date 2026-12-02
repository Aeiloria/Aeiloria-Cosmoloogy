import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  ChevronDown,
  ChevronUp,
  RotateCcw,
  ArrowRight,
  X,
  Eye,
  EyeOff,
  Play,
  Pause,
} from 'lucide-react';
import { GALAXY_LANDMARKS, GalaxyLandmark } from '../data/galaxyData';
import { AEILORIA_PLANETS, PlateId } from '../data/atlasData';
import { AIDashboard } from './AIDashboard';
import { PlanetInspectorCard } from './PlanetInspectorCard';
import {
  initGalaxyScene,
  GalaxySceneController,
  GalaxySceneOptions,
} from '../three/galaxyScene';

interface Galaxy3DViewportProps {
  initialPlanetId?: string | null;
  onClearInitialPlanet?: () => void;
  onJumpPlate: (plate: PlateId, nodeId?: string) => void;
  onDiveParamecia3D: (nodeId?: string) => void;
  onRegisterCapture: (fn: (() => string | null) | null) => void;
}

type SelectionTarget =
  | { kind: 'landmark'; id: string }
  | { kind: 'planet'; id: string }
  | null;

export function Galaxy3DViewport({
  initialPlanetId,
  onClearInitialPlanet,
  onJumpPlate,
  onDiveParamecia3D,
  onRegisterCapture,
}: Galaxy3DViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<GalaxySceneController | null>(null);

  const [selection, setSelection] = useState<SelectionTarget>(
    initialPlanetId
      ? { kind: 'planet', id: initialPlanetId }
      : { kind: 'landmark', id: 'aeiloria-cosmos' }
  );
  const [hovered, setHovered] = useState<SelectionTarget>(null);
  const [presetMode, setPresetMode] = useState<'landmarks' | 'planets'>(
    initialPlanetId ? 'planets' : 'landmarks'
  );
  const [dockOpen, setDockOpen] = useState<boolean>(true);
  const [contextLost, setContextLost] = useState<boolean>(false);
  const [options, setOptions] = useState<GalaxySceneOptions>({
    showKathara: true,
    showConduits: true,
    showNebula: true,
    showPlanets: true,
    showLabels: true,
    autoRotate: true,
    rotationSpeed: 0.7,
  });

  // Stable refs so WebGL lifecycle never tears down on UI state changes
  const selectLandmarkRef = useRef((id: string) => {
    setSelection({ kind: 'landmark', id });
    setPresetMode('landmarks');
  });
  const selectPlanetRef = useRef((id: string) => {
    setSelection({ kind: 'planet', id });
    setPresetMode('planets');
  });
  const hoverTargetRef = useRef((target: SelectionTarget) => setHovered(target));
  const registerCaptureRef = useRef(onRegisterCapture);
  registerCaptureRef.current = onRegisterCapture;

  useEffect(() => {
    const mountEl = mountRef.current;
    if (!mountEl) return;

    const ctrl = initGalaxyScene(mountEl, options, {
      onSelectLandmark: (id) => selectLandmarkRef.current(id),
      onSelectPlanet: (id) => selectPlanetRef.current(id),
      onHoverTarget: (target) => hoverTargetRef.current(target),
      onContextLost: () => setContextLost(true),
      onContextRestored: () => setContextLost(false),
    });

    controllerRef.current = ctrl;
    registerCaptureRef.current(() => ctrl.capturePng());

    return () => {
      registerCaptureRef.current(null);
      ctrl.dispose();
      controllerRef.current = null;
    };
    // Intentionally mounted once for stable WebGL lifecycle
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Support external planet focus jumps on mount and while mounted (single source of truth)
  useEffect(() => {
    if (initialPlanetId && controllerRef.current) {
      setSelection({ kind: 'planet', id: initialPlanetId });
      setPresetMode('planets');
      setOptions((prev) => (prev.showPlanets ? prev : { ...prev, showPlanets: true }));
      controllerRef.current.focusPlanet(initialPlanetId);
      onClearInitialPlanet?.();
    }
  }, [initialPlanetId, onClearInitialPlanet]);

  // Push option updates smoothly to running Three.js controller
  useEffect(() => {
    controllerRef.current?.updateOptions(options);
  }, [options]);

  // Keyboard shortcut H to toggle Cinema / Zen Mode dock
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        setDockOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSelectLandmark = useCallback((id: string) => {
    setSelection({ kind: 'landmark', id });
    controllerRef.current?.focusLandmark(id);
  }, []);

  const handleSelectPlanet = useCallback((id: string) => {
    setSelection({ kind: 'planet', id });
    setOptions((prev) => (prev.showPlanets ? prev : { ...prev, showPlanets: true }));
    controllerRef.current?.focusPlanet(id);
  }, []);

  const handleResetView = useCallback(() => {
    setSelection(null);
    controllerRef.current?.resetCamera();
  }, []);

  const selectedLandmark: GalaxyLandmark | null =
    selection?.kind === 'landmark'
      ? GALAXY_LANDMARKS.find((l) => l.id === selection.id) ?? null
      : null;

  const selectedPlanetId = selection?.kind === 'planet' ? selection.id : null;

  const hoveredLabel = (() => {
    if (!hovered) return null;
    if (selection && hovered.kind === selection.kind && hovered.id === selection.id) return null;
    if (hovered.kind === 'planet') {
      const p = AEILORIA_PLANETS.find((x) => x.id === hovered.id);
      return p ? { code: `${p.id} · ${p.gate}`, title: `${p.name} (${p.band})` } : null;
    }
    const lm = GALAXY_LANDMARKS.find((x) => x.id === hovered.id);
    return lm ? { code: lm.gateId, title: lm.name } : null;
  })();

  return (
    <div className="relative flex-1 w-full min-h-[calc(100vh-61px)] bg-[#132d50] overflow-hidden select-none">
      {/* Isolated WebGL Canvas Mount Container */}
      <div
        ref={mountRef}
        className="absolute inset-0 w-full h-full"
        aria-label="Interactive 3D Andromeda M31 and 13-Planet Aeiloria Galaxy Viewport"
      />

      {/* WebGL Context Lost Fallback */}
      {contextLost && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#edf4f7] text-[#144338] p-6">
          <div className="max-w-md text-center space-y-3 border border-[#d4af37] rounded-md p-6 bg-[#FFFFFF] shadow-lg">
            <h2 className="font-serif text-2xl font-semibold">WebGL Context Paused</h2>
            <p className="text-sm text-[#3d5950] leading-relaxed">
              The 3D graphics context was temporarily suspended by the browser. Switch to any 2D cartographic plate to continue exploring.
            </p>
            <button
              type="button"
              onClick={() => onJumpPlate('paramecia')}
              className="px-4 py-2 text-xs font-medium rounded bg-[#145244] text-[#F8F9FA] hover:bg-[#1a6655] cursor-pointer"
            >
              Open Paramecia Plate
            </button>
          </div>
        </div>
      )}

      {/* Top-Left Inspector Card: Selected Planet (P01–P13) OR Selected Landmark (Bright Archival Paper — Zero Black) */}
      <div className="pointer-events-none absolute top-4 left-4 z-10 w-[340px] max-w-[calc(100vw-2rem)]">
        {selectedPlanetId ? (
          <div className="pointer-events-auto max-h-[calc(100vh-248px)] overflow-y-auto rounded-md">
            <PlanetInspectorCard
              selectedPlanetId={selectedPlanetId}
              onSelectPlanet={handleSelectPlanet}
              theme="light"
              showAIDashboard
              onClose={() => setSelection(null)}
              onDivePointZero={(nodeId) => onDiveParamecia3D(nodeId)}
              onOpenPlate={onJumpPlate}
            />
          </div>
        ) : selectedLandmark ? (
          <div className="pointer-events-auto max-h-[calc(100vh-248px)] overflow-y-auto rounded-md border border-[#d4af37] bg-[#F8F9FA]/96 px-4 py-3.5 text-[#144338] shadow-[0_12px_32px_rgba(20,67,56,0.22)]">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums text-[#7c6318] font-semibold">
                  <span>{selectedLandmark.gateId}</span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate text-[#48665c]">{selectedLandmark.systemCode}</span>
                </div>
                <h2 className="font-serif text-xl font-semibold text-[#144338] leading-snug mt-0.5">
                  {selectedLandmark.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelection(null)}
                aria-label="Close landmark details"
                className="p-1 text-[#526e65] hover:text-[#144338] transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#2c4a41] leading-relaxed mt-2">
              {selectedLandmark.summary}
            </p>

            <div className="mt-3 pt-2.5 border-t border-[#d4af37]/40 space-y-1.5 text-[11px]">
              <div>
                <span className="text-[#526e65]">Harmonic Band: </span>
                <span className="font-mono font-medium text-[#144338]">{selectedLandmark.harmonicBand}</span>
              </div>
              <div>
                <span className="text-[#526e65]">Portal Key: </span>
                <span className="text-[#144338] font-medium">{selectedLandmark.portalKey}</span>
              </div>
              <div>
                <span className="text-[#526e65]">felix.null Covenant: </span>
                <span className="text-[#2c4a41]">{selectedLandmark.covenantProtocol}</span>
              </div>
              <div>
                <span className="text-[#526e65]">Stewards: </span>
                <span className="text-[#2c4a41]">{selectedLandmark.stewards}</span>
              </div>
            </div>

            <div className="mt-3">
              <AIDashboard
                nodeId={selectedLandmark.linkedPlate?.nodeId ?? 'tc-atrium'}
                compact
                theme="light"
              />
            </div>

            {selectedLandmark.linkedPlate && (
              <div className="mt-3 pt-2.5 border-t border-[#d4af37]/40 flex flex-col gap-2">
                {selectedLandmark.linkedPlate.plate === 'paramecia' && (
                  <button
                    type="button"
                    onClick={() => onDiveParamecia3D(selectedLandmark.linkedPlate?.nodeId)}
                    className="w-full inline-flex items-center justify-between px-3 py-1.5 rounded bg-[#00b8d4] text-[#FFFFFF] text-xs font-semibold hover:bg-[#009eb8] transition-colors cursor-pointer"
                  >
                    <span>Dive Into Paramecia 3D</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    onJumpPlate(
                      selectedLandmark.linkedPlate!.plate,
                      selectedLandmark.linkedPlate!.nodeId
                    )
                  }
                  className="w-full inline-flex items-center justify-between px-3 py-1.5 rounded bg-[#145244] text-[#F8F9FA] text-xs font-semibold hover:bg-[#1a6655] transition-colors cursor-pointer"
                >
                  <span>{selectedLandmark.linkedPlate.label}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#d4af37]" />
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="pointer-events-auto rounded-md border border-[#d4af37] bg-[#F8F9FA]/95 px-4 py-3 text-[#144338] shadow-md">
            <p className="text-[11px] font-mono font-semibold text-[#7c6318] tracking-wide">
              POINT 0 CORE · 13 PLANETS (P01–P13) · ANDROMEDA M31*
            </p>
            <h1 className="font-serif text-xl font-semibold text-[#144338] mt-0.5">
              Interactive 3D Cosmos
            </h1>
            <p className="text-xs text-[#3d5950] mt-1">
              Point 0 (Paramecia, Triquel &amp; Whisperwoods) sits at center. Click any of the 13 orbiting planets or gateways to inspect.
            </p>
          </div>
        )}
      </div>

      {/* Subtle Hover Readout (Only when hovering a 3D clickable planet or beacon) */}
      {hoveredLabel && (
        <div className="pointer-events-none absolute top-5 right-5 z-10 rounded border border-[#d4af37] bg-[#FFFFFF]/96 px-3 py-2 text-xs text-[#144338] shadow-md">
          <div className="font-mono text-[10px] font-semibold text-[#7c6318]">{hoveredLabel.code}</div>
          <div className="font-medium">{hoveredLabel.title}</div>
        </div>
      )}

      {/* Unified Collapsible Bottom Control Dock (Zero Mid-Viewport Occlusion) */}
      <div
        className="absolute left-1/2 z-20 flex flex-col items-center transition-transform duration-200 ease-out"
        style={{
          bottom: '16px',
          width: 'min(980px, 94vw)',
          transform: dockOpen
            ? 'translate3d(-50%, 0, 0)'
            : 'translate3d(-50%, calc(100% - 34px), 0)',
        }}
      >
        {/* Collapse / Expand Handle */}
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-t-md border border-b-0 border-[#d4af37] bg-[#FFFFFF]/96 text-[11px] font-semibold text-[#7c6318] hover:text-[#144338] transition-colors cursor-pointer whitespace-nowrap"
        >
          {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          <span>{dockOpen ? 'Hide Controls (H)' : 'Show Controls (H)'}</span>
        </button>

        {/* Main Horizontal Control Surface */}
        <div className="w-full rounded-md border border-[#d4af37] bg-[#FFFFFF]/96 px-4 py-3 text-[#144338] shadow-[0_14px_36px_rgba(20,67,56,0.24)] space-y-2.5">
          {/* Row 1: Mode Switch (Galactic Landmarks vs 13 Planets P01–P13) + Quick-Jump Bar */}
          <div className="flex items-center gap-2 overflow-hidden">
            <div className="relative z-10 flex items-center gap-0.5 p-0.5 rounded border border-[#dce5e1] bg-[#edf3f0] shrink-0">
              <button
                type="button"
                onClick={() => setPresetMode('landmarks')}
                className={`px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                  presetMode === 'landmarks'
                    ? 'bg-[#145244] text-[#F8F9FA]'
                    : 'text-[#3d5950] hover:text-[#144338]'
                }`}
              >
                Landmarks
              </button>
              <button
                type="button"
                onClick={() => setPresetMode('planets')}
                className={`px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                  presetMode === 'planets'
                    ? 'bg-[#145244] text-[#F8F9FA]'
                    : 'text-[#3d5950] hover:text-[#144338]'
                }`}
              >
                13 Planets
              </button>
            </div>

            <div className="flex-1 flex items-center gap-1.5 overflow-x-auto pb-0.5 min-w-0">
              <button
                type="button"
                onClick={handleResetView}
                className={`px-2.5 py-1.5 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selection === null
                    ? 'bg-[#145244] text-[#F8F9FA] border-[#145244]'
                    : 'bg-[#F8F9FA] text-[#2c4a41] border-[#dce5e1] hover:border-[#145244]'
                }`}
              >
                Overview
              </button>

              {presetMode === 'landmarks'
                ? GALAXY_LANDMARKS.map((lm) => {
                    const active = selection?.kind === 'landmark' && selection.id === lm.id;
                    return (
                      <button
                        key={lm.id}
                        type="button"
                        onClick={() => handleSelectLandmark(lm.id)}
                        className={`px-2.5 py-1.5 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-[#145244] text-[#F8F9FA] border-[#145244]'
                            : 'bg-[#F8F9FA] text-[#2c4a41] border-[#dce5e1] hover:border-[#145244]'
                        }`}
                      >
                        {lm.shortLabel}
                      </button>
                    );
                  })
                : AEILORIA_PLANETS.map((planet) => {
                    const active = selection?.kind === 'planet' && selection.id === planet.id;
                    return (
                      <button
                        key={planet.id}
                        type="button"
                        onClick={() => handleSelectPlanet(planet.id)}
                        title={`${planet.id} · ${planet.name} (${planet.gate})`}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-mono font-medium rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-[#145244] text-[#F8F9FA] border-[#145244]'
                            : 'bg-[#F8F9FA] text-[#2c4a41] border-[#dce5e1] hover:border-[#145244]'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: planet.accentColor }}
                        />
                        <span>{planet.id}</span>
                      </button>
                    );
                  })}
            </div>
          </div>

          {/* Row 2: Layer Toggles, Orbit Speed Slider & Reset */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#ebf1ee]">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { key: 'showPlanets' as const, label: '13 Planets' },
                { key: 'showLabels' as const, label: '3D Labels' },
                { key: 'showKathara' as const, label: 'Kathara Spine' },
                { key: 'showConduits' as const, label: 'felix.null Telemetry' },
                { key: 'showNebula' as const, label: 'Stardust & Nebula' },
              ].map((toggle) => {
                const active = options[toggle.key];
                return (
                  <button
                    key={toggle.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      setOptions((prev) => ({ ...prev, [toggle.key]: !prev[toggle.key] }))
                    }
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#e6f5f2] border-[#145244]/40 text-[#144338] font-medium'
                        : 'bg-[#F8F9FA] border-[#dce5e1] text-[#526e65] hover:text-[#144338]'
                    }`}
                  >
                    {active ? <Eye className="w-3 h-3 text-[#008fa6]" /> : <EyeOff className="w-3 h-3" />}
                    <span>{toggle.label}</span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() =>
                  setOptions((prev) => ({ ...prev, autoRotate: !prev.autoRotate }))
                }
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded border border-[#dce5e1] bg-[#F8F9FA] text-[#144338] hover:border-[#145244] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {options.autoRotate ? (
                  <Pause className="w-3 h-3 text-[#7c6318]" />
                ) : (
                  <Play className="w-3 h-3 text-[#7c6318]" />
                )}
                <span>{options.autoRotate ? 'Pause Orbit' : 'Play Orbit'}</span>
              </button>
            </div>

            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 text-xs text-[#3d5950] whitespace-nowrap">
                <span>Orbit Speed</span>
                <input
                  type="range"
                  min={0}
                  max={2.5}
                  step={0.1}
                  value={options.rotationSpeed}
                  onChange={(e) =>
                    setOptions((prev) => ({
                      ...prev,
                      rotationSpeed: parseFloat(e.target.value),
                    }))
                  }
                  className="w-24 accent-[#145244] cursor-pointer"
                />
                <span className="font-mono tabular-nums text-[#144338] font-semibold w-8 text-right">
                  {options.rotationSpeed.toFixed(1)}×
                </span>
              </label>

              <button
                type="button"
                onClick={handleResetView}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded border border-[#dce5e1] bg-[#F8F9FA] text-[#144338] hover:border-[#145244] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3 text-[#7c6318]" />
                <span>Reset View</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
