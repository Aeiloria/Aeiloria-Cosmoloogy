import React, { useEffect, useState } from 'react';
import { ArrowRight, Compass, KeyRound, ShieldCheck, Layers } from 'lucide-react';
import { AtlasNode, PlateId } from '../data/atlasData';
import { getCosmosPlanetByGateOrNode } from '../data/aeiloriaCosmos';
import { AIDashboard } from './AIDashboard';
import { PlanetInspectorCard } from './PlanetInspectorCard';

interface InspectorPanelProps {
  node: AtlasNode;
  plateNodes: AtlasNode[];
  onSelectNode: (nodeId: string) => void;
  onJumpPlate: (plate: PlateId, nodeId?: string) => void;
}

export function InspectorPanel({
  node,
  plateNodes,
  onSelectNode,
  onJumpPlate,
}: InspectorPanelProps) {
  const [selectedPlanetId, setSelectedPlanetId] = useState<string>(
    () => getCosmosPlanetByGateOrNode(node.id, node.gateId).id
  );

  useEffect(() => {
    setSelectedPlanetId(getCosmosPlanetByGateOrNode(node.id, node.gateId).id);
  }, [node.id, node.gateId]);

  return (
    <aside className="w-full lg:w-[370px] xl:w-[400px] shrink-0 border-t lg:border-t-0 lg:border-l border-[#dce5e1] bg-[#FFFFFF] flex flex-col overflow-y-auto">
      {/* Archival Header */}
      <div className="px-6 pt-6 pb-5 border-b border-[#e7eeeb]">
        <div className="flex items-center gap-2 text-xs text-[#526e65] mb-1.5">
          <span>{node.category}</span>
          {node.gateId && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-[#8a6d1c] font-medium">{node.gateId}</span>
            </>
          )}
          {node.systemCode && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-[#2c4a41]">{node.systemCode}</span>
            </>
          )}
        </div>

        <h2 className="font-serif text-2xl font-semibold text-[#06231c] leading-tight text-balance">
          {node.name}
        </h2>
        <p className="text-sm text-[#3d5950] mt-1 leading-snug">{node.subtitle}</p>
      </div>

      {/* Field Dossier Body */}
      <div className="px-6 py-5 space-y-6 flex-1">
        <p className="text-sm leading-relaxed text-[#2c4a41]">{node.description}</p>

        {/* Accession / Harmonic Definition List */}
        <dl className="divide-y divide-[#ebf1ee] border-y border-[#e7eeeb]">
          <div className="py-3">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-[#526e65] mb-1">
              <Layers className="w-3.5 h-3.5 text-[#8a6d1c]" />
              Harmonic Band
            </dt>
            <dd className="text-sm font-mono tabular-nums text-[#06231c]">{node.harmonicBand}</dd>
          </div>

          <div className="py-3">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-[#526e65] mb-1">
              <KeyRound className="w-3.5 h-3.5 text-[#8a6d1c]" />
              Portal Key
            </dt>
            <dd className="text-sm text-[#06231c] leading-relaxed">{node.portalKey}</dd>
          </div>

          <div className="py-3">
            <dt className="flex items-center gap-1.5 text-xs font-medium text-[#526e65] mb-1">
              <ShieldCheck className="w-3.5 h-3.5 text-[#8a6d1c]" />
              Covenant &amp; Consent Protocol (felix.null)
            </dt>
            <dd className="text-sm text-[#2c4a41] leading-relaxed">{node.covenantProtocol}</dd>
            <dd className="text-xs font-mono text-[#3d5950] mt-1.5">
              Everything Is Sentient · ConsentSignal &amp; ReEntryCheck · Zero new creation until molecular freedom is defined · SG-11 Net-Zero (Earth ↔ M31* ↔ Aeiloria)
            </dd>
          </div>
        </dl>

        {/* Live Emotional Intelligence Resonance & felix.null Validator */}
        <AIDashboard atlasNode={node} theme="light" />

        {/* Dedicated 13-Planet Cosmos Inspector Card (Synced to Selected Gate / Node) */}
        <PlanetInspectorCard
          selectedPlanetId={selectedPlanetId}
          onSelectPlanet={setSelectedPlanetId}
          theme="light"
          showAIDashboard={false}
          onOpenPlate={onJumpPlate}
        />

        {/* Connected Realms */}
        <div>
          <h3 className="text-xs font-semibold text-[#526e65] tracking-wide mb-2.5">
            Connected Realms &amp; Conduits
          </h3>
          <ul className="space-y-1.5">
            {node.connectedRealms.map((realm) => (
              <li key={realm} className="text-sm text-[#06231c] flex items-start gap-2">
                <span className="text-[#d4af37] mt-0.5 select-none" aria-hidden="true">→</span>
                <span>{realm}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Stewards & Non-Human Inhabitants */}
        <div>
          <h3 className="text-xs font-semibold text-[#526e65] tracking-wide mb-2">
            Stewards &amp; Non-Human Ecology
          </h3>
          <p className="text-sm text-[#2c4a41] leading-relaxed">
            {node.stewardsOrInhabitants.join(' · ')}
          </p>
        </div>

        {/* Cross-Plate Transit Action */}
        {node.jumpToPlate && (
          <div className="pt-1">
            <button
              type="button"
              onClick={() => onJumpPlate(node.jumpToPlate!.plate, node.jumpToPlate!.nodeId)}
              className="w-full inline-flex items-center justify-between px-4 py-2.5 rounded bg-[#145244] text-[#F8F9FA] text-sm font-medium hover:bg-[#1a6655] transition-colors cursor-pointer"
            >
              <span>{node.jumpToPlate.label}</span>
              <ArrowRight className="w-4 h-4 text-[#d4af37]" />
            </button>
          </div>
        )}
      </div>

      {/* Plate Index Footer for Quick Switching */}
      <div className="px-6 py-4 border-t border-[#e7eeeb] bg-[#F8F9FA]">
        <div className="flex items-center gap-1.5 text-xs font-medium text-[#526e65] mb-2.5">
          <Compass className="w-3.5 h-3.5 text-[#8a6d1c]" />
          <span>Index on Current Plate</span>
        </div>
        <div className="grid grid-cols-1 gap-1">
          {plateNodes.map((item) => {
            const selected = item.id === node.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectNode(item.id)}
                className={`flex items-center justify-between px-3 py-1.5 rounded text-left text-xs transition-colors cursor-pointer ${
                  selected
                    ? 'bg-[#145244] text-[#F8F9FA] font-medium'
                    : 'text-[#2c4a41] hover:bg-[#e8f0ec] hover:text-[#144338]'
                }`}
              >
                <span className="truncate">{item.name}</span>
                {item.gateId && (
                  <span
                    className={`font-mono tabular-nums ml-2 shrink-0 ${
                      selected ? 'text-[#d4af37]' : 'text-[#6a837b]'
                    }`}
                  >
                    {item.gateId}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
