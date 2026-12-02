import React, { useRef, useState, useCallback, useEffect } from 'react';
import { ZoomIn, ZoomOut, RotateCcw, Eye, EyeOff } from 'lucide-react';

export interface LayerToggle {
  id: string;
  label: string;
  active: boolean;
}

interface MapViewportProps {
  plateLabel: string;
  scaleLabel: string;
  layers: LayerToggle[];
  onToggleLayer: (layerId: string) => void;
  svgRef?: React.RefObject<SVGSVGElement | null>;
  secondaryToggle?: {
    options: { id: string; label: string }[];
    activeId: string;
    onChange: (id: string) => void;
  };
  children: React.ReactNode;
}

export function MapViewport({
  plateLabel,
  scaleLabel,
  layers,
  onToggleLayer,
  secondaryToggle,
  children,
}: MapViewportProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const dragOrigin = useRef({ x: 0, y: 0, ox: 0, oy: 0 });
  const [coords, setCoords] = useState({ x: 600, y: 400 });

  const handleReset = useCallback(() => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  }, []);

  // Reset pan/zoom whenever the active plate changes
  useEffect(() => {
    handleReset();
  }, [plateLabel, handleReset]);

  const handleZoomIn = useCallback(
    () => setScale((s) => Math.min(2.6, Number((s * 1.2).toFixed(2)))),
    []
  );
  const handleZoomOut = useCallback(
    () => setScale((s) => Math.max(0.7, Number((s / 1.2).toFixed(2)))),
    []
  );

  // Keyboard zoom shortcuts (+, -, 0) for fast 2D cartographic plate inspection
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        handleZoomIn();
      } else if (e.key === '-') {
        e.preventDefault();
        handleZoomOut();
      } else if (e.key === '0') {
        e.preventDefault();
        handleReset();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleZoomIn, handleZoomOut, handleReset]);

  const handleDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | SVGElement;
    if (target.closest('[data-node-interactive="true"]') || target.closest('button')) {
      return;
    }
    setScale((s) => (s >= 2.2 ? 1 : Math.min(2.6, Number((s * 1.35).toFixed(2)))));
  };

  // Attach native non-passive wheel listener so preventDefault reliably blocks page scroll
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.08 : 0.92;
      setScale((s) => Math.max(0.7, Math.min(2.6, Number((s * factor).toFixed(2)))));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | SVGElement;
    if (target.closest('[data-node-interactive="true"]') || target.closest('button')) {
      return;
    }
    setDragging(true);
    dragOrigin.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const relX = Math.round(((e.clientX - rect.left) / rect.width) * 1200);
      const relY = Math.round(((e.clientY - rect.top) / rect.height) * 800);
      setCoords({
        x: Math.max(0, Math.min(1200, relX)),
        y: Math.max(0, Math.min(800, relY)),
      });
    }
    if (!dragging) return;
    setOffset({
      x: dragOrigin.current.ox + (e.clientX - dragOrigin.current.x),
      y: dragOrigin.current.oy + (e.clientY - dragOrigin.current.y),
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragging) {
      setDragging(false);
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  return (
    <div className="flex flex-col flex-1 min-w-0 bg-[#F8F9FA]">
      {/* Workspace Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-b border-[#dce5e1] bg-[#FFFFFF]">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <span className="font-serif text-lg font-semibold text-[#144338] tracking-tight whitespace-nowrap">
            {plateLabel}
          </span>
          <span className="text-[#9cb2aa]" aria-hidden="true">·</span>
          <span className="text-xs text-[#526e65] whitespace-nowrap">{scaleLabel}</span>
          {secondaryToggle && (
            <div className="flex items-center gap-1 p-0.5 ml-2 bg-[#F1F5F3] rounded-md border border-[#dce5e1]">
              {secondaryToggle.options.map((opt) => {
                const isActive = opt.id === secondaryToggle.activeId;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => secondaryToggle.onChange(opt.id)}
                    className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-[#145244] text-[#F8F9FA]'
                        : 'text-[#2c4a41] hover:text-[#144338]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Layer toggles + zoom buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 mr-2">
            {layers.map((layer) => (
              <button
                key={layer.id}
                type="button"
                onClick={() => onToggleLayer(layer.id)}
                aria-pressed={layer.active}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  layer.active
                    ? 'bg-[#eef5f2] border-[#144338]/30 text-[#144338]'
                    : 'bg-[#F8F9FA] border-[#dce5e1] text-[#6d857d] hover:text-[#144338]'
                }`}
              >
                {layer.active ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                {layer.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 pl-2 border-l border-[#dce5e1]">
            <button
              type="button"
              onClick={handleZoomOut}
              aria-label="Zoom out"
              title="Zoom out"
              className="p-1.5 rounded border border-[#dce5e1] bg-[#FFFFFF] text-[#144338] hover:bg-[#F1F5F3] transition-colors cursor-pointer"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="font-mono tabular-nums text-xs text-[#2c4a41] w-12 text-center select-none">
              {Math.round(scale * 100)}%
            </span>
            <button
              type="button"
              onClick={handleZoomIn}
              aria-label="Zoom in"
              title="Zoom in"
              className="p-1.5 rounded border border-[#dce5e1] bg-[#FFFFFF] text-[#144338] hover:bg-[#F1F5F3] transition-colors cursor-pointer"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleReset}
              aria-label="Reset view"
              title="Reset view"
              className="p-1.5 rounded border border-[#dce5e1] bg-[#FFFFFF] text-[#144338] hover:bg-[#F1F5F3] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Pan/Zoom Cartographic Stage */}
      <div
        ref={containerRef}
        onDoubleClick={handleDoubleClick}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        className={`relative flex-1 overflow-hidden select-none flex items-center justify-center p-4 lg:p-6 bg-[#F8F9FA] ${
          dragging ? 'cursor-grabbing' : 'cursor-crosshair'
        }`}
        style={{ minHeight: '580px' }}
      >
        <div
          className="w-full max-w-[1200px] transition-transform duration-150 ease-out"
          style={{
            transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
            transformOrigin: 'center center',
          }}
        >
          <div className="bg-[#F8F9FA] rounded border border-[#dce5e1] shadow-[0_6px_28px_rgba(20,67,56,0.06)] overflow-hidden">
            {children}
          </div>
        </div>

        {/* Quiet Coordinate HUD (bottom-left corner) */}
        <div className="pointer-events-none absolute bottom-3 left-5 flex items-center gap-3 px-3 py-1.5 rounded bg-[#FFFFFF]/90 border border-[#dce5e1] text-[11px] font-mono tabular-nums text-[#3d5950]">
          <span>X {String(coords.x).padStart(4, '0')}</span>
          <span aria-hidden="true">/</span>
          <span>Y {String(coords.y).padStart(4, '0')}</span>
          <span aria-hidden="true">·</span>
          <span className="font-sans text-[#526e65]">Drag to pan · Scroll / Dbl-click / +/- to zoom · 0 to reset</span>
        </div>
      </div>
    </div>
  );
}
