import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Map as MapIcon,
  Pause,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import { ATLAS_NODES, PlateId } from '../data/atlasData';
import { AIDashboard } from './AIDashboard';
import { PlanetInspectorCard } from './PlanetInspectorCard';
import {
  initTwinCore3DScene,
  TWIN_CORE_3D_LANDMARKS,
  TwinCore3DController,
  TwinCore3DOptions,
} from '../three/twinCoreScene';

interface TwinCore3DViewportProps {
  selectedNodeId: string;
  onSelectNode: (nodeId: string) => void;
  onSwitchMode: (mode: 'macro' | 'tactical') => void;
  onJumpPlate: (plate: PlateId, nodeId?: string) => void;
  onAscendGalaxy: () => void;
  onRegisterCapture: (fn: (() => string | null) | null) => void;
}

export function TwinCore3DViewport({
  selectedNodeId,
  onSelectNode,
  onSwitchMode,
  onJumpPlate,
  onAscendGalaxy,
  onRegisterCapture,
}: TwinCore3DViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<TwinCore3DController | null>(null);

  const [showCard, setShowCard] = useState<boolean>(true);
  const [inspectorTab, setInspectorTab] = useState<'terminal' | 'planet'>('terminal');
  const [selectedPlanetId, setSelectedPlanetId] = useState<string>('P08');
  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);
  const [dockOpen, setDockOpen] = useState<boolean>(true);
  const [contextLost, setContextLost] = useState<boolean>(false);
  const [options, setOptions] = useState<TwinCore3DOptions>({
    showSpores: true,
    showTelemetry: true,
    showWeavers: true,
    showLabels: true,
    autoOrbit: false,
  });

  const onSelectNodeRef = useRef(onSelectNode);
  onSelectNodeRef.current = onSelectNode;
  const registerCaptureRef = useRef(onRegisterCapture);
  registerCaptureRef.current = onRegisterCapture;

  useEffect(() => {
    const mountEl = mountRef.current;
    if (!mountEl) return;

    const ctrl = initTwinCore3DScene(mountEl, options, {
      onSelectNode: (atlasNodeId) => {
        onSelectNodeRef.current(atlasNodeId);
        setShowCard(true);
      },
      onHoverNode: (label) => setHoveredLabel(label),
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

  useEffect(() => {
    controllerRef.current?.updateOptions(options);
  }, [options]);

  // Focus target Twin-Core landmark when entering with or switching to a specific selectedNodeId
  const isInitialMountRef = useRef(true);
  useEffect(() => {
    const isInitial = isInitialMountRef.current;
    isInitialMountRef.current = false;
    const match = TWIN_CORE_3D_LANDMARKS.find((lm) => lm.atlasNodeId === selectedNodeId);
    if (!match) return;
    if (isInitial && selectedNodeId === 'tc-atrium') return;
    controllerRef.current?.focusLandmark(selectedNodeId);
    if (!isInitial) {
      setShowCard(true);
    }
  }, [selectedNodeId]);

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

  const handleFocusPreset = useCallback(
    (atlasNodeId: string | null) => {
      if (atlasNodeId) {
        onSelectNode(atlasNodeId);
        setShowCard(true);
      }
      controllerRef.current?.focusLandmark(atlasNodeId);
    },
    [onSelectNode]
  );

  const handleResetView = useCallback(() => {
    controllerRef.current?.resetCamera();
  }, []);

  const activeNode =
    ATLAS_NODES[selectedNodeId]?.plate === 'twincore'
      ? ATLAS_NODES[selectedNodeId]
      : ATLAS_NODES['tc-atrium'];

  return (
    <div className="relative flex-1 w-full min-h-[calc(100vh-61px)] bg-[#174857] overflow-hidden select-none">
      {/* Isolated WebGL Canvas Mount Container */}
      <div
        ref={mountRef}
        className="absolute inset-0 w-full h-full"
        aria-label="Interactive 3D Andromeda M31* Twin-Core Loom (P1 to M31*)"
      />

      {/* WebGL Context Lost Fallback */}
      {contextLost && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#edf5f4] text-[#144338] p-6">
          <div className="max-w-md text-center space-y-3 border border-[#d4af37] rounded-md p-6 bg-[#FFFFFF] shadow-lg">
            <h2 className="font-serif text-2xl font-semibold">3D Graphics Context Paused</h2>
            <p className="text-sm text-[#3d5950] leading-relaxed">
              The WebGL context was temporarily suspended. Switch to the 2D Macro Loom or 5-ft Atrium Grid to keep exploring Andromeda M31*.
            </p>
            <button
              type="button"
              onClick={() => onSwitchMode('macro')}
              className="px-4 py-2 text-xs font-medium rounded bg-[#145244] text-[#F8F9FA] hover:bg-[#1a6655] cursor-pointer"
            >
              Open 2D Macro Loom
            </button>
          </div>
        </div>
      )}

      {/* Top-Left Architectural & 13-Planet Dossier Card (Bright Archival Paper — Zero Black) */}
      <div className="pointer-events-none absolute top-4 left-4 z-10 w-[340px] max-w-[calc(100vw-2rem)]">
        {showCard && activeNode ? (
          <div className="pointer-events-auto max-h-[calc(100vh-248px)] overflow-y-auto rounded-md border border-[#d4af37] bg-[#F8F9FA]/96 text-[#144338] shadow-[0_12px_32px_rgba(20,67,56,0.22)]">
            {/* Segmented Switch: Twin-Core Terminal vs 13-Planet Cosmos Inspector */}
            <div className="flex items-center justify-between gap-2 px-3 pt-2.5 pb-2 border-b border-[#dce5e1] bg-[#FFFFFF]">
              <div className="flex items-center gap-1 p-0.5 rounded bg-[#edf3f0] border border-[#dce5e1]">
                <button
                  type="button"
                  onClick={() => setInspectorTab('terminal')}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                    inspectorTab === 'terminal'
                      ? 'bg-[#145244] text-[#F8F9FA]'
                      : 'text-[#3d5950] hover:text-[#144338]'
                  }`}
                >
                  M31* Terminal
                </button>
                <button
                  type="button"
                  onClick={() => setInspectorTab('planet')}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                    inspectorTab === 'planet'
                      ? 'bg-[#145244] text-[#F8F9FA]'
                      : 'text-[#3d5950] hover:text-[#144338]'
                  }`}
                >
                  13-Planet Inspector
                </button>
              </div>
              <button
                type="button"
                onClick={() => setShowCard(false)}
                aria-label="Close Twin-Core details"
                className="p-1 text-[#526e65] hover:text-[#144338] transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {inspectorTab === 'planet' ? (
              <div className="p-2">
                <PlanetInspectorCard
                  selectedPlanetId={selectedPlanetId}
                  onSelectPlanet={setSelectedPlanetId}
                  theme="light"
                  showAIDashboard
                  onOpenPlate={onJumpPlate}
                />
              </div>
            ) : (
              <div className="px-4 py-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums font-semibold text-[#7c6318]">
                      <span>{activeNode.gateId ?? activeNode.harmonicBand}</span>
                      {activeNode.systemCode && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="truncate text-[#48665c]">{activeNode.systemCode}</span>
                        </>
                      )}
                    </div>
                    <h2 className="font-serif text-xl font-semibold text-[#144338] leading-snug mt-0.5">
                      {activeNode.name}
                    </h2>
                    <p className="text-[11px] text-[#48665c] mt-0.5">{activeNode.subtitle}</p>
                  </div>
                </div>

                <p className="text-xs text-[#2c4a41] leading-relaxed mt-2">
                  {activeNode.description}
                </p>

                <div className="mt-3 pt-2.5 border-t border-[#d4af37]/40 space-y-1.5 text-[11px]">
                  <div>
                    <span className="text-[#526e65]">Harmonic Band: </span>
                    <span className="font-mono font-medium text-[#144338]">{activeNode.harmonicBand}</span>
                  </div>
                  <div>
                    <span className="text-[#526e65]">Portal Key: </span>
                    <span className="text-[#144338] font-medium">{activeNode.portalKey}</span>
                  </div>
                  <div>
                    <span className="text-[#526e65]">felix.null Covenant: </span>
                    <span className="text-[#2c4a41]">{activeNode.covenantProtocol}</span>
                  </div>
                  <div className="pt-1 font-mono text-[10px] text-[#1a6b58]">
                    felix.null · Everything Is Sentient · ConsentSignal &amp; ReEntryCheck · SG-11 Net-Zero Equilibrium
                  </div>
                </div>

                <div className="mt-3">
                  <AIDashboard atlasNode={activeNode} compact theme="light" />
                </div>

                <div className="mt-3 pt-2.5 border-t border-[#d4af37]/40 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onJumpPlate('emberstates', 'emb-sg8')}
                    className="flex-1 inline-flex items-center justify-between px-3 py-1.5 rounded bg-[#145244] text-[#F8F9FA] text-xs font-medium hover:bg-[#1a6655] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>Cross SG-8 to Emberstates</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#d4af37] ml-1.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onSwitchMode('tactical')}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-[#dce5e1] bg-[#FFFFFF] text-[#144338] text-xs font-medium hover:border-[#145244] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <MapIcon className="w-3.5 h-3.5 text-[#7c6318]" />
                    <span>5-ft Grid</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="pointer-events-auto rounded-md border border-[#d4af37] bg-[#F8F9FA]/95 px-4 py-3 text-[#144338] shadow-md">
            <p className="text-[11px] font-mono font-semibold text-[#7c6318] tracking-wide">
              ANDROMEDA M31* · TWIN-CORE LOOM (SG-8)
            </p>
            <h1 className="font-serif text-xl font-semibold text-[#144338] mt-0.5">
              3D Double-Nucleus Terminal
            </h1>
            <p className="text-xs text-[#3d5950] mt-1">
              Drag to orbit · Scroll to zoom · Click Amber-Basalt Reef, Shear-Span, Atrium, or Nursery.
            </p>
          </div>
        )}
      </div>

      {/* Top-Right Mode Switch & Hover Readout */}
      <div className="absolute top-5 right-5 z-10 flex flex-col items-end gap-2">
        <div className="flex items-center gap-1 p-0.5 rounded-md border border-[#d4af37] bg-[#FFFFFF]/96 shadow-md">
          <button
            type="button"
            className="px-3 py-1 text-xs font-medium rounded bg-[#145244] text-[#F8F9FA] whitespace-nowrap cursor-default"
          >
            3D Scene
          </button>
          <button
            type="button"
            onClick={() => onSwitchMode('macro')}
            className="px-3 py-1 text-xs font-medium rounded text-[#3d5950] hover:text-[#144338] transition-colors whitespace-nowrap cursor-pointer"
          >
            2D Macro
          </button>
          <button
            type="button"
            onClick={() => onSwitchMode('tactical')}
            className="px-3 py-1 text-xs font-medium rounded text-[#3d5950] hover:text-[#144338] transition-colors whitespace-nowrap cursor-pointer"
          >
            5-ft Grid
          </button>
        </div>

        {hoveredLabel && (
          <div className="pointer-events-none rounded border border-[#d4af37] bg-[#FFFFFF]/96 px-3 py-1.5 text-xs font-medium text-[#144338] shadow-sm">
            {hoveredLabel}
          </div>
        )}
      </div>

      {/* Collapsible Bottom Control Dock (<= 15% Viewport Footprint, H Shortcut) */}
      <div
        className="absolute left-1/2 z-20 flex flex-col items-center transition-transform duration-200 ease-out"
        style={{
          bottom: '16px',
          width: 'min(960px, 94vw)',
          transform: dockOpen
            ? 'translate3d(-50%, 0, 0)'
            : 'translate3d(-50%, calc(100% - 34px), 0)',
        }}
      >
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-t-md border border-b-0 border-[#d4af37] bg-[#FFFFFF]/96 text-[11px] font-semibold text-[#7c6318] hover:text-[#144338] transition-colors cursor-pointer whitespace-nowrap"
        >
          {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          <span>{dockOpen ? 'Hide Controls (H)' : 'Show Controls (H)'}</span>
        </button>

        <div className="w-full rounded-md border border-[#d4af37] bg-[#FFFFFF]/96 px-4 py-3 text-[#144338] shadow-[0_14px_36px_rgba(20,67,56,0.22)] space-y-2.5">
          {/* Row 1: Camera Fly-To Presets */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => handleFocusPreset(null)}
              className="px-2.5 py-1.5 text-xs font-medium rounded border bg-[#F8F9FA] text-[#144338] border-[#dce5e1] hover:border-[#145244] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Overview
            </button>
            {TWIN_CORE_3D_LANDMARKS.map((lm) => {
              const active = activeNode?.id === lm.atlasNodeId && showCard;
              return (
                <button
                  key={lm.id}
                  type="button"
                  onClick={() => handleFocusPreset(lm.atlasNodeId)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#145244] text-[#F8F9FA] border-[#145244]'
                      : 'bg-[#F8F9FA] text-[#2c4a41] border-[#dce5e1] hover:border-[#145244]'
                  }`}
                >
                  {lm.shortLabel}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => onJumpPlate('emberstates', 'emb-sg8')}
              className="ml-auto px-2.5 py-1.5 text-xs font-medium rounded border border-[#e04098]/55 bg-[#fdf2f8] text-[#9d174d] hover:border-[#e04098] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Emberstates Plan (Triquel)
            </button>
          </div>

          {/* Row 2: Layer Toggles, Auto-Orbit, Reset & Ascend */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#ebf1ee]">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { key: 'showSpores' as const, label: 'Spore Canopies' },
                { key: 'showLabels' as const, label: '3D Labels' },
                { key: 'showTelemetry' as const, label: 'felix.null Telemetry' },
                { key: 'showWeavers' as const, label: 'Shear-Weavers' },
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
                onClick={() => setOptions((prev) => ({ ...prev, autoOrbit: !prev.autoOrbit }))}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded border border-[#dce5e1] bg-[#F8F9FA] text-[#144338] hover:border-[#145244] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {options.autoOrbit ? (
                  <Pause className="w-3 h-3 text-[#7c6318]" />
                ) : (
                  <Play className="w-3 h-3 text-[#7c6318]" />
                )}
                <span>{options.autoOrbit ? 'Pause Orbit' : 'Auto-Orbit'}</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleResetView}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs rounded border border-[#dce5e1] bg-[#F8F9FA] text-[#144338] hover:border-[#145244] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3 text-[#7c6318]" />
                <span>Reset View</span>
              </button>

              <button
                type="button"
                onClick={onAscendGalaxy}
                className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded bg-[#145244] text-[#F8F9FA] hover:bg-[#1a6655] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Ascend to 3D Galaxy</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-[#d4af37]" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
