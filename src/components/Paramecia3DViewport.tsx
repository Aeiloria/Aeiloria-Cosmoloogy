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
import {
  initParamecia3DScene,
  PARAMECIA_3D_LANDMARKS,
  Paramecia3DController,
  Paramecia3DOptions,
} from '../three/parameciaScene';

interface Paramecia3DViewportProps {
  selectedNodeId: string;
  onSelectNode: (nodeId: string) => void;
  onSwitchTo2D: () => void;
  onAscendGalaxy: () => void;
  onJumpPlate: (plate: PlateId, nodeId?: string) => void;
  onRegisterCapture: (fn: (() => string | null) | null) => void;
}

export function Paramecia3DViewport({
  selectedNodeId,
  onSelectNode,
  onSwitchTo2D,
  onAscendGalaxy,
  onJumpPlate,
  onRegisterCapture,
}: Paramecia3DViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<Paramecia3DController | null>(null);

  const [showCard, setShowCard] = useState<boolean>(true);
  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);
  const [dockOpen, setDockOpen] = useState<boolean>(true);
  const [contextLost, setContextLost] = useState<boolean>(false);
  const [options, setOptions] = useState<Paramecia3DOptions>({
    showCurrents: true,
    showTelemetry: true,
    showGates: true,
    showLabels: true,
    autoOrbit: false,
  });

  // Stable callback refs so WebGL lifecycle never remounts on React state updates
  const onSelectNodeRef = useRef(onSelectNode);
  onSelectNodeRef.current = onSelectNode;
  const registerCaptureRef = useRef(onRegisterCapture);
  registerCaptureRef.current = onRegisterCapture;

  useEffect(() => {
    const mountEl = mountRef.current;
    if (!mountEl) return;

    const ctrl = initParamecia3DScene(mountEl, options, {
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

  const isInitialMountRef = useRef(true);
  useEffect(() => {
    const isInitial = isInitialMountRef.current;
    isInitialMountRef.current = false;
    if (selectedNodeId && ATLAS_NODES[selectedNodeId]?.plate === 'paramecia') {
      controllerRef.current?.focusLandmark(selectedNodeId);
      if (!isInitial) {
        setShowCard(true);
      }
    }
  }, [selectedNodeId]);

  useEffect(() => {
    controllerRef.current?.updateOptions(options);
  }, [options]);

  // Keyboard shortcut H toggles Cinema / Zen Mode bottom dock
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
    ATLAS_NODES[selectedNodeId]?.plate === 'paramecia'
      ? ATLAS_NODES[selectedNodeId]
      : ATLAS_NODES['whisperwoods-island'];

  return (
    <div className="relative flex-1 w-full min-h-[calc(100vh-61px)] bg-[#eef6f5] overflow-hidden select-none">
      {/* Isolated WebGL Canvas Mount Container */}
      <div
        ref={mountRef}
        className="absolute inset-0 w-full h-full"
        aria-label="Interactive 3D Paramecia Archipelago: Triquel and Whisperwoods Islands"
      />

      {/* WebGL Context Lost Fallback */}
      {contextLost && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#F8F9FA] text-[#144338] p-6">
          <div className="max-w-md text-center space-y-3 border border-[#144338]/25 rounded-md p-6 bg-[#FFFFFF]">
            <h2 className="font-serif text-2xl font-semibold">3D Graphics Context Paused</h2>
            <p className="text-sm text-[#3d5950] leading-relaxed">
              The WebGL context was temporarily suspended. Switch to the 2D SVG sea chart to keep exploring Paramecia, Triquel, and Whisperwoods.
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

      {/* Top-Left Luminous Landmark Dossier Card (Solid/RGBA — No backdrop-blur over WebGL) */}
      <div className="pointer-events-none absolute top-4 left-4 z-10 max-w-sm">
        {showCard && activeNode ? (
          <div className="pointer-events-auto max-h-[calc(100vh-248px)] overflow-y-auto rounded-md border border-[#144338]/20 bg-[#F8F9FA]/95 px-4 py-3.5 text-[#144338] shadow-[0_10px_28px_rgba(20,67,56,0.14)]">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums text-[#8a6c16]">
                  <span>{activeNode.gateId ?? activeNode.harmonicBand}</span>
                  {activeNode.systemCode && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="truncate text-[#3d5950]">{activeNode.systemCode}</span>
                    </>
                  )}
                </div>
                <h2 className="font-serif text-xl font-semibold text-[#144338] leading-snug mt-0.5">
                  {activeNode.name}
                </h2>
                <p className="text-[11px] text-[#4c6960] mt-0.5">{activeNode.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowCard(false)}
                aria-label="Close landmark details"
                className="p-1 text-[#526e65] hover:text-[#144338] transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#244038] leading-relaxed mt-2">
              {activeNode.description}
            </p>

            <div className="mt-3 pt-2.5 border-t border-[#dce5e1] space-y-1.5 text-[11px]">
              <div>
                <span className="text-[#526e65]">Harmonic Band: </span>
                <span className="font-mono text-[#144338]">{activeNode.harmonicBand}</span>
              </div>
              <div>
                <span className="text-[#526e65]">Portal Key: </span>
                <span className="text-[#144338]">{activeNode.portalKey}</span>
              </div>
              <div>
                <span className="text-[#526e65]">felix.null Covenant: </span>
                <span className="text-[#244038]">{activeNode.covenantProtocol}</span>
              </div>
              <div className="pt-1 font-mono text-[10px] text-[#1b4d3e]">
                felix.null · Everything Is Sentient · Zero new creation until molecular freedom is defined · SG-11 Net-Zero
              </div>
            </div>

            <div className="mt-3">
              <AIDashboard atlasNode={activeNode} compact theme="light" />
            </div>

            <div className="mt-3 pt-2.5 border-t border-[#dce5e1] flex flex-wrap items-center gap-2">
              {activeNode.jumpToPlate && (
                <button
                  type="button"
                  onClick={() =>
                    onJumpPlate(activeNode.jumpToPlate!.plate, activeNode.jumpToPlate!.nodeId)
                  }
                  className="flex-1 inline-flex items-center justify-between px-3 py-1.5 rounded bg-[#145244] text-[#F8F9FA] text-xs font-medium hover:bg-[#1a6655] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>{activeNode.jumpToPlate.label}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#d4af37] ml-1.5" />
                </button>
              )}
              <button
                type="button"
                onClick={onSwitchTo2D}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-[#144338]/25 bg-[#FFFFFF] text-[#144338] text-xs font-medium hover:bg-[#edf3f1] transition-colors cursor-pointer whitespace-nowrap"
              >
                <MapIcon className="w-3.5 h-3.5 text-[#144338]" />
                <span>2D SVG Plate</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="pointer-events-auto rounded-md border border-[#144338]/20 bg-[#F8F9FA]/92 px-4 py-3 text-[#144338]">
            <p className="text-[11px] font-mono text-[#8a6c16] tracking-wide">
              PARAMECIA ARCHIPELAGO · TRIQUEL &amp; WHISPERWOODS
            </p>
            <h1 className="font-serif text-xl font-semibold text-[#144338] mt-0.5">
              3D Living Ocean View
            </h1>
            <p className="text-xs text-[#3d5950] mt-1">
              Drag to orbit · Scroll to zoom · Click either island, Rootspire, Emberstates, or SG-10.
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
          width: 'min(960px, 94vw)',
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
          {/* Row 1: Camera Fly-To Presets */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => handleFocusPreset(null)}
              className="px-2.5 py-1.5 text-xs font-medium rounded border bg-[#FFFFFF] text-[#144338] border-[#c4d5ce] hover:border-[#144338] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Overview
            </button>
            {PARAMECIA_3D_LANDMARKS.map((lm) => {
              const active = activeNode?.id === lm.atlasNodeId && showCard;
              return (
                <button
                  key={lm.id}
                  type="button"
                  onClick={() => handleFocusPreset(lm.atlasNodeId)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#145244] text-[#F8F9FA] border-[#145244]'
                      : 'bg-[#FFFFFF] text-[#244038] border-[#c4d5ce] hover:border-[#145244]'
                  }`}
                >
                  {lm.shortLabel}
                </button>
              );
            })}
          </div>

          {/* Row 2: Layer Toggles, Auto-Orbit, Reset & Ascend to 3D Galaxy */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#dce5e1]">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { key: 'showCurrents' as const, label: 'Currents' },
                { key: 'showLabels' as const, label: '3D Labels' },
                { key: 'showTelemetry' as const, label: 'felix.null Telemetry' },
                { key: 'showGates' as const, label: 'Star Gates' },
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
