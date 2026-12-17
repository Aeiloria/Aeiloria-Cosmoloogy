import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Compass, Download, Search } from 'lucide-react';
import { ATLAS_NODES, PlateId } from './data/atlasData';
import { MapViewport, LayerToggle } from './components/MapViewport';
import { InspectorPanel } from './components/InspectorPanel';
import { ParameciaMap } from './components/maps/ParameciaMap';
import { KatharaSpineMap } from './components/maps/KatharaSpineMap';
import { TwinCoreLoomMap } from './components/maps/TwinCoreLoomMap';
import { EmberstatesMap } from './components/maps/EmberstatesMap';
import { CommandPalette } from './components/CommandPalette';
import { ErrorBoundary } from './components/ErrorBoundary';

// Code-split heavy 3D WebGL, Google Maps, Game, Directory, Realmspace & Chat bundles
const Galaxy3DViewport = lazy(() =>
  import('./components/Galaxy3DViewport').then((m) => ({ default: m.Galaxy3DViewport }))
);
const Paramecia3DViewport = lazy(() =>
  import('./components/Paramecia3DViewport').then((m) => ({ default: m.Paramecia3DViewport }))
);
const Kathara3DViewport = lazy(() =>
  import('./components/Kathara3DViewport').then((m) => ({ default: m.Kathara3DViewport }))
);
const TwinCore3DViewport = lazy(() =>
  import('./components/TwinCore3DViewport').then((m) => ({ default: m.TwinCore3DViewport }))
);
const ParameciaDriftGame = lazy(() =>
  import('./components/ParameciaDriftGame').then((m) => ({ default: m.ParameciaDriftGame }))
);
const EarthRelayMap = lazy(() =>
  import('./components/EarthRelayMap').then((m) => ({ default: m.EarthRelayMap }))
);
const RealmspaceAtlas = lazy(() =>
  import('./components/RealmspaceAtlas').then((m) => ({ default: m.RealmspaceAtlas }))
);
const PortalDirectory = lazy(() =>
  import('./components/PortalDirectory').then((m) => ({ default: m.PortalDirectory }))
);
const AtlasChatDrawer = lazy(() =>
  import('./components/AtlasChatDrawer').then((m) => ({ default: m.AtlasChatDrawer }))
);

type ViewId = 'game' | 'galaxy3d' | 'earth' | 'realmspace' | PlateId;

const VALID_VIEWS: ReadonlySet<ViewId> = new Set<ViewId>([
  'galaxy3d',
  'paramecia',
  'kathara',
  'twincore',
  'emberstates',
  'earth',
  'directory',
  'game',
  'realmspace',
]);

