import React, { useMemo, useState } from 'react';
import { Compass, Layers, MapPin, ShieldAlert } from 'lucide-react';
import {
  REALMSPACE_NODES,
  RealmspaceCategory,
  RealmspaceNode,
} from '../data/realmspaceData';
import { MapViewport, LayerToggle } from './MapViewport';
import { GreatWheelMap, GreatWheelLayers } from './maps/GreatWheelMap';

interface RealmspaceAtlasProps {
  svgRef: React.RefObject<SVGSVGElement | null>;
}

const CATEGORY_FILTERS: Array<{ id: 'All' | RealmspaceCategory; label: string }> = [
  { id: 'All', label: 'All Realms' },
  { id: 'Parallel Reflection', label: 'Reflections' },
  { id: 'Transitive Plane', label: 'Transitive' },
  { id: 'Inner Plane', label: 'Inner' },
  { id: 'Outer Plane', label: '16 Outer' },
  { id: 'Outer Hub', label: 'Hubs' },
];

export function RealmspaceAtlas({ svgRef }: RealmspaceAtlasProps) {
  const [selectedNodeId, setSelectedNodeId] = useState<string>('toril-realmspace');
  const [categoryFilter, setCategoryFilter] = useState<'All' | RealmspaceCategory>('All');
  const [layers, setLayers] = useState<GreatWheelLayers>({
    reflections: true,
    transitive: true,
    inner: true,
    outer: true,
    farRealm: true,
  });

  const activeNode: RealmspaceNode = useMemo(
    () =>
      REALMSPACE_NODES.find((n) => n.id === selectedNodeId) ?? REALMSPACE_NODES[0],
    [selectedNodeId]
  );

  const filteredIndex = useMemo(() => {
    if (categoryFilter === 'All') return REALMSPACE_NODES;
    return REALMSPACE_NODES.filter((n) => n.category === categoryFilter);
  }, [categoryFilter]);

  const layerList: LayerToggle[] = [
    { id: 'reflections', label: 'Reflections', active: layers.reflections },
    { id: 'transitive', label: 'Transitive', active: layers.transitive },
    { id: 'inner', label: 'Inner Planes', active: layers.inner },
    { id: 'outer', label: '16 Outer Planes', active: layers.outer },
    { id: 'farRealm', label: 'Far Realm Rim', active: layers.farRealm },
  ];

  const handleToggleLayer = (layerId: string) => {
    setLayers((prev) => ({
      ...prev,
      [layerId]: !prev[layerId as keyof GreatWheelLayers],
    }));
  };

  return (
    <main className="flex-1 flex flex-col lg:flex-row min-h-0">
      <MapViewport
        plateLabel="Isolated Mode · Realmspace & Great Wheel Cosmology"
        scaleLabel="Forgotten Realms 5e (Great Wheel / World Axis Synthesis)"
        layers={layerList}
        onToggleLayer={handleToggleLayer}
        svgRef={svgRef}
      >
        <GreatWheelMap
          svgRef={svgRef}
          selectedNodeId={activeNode.id}
          onSelectNode={setSelectedNodeId}
          layers={layers}
        />
      </MapViewport>

      {/* Isolated Forgotten Realms Inspector Panel */}
      <aside className="w-full lg:w-[380px] xl:w-[410px] shrink-0 border-t lg:border-t-0 lg:border-l border-[#dce5e1] bg-[#FFFFFF] flex flex-col overflow-y-auto">
        {/* Strict Isolation Notice */}
        <div className="px-6 py-3 bg-[#F8F9FA] border-b border-[#e7eeeb] flex items-start gap-2 text-[11px] text-[#3d5950]">
          <ShieldAlert className="w-3.5 h-3.5 text-[#8a6d1c] shrink-0 mt-0.5" />
          <span>
            Isolated <strong>Forgotten Realms 5e</strong> atlas mode — completely walled off from Aeiloria Atlas canon.
          </span>
        </div>

        {/* Selected Realm Header */}
        <div className="px-6 pt-5 pb-4 border-b border-[#e7eeeb]">
          <div className="flex items-center gap-2 text-xs text-[#526e65] mb-1.5">
            <span>{activeNode.category}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-[#8a6d1c] font-medium">
              {activeNode.alignmentOrBand}
            </span>
          </div>
          <h2 className="font-serif text-2xl font-semibold text-[#06231c] leading-tight text-balance">
            {activeNode.name}
          </h2>
          <p className="text-sm text-[#3d5950] mt-1 leading-snug">{activeNode.subtitle}</p>
        </div>

        {/* Realm Lore & Crossings */}
        <div className="px-6 py-5 space-y-5 flex-1">
          <p className="text-sm leading-relaxed text-[#2c4a41]">{activeNode.description}</p>

          <div className="border-y border-[#e7eeeb] py-4 space-y-4">
            <div>
              <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[#526e65] mb-2">
                <MapPin className="w-3.5 h-3.5 text-[#8a6d1c]" />
                <span>Known Toril Crossings &amp; Portals</span>
              </h3>
              <ul className="space-y-1.5">
                {activeNode.torilCrossings.map((crossing) => (
                  <li key={crossing} className="text-xs text-[#06231c] flex items-start gap-2">
                    <span className="text-[#d4af37] select-none" aria-hidden="true">→</span>
                    <span>{crossing}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[#526e65] mb-1.5">
                <Layers className="w-3.5 h-3.5 text-[#8a6d1c]" />
                <span>Notable Domains &amp; Landmarks</span>
              </h3>
              <p className="text-xs text-[#2c4a41] leading-relaxed">
                {activeNode.notableSites.join(' · ')}
              </p>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-[#526e65] mb-2">
              Planar Connections
            </h3>
            <p className="text-xs text-[#06231c] leading-relaxed">
              {activeNode.connectedPlanes.join(' · ')}
            </p>
          </div>
        </div>

        {/* Category Filter & Clickable Planar Index */}
        <div className="px-6 py-4 border-t border-[#e7eeeb] bg-[#F8F9FA] space-y-3">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#526e65]">
            <Compass className="w-3.5 h-3.5 text-[#8a6d1c]" />
            <span>Planar Directory ({filteredIndex.length})</span>
          </div>

          <div className="flex flex-wrap gap-1">
            {CATEGORY_FILTERS.map((cat) => {
              const active = categoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`px-2 py-1 text-[11px] font-medium rounded border transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#145244] text-[#F8F9FA] border-[#145244]'
                      : 'bg-[#FFFFFF] text-[#3d5950] border-[#dce5e1] hover:border-[#145244]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <div className="max-h-56 overflow-y-auto grid grid-cols-1 gap-1 pr-1">
            {filteredIndex.map((item) => {
              const selected = item.id === activeNode.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedNodeId(item.id)}
                  className={`flex items-center justify-between px-3 py-1.5 rounded text-left text-xs transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#145244] text-[#F8F9FA] font-medium'
                      : 'text-[#2c4a41] hover:bg-[#e8f0ec] hover:text-[#144338]'
                  }`}
                >
                  <span className="truncate">{item.name}</span>
                  <span
                    className={`font-mono text-[10px] ml-2 shrink-0 ${
                      selected ? 'text-[#d4af37]' : 'text-[#6a837b]'
                    }`}
                  >
                    {item.alignmentOrBand.split(' ')[0]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </aside>
    </main>
  );
}
