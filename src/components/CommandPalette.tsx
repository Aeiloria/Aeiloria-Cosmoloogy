import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Compass,
  Gamepad2,
  Globe,
  Map as MapIcon,
  MessageSquare,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { ATLAS_NODES, PlateId } from '../data/atlasData';
import { AEILORIA_COSMOS_PLANETS } from './aeiloriaCosmos';

export type PaletteViewId = 'game' | 'galaxy3d' | 'earth' | 'realmspace' | PlateId;

interface CommandItem {
  id: string;
  group: 'Views & Modes' | '13 Cosmic Planets (3D Galaxy)' | 'Atlas Landmarks & Plates';
  title: string;
  subtitle: string;
  badge?: string;
  accentColor?: string;
  keywords: string;
  action: () => void;
}

export interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectView: (view: PaletteViewId, nodeId?: string, forceParameciaMode?: '3d' | '2d') => void;
  onJumpPlate: (plate: PlateId, nodeId?: string) => void;
  onFocusPlanet3D: (planetId: string) => void;
  onOpenChat: () => void;
}

export function CommandPalette({
  isOpen,
  onClose,
  onSelectView,
  onJumpPlate,
  onFocusPlanet3D,
  onOpenChat,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  const items: CommandItem[] = useMemo(() => {
    const viewItems: CommandItem[] = [
      {
        id: 'view-galaxy3d',
        group: 'Views & Modes',
        title: '3D Galaxy — Point 0, 13 Planets & Andromeda M31*',
        subtitle: 'Interactive WebGL cosmos with live Keplerian orbits & 3D labels',
        badge: '3D',
        keywords: 'galaxy 3d cosmos andromeda m31 orbits planets point 0',
        action: () => onSelectView('galaxy3d'),
      },
      {
        id: 'view-paramecia-3d',
        group: 'Views & Modes',
        title: 'Paramecia Archipelago (3D Scene)',
        subtitle: 'Point 0 sentient ocean with Triquel & Whisperwoods as separate islands',
        badge: '3D',
        keywords: 'paramecia 3d island triquel whisperwoods point 0 ocean',
        action: () => onSelectView('paramecia', undefined, '3d'),
      },
      {
        id: 'view-paramecia-2d',
        group: 'Views & Modes',
        title: 'Plate I · Paramecia, Triquel & Whisperwoods (2D SVG)',
        subtitle: 'Axonometric regional sea chart with zoom, layers & SVG export',
        badge: '2D SVG',
        keywords: 'paramecia 2d svg plate sea chart triquel whisperwoods',
        action: () => onJumpPlate('paramecia'),
      },
      {
        id: 'view-kathara',
        group: 'Views & Modes',
        title: 'Kathara 12-Gate Spine & 13th Virtue',
        subtitle: 'D1–D12 Partiki harmonic axis & 13-planet vertical stabilizer',
        badge: '3D / 2D',
        keywords: 'kathara spine 12 gates 13th virtue partiki harmonic',
        action: () => onSelectView('kathara'),
      },
      {
        id: 'view-twincore',
        group: 'Views & Modes',
        title: 'Andromeda M31* Twin-Core Loom (SG-8)',
        subtitle: 'Double-nucleus meta-galactic terminal, Shear-Span & 5-ft Atrium grid',
        badge: '3D / 2D',
        keywords: 'twincore twin-core m31 andromeda sg8 loom atrium',
        action: () => onSelectView('twincore'),
      },
      {
        id: 'view-emberstates',
        group: 'Views & Modes',
        title: 'Plate IV · Emberstates Academy (AST-2026-0894)',
        subtitle: '5-ft tactical architectural plan on Triquel eastern ridge',
        badge: '5-ft Plan',
        keywords: 'emberstates academy triquel forge vault zenith repair sg8',
        action: () => onJumpPlate('emberstates', 'emb-sg8'),
      },
      {
        id: 'view-earth',
        group: 'Views & Modes',
        title: 'Earth Relay — Live Google Maps',
        subtitle: 'Pin real-world Earth sanctuaries paired with Aeiloria’s 13 planets',
        badge: 'Maps',
        keywords: 'earth relay google maps places search pins sanctuary',
        action: () => onSelectView('earth'),
      },
      {
        id: 'view-directory',
        group: 'Views & Modes',
        title: 'Portal, 13-Planet & Steward Directory',
        subtitle: 'Filterable registry of P01–P13, Star Gates, conduits & stewards',
        badge: 'Registry',
        keywords: 'directory table planets gates stewards conduits felix.null',
        action: () => onSelectView('directory'),
      },
      {
        id: 'view-game',
        group: 'Views & Modes',
        title: 'Play Paramecia Drift (3D Bio-Vessel Run)',
        subtitle: 'Full-viewport 3D harmonic run between Triquel & Whisperwoods',
        badge: 'Game',
        keywords: 'play drift game bio-vessel arcade paramecia',
        action: () => onSelectView('game'),
      },
      {
        id: 'view-realmspace',
        group: 'Views & Modes',
        title: 'Realmspace 5e · Great Wheel Cosmology (Isolated)',
        subtitle: 'Walled-off Forgotten Realms 5e reference plate',
        badge: 'Isolated',
        keywords: 'realmspace 5e forgotten realms toril great wheel dnd',
        action: () => onSelectView('realmspace'),
      },
      {
        id: 'action-chat',
        group: 'Views & Modes',
        title: 'Open Aeiloria Archivist Chat (Gemini Relay)',
        subtitle: 'Multi-turn canon, Web Search & Earth Maps grounding drawer',
        badge: 'AI',
        keywords: 'chat archivist gemini felix.null verya orion search maps',
        action: () => onOpenChat(),
      },
    ];

    const planetItems: CommandItem[] = AEILORIA_COSMOS_PLANETS.map((p) => ({
      id: `planet-${p.id}`,
      group: '13 Cosmic Planets (3D Galaxy)',
      title: `${p.id} · ${p.name}`,
      subtitle: `${p.steward.name} — ${p.virtueOrGateLabel} (${p.partikiHarmonicBand})`,
      badge: p.starGateAnchor,
      accentColor: p.accentColor,
      keywords: `${p.id} ${p.name} ${p.steward.name} ${p.starGateAnchor} ${p.virtueOrGateLabel} ${p.tier} ${p.biomeTelemetry.primaryBiome}`.toLowerCase(),
      action: () => onFocusPlanet3D(p.id),
    }));

    const nodeItems: CommandItem[] = Object.values(ATLAS_NODES).map((node) => ({
      id: `node-${node.id}`,
      group: 'Atlas Landmarks & Plates',
      title: node.name,
      subtitle: `${node.subtitle} · ${node.plate.toUpperCase()}`,
      badge: node.gateId ?? node.category,
      accentColor: node.accentColor,
      keywords: `${node.name} ${node.subtitle} ${node.plate} ${node.gateId ?? ''} ${node.category} ${node.stewardsOrInhabitants.join(' ')}`.toLowerCase(),
      action: () => onJumpPlate(node.plate, node.id),
    }));

    return [...viewItems, ...planetItems, ...nodeItems];
  }, [onSelectView, onJumpPlate, onFocusPlanet3D, onOpenChat]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 24);
    const terms = q.split(/\s+/).filter(Boolean);
    return items.filter((item) => {
      const hay = `${item.title.toLowerCase()} ${item.subtitle.toLowerCase()} ${item.keywords}`;
      return terms.every((t) => hay.includes(t));
    });
  }, [items, query]);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [isOpen]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (filtered.length === 0 ? 0 : (prev + 1) % filtered.length));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) =>
          filtered.length === 0 ? 0 : (prev - 1 + filtered.length) % filtered.length
        );
      } else if (e.key === 'Enter' && filtered[activeIndex]) {
        e.preventDefault();
        filtered[activeIndex].action();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, filtered, activeIndex, onClose]);

  useEffect(() => {
    const el = listRef.current?.querySelector(`[data-palette-idx="${activeIndex}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  if (!isOpen) return null;

  const grouped = new Map<CommandItem['group'], Array<{ item: CommandItem; flatIndex: number }>>();
  filtered.forEach((item, idx) => {
    const bucket = grouped.get(item.group) ?? [];
    bucket.push({ item, flatIndex: idx });
    grouped.set(item.group, bucket);
  });

  const renderGroupIcon = (group: CommandItem['group'], id: string) => {
    if (id === 'view-game') return <Gamepad2 className="w-3.5 h-3.5 text-[#7c6318] shrink-0" />;
    if (id === 'action-chat') return <MessageSquare className="w-3.5 h-3.5 text-[#7c6318] shrink-0" />;
    if (group === '13 Cosmic Planets (3D Galaxy)') {
      return <Globe className="w-3.5 h-3.5 text-[#7c6318] shrink-0" />;
    }
    if (group === 'Atlas Landmarks & Plates') {
      return <MapIcon className="w-3.5 h-3.5 text-[#7c6318] shrink-0" />;
    }
    return <Sparkles className="w-3.5 h-3.5 text-[#7c6318] shrink-0" />;
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Aeiloria Atlas Quick-Jump Command Palette"
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#174857]/45 px-4 pt-[10vh]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-md border border-[#d4af37] bg-[#FFFFFF] text-[#144338] shadow-[0_24px_64px_rgba(20,67,56,0.28)] overflow-hidden flex flex-col max-h-[72vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Header */}
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[#dce5e1] bg-[#F8F9FA]">
          <Search className="w-4 h-4 text-[#7c6318] shrink-0" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to P01–P13, Emberstates, Whisperwoods, Star Gates, or views..."
            aria-label="Search Aeiloria Atlas destinations"
            className="flex-1 bg-transparent text-sm text-[#144338] placeholder:text-[#7a9289] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="p-1 text-[#526e65] hover:text-[#144338] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Filtered Results */}
        <div ref={listRef} className="flex-1 overflow-y-auto py-2 px-2 space-y-3">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#526e65]">
              No matching planets, Star Gates, or atlas plates found for “{query}”.
            </div>
          ) : (
            Array.from(grouped.entries()).map(([groupName, entries]) => (
              <div key={groupName}>
                <div className="px-2.5 py-1 text-[10px] font-mono font-semibold uppercase tracking-wider text-[#7c6318]">
                  {groupName}
                </div>
                <div className="space-y-0.5">
                  {entries.map(({ item, flatIndex }) => {
                    const isActive = flatIndex === activeIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        data-palette-idx={flatIndex}
                        onMouseEnter={() => setActiveIndex(flatIndex)}
                        onClick={() => {
                          item.action();
                          onClose();
                        }}
                        className={`w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded text-left transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-[#145244] text-[#F8F9FA]'
                            : 'text-[#144338] hover:bg-[#edf5f2]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {item.accentColor ? (
                            <span
                              aria-hidden="true"
                              className="w-2.5 h-2.5 rounded-full shrink-0 border border-[#FFFFFF]/60"
                              style={{ backgroundColor: item.accentColor }}
                            />
                          ) : (
                            renderGroupIcon(item.group, item.id)
                          )}
                          <div className="min-w-0">
                            <div className="text-xs font-semibold truncate">{item.title}</div>
                            <div
                              className={`text-[11px] truncate ${
                                isActive ? 'text-[#cfe3dc]' : 'text-[#526e65]'
                              }`}
                            >
                              {item.subtitle}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {item.badge && (
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-medium whitespace-nowrap ${
                                isActive
                                  ? 'bg-[#FFFFFF]/15 text-[#f3d168]'
                                  : 'bg-[#edf3f0] text-[#48665c]'
                              }`}
                            >
                              {item.badge}
                            </span>
                          )}
                          <ArrowRight
                            className={`w-3.5 h-3.5 ${
                              isActive ? 'text-[#d4af37]' : 'text-[#9cb2aa]'
                            }`}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer Hints */}
        <div className="px-4 py-2 border-t border-[#dce5e1] bg-[#F8F9FA] flex items-center justify-between text-[10px] font-mono text-[#526e65]">
          <span className="inline-flex items-center gap-1.5">
            <Compass className="w-3 h-3 text-[#7c6318]" />
            <span>Aeiloria Atlas Quick-Jump</span>
          </span>
          <span>↑↓ Navigate · Enter Open · Esc Close</span>
        </div>
      </div>
    </div>
  );
}

export default CommandPalette;