function readInitialViewFromHash(): ViewId {
  if (typeof window === 'undefined') return 'paramecia';
  const raw = window.location.hash.replace(/^#/, '').trim().toLowerCase() as ViewId;
  return VALID_VIEWS.has(raw) ? raw : 'paramecia';
}

function ViewportFallback({ label }: { label: string }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center min-h-[calc(100vh-61px)] bg-[#F8F9FA] text-[#144338] gap-3 p-6">
      <div className="inline-flex items-center justify-center w-11 h-11 rounded-full border border-[#d4af37] bg-[#FFFFFF] shadow-sm">
        <Compass className="w-5 h-5 text-[#7c6318] animate-spin" />
      </div>
      <div className="text-center space-y-0.5">
        <p className="font-serif text-lg font-semibold text-[#144338]">{label}</p>
        <p className="text-[11px] font-mono text-[#526e65]">
          Aligning Aeiloria harmonic viewport…
        </p>
      </div>
    </div>
  );
}

const DEFAULT_NODE_BY_PLATE: Record<Exclude<PlateId, 'directory'>, string> = {
  paramecia: 'whisperwoods-island',
  kathara: 'virtue-13',
  twincore: 'tc-atrium',
  emberstates: 'emb-sg8',
};

const PLATE_META: Record<
  Exclude<PlateId, 'directory'>,
  { label: string; scale: string; filename: string }
> = {
  paramecia: {
    label: 'Plate I · Paramecia, Triquel & Whisperwoods',
    scale: 'Axonometric Regional Sea Chart · Separate Islands',
    filename: 'aeiloria-paramecia-triquel-whisperwoods.svg',
  },
  kathara: {
    label: 'Plate II · Omniversal & 12-Gate Kathara Spine',
    scale: 'D1–D12 + 13th Virtue · Aeiloria ↔ Andromeda M31',
    filename: 'aeiloria-kathara-omniversal-spine.svg',
  },
  twincore: {
    label: 'Plate III · Andromeda M31* Twin-Core Loom',
    scale: 'SG-8 Meta-Galactic Core Terminal (P1 ↔ M31*)',
    filename: 'andromeda-m31-twin-core-loom.svg',
  },
  emberstates: {
    label: 'Plate IV · Emberstates Academy (AST-2026-0894)',
    scale: '5-ft Tactical Plan · 80 ft × 55 ft · Triquel Eastern Ridge',
    filename: 'triquel-emberstates-academy-plan.svg',
  },
};

export default function App() {
  const [activeView, setActiveView] = useState<ViewId>(readInitialViewFromHash);
  const [selectedNodeId, setSelectedNodeId] = useState<string>('whisperwoods-island');
  const [focusedPlanetId, setFocusedPlanetId] = useState<string | null>(null);
  const [parameciaMode, setParameciaMode] = useState<'3d' | '2d'>('3d');
  const [katharaMode, setKatharaMode] = useState<'3d' | '2d'>('3d');
  const [twinCoreMode, setTwinCoreMode] = useState<'3d' | 'macro' | 'tactical'>('3d');
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  // Sync activeView with URL hash for deep-linking & browser Back/Forward support
  useEffect(() => {
    const targetHash = `#${activeView}`;
    if (window.location.hash !== targetHash) {
      window.history.pushState(null, '', targetHash);
    }
  }, [activeView]);

  useEffect(() => {
    const onHashChange = () => {
      const next = readInitialViewFromHash();
      setActiveView(next);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Global Cmd+K / Ctrl+K shortcut for Quick-Jump Command Palette
  useEffect(() => {
    if (activeView === 'game') {
      setPaletteOpen(false);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeView]);

  useEffect(() => {
    const handleQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
  }, []);
  const [layers, setLayers] = useState({
    currents: true,
    telemetry: true,
    gates: true,
    grid: true,
    keys: true,
  });

  const activeSvgRef = useRef<SVGSVGElement | null>(null);
  const exportNoticeTimerRef = useRef<number | null>(null);
  const galaxyCaptureRef = useRef<(() => string | null) | null>(null);
  const parameciaCaptureRef = useRef<(() => string | null) | null>(null);
  const katharaCaptureRef = useRef<(() => string | null) | null>(null);
  const twinCoreCaptureRef = useRef<(() => string | null) | null>(null);

  const showExportNotice = useCallback((notice: string, durationMs = 2600) => {
    if (exportNoticeTimerRef.current !== null) {
      window.clearTimeout(exportNoticeTimerRef.current);
    }
    setExportNotice(notice);
    exportNoticeTimerRef.current = window.setTimeout(() => {
      setExportNotice(null);
      exportNoticeTimerRef.current = null;
    }, durationMs);
  }, []);

  useEffect(() => {
    return () => {
      if (exportNoticeTimerRef.current !== null) {
        window.clearTimeout(exportNoticeTimerRef.current);
      }
    };
  }, []);

  const handleRegisterGalaxyCapture = useCallback((fn: (() => string | null) | null) => {
    galaxyCaptureRef.current = fn;
  }, []);

  const handleRegisterParameciaCapture = useCallback((fn: (() => string | null) | null) => {
    parameciaCaptureRef.current = fn;
  }, []);

  const handleRegisterKatharaCapture = useCallback((fn: (() => string | null) | null) => {
    katharaCaptureRef.current = fn;
  }, []);

  const handleRegisterTwinCoreCapture = useCallback((fn: (() => string | null) | null) => {
    twinCoreCaptureRef.current = fn;
  }, []);

  const handleSelectView = (view: ViewId, nodeId?: string, forceParameciaMode?: '3d' | '2d') => {
    setActiveView(view);
    if (view === 'paramecia' && forceParameciaMode) {
      setParameciaMode(forceParameciaMode);
    }
    if (
      view !== 'directory' &&
      view !== 'galaxy3d' &&
      view !== 'game' &&
      view !== 'earth' &&
      view !== 'realmspace'
    ) {
      setSelectedNodeId(nodeId ?? DEFAULT_NODE_BY_PLATE[view]);
    }
  };

  // Explicit jump to a 2D cartographic plate (e.g., "Map Plate" / "Linked Plate")
  const handleJumpPlate = (plate: PlateId, nodeId?: string) => {
    if (plate === 'paramecia') {
      setParameciaMode('2d');
    } else if (plate === 'kathara') {
      setKatharaMode('2d');
    } else if (plate === 'twincore') {
      setTwinCoreMode('macro');
    }
    handleSelectView(plate, nodeId);
  };

  const handleToggleLayer = (layerId: string) => {
    setLayers((prev) => ({
      ...prev,
      [layerId]: !prev[layerId as keyof typeof prev],
    }));
  };

  const isActive3DScene =
    activeView === 'galaxy3d' ||
    (activeView === 'paramecia' && parameciaMode === '3d') ||
    (activeView === 'kathara' && katharaMode === '3d') ||
    (activeView === 'twincore' && twinCoreMode === '3d');

  const handleExport = () => {
    if (isActive3DScene) {
      let dataUrl: string | null | undefined;
      let filename: string;
      if (activeView === 'galaxy3d') {
        dataUrl = galaxyCaptureRef.current?.();
        filename = 'aeiloria-andromeda-3d-galaxy.png';
      } else if (activeView === 'paramecia') {
        dataUrl = parameciaCaptureRef.current?.();
        filename = 'aeiloria-paramecia-3d-archipelago.png';
      } else if (activeView === 'kathara') {
        dataUrl = katharaCaptureRef.current?.();
        filename = 'aeiloria-kathara-13-planets-3d.png';
      } else {
        dataUrl = twinCoreCaptureRef.current?.();
        filename = 'andromeda-m31-twin-core-3d.png';
      }
      if (!dataUrl) return;
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showExportNotice(`Saved ${filename}`, 2600);
      return;
    }

    if (activeView === 'directory' || activeView === 'game' || activeView === 'earth') {
      setParameciaMode('2d');
      setActiveView('paramecia');
      setSelectedNodeId(DEFAULT_NODE_BY_PLATE.paramecia);
      showExportNotice('Switched to Paramecia 2D Plate — click Export SVG to save.', 3200);
      return;
    }

    const svgEl = activeSvgRef.current;
    if (!svgEl) return;

    const serializer = new XMLSerializer();
    let source = serializer.serializeToString(svgEl);
    if (!source.includes('xmlns="http://www.w3.org/2000/svg"')) {
      source = source.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    }
    const xmlHeader = '<?xml version="1.0" encoding="UTF-8"?>\n';
    const blob = new Blob([xmlHeader + source], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);

    const filename =
      activeView === 'realmspace'
        ? 'realmspace-great-wheel-cosmology.svg'
        : PLATE_META[activeView].filename;

    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showExportNotice(`Saved ${filename}`, 2600);
  };

  const plateNodes = useMemo(() => {
    if (
      activeView === 'directory' ||
      activeView === 'galaxy3d' ||
      activeView === 'game' ||
      activeView === 'earth' ||
      activeView === 'realmspace'
    ) {
      return [];
    }
    return Object.values(ATLAS_NODES).filter((n) => n.plate === activeView);
  }, [activeView]);

  const activeNode = useMemo(() => {
    if (
      activeView === 'directory' ||
      activeView === 'galaxy3d' ||
      activeView === 'game' ||
      activeView === 'earth' ||
      activeView === 'realmspace'
    ) {
      return ATLAS_NODES['whisperwoods-island'];
    }
    const found = ATLAS_NODES[selectedNodeId];
    if (found && found.plate === activeView) return found;
    return ATLAS_NODES[DEFAULT_NODE_BY_PLATE[activeView]];
  }, [activeView, selectedNodeId]);

  const layerList: LayerToggle[] = [
    { id: 'currents', label: 'Currents', active: layers.currents },
    { id: 'telemetry', label: 'felix.null Telemetry', active: layers.telemetry },
    { id: 'gates', label: 'Star Gates', active: layers.gates },
    { id: 'grid', label: 'Grid', active: layers.grid },
    { id: 'keys', label: 'Keys', active: layers.keys },
  ];

  const navItems: { id: ViewId; label: string; isolated?: boolean }[] = [
    { id: 'galaxy3d', label: '3D Galaxy' },
    { id: 'paramecia', label: 'Paramecia' },
    { id: 'kathara', label: 'Kathara' },
    { id: 'twincore', label: 'Twin-Core' },
    { id: 'earth', label: 'Earth Relay' },
    { id: 'directory', label: 'Directory' },
    { id: 'game', label: 'Play Drift' },
    { id: 'realmspace', label: 'Realmspace 5e', isolated: true },
  ];

  // Full-Viewport Game Shell (Zero Website Navbar or Footer)
  if (activeView === 'game') {
    return (
      <ErrorBoundary resetKey="game" onResetHome={() => handleSelectView('galaxy3d')}>
        <Suspense fallback={<ViewportFallback label="Loading Paramecia Drift 3D" />}>
          <ParameciaDriftGame onOpenAtlas={() => handleSelectView('galaxy3d')} />
        </Suspense>
      </ErrorBoundary>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FA] text-[#144338]">
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {/* Strict 3-Zone Top Bar Contract — Consistently Bright Archival Warm White (Zero Black) */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-8 px-6 py-3.5 border-b bg-[#FFFFFF] border-[#dce5e1] text-[#144338] transition-colors">
        {/* Zone 1: Single-element display wordmark */}
        <a
          href="#atlas"
          onClick={(e) => {
            e.preventDefault();
            handleSelectView('galaxy3d');
          }}
          className="font-serif text-2xl font-bold tracking-tight whitespace-nowrap shrink-0 text-[#144338]"
        >
          Aeiloria Atlas
        </a>

        {/* Zone 2: Concise single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
          {navItems.map((item) => {
            const isActive =
              activeView === item.id ||
              (item.id === 'twincore' && activeView === 'emberstates');
            return (
              <React.Fragment key={item.id}>
                {item.isolated && (
                  <span
                    aria-hidden="true"
                    className="h-4 w-px bg-[#d0ddd7]"
                  />
                )}
                <button
                  type="button"
                  onClick={() => handleSelectView(item.id)}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'border-[#d4af37] text-[#144338] font-semibold'
                      : 'border-transparent text-[#3d5950] hover:text-[#144338] hover:border-[#c2d1cb]'
                  }`}
                >
                  {item.label}
                </button>
              </React.Fragment>
            );
          })}
        </nav>

        {/* Zone 3: Quick-Jump Palette + Export primary action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            title="Quick-Jump Command Palette (⌘K / Ctrl+K)"
            aria-label="Open Quick-Jump Command Palette"
            className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium rounded border border-[#dce5e1] bg-[#F8F9FA] text-[#3d5950] hover:border-[#145244] hover:text-[#144338] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Search className="w-3.5 h-3.5 text-[#7c6318]" />
            <span className="hidden xl:inline">Jump</span>
            <kbd className="hidden sm:inline font-mono text-[10px] px-1 py-0.5 rounded bg-[#FFFFFF] border border-[#dce5e1] text-[#526e65]">
              ⌘K
            </kbd>
          </button>

          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer bg-[#145244] text-[#F8F9FA] hover:bg-[#1a6655]"
          >
            <Download className="w-3.5 h-3.5 text-[#d4af37]" />
            <span>{isActive3DScene ? 'Export PNG' : 'Export SVG'}</span>
          </button>
        </div>
      </header>

      {/* Mobile Navigation Bar (visible only below md) */}
      <div className="flex md:hidden items-center gap-2 overflow-x-auto px-4 py-2 border-b bg-[#FFFFFF] border-[#dce5e1]">
        {navItems.map((item) => {
          const isActive =
            activeView === item.id ||
            (item.id === 'twincore' && activeView === 'emberstates');
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectView(item.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-[#145244] text-[#F8F9FA]'
                  : 'text-[#3d5950] bg-[#F1F5F3]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Subtle Export Confirmation Toast */}
      {exportNotice && (
        <div
          role="status"
          className="fixed bottom-16 right-5 z-40 px-4 py-2.5 rounded bg-[#145244] text-[#F8F9FA] text-xs font-medium shadow-md border border-[#d4af37]/60"
        >
          {exportNotice}
        </div>
      )}

      {/* Main Workspace */}
      <ErrorBoundary
        resetKey={`${activeView}-${parameciaMode}-${katharaMode}-${twinCoreMode}`}
        onResetHome={() => handleSelectView('galaxy3d')}
      >
      {activeView === 'galaxy3d' ? (
        <Suspense fallback={<ViewportFallback label="Loading 3D Andromeda & Aeiloria Cosmos" />}>
          <Galaxy3DViewport
            initialPlanetId={focusedPlanetId}
            onClearInitialPlanet={() => setFocusedPlanetId(null)}
            onJumpPlate={handleJumpPlate}
            onDiveParamecia3D={(nodeId) => handleSelectView('paramecia', nodeId, '3d')}
            onRegisterCapture={handleRegisterGalaxyCapture}
          />
        </Suspense>
      ) : activeView === 'paramecia' && parameciaMode === '3d' ? (
        <Suspense fallback={<ViewportFallback label="Loading Paramecia 3D Archipelago" />}>
          <Paramecia3DViewport
            selectedNodeId={selectedNodeId}
            onSelectNode={setSelectedNodeId}
            onSwitchTo2D={() => setParameciaMode('2d')}
            onAscendGalaxy={() => handleSelectView('galaxy3d')}
            onJumpPlate={handleJumpPlate}
            onRegisterCapture={handleRegisterParameciaCapture}
          />
        </Suspense>
      ) : activeView === 'kathara' && katharaMode === '3d' ? (
        <Suspense fallback={<ViewportFallback label="Loading 3D 12-Gate Kathara Spine" />}>
          <Kathara3DViewport
            selectedNodeId={selectedNodeId}
            onSwitchTo2D={() => setKatharaMode('2d')}
            onFocusPlanetGalaxy={(planetId) => {
              setFocusedPlanetId(planetId);
              setActiveView('galaxy3d');
            }}
            onJumpPlate={handleJumpPlate}
            onRegisterCapture={handleRegisterKatharaCapture}
          />
        </Suspense>
      ) : activeView === 'twincore' && twinCoreMode === '3d' ? (
        <Suspense fallback={<ViewportFallback label="Loading Andromeda M31* Twin-Core Loom" />}>
          <TwinCore3DViewport
            selectedNodeId={selectedNodeId}
            onSelectNode={setSelectedNodeId}
            onSwitchMode={(mode) => setTwinCoreMode(mode)}
            onJumpPlate={handleJumpPlate}
            onAscendGalaxy={() => handleSelectView('galaxy3d')}
            onRegisterCapture={handleRegisterTwinCoreCapture}
          />
        </Suspense>
      ) : activeView === 'directory' ? (
        <Suspense fallback={<ViewportFallback label="Loading 13-Planet & Steward Directory" />}>
          <PortalDirectory
            onJumpPlate={handleJumpPlate}
            onFocusPlanet3D={(planetId) => {
              setFocusedPlanetId(planetId);
              setActiveView('galaxy3d');
            }}
          />
        </Suspense>
      ) : activeView === 'earth' ? (
        <Suspense fallback={<ViewportFallback label="Loading Earth Relay Map" />}>
          <EarthRelayMap
            onFocusPlanet3D={(planetId) => {
              setFocusedPlanetId(planetId);
              setActiveView('galaxy3d');
            }}
            onJumpPlate={handleJumpPlate}
          />
        </Suspense>
      ) : activeView === 'realmspace' ? (
        <Suspense fallback={<ViewportFallback label="Loading Realmspace 5e Reference Atlas" />}>
          <RealmspaceAtlas svgRef={activeSvgRef} />
        </Suspense>
      ) : (
        <main className="flex-1 flex flex-col lg:flex-row min-h-0">
          <MapViewport
            plateLabel={PLATE_META[activeView].label}
            scaleLabel={PLATE_META[activeView].scale}
            layers={layerList}
            onToggleLayer={handleToggleLayer}
            svgRef={activeSvgRef}
            secondaryToggle={
              activeView === 'paramecia'
                ? {
                    options: [
                      { id: '3d', label: '3D Scene' },
                      { id: '2d', label: '2D SVG Plate' },
                    ],
                    activeId: parameciaMode,
                    onChange: (id) => setParameciaMode(id as '3d' | '2d'),
                  }
                : activeView === 'kathara'
                ? {
                    options: [
                      { id: '3d', label: '3D Scene' },
                      { id: '2d', label: '2D SVG Plate' },
                    ],
                    activeId: katharaMode,
                    onChange: (id) => setKatharaMode(id as '3d' | '2d'),
                  }
                : activeView === 'twincore'
                ? {
                    options: [
                      { id: '3d', label: '3D Scene' },
                      { id: 'macro', label: '2D Macro' },
                      { id: 'tactical', label: '5-ft Grid' },
                    ],
                    activeId: twinCoreMode,
                    onChange: (id) => setTwinCoreMode(id as '3d' | 'macro' | 'tactical'),
                  }
                : activeView === 'emberstates'
                ? {
                    options: [
                      { id: 'emberstates', label: 'Emberstates Plan' },
                      { id: 'twincore', label: 'M31* Twin-Core' },
                    ],
                    activeId: 'emberstates',
                    onChange: (id) => handleSelectView(id as ViewId),
                  }
                : undefined
            }
          >
            {activeView === 'paramecia' && (
              <ParameciaMap
                svgRef={activeSvgRef}
                selectedNodeId={activeNode.id}
                onSelectNode={setSelectedNodeId}
                layers={layers}
              />
            )}
            {activeView === 'kathara' && (
              <KatharaSpineMap
                svgRef={activeSvgRef}
                selectedNodeId={activeNode.id}
                onSelectNode={setSelectedNodeId}
                layers={layers}
              />
            )}
            {activeView === 'twincore' && (
              <TwinCoreLoomMap
                svgRef={activeSvgRef}
                selectedNodeId={activeNode.id}
                onSelectNode={setSelectedNodeId}
                mode={twinCoreMode === 'tactical' ? 'tactical' : 'macro'}
                layers={layers}
              />
            )}
            {activeView === 'emberstates' && (
              <EmberstatesMap
                svgRef={activeSvgRef}
                selectedNodeId={activeNode.id}
                onSelectNode={setSelectedNodeId}
                layers={layers}
              />
            )}
          </MapViewport>

          <InspectorPanel
            node={activeNode}
            plateNodes={plateNodes}
            onSelectNode={setSelectedNodeId}
            onJumpPlate={handleJumpPlate}
          />
        </main>
      )}
      </ErrorBoundary>

      <Suspense fallback={null}>
        <AtlasChatDrawer
          isOpen={chatOpen}
          onToggle={() => setChatOpen((prev) => !prev)}
          disableEscape={paletteOpen}
          activeContextLabel={
            navItems.find((item) => item.id === activeView)?.label ??
            (activeView === 'emberstates' ? 'Emberstates Plan' : undefined)
          }
        />
      </Suspense>

      <CommandPalette
        isOpen={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onSelectView={handleSelectView}
        onJumpPlate={handleJumpPlate}
        onFocusPlanet3D={(planetId) => {
          setFocusedPlanetId(planetId);
          setActiveView('galaxy3d');
        }}
        onOpenChat={() => setChatOpen(true)}
      />
    </div>
  );
}
