import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { AEILORIA_PLANETS, PlateId } from '../data/atlasData';
import { getCosmosPlanetByGateOrNode } from './aeiloriaCosmos';
import { PlanetInspectorCard } from './PlanetInspectorCard';
import {
  initKathara3DScene,
  Kathara3DController,
  Kathara3DOptions,
} from '../three/katharaScene';

interface Kathara3DViewportProps {
  selectedNodeId?: string;
  onSwitchTo2D: () => void;
  onFocusPlanetGalaxy: (planetId: string) => void;
  onJumpPlate: (plate: PlateId, nodeId?: string) => void;
  onRegisterCapture: (fn: (() => string | null) | null) => void;
}

export function Kathara3DViewport({
  selectedNodeId,
  onSwitchTo2D,
  onFocusPlanetGalaxy,
  onJumpPlate,
  onRegisterCapture,
}: Kathara3DViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<Kathara3DController | null>(null);

  const [selectedPlanetId, setSelectedPlanetId] = useState<string>(() =>
    selectedNodeId ? getCosmosPlanetByGateOrNode(selectedNodeId).id : 'P13'
  );
  const [showCard, setShowCard] = useState<boolean>(true);
  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);
  const [dockOpen, setDockOpen] = useState<boolean>(true);
  const [contextLost, setContextLost] = useState<boolean>(false);
  const [options, setOptions] = useState<Kathara3DOptions>({
    showPlanets: true,
    showTelemetry: true,
    showPartiki: true,
    showLabels: true,
    autoOrbit: false,
  });

  const registerCaptureRef = useRef(onRegisterCapture);
  registerCaptureRef.current = onRegisterCapture;

  useEffect(() => {
    const mountEl = mountRef.current;
    if (!mountEl) return;

    const ctrl = initKathara3DScene(mountEl, options, {
      onSelectPlanet: (planetId) => {
        setSelectedPlanetId(planetId);
        setShowCard(true);
      },
      onHoverPlanet: (label) => setHoveredLabel(label),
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
    // Mount WebGL stage exactly once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isInitialMountRef = useRef(true);
  useEffect(() => {
    const isInitial = isInitialMountRef.current;
    isInitialMountRef.current = false;
    if (!selectedNodeId) return;
    const targetId = getCosmosPlanetByGateOrNode(selectedNodeId).id;
    setSelectedPlanetId(targetId);
    if (!isInitial) {
      setShowCard(true);
    }
    controllerRef.current?.focusPlanet(targetId);
  }, [selectedNodeId]);

  useEffect(() => {
    controllerRef.current?.updateOptions(options);
  }, [options]);

  // Keyboard shortcut H toggles bottom control dock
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

  const handleFocusPlanet = useCallback((planetId: string | null) => {
    if (planetId) {
      setSelectedPlanetId(planetId);
      setShowCard(true);
    }
    controllerRef.current?.focusPlanet(planetId);
  }, []);

  const handleResetView = useCallback(() => {
    controllerRef.current?.resetCamera();
  }, []);

  const activePlanet = useMemo(
    () => AEILORIA_PLANETS.find((p) => p.id === selectedPlanetId) ?? AEILORIA_PLANETS[12],
    [selectedPlanetId]
  );

  return (
    <div className="relative flex-1 w-full min-h-[calc(100vh-61px)] bg-[#eef6f5] overflow-hidden select-none">
      {/* Isolated WebGL Canvas Mount Container */}
      <div
        ref={mountRef}
        className="absolute inset-0 w-full h-full"
        aria-label="Interactive 3D 13-Planet Kathara Spine (P01–P13 and 13th Virtue)"
      />

      {/* WebGL Context Lost Fallback */}
      {contextLost && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#F8F9FA] text-[#144338] p-6">
          <div className="max-w-md text-center space-y-3 border border-[#144338]/25 rounded-md p-6 bg-[#FFFFFF]">
            <h2 className="font-serif text-2xl font-semibold">3D Graphics Context Paused</h2>
            <p className="text-sm text-[#3d5950] leading-relaxed">
              The WebGL context was temporarily suspended. Switch to the 2D SVG Kathara Spine plate to keep inspecting all 13 planets and Star Gates.
            </p>
            <button
              type="button"
              onClick={onSwitchTo2D}
              className="px-4 py-2 text-xs font-medium rounded bg-[#145244] text-[#F8F9FA] hover:bg-[#1a6655] cursor-pointer"
            >
              Open 2D SVG Plate
            </button>
          </div>
        </div>
      )}

      {/* Top-Left 13-Planet Inspector Card (Solid/RGBA — Zero backdrop-blur over WebGL) */}
      <div className="pointer-events-none absolute top-4 left-4 z-10 w-[340px] max-w-[calc(100vw-2rem)]">
        {showCard && activePlanet ? (
          <div className="pointer-events-auto max-h-[calc(100vh-248px)] overflow-y-auto rounded-md">
            <PlanetInspectorCard
              selectedPlanetId={activePlanet.id}
              onSelectPlanet={(id) => handleFocusPlanet(id)}
              theme="light"
              showAIDashboard
              onClose={() => setShowCard(false)}
              onFocusGalaxy={onFocusPlanetGalaxy}
              onOpenPlate={onJumpPlate}
            />
          </div>
        ) : (
          <div className="pointer-events-auto rounded-md border border-[#144338]/20 bg-[#F8F9FA]/92 px-4 py-3 text-[#144338]">
            <p className="text-[11px] font-mono text-[#8a6c16] tracking-wide">
              POINT 0 CORE · 12-GATE KATHARA SPINE + 13TH VIRTUE (P01–P13)
            </p>
            <h1 className="font-serif text-xl font-semibold text-[#144338] mt-0.5">
              3D 13-Planet Harmonic Axis
            </h1>
            <p className="text-xs text-[#3d5950] mt-1">
              Drag to orbit · Scroll to zoom · Click any planet P01–P13 rising above Point 0.
            </p>
          </div>
        )}
      </div>

      {/* Top-Right Compact Mode Switch & Hover Readout */}
      <div className="absolute top-5 right-5 z-10 flex flex-col items-end gap-2">
        <div className="flex items-center gap-1 p-0.5 rounded-md border border-[#144338]/20 bg-[#F8F9FA]/95 shadow-[0_6px_18px_rgba(20,67,56,0.1)]">
          <button
            type="button"
            className="px-3 py-1 text-xs font-medium rounded bg-[#145244] text-[#F8F9FA] whitespace-nowrap cursor-default"
          >
            3D Scene
          </button>
          <button
            type="button"
            onClick={onSwitchTo2D}
            className="px-3 py-1 text-xs font-medium rounded text-[#2c4a41] hover:text-[#144338] transition-colors whitespace-nowrap cursor-pointer"
          >
            2D SVG Plate
          </button>
        </div>

        {hoveredLabel && (
          <div className="pointer-events-none rounded border border-[#144338]/25 bg-[#F8F9FA]/95 px-3 py-1.5 text-xs font-medium text-[#144338] shadow-sm">
            {hoveredLabel}
          </div>
        )}
      </div>

      {/* Collapsible Bottom Control Dock (Compact <= 15% Viewport Footprint) */}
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
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-t-md border border-b-0 border-[#144338]/20 bg-[#F8F9FA]/96 text-[11px] font-medium text-[#144338] hover:text-[#8a6c16] transition-colors cursor-pointer whitespace-nowrap"
        >
          {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          <span>{dockOpen ? 'Hide Controls (H)' : 'Show Controls (H)'}</span>
        </button>

        <div className="w-full rounded-md border border-[#144338]/20 bg-[#F8F9FA]/96 px-4 py-3 text-[#144338] shadow-[0_12px_32px_rgba(20,67,56,0.16)] space-y-2.5">
          {/* Row 1: Full Spine Overview + P01–P13 Quick-Jump Bar */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => handleFocusPlanet(null)}
              className="px-2.5 py-1.5 text-xs font-medium rounded border bg-[#FFFFFF] text-[#144338] border-[#c4d5ce] hover:border-[#144338] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Full Spine
            </button>
            {AEILORIA_PLANETS.map((planet) => {
              const active = activePlanet?.id === planet.id && showCard;
              return (
                <button
                  key={planet.id}
                  type="button"
                  onClick={() => handleFocusPlanet(planet.id)}
                  title={`${planet.id} · ${planet.name} (${planet.gate})`}
                  className={`inline-flex items-center gap-1.5 px-2 py-1.5 text-xs font-mono tabular-nums font-medium rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#145244] text-[#F8F9FA] border-[#145244]'
                      : 'bg-[#FFFFFF] text-[#244038] border-[#c4d5ce] hover:border-[#145244]'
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

          {/* Row 2: Layer Toggles, Auto-Orbit, Reset & 3D Galaxy Jump */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#dce5e1]">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { key: 'showPlanets' as const, label: '13 Planets' },
                { key: 'showLabels' as const, label: '3D Labels' },
                { key: 'showTelemetry' as const, label: 'felix.null Telemetry' },
                { key: 'showPartiki' as const, label: 'Partiki Field' },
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
                        ? 'bg-[#e6f2ee] border-[#144338]/35 text-[#144338]'
                        : 'bg-[#FFFFFF] border-[#dce5e1] text-[#6d857d] hover:text-[#144338]'
                    }`}
                  >
                    {active ? <Eye className="w-3 h-3 text-[#00a8c6]" /> : <EyeOff className="w-3 h-3" />}
                    <span>{toggle.label}</span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setOptions((prev) => ({ ...prev, autoOrbit: !prev.autoOrbit }))}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded border border-[#c4d5ce] bg-[#FFFFFF] text-[#144338] hover:border-[#144338] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {options.autoOrbit ? (
                  <Pause className="w-3 h-3 text-[#8a6c16]" />
                ) : (
                  <Play className="w-3 h-3 text-[#8a6c16]" />
                )}
                <span>{options.autoOrbit ? 'Pause Orbit' : 'Auto-Orbit'}</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleResetView}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded border border-[#c4d5ce] bg-[#FFFFFF] text-[#144338] hover:border-[#144338] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3 text-[#8a6c16]" />
                <span>Reset View</span>
              </button>

              <button
                type="button"
                onClick={() => onFocusPlanetGalaxy(activePlanet.id)}
                className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded bg-[#145244] text-[#F8F9FA] hover:bg-[#1a6655] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Open in 3D Galaxy</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-[#d4af37]" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
