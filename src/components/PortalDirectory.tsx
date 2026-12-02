import React, { useMemo, useRef, useState } from 'react';
import { Search, ArrowRight, Globe, Download } from 'lucide-react';
import {
  AEILORIA_PLANETS,
  FELIX_NULL_CANON,
  FELIX_NULL_CONDUITS,
  STAR_GATES,
  TRAVEL_CORRIDORS,
  INHABITANT_PROFILES,
  PlateId,
} from '../data/atlasData';
import {
  AEILORIA_COSMOS_PLANETS,
  POINT_ZERO_ORIGIN,
  getCosmosPlanetByGateOrNode,
  getCosmosPlanetById,
} from './aeiloriaCosmos';
import { PlanetInspectorCard } from './PlanetInspectorCard';

type DirectoryTab = 'planets' | 'gates' | 'corridors' | 'stewards' | 'conduits';
type PlanetTierFilter = 'all' | 'Tier 1' | 'Tier 2' | 'Tier 3' | 'Tier 4' | '13th Virtue';

interface PortalDirectoryProps {
  onJumpPlate: (plate: PlateId, nodeId?: string) => void;
  onFocusPlanet3D: (planetId: string) => void;
}

function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function csvCell(value: string): string {
  const safe = value.replace(/\r?\n/g, ' ');
  return /[",]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function PortalDirectory({ onJumpPlate, onFocusPlanet3D }: PortalDirectoryProps) {
  const [activeTab, setActiveTab] = useState<DirectoryTab>('planets');
  const [tierFilter, setTierFilter] = useState<PlanetTierFilter>('all');
  const [selectedPlanetId, setSelectedPlanetId] = useState<string>('P01');
  const [query, setQuery] = useState('');
  const detailsRef = useRef<HTMLElement | null>(null);

  const selectedPlanet = useMemo(
    () => getCosmosPlanetById(selectedPlanetId) ?? AEILORIA_COSMOS_PLANETS[0],
    [selectedPlanetId]
  );

  const handleInspectPlanet = (planetId: string, scrollIntoView = false) => {
    setSelectedPlanetId(planetId);
    if (scrollIntoView && detailsRef.current && window.innerWidth < 1280) {
      detailsRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const q = query.trim().toLowerCase();

  const filteredPlanets = useMemo(
    () =>
      AEILORIA_PLANETS.filter((p) => {
        if (tierFilter !== 'all' && !p.tier.startsWith(tierFilter)) return false;
        if (!q) return true;
        return (
          p.id.toLowerCase().includes(q) ||
          p.name.toLowerCase().includes(q) ||
          p.band.toLowerCase().includes(q) ||
          p.gate.toLowerCase().includes(q) ||
          p.worldStatus.toLowerCase().includes(q) ||
          p.steward.toLowerCase().includes(q) ||
          p.aeiloriaLink.toLowerCase().includes(q) ||
          p.andromedaLink.toLowerCase().includes(q)
        );
      }),
    [q, tierFilter]
  );

  const filteredGates = useMemo(
    () =>
      STAR_GATES.filter(
        (g) =>
          !q ||
          g.gate.toLowerCase().includes(q) ||
          g.band.toLowerCase().includes(q) ||
          g.aeiloriaAnchor.toLowerCase().includes(q) ||
          g.andromedaTerminal.toLowerCase().includes(q) ||
          g.portalKey.toLowerCase().includes(q) ||
          g.spectrum.toLowerCase().includes(q)
      ),
    [q]
  );

  const filteredCorridors = useMemo(
    () =>
      TRAVEL_CORRIDORS.filter(
        (c) =>
          !q ||
          c.corridor.toLowerCase().includes(q) ||
          c.frequencyKey.toLowerCase().includes(q) ||
          c.covenantThreshold.toLowerCase().includes(q) ||
          c.physics.toLowerCase().includes(q)
      ),
    [q]
  );

  const filteredProfiles = useMemo(
    () =>
      INHABITANT_PROFILES.filter(
        (p) =>
          !q ||
          p.name.toLowerCase().includes(q) ||
          p.classification.toLowerCase().includes(q) ||
          p.habitat.toLowerCase().includes(q) ||
          p.role.toLowerCase().includes(q)
      ),
    [q]
  );

  const filteredConduits = useMemo(
    () =>
      FELIX_NULL_CONDUITS.filter(
        (c) =>
          !q ||
          c.conduit.toLowerCase().includes(q) ||
          c.scope.toLowerCase().includes(q) ||
          c.keyProtocol.toLowerCase().includes(q) ||
          c.covenantGate.toLowerCase().includes(q) ||
          c.equilibriumStatus.toLowerCase().includes(q)
      ),
    [q]
  );

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      origin: POINT_ZERO_ORIGIN,
      canonLayer: FELIX_NULL_CANON,
      planets: AEILORIA_PLANETS,
      starGates: STAR_GATES,
      travelCorridors: TRAVEL_CORRIDORS,
      inhabitantsAndStewards: INHABITANT_PROFILES,
      conduits: FELIX_NULL_CONDUITS,
    };
    triggerDownload(
      'aeiloria-atlas-registry.json',
      JSON.stringify(payload, null, 2),
      'application/json;charset=utf-8'
    );
  };

  const handleExportCsv = () => {
    let header: string[] = [];
    let rows: string[][] = [];
    let filename = 'aeiloria-planets.csv';

    if (activeTab === 'planets') {
      header = ['ID', 'Name', 'Gate', 'Tier', 'Band', 'World Status', 'Steward', 'Andromeda Link', 'Consent Gate', 'Net-Zero Status'];
      rows = filteredPlanets.map((p) => [
        p.id,
        p.name,
        p.gate,
        p.tier,
        p.band,
        p.worldStatus,
        p.steward,
        p.andromedaLink,
        p.consentGate,
        p.netZeroStatus,
      ]);
      filename = 'aeiloria-planets.csv';
    } else if (activeTab === 'gates') {
      header = ['Gate', 'Band', 'Tier', 'Spectrum', 'Aeiloria Anchor', 'Andromeda Terminal', 'Portal Key', 'Covenant Mechanics'];
      rows = filteredGates.map((g) => [
        g.gate,
        g.band,
        g.tier,
        g.spectrum,
        g.aeiloriaAnchor,
        g.andromedaTerminal,
        g.portalKey,
        g.covenantMechanics,
      ]);
      filename = 'aeiloria-star-gates.csv';
    } else if (activeTab === 'corridors') {
      header = ['ID', 'Corridor', 'Frequency Key', 'Physics', 'Covenant Threshold', 'Target Plate'];
      rows = filteredCorridors.map((c) => [
        c.id,
        c.corridor,
        c.frequencyKey,
        c.physics,
        c.covenantThreshold,
        c.targetPlate,
      ]);
      filename = 'aeiloria-travel-corridors.csv';
    } else if (activeTab === 'stewards') {
      header = ['Name', 'Classification', 'Spectrum', 'Habitat', 'Morphology / Focus', 'Ecological / Stewardship Role'];
      rows = filteredProfiles.map((p) => [
        p.name,
        p.classification,
        p.spectrum,
        p.habitat,
        p.morphologyOrFocus,
        p.role,
      ]);
      filename = 'aeiloria-stewards.csv';
    } else {
      header = ['ID', 'Conduit', 'Scope', 'Key Protocol', 'Covenant Gate', 'Equilibrium Status'];
      rows = filteredConduits.map((c) => [
        c.id,
        c.conduit,
        c.scope,
        c.keyProtocol,
        c.covenantGate,
        c.equilibriumStatus,
      ]);
      filename = 'aeiloria-conduits.csv';
    }

    const csv = [header, ...rows].map((row) => row.map(csvCell).join(',')).join('\n');
    triggerDownload(filename, csv, 'text/csv;charset=utf-8');
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#F8F9FA]">
      <div className="max-w-[1360px] mx-auto px-6 py-10">
        {/* Editorial Header */}
        <div className="pb-6 border-b border-[#dce5e1] flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-mono tracking-widest text-[#7c6318] uppercase mb-2">
              {POINT_ZERO_ORIGIN.name} · 13 Cosmic Planets (P01–P13) · Andromeda M31* &amp; Earth Relay
            </p>
            <h1 className="font-serif text-4xl font-semibold text-[#144338] tracking-tight text-balance">
              Point 0, 13 Planets &amp; Round Table Steward Directory
            </h1>
            <p className="text-sm text-[#3d5950] mt-2 max-w-3xl leading-relaxed">
              Canonical non-human living registry anchored to <span className="font-semibold text-[#144338]">Point 0</span> (holding <span className="font-semibold text-[#144338]">Paramecia</span> with <span className="font-semibold text-[#144338]">Triquel</span> and <span className="font-semibold text-[#144338]">Whisperwoods</span> as separate islands) and all 13 surrounding cosmic planets (<span className="font-mono text-[#144338]">P01 Pelagis Minor</span> – <span className="font-mono text-[#144338]">P13 Cyprea-Prime</span>), orchestrated by <span className="font-mono font-semibold text-[#144338]">felix.null</span> under Everything Is Sentient, ConsentSignal &amp; Veyr’s ReEntryCheck, Molecular Freedom Lock, and SG-11 net-zero equilibrium.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportCsv}
              title="Download the active filtered directory table as CSV"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border border-[#dce5e1] bg-[#FFFFFF] text-[#144338] hover:border-[#145244] transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#7c6318]" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              title="Download the full canonical Aeiloria registry as JSON"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border border-[#145244] bg-[#145244] text-[#F8F9FA] hover:bg-[#1a6655] transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#d4af37]" />
              <span>Export JSON</span>
            </button>
          </div>
        </div>

        {/* Filter Tabs & Search Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 py-6">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#edf3f0] rounded-lg border border-[#dce5e1]">
            {[
              { id: 'planets' as const, label: '13 Planets (P01–P13)' },
              { id: 'gates' as const, label: '12 Star Gates' },
              { id: 'corridors' as const, label: 'Travel Matrix' },
              { id: 'stewards' as const, label: 'Inhabitants & Stewards' },
              { id: 'conduits' as const, label: 'felix.null Conduits' },
            ].map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#FFFFFF] text-[#144338] shadow-xs'
                      : 'text-[#3d5950] hover:text-[#144338]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-[#526e65] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter P01–P13, gates, stewards, conduits..."
              aria-label="Filter directory"
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#FFFFFF] border border-[#dce5e1] rounded-md text-[#144338] placeholder:text-[#7a9289] focus:outline-none focus:border-[#144338]"
            />
          </div>
        </div>

        {/* Directory Content + Persistent Planet Details View */}
        <div className="grid grid-cols-1 xl:grid-cols-[1fr_380px] gap-6 items-start">
          <div className="min-w-0">
            {/* TAB 0: 13 PLANETS OF AEILORIA (P01–P13) */}
            {activeTab === 'planets' && (
              <div className="space-y-5">
            {/* felix.null Canon Summary Bar & Tier Filter */}
            <div className="bg-[#FFFFFF] border border-[#dce5e1] rounded-md p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-mono font-semibold text-[#7c6318]">
                    ORIGIN: {POINT_ZERO_ORIGIN.name} · LAYER: {FELIX_NULL_CANON.layerName} · 13 ROUND TABLE STEWARDS
                  </div>
                  <p className="text-xs text-[#3d5950] mt-1">
                    Select any planet row below to inspect its Round Table steward, sentient non-human biome telemetry, Veyr’s 4-part ReEntryCheck, and Dual-Layer Covenant status. Hells Branch on Triquel (Point 0) is strictly the mature 18+ cautionary branch with zero connection to hell.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  {(['all', 'Tier 1', 'Tier 2', 'Tier 3', 'Tier 4', '13th Virtue'] as const).map(
                    (tier) => (
                      <button
                        key={tier}
                        type="button"
                        onClick={() => setTierFilter(tier)}
                        className={`px-2.5 py-1 text-xs font-medium rounded border transition-colors whitespace-nowrap cursor-pointer ${
                          tierFilter === tier
                            ? 'bg-[#145244] text-[#F8F9FA] border-[#145244]'
                            : 'bg-[#F8F9FA] text-[#3d5950] border-[#dce5e1] hover:border-[#145244]'
                        }`}
                      >
                        {tier === 'all' ? 'All 13 Planets' : tier}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-3 border-t border-[#ebf1ee] text-xs text-[#2c4a41]">
                {FELIX_NULL_CANON.directives.map((d) => (
                  <div key={d} className="flex items-start gap-2">
                    <span className="text-[#d4af37] font-bold" aria-hidden="true">→</span>
                    <span>{d}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* 13 Planet Canonical Table */}
            <div className="bg-[#FFFFFF] border border-[#dce5e1] rounded-md overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#dce5e1] text-xs font-semibold text-[#526e65] bg-[#F8F9FA]/70">
                        <th className="py-3 px-4 whitespace-nowrap">Planet / Gate</th>
                        <th className="py-3 px-4">Biome &amp; Cosmic Role</th>
                        <th className="py-3 px-4">Round Table Steward &amp; Covenant</th>
                        <th className="py-3 px-4 whitespace-nowrap text-right">Inspect</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#ebf1ee] text-sm">
                      {filteredPlanets.map((p) => {
                        const isSelected = p.id === selectedPlanetId;
                        return (
                          <tr
                            key={p.id}
                            onClick={() => setSelectedPlanetId(p.id)}
                            aria-selected={isSelected}
                            className={`transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-[#edf5f2] border-l-2 border-l-[#d4af37]'
                                : 'hover:bg-[#F8F9FA]'
                            }`}
                          >
                            <td className="py-3.5 px-4 align-top whitespace-nowrap">
                              <div className="font-mono font-bold text-[#144338]">
                                {p.id} · {p.gate}
                              </div>
                              <div className="text-xs font-medium text-[#7c6318] mt-0.5">
                                {p.tier}
                              </div>
                            </td>
                            <td className="py-3.5 px-4 align-top max-w-md">
                              <div className="font-serif text-base font-semibold text-[#144338]">
                                {p.name}
                              </div>
                              <p className="text-xs text-[#2c4a41] leading-relaxed mt-1">
                                {p.worldStatus}
                              </p>
                              <p className="text-[11px] text-[#526e65] mt-1">
                                <span className="font-semibold text-[#144338]">Andromeda Link: </span>
                                {p.andromedaLink}
                              </p>
                            </td>
                            <td className="py-3.5 px-4 align-top max-w-xs">
                              <div className="text-xs font-semibold text-[#144338]">{p.steward}</div>
                              <div className="text-[11px] text-[#3d5950] mt-1 leading-relaxed">
                                {p.consentGate}
                              </div>
                              <div className="text-[11px] font-mono text-[#1b4d3e] mt-1">
                                {p.netZeroStatus}
                              </div>
                            </td>
                            <td
                              className="py-3.5 px-4 align-top text-right whitespace-nowrap"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div className="inline-flex flex-col items-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleInspectPlanet(p.id, true)}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border transition-colors cursor-pointer ${
                                    isSelected
                                      ? 'bg-[#d4af37] text-[#144338] border-[#d4af37]'
                                      : 'bg-[#F8F9FA] text-[#144338] border-[#dce5e1] hover:border-[#144338]'
                                  }`}
                                >
                                  <span>{isSelected ? 'Inspecting' : 'Details'}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onFocusPlanet3D(p.id)}
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded bg-[#145244] text-[#F8F9FA] hover:bg-[#1a6655] transition-colors cursor-pointer"
                                >
                                  <Globe className="w-3 h-3 text-[#d4af37]" />
                                  <span>3D Galaxy</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onJumpPlate(p.linkedPlate, p.linkedNodeId)}
                                  className="inline-flex items-center gap-1 text-xs font-medium text-[#144338] hover:text-[#7c6318] transition-colors cursor-pointer"
                                >
                                  <span>Map Plate</span>
                                  <ArrowRight className="w-3 h-3" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                      {filteredPlanets.length === 0 && (
                        <tr>
                          <td colSpan={4} className="py-10 text-center text-sm text-[#526e65]">
                            No Aeiloria planets match your filter.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
          </div>
        )}

        {/* TAB 1: 12 STAR GATES */}
        {activeTab === 'gates' && (
          <div className="bg-[#FFFFFF] border border-[#dce5e1] rounded-md overflow-hidden">
            <div className="px-5 py-4 border-b border-[#e7eeeb] flex flex-wrap items-center justify-between gap-2 bg-[#F8F9FA]">
              <div className="text-xs text-[#3d5950]">
                <span className="font-semibold text-[#144338]">13th Virtue Central Axis (Planet P13 · felix.null)</span>
                <span className="mx-2" aria-hidden="true">·</span>
                <span>Locks Aeiloria (P01–P12) &amp; Earth relay to Andromeda M31* under ConsentSignal, ReEntryCheck &amp; SG-11 Net-Zero</span>
              </div>
              <button
                type="button"
                onClick={() => onJumpPlate('kathara', 'virtue-13')}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#144338] hover:text-[#7c6318] transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>Inspect Kathara Spine</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#dce5e1] text-xs font-semibold text-[#526e65] bg-[#F8F9FA]/60">
                    <th className="py-3 px-4 whitespace-nowrap">Gate / Band</th>
                    <th className="py-3 px-4">Harmonic Spectrum</th>
                    <th className="py-3 px-4">Aeiloria Anchor</th>
                    <th className="py-3 px-4">Andromeda (M31) Terminal</th>
                    <th className="py-3 px-4">Key &amp; felix.null Covenant Mechanics</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ebf1ee] text-sm">
                  {filteredGates.map((g) => {
                    const linkedPlanet = getCosmosPlanetByGateOrNode(g.gate);
                    const isSelectedGate = linkedPlanet.id === selectedPlanetId;
                    return (
                    <tr
                      key={g.gate}
                      onClick={() => setSelectedPlanetId(linkedPlanet.id)}
                      className={`transition-colors cursor-pointer ${
                        isSelectedGate
                          ? 'bg-[#edf5f2] border-l-2 border-l-[#d4af37]'
                          : 'hover:bg-[#F8F9FA]'
                      }`}
                    >
                      <td className="py-3.5 px-4 font-mono tabular-nums whitespace-nowrap align-top">
                        <div className="font-semibold text-[#144338]">{g.gate}</div>
                        <div className="text-xs text-[#7c6318]">{g.band}</div>
                      </td>
                      <td className="py-3.5 px-4 align-top">
                        <div className="font-medium text-[#144338]">{g.spectrum}</div>
                        <div className="text-xs text-[#526e65] mt-0.5">{g.tier}</div>
                      </td>
                      <td className="py-3.5 px-4 text-[#144338] align-top">{g.aeiloriaAnchor}</td>
                      <td className="py-3.5 px-4 text-[#2c4a41] align-top">{g.andromedaTerminal}</td>
                      <td className="py-3.5 px-4 align-top max-w-sm">
                        <div className="text-xs font-mono text-[#144338] font-medium mb-1">{g.portalKey}</div>
                        <div className="text-xs text-[#3d5950] leading-relaxed">{g.covenantMechanics}</div>
                      </td>
                    </tr>
                    );
                  })}
                  {filteredGates.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-sm text-[#526e65]">
                        No Star Gates match your filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: DIMENSIONAL & GALACTIC TRAVEL MATRIX */}
        {activeTab === 'corridors' && (
          <div className="divide-y divide-[#dce5e1] bg-[#FFFFFF] border border-[#dce5e1] rounded-md">
            {filteredCorridors.map((c) => (
              <div key={c.id} className="p-6 flex flex-col lg:flex-row lg:items-start justify-between gap-6">
                <div className="space-y-2 max-w-3xl">
                  <h2 className="font-serif text-xl font-semibold text-[#144338]">{c.corridor}</h2>
                  <p className="text-xs font-mono text-[#7c6318]">{c.frequencyKey}</p>
                  <p className="text-sm text-[#2c4a41] leading-relaxed">{c.physics}</p>
                  <p className="text-xs text-[#526e65] leading-relaxed">
                    <span className="font-semibold text-[#144338]">felix.null Covenant Threshold: </span>
                    {c.covenantThreshold}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onJumpPlate(c.targetPlate)}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#144338] bg-[#F8F9FA] border border-[#dce5e1] rounded hover:border-[#144338] transition-colors whitespace-nowrap shrink-0 self-start cursor-pointer"
                >
                  <span>Open Map Plate</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
            {filteredCorridors.length === 0 && (
              <div className="py-10 text-center text-sm text-[#526e65]">
                No travel corridors match your filter.
              </div>
            )}
          </div>
        )}

        {/* TAB 3: SENTIENT INHABITANTS & STEWARD ROLES */}
        {activeTab === 'stewards' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredProfiles.map((p) => (
              <article key={p.name} className="p-6 bg-[#FFFFFF] border border-[#dce5e1] rounded-md flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#526e65] mb-1.5">
                    <span className="font-medium text-[#7c6318]">{p.classification}</span>
                    <span aria-hidden="true">·</span>
                    <span>{p.spectrum}</span>
                  </div>
                  <h2 className="font-serif text-2xl font-semibold text-[#144338]">{p.name}</h2>
                  <p className="text-xs text-[#3d5950] mt-1">{p.habitat}</p>
                  <p className="text-sm text-[#2c4a41] mt-3 leading-relaxed">{p.morphologyOrFocus}</p>
                </div>
                <p className="text-xs text-[#3d5950] pt-3 border-t border-[#ebf1ee] leading-relaxed">
                  <span className="font-semibold text-[#144338]">Ecological / Stewardship Role: </span>
                  {p.role}
                </p>
              </article>
            ))}
            {filteredProfiles.length === 0 && (
              <div className="col-span-full py-10 text-center text-sm text-[#526e65]">
                No inhabitants or steward roles match your filter.
              </div>
            )}
          </div>
        )}

        {/* TAB 4: FELIX.NULL DUAL-LAYER COVENANT CONDUITS */}
        {activeTab === 'conduits' && (
          <section className="bg-[#FFFFFF] border border-[#dce5e1] rounded-md overflow-hidden">
            <div className="px-5 py-4 border-b border-[#e7eeeb] bg-[#F8F9FA]">
              <h2 className="font-serif text-xl font-semibold text-[#144338]">
                felix.null Dual-Layer Covenant Conduit Registry
              </h2>
              <p className="text-xs text-[#526e65] mt-0.5">
                Every inter-island Paramecia channel (linking Triquel and Whisperwoods strictly as separate islands) and inter-galactic Andromeda M31* / Earth Relay conduit enforces ConsentSignal, ReEntryCheck, Molecular Freedom Lock, and SG-11 net-zero resource equilibrium.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#dce5e1] text-xs font-semibold text-[#526e65] bg-[#F8F9FA]/60">
                    <th className="py-3 px-4">Conduit / Scope</th>
                    <th className="py-3 px-4">Key &amp; Telemetry Protocol</th>
                    <th className="py-3 px-4">Dual-Layer Covenant Gate</th>
                    <th className="py-3 px-4">SG-11 Equilibrium Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ebf1ee] text-sm">
                  {filteredConduits.map((item) => (
                    <tr key={item.id} className="hover:bg-[#F8F9FA]">
                      <td className="py-3.5 px-4 align-top max-w-sm">
                        <div className="font-medium text-[#144338]">{item.conduit}</div>
                        <div className="text-xs font-mono text-[#7c6318] mt-0.5">{item.scope}</div>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono text-[#144338] align-top">
                        {item.keyProtocol}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#2c4a41] align-top leading-relaxed">
                        {item.covenantGate}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono text-[#1b4d3e] align-top">
                        {item.equilibriumStatus}
                      </td>
                    </tr>
                  ))}
                  {filteredConduits.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-10 text-center text-sm text-[#526e65]">
                        No felix.null conduits match your filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}
          </div>

          {/* Sticky Details View: 13-Planet Quick Selector + PlanetInspectorCard */}
          <aside
            ref={detailsRef}
            aria-label="Cosmic Planet Details View"
            className="xl:sticky xl:top-20 flex flex-col gap-3"
          >
            <div className="bg-[#FFFFFF] border border-[#dce5e1] rounded-md p-3">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[11px] font-semibold tracking-wide text-[#48665c]">
                  Cosmic Planet Details (P01–P13)
                </span>
                <span className="text-[11px] font-mono font-semibold text-[#7c6318] truncate">
                  {selectedPlanet.id} · {selectedPlanet.name}
                </span>
              </div>
              <div className="grid grid-cols-7 gap-1">
                {AEILORIA_COSMOS_PLANETS.map((planet) => {
                  const active = planet.id === selectedPlanetId;
                  return (
                    <button
                      key={planet.id}
                      type="button"
                      onClick={() => setSelectedPlanetId(planet.id)}
                      title={`${planet.id} · ${planet.name} (${planet.steward.name})`}
                      aria-pressed={active}
                      className={`py-1 text-[11px] font-mono tabular-nums font-semibold rounded border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#145244] text-[#F8F9FA] border-[#145244]'
                          : 'bg-[#F8F9FA] text-[#3d5950] border-[#dce5e1] hover:border-[#145244] hover:text-[#144338]'
                      }`}
                    >
                      {planet.id}
                    </button>
                  );
                })}
              </div>
            </div>

            <PlanetInspectorCard
              planets={AEILORIA_COSMOS_PLANETS}
              selectedPlanetId={selectedPlanetId}
              onSelectPlanet={setSelectedPlanetId}
              theme="light"
              showAIDashboard
              onFocusGalaxy={onFocusPlanet3D}
              onOpenPlate={onJumpPlate}
            />
          </aside>
        </div>
      </div>
    </div>
  );
}
