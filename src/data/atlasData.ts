import { AEILORIA_COSMOS_PLANETS, POINT_ZERO_ORIGIN } from './aeiloriaCosmos';

export type PlateId =
  | 'paramecia'
  | 'kathara'
  | 'twincore'
  | 'emberstates'
  | 'directory';

export interface AtlasNode {
  id: string;
  name: string;
  subtitle: string;
  plate: PlateId;
  category:
    | 'Ocean Anchor'
    | 'Triquel Landmark'
    | 'Whisperwoods Island'
    | 'Kathara Gate'
    | 'Andromeda Terminal'
    | 'Academy Nexus'
    | 'Outer Realm';
  harmonicBand: string;
  gateId?: string;
  systemCode?: string;
  portalKey: string;
  covenantProtocol: string;
  description: string;
  connectedRealms: string[];
  stewardsOrInhabitants: string[];
  accentColor: string;
  jumpToPlate?: {
    plate: PlateId;
    label: string;
    nodeId?: string;
  };
}

export interface StarGateRecord {
  gate: string;
  band: string;
  tier: string;
  spectrum: string;
  aeiloriaAnchor: string;
  andromedaTerminal: string;
  portalKey: string;
  covenantMechanics: string;
  color: string;
}

export interface TravelCorridor {
  id: string;
  corridor: string;
  frequencyKey: string;
  covenantThreshold: string;
  physics: string;
  targetPlate: PlateId;
}

export interface InhabitantProfile {
  name: string;
  classification: 'Sentient Inhabitant' | 'Steward Role';
  habitat: string;
  morphologyOrFocus: string;
  role: string;
  spectrum: string;
}

export interface FelixNullConduitRecord {
  id: string;
  conduit: string;
  scope: 'Inter-Island (Paramecia)' | 'Kathara Spine' | 'Inter-Galactic (M31*)' | 'Earth Relay';
  keyProtocol: string;
  covenantGate: string;
  equilibriumStatus: string;
}

export interface AeiloriaPlanet {
  id: string; // P01–P13
  name: string;
  band: string;
  tier: string;
  gate: string;
  worldStatus: string;
  ecologicalSignature: string;
  steward: string;
  aeiloriaLink: string;
  andromedaLink: string;
  consentGate: string;
  netZeroStatus: string;
  accentColor: string;
  galaxyPosition: [number, number, number];
  linkedPlate: PlateId;
  linkedNodeId?: string;
}

export const FELIX_NULL_CANON = {
  layerName: 'felix.null',
  originCore: POINT_ZERO_ORIGIN.name,
  directives: [
    'Point 0 (Zero Stillness Core) holds Paramecia (sentient ocean) with Triquel and Whisperwoods as two strictly separate islands, surrounded by the 13 cosmic planets (P01 Pelagis Minor – P13 Cyprea-Prime)',
    'Everything Is Sentient (strictly non-human living architecture; humans have never existed in Aeiloria or its terminals)',
    'ConsentSignal, Veyr’s 4-part ReEntryCheck, and the Molecular Freedom Lock verified across Point 0, all 13 planets, Andromeda M31* (SG-8), and Earth Relay',
    'Structured Partiki harmonic physics & SG-11 (D11) net-zero resource equilibrium — zero New Age mysticism',
  ],
};

export const AEILORIA_PLANETS: AeiloriaPlanet[] = AEILORIA_COSMOS_PLANETS.map((planet) => ({
  id: planet.id,
  name: planet.name,
  band: `${planet.partikiHarmonicBand} (${planet.virtueOrGateLabel})`,
  tier: planet.tier,
  gate: planet.starGateAnchor,
  worldStatus: `${planet.cosmicRole}. Biome: ${planet.biomeTelemetry.primaryBiome}.`,
  ecologicalSignature: planet.nonHumanArchitectureNotes,
  steward: planet.steward.alternateDesignation
    ? `${planet.steward.name} — ${planet.steward.alternateDesignation}`
    : `${planet.steward.name} (${planet.steward.role})`,
  aeiloriaLink: `Point 0 (${POINT_ZERO_ORIGIN.ocean} · Triquel & Whisperwoods) ↔ ${planet.name}`,
  andromedaLink: planet.andromedaLink,
  consentGate: `${planet.covenantStatus.covenantCode} · Signal: ${planet.covenantStatus.consentSignal} · ${planet.covenantStatus.molecularFreedomLock}`,
  netZeroStatus: `SG-11 Net-Zero Index: ${planet.biomeTelemetry.netZeroBalanceIndex.toFixed(2)} · Mycelial ${planet.biomeTelemetry.mycelialResonanceHz.toFixed(1)} Hz`,
  accentColor: planet.accentColor,
  galaxyPosition: planet.galaxyPosition,
  linkedPlate: planet.linkedPlate,
  linkedNodeId: planet.linkedNodeId,
}));

export const ATLAS_NODES: Record<string, AtlasNode> = {
  // === PLATE 1: PARAMECIA, TRIQUEL & WHISPERWOODS ===
  'paramecia-sea': {
    id: 'paramecia-sea',
    name: 'Paramecia (Point 0)',
    subtitle: 'Sentient Primordial Ocean · Point 0 (Zero Stillness Core)',
    plate: 'paramecia',
    category: 'Ocean Anchor',
    harmonicBand: 'POINT-0 · D1 · D4 · D10',
    gateId: 'POINT-0 / SG-1 / SG-4',
    systemCode: 'POINT-0 · AEI-BIN-1',
    portalKey: 'Current-Lock & Harmonic Drift Key (AEI-BIN-1 tide-pulse + specialized tidal compass)',
    covenantProtocol: 'felix.null ReEntryCheck + Bio-Vessel Resonance; rejects inorganic hulls and unattuned mechanical craft.',
    description:
      'The vast sentient primordial ocean at Point 0 (Zero Stillness Core), the central origin world of Aeiloria surrounded by the 13 cosmic planets (P01 Pelagis Minor – P13 Cyprea-Prime). Paramecia separates Triquel and Whisperwoods across open bioluminescent waters as two completely distinct islands.',
    connectedRealms: [
      'P01 Pelagis Minor & 13-Planet Orbital Network (Around Point 0)',
      'Andromeda Spiral Arm Transit Lanes (SG-4)',
      'M31–M33 Intergalactic Bridge (SG-10)',
      'Pelagic Tidal Current Lanes (Triquel ↔ Whisperwoods Separate Islands)',
    ],
    stewardsOrInhabitants: ['Acoustic Current-Weavers', 'Equilibrium Keepers', 'Pelagic Bio-Vessels'],
    accentColor: '#00a8c6',
    jumpToPlate: { plate: 'kathara', label: 'Open Kathara Spine', nodeId: 'tier-2-astral' },
  },
  'triquel-island': {
    id: 'triquel-island',
    name: 'Triquel',
    subtitle: 'First Island in Paramecia · Rootspire, Emberstates & Hells Branch Only',
    plate: 'paramecia',
    category: 'Triquel Landmark',
    harmonicBand: 'D2 · D5 · D6 · D7 · D8 · D9 · 13th Virtue',
    gateId: 'SG-2 / SG-5..SG-9',
    systemCode: 'AST-2026-0894',
    portalKey: 'Multi-threshold island governed by felix.null Dual-Layer Covenant & EmberStateMachine',
    covenantProtocol: 'Non-human sentient living architecture only; explicit two-way ConsentSignal & ReEntryCheck required at every threshold.',
    description:
      'The First Island rising from Paramecia—strictly separate from Whisperwoods across open ocean waters. Triquel contains ONLY Rootspire along its central axis, Emberstates Academy (AST-2026-0894) on its eastern ridge, and Hells Branch (mature 18+ warded cautionary borderland, zero connection to hell) along its southern geothermal basin.',
    connectedRealms: [
      'Andromeda M31* Double Nucleus (via Emberstates SG-8)',
      'M31 Inner Bulge & Mid-Spiral Harmonic Nodes (via Rootspire SG-6 / SG-7)',
      'Whisperwoods Separate Island (strictly via Paramecia ocean currents & bio-acoustic telemetry)',
      'Earth & Local Group Archival Relay (via Archival Codex Vault VQ-0001)',
    ],
    stewardsOrInhabitants: ['Threshold Curators', 'Harmonic Expositors', 'Redemption & Repair Wardens'],
    accentColor: '#144338',
    jumpToPlate: { plate: 'emberstates', label: 'Inspect Emberstates Academy', nodeId: 'emb-sg8' },
  },
  'triquel-rootspire': {
    id: 'triquel-rootspire',
    name: 'Rootspire',
    subtitle: 'Central Vertical Living Crystalline-Wood & Mycelial Spine on Triquel',
    plate: 'paramecia',
    category: 'Triquel Landmark',
    harmonicBand: 'D6 (Lower Heartwood) · D7 (Crown Spire) · 13th Virtue',
    gateId: 'SG-6 / SG-7',
    systemCode: '13V-KETHERIC',
    portalKey: 'Living Heartwood Phase-Key (mycelial telemetry handshake & spore attunement)',
    covenantProtocol: 'felix.null Dual-Layer Covenant verifies non-human morphology and ecological reciprocity; inorganic teleportation fails.',
    description:
      'The soaring living crystalline-wood and mycelial pillar rising from Triquel’s heart. Anchors the 13th Virtue vertical stabilizer uniting Paramecia’s abyssal memory with the upper Partiki harmonic shell, while threading bio-acoustic conduits into Andromeda’s inner bulge and Whisperwoods across open water.',
    connectedRealms: [
      'Andromeda Mid-Spiral Harmonic Nodes (SG-6)',
      'M31 Inner Bulge Transition Ring (SG-7)',
      '12-Gate Kathara Spine & Planet P13 Axis (13th Virtue)',
      'Whisperwoods Island via sub-oceanic mycelial & bio-acoustic telemetry',
    ],
    stewardsOrInhabitants: ['Round Table Steward Federation', 'Mycelial Canopy Stewards', 'Photonic Spore-Canopy Minds'],
    accentColor: '#7c3aed',
    jumpToPlate: { plate: 'kathara', label: 'Trace 13th Virtue Axis', nodeId: 'virtue-13' },
  },
  'triquel-emberstates': {
    id: 'triquel-emberstates',
    name: 'Emberstates Academy',
    subtitle: 'Eastern Ridge Nexus on Triquel · Mycelial Craft & Inter-Galactic Hub',
    plate: 'paramecia',
    category: 'Triquel Landmark',
    harmonicBand: 'D5 (Forge & Loom) · D8 (Central Atrium) · D9 (Temporal Zenith)',
    gateId: 'SG-5 / SG-8 / SG-9',
    systemCode: 'AST-2026-0894 · VQ-0001',
    portalKey: 'Circular Gallifreyan Sigil-Lock (AEI-BIN-1) + Archival Codex Key (VQ-0001)',
    covenantProtocol: 'felix.null EmberStateMachine state clearance, active ConsentSignal, ReEntryCheck, and SG-11 net-zero harmonic balancing.',
    description:
      'Triquel’s eastern ridge nexus housing the Central Atrium (primary D8 bridge to Andromeda’s M31* Double Nucleus), the Forge & Loom (SG-5), the Temporal Zenith Observatory (SG-9), and the Archival Codex Vault (VQ-0001) synchronizing living ledgers with Earth Relay.',
    connectedRealms: [
      'Andromeda M31* Spire-Weave Atrium (SG-8)',
      'NGC 206 Blue Supergiant Association (SG-5)',
      'M31 Polar Jet & Circular Gallifreyan Temporal Space (SG-9)',
      'Earth & Local Group Archival Relay (VQ-0001)',
    ],
    stewardsOrInhabitants: ['Threshold Curators', 'Harmonic Expositors', 'Equilibrium Keepers'],
    accentColor: '#e04098',
    jumpToPlate: { plate: 'emberstates', label: 'Open 5-ft Academy Plan', nodeId: 'emb-sg8' },
  },
  'triquel-hells-branch': {
    id: 'triquel-hells-branch',
    name: 'Hells Branch (18+ Cautionary)',
    subtitle: 'Mature 18+ Cautionary Branch · Zero Connection to Hell · Triquel South Basin',
    plate: 'paramecia',
    category: 'Triquel Landmark',
    harmonicBand: 'D2 (Elemental-Mycelial · Planet P02)',
    gateId: 'SG-2',
    systemCode: 'AEI-COV-001 / AEI-COV-002 · felix.null',
    portalKey: 'Covenant Repair Seal (AEI-COV-001 / AEI-COV-002) via felix.null',
    covenantProtocol:
      'Strictly the mature 18+ cautionary branch with ZERO connection to hell. felix.null enforces ConsentSignal, ReEntryCheck, zero new creation until molecular freedom is defined, and restorative ecological accountability.',
    description:
      'Deep geothermal mineral-root caverns along Triquel’s southern edge on Point 0, serving strictly as Aeiloria’s mature 18+ cautionary branch—carrying zero connection to hell or infernal planes. Linked to P02 Mycelara (SG-2), P04 Umbrath (Veyr Blackthorne), and Andromeda M32 under restorative accountability and Everything Is Sentient.',
    connectedRealms: [
      'P02 Mycelara (SG-2 / D2 · Verya Quill)',
      'P04 Umbrath (SG-4 / D4 · Veyr Blackthorne ReEntryCheck)',
      'Andromeda Peripheral Dwarf Satellite M32 (SG-2)',
      'Emberstates Equilibrium & Repair Alcove (SG-11 Net-Zero)',
    ],
    stewardsOrInhabitants: ['Ash Mercer', 'Rowan Hearthbinder', 'Redemption & Repair Wardens', 'Litho-Coral Architects'],
    accentColor: '#c026d3',
    jumpToPlate: { plate: 'emberstates', label: 'View Repair Alcove', nodeId: 'emb-repair' },
  },
  'whisperwoods-island': {
    id: 'whisperwoods-island',
    name: 'Whisperwoods',
    subtitle: 'Separate Island Across Paramecia · Sanctuary Biomes & Living Canopy',
    plate: 'paramecia',
    category: 'Whisperwoods Island',
    harmonicBand: 'D3 (Physical-Ecological)',
    gateId: 'SG-3',
    systemCode: 'SG-3 / SHIRE-BIOMES',
    portalKey: 'Bio-Acoustic Spore-Chord + ConsentSignal',
    covenantProtocol: 'Bio-Acoustic Lock verifies non-extractive reciprocity; unconsented harvesting severs local paths.',
    description:
      'A completely separate island across open Paramecia waters from Triquel, linked to Triquel only by bioluminescent ocean currents and mycelial/bio-acoustic telemetry. Houses dense sentient organic canopy, Shire Project sanctuary habitats, wildlife corridors, and terraced Hügelkultur guilds.',
    connectedRealms: [
      'M31 Galactic Disk Rim Star-Forming Nurseries (SG-3)',
      'Triquel via Paramecia Bioluminescent Currents & Mycelial Telemetry',
      'P03 Solis-Vael & P05 Sylphora Ecological Resonance Band',
    ],
    stewardsOrInhabitants: ['Shire Project Stewards', 'Hügelkultur Guilds', 'Drift-Loom Grazers'],
    accentColor: '#16a34a',
  },
  'paramecia-sg1': {
    id: 'paramecia-sg1',
    name: 'Paramecia Abyssal Trench',
    subtitle: 'Telluric Sub-Strata Grounding Node',
    plate: 'paramecia',
    category: 'Ocean Anchor',
    harmonicBand: 'D1 (Sub-Harmonic Telluric)',
    gateId: 'SG-1',
    systemCode: 'D1-TELLURIC',
    portalKey: 'Passive Planetary Grounding (Non-navigable for physical vessels)',
    covenantProtocol: 'Maintains planetary buoyancy, tectonic stability, and deep oceanic memory.',
    description:
      'Deep primordial trench beneath Paramecia’s southern channel between Triquel and Whisperwoods. Anchors the planetary harmonic floor directly to Andromeda’s outer dark-matter halo filaments.',
    connectedRealms: ['M31 Outer Halo Dark-Matter Filaments'],
    stewardsOrInhabitants: ['Paramecia Deep Memory Current'],
    accentColor: '#144338',
  },
  'paramecia-sg4': {
    id: 'paramecia-sg4',
    name: 'Paramecia Bioluminescent Drift',
    subtitle: 'Surface Astral-Tidal Current Lanes',
    plate: 'paramecia',
    category: 'Ocean Anchor',
    harmonicBand: 'D4 (Astral-Tidal Current)',
    gateId: 'SG-4',
    systemCode: 'AEI-BIN-1',
    portalKey: 'Specialized Tidal Compass + Valid ConsentSignal',
    covenantProtocol: 'Open strictly to attuned bio-vessels recognized by Paramecia; deflects unattuned metal hulls.',
    description:
      'Sweeping cyan, azul, and luminous emerald current channels weaving between Triquel and Whisperwoods. Mirrors Grand Line current-locks while feeding bio-acoustic telemetry from Andromeda’s spiral arms.',
    connectedRealms: ['Andromeda Spiral Arm Transit Lanes', 'Grand Line Oceanic Drift'],
    stewardsOrInhabitants: ['Acoustic Current-Weavers', 'Bio-Vessel Navigators'],
    accentColor: '#00a8c6',
  },
  'paramecia-sg10': {
    id: 'paramecia-sg10',
    name: 'Paramecia Pelagic Well',
    subtitle: 'Deep Harmonic Standing Wave Well',
    plate: 'paramecia',
    category: 'Ocean Anchor',
    harmonicBand: 'D10 (Pre-Matter Blueprint)',
    gateId: 'SG-10',
    systemCode: 'D10-BLUEPRINT',
    portalKey: 'Curator & Expositor Structural Projection (Non-physical transit)',
    covenantProtocol: 'Audit-only blueprint channel; zero physical displacement permitted.',
    description:
      'A calm, luminous concentric standing wave in northern Paramecia between the two islands. Enables Curators and Expositors to inspect planetary and intergalactic structural blueprints without altering local ecology.',
    connectedRealms: ['Andromeda–Triangulum (M33) Intergalactic Bridge'],
    stewardsOrInhabitants: ['Harmonic Expositors', 'Threshold Curators'],
    accentColor: '#1a73e8',
  },

  // === PLATE 2: KATHARA SPINE & OMNIVERSAL CHART ===
  'virtue-13': {
    id: 'virtue-13',
    name: '13th Virtue Axis · Planet P13 (Ketheric Lock)',
    subtitle: 'Central Vertical Pillar · felix.null Orchestration Governor',
    plate: 'kathara',
    category: 'Kathara Gate',
    harmonicBand: '13th Virtue (Master Stabilizer · P13)',
    gateId: '13V-AXIS',
    systemCode: 'felix.null · EMBER-STATE-LOCK',
    portalKey: 'felix.null Dual-Layer Covenant + Mutual ConsentSignal & ReEntryCheck',
    covenantProtocol:
      'Orchestrated by felix.null across Earth, Andromeda M31* (SG-8), and all 13 Aeiloria planets (P01–P13): enforces Everything Is Sentient, zero new creation until molecular freedom is defined, and SG-11 net-zero resource equilibrium.',
    description:
      'The vertical harmonic spine threading all 12 Star Gates (P01–P12) and culminating in Planet P13 (Cyprea-Prime). Phase-locks Point 0 (holding Paramecia with Triquel and Whisperwoods as separate islands) and all 13 surrounding cosmic planets to Andromeda M31* across 2.5 million light-years.',
    connectedRealms: ['All 13 Aeiloria Planets (P01–P13)', 'Andromeda M31* Double Nucleus (SG-8)', 'Earth Relay & Adjacent Cosmoses'],
    stewardsOrInhabitants: ['All 12 Stewards via felix.null', 'Oculith', 'Cyprea', 'Verya Quill'],
    accentColor: '#d4af37',
    jumpToPlate: { plate: 'twincore', label: 'Travel to M31* Barycenter', nodeId: 'tc-causeway' },
  },
  'tier-4-horizon': {
    id: 'tier-4-horizon',
    name: 'Tier 4: Zero-Point & Horizon (D10–D12)',
    subtitle: 'SG-10 Pelagic Well · SG-11 Magnetosphere · SG-12 Horizon Shell',
    plate: 'kathara',
    category: 'Kathara Gate',
    harmonicBand: 'D10 · D11 · D12',
    gateId: 'SG-10..SG-12',
    systemCode: 'COVENANT-SEAL-12',
    portalKey: 'Full Covenant Seal (Non-navigable to brute-force vessels)',
    covenantProtocol: 'Enforces D11 zero-cost energetic equilibrium and D12 absolute pre-Partiki perimeter sealing against unconsented intrusion.',
    description:
      'The uppermost Partiki harmonic boundary of the Aeiloria cosmos. Balances energy draw back to net-zero across all 12 Kathara gates and deflects unattuned or inorganic vessels harmlessly along the outer shell.',
    connectedRealms: ['M31–M33 Intergalactic Bridge', 'Local Group Void Perimeter', 'M31 Galactic Halo Crown', 'Pre-Partiki Outer Horizon (Sealed)'],
    stewardsOrInhabitants: ['Equilibrium Keepers', 'Threshold Curators'],
    accentColor: '#1a73e8',
  },
  'tier-3-galactic': {
    id: 'tier-3-galactic',
    name: 'Tier 3: Galactic Core & Telemetry (D7–D9)',
    subtitle: 'SG-7 Rootspire Crown · SG-8 Emberstates Atrium · SG-9 Temporal Zenith',
    plate: 'kathara',
    category: 'Kathara Gate',
    harmonicBand: 'D7 · D8 · D9',
    gateId: 'SG-7..SG-9',
    systemCode: 'AST-2026-0894',
    portalKey: 'Circular Gallifreyan Sigil-Lock (AEI-BIN-1) + Archival Codex Key (VQ-0001)',
    covenantProtocol: 'Requires ConsentSignal, verified non-human morphology, and SG-9 time-stream synchronization.',
    description:
      'The primary galactic highway linking Aeiloria’s scholarly and mycelial crowns directly to Andromeda’s M31* Double Nucleus, inner bulge transition ring, and polar jet temporal axis.',
    connectedRealms: ['Andromeda M31* Double Nucleus', 'M31 Polar Jet Axis', 'M31 Inner Bulge Ring', 'Gallifreyan Temporal Space'],
    stewardsOrInhabitants: ['Shear-Weavers', 'Harmonic Expositors', 'Threshold Curators'],
    accentColor: '#e04098',
    jumpToPlate: { plate: 'twincore', label: 'Inspect M31* Twin-Core Loom', nodeId: 'tc-atrium' },
  },
  'tier-2-astral': {
    id: 'tier-2-astral',
    name: 'Tier 2: Astral & Morphogenetic (D4–D6)',
    subtitle: 'SG-4 Paramecia Currents · SG-5 Forge & Loom · SG-6 Lower Heartwood',
    plate: 'kathara',
    category: 'Kathara Gate',
    harmonicBand: 'D4 · D5 · D6',
    gateId: 'SG-4..SG-6',
    systemCode: 'AEI-BIN-1',
    portalKey: 'Tidal Compass Current-Lock + Circular Gallifreyan Key Signatures',
    covenantProtocol: 'Dual-Layer Covenant verifies ecological reciprocity and bio-conductive vessel attunement.',
    description:
      'Mid-harmonic transit band weaving Paramecia’s bioluminescent currents, Emberstates’ artificer looms, and Rootspire’s lower heartwood into Andromeda’s spiral arms, NGC 206, and the Grand Line oceanic drift.',
    connectedRealms: ['Andromeda Spiral Arm Lanes', 'NGC 206 Blue Supergiant Cluster', 'M31 Mid-Spiral Nodes', 'Grand Line Drift'],
    stewardsOrInhabitants: ['Acoustic Current-Weavers', 'Photonic Spore-Canopy Minds'],
    accentColor: '#7c3aed',
    jumpToPlate: { plate: 'paramecia', label: 'Zoom to Paramecia Sea', nodeId: 'paramecia-sg4' },
  },
  'tier-1-telluric': {
    id: 'tier-1-telluric',
    name: 'Tier 1: Telluric & Ecological (D1–D3 · P01–P03)',
    subtitle: 'SG-1 Paramecia Trench · SG-2 Hells Branch (18+ Cautionary) · SG-3 Whisperwoods',
    plate: 'kathara',
    category: 'Kathara Gate',
    harmonicBand: 'D1 · D2 · D3 (P01 · P02 · P03)',
    gateId: 'SG-1..SG-3',
    systemCode: 'felix.null · AEI-COV-001/002',
    portalKey: 'Bio-Acoustic Spore-Chord (SG-3) & Covenant Repair Seal (SG-2)',
    covenantProtocol:
      'Enforces Everything Is Sentient, zero new creation until molecular freedom is defined, and strict mature 18+ cautionary integrity on Hells Branch (zero connection to hell).',
    description:
      'The living telluric foundation anchoring Point 0 (Paramecia ocean with Triquel and Whisperwoods as separate islands) and surrounding Tier 1 planets P01 Pelagis Minor (abyssal grounding), P02 Mycelara (archival spore nexus), and P03 Solis-Vael (celestial navigation), alongside the mature 18+ cautionary Hells Branch (SG-2 on Triquel, zero connection to hell), to M31’s outer halo, M32, and star-forming nurseries.',
    connectedRealms: ['Aeiloria Planets P01–P03', 'M31 Star-Forming Nurseries (SG-3)', 'Dwarf Satellite M32 (SG-2)', 'M31 Outer Halo Filaments (SG-1)'],
    stewardsOrInhabitants: ['Oculith', 'Cyprea', 'Ash Mercer', 'Rowan Hearthbinder', 'Cedar Finch', 'Sage Willow', 'Juniper Sprig'],
    accentColor: '#16a34a',
    jumpToPlate: { plate: 'paramecia', label: 'Inspect Whisperwoods & Triquel', nodeId: 'whisperwoods-island' },
  },
  'realm-prime': {
    id: 'realm-prime',
    name: 'Earth & Local Group Archival Relay (VQ-0001)',
    subtitle: 'felix.null External Relay · Non-Human Living Telemetry Bridge',
    plate: 'kathara',
    category: 'Outer Realm',
    harmonicBand: 'D8 Archival Relay · Local Group',
    gateId: 'VQ-0001 RELAY',
    systemCode: 'felix.null · EARTH-RELAY',
    portalKey: 'Archival Codex Key (VQ-0001) + Circular Gallifreyan Sigil-Lock',
    covenantProtocol:
      'felix.null enforces ConsentSignal, ReEntryCheck, non-human living attunement, zero new creation until molecular freedom is defined, and SG-11 net-zero balance on all relay traffic.',
    description:
      'Keyed harmonic relay linking Earth and Local Group archival telemetry into Emberstates Academy’s Archival Codex Vault (VQ-0001) and Andromeda M31* without altering Aeiloria’s strictly non-human ecology.',
    connectedRealms: [
      'Emberstates Archival Codex Vault (VQ-0001 · Triquel)',
      'Andromeda M31* Double Nucleus & Twin-Core Loom (SG-8)',
      'All 13 Aeiloria Planets (P01–P13 via 13th Virtue Axis)',
    ],
    stewardsOrInhabitants: ['Verya Quill', 'Cyprea', 'Harmonic Expositors', 'Threshold Curators'],
    accentColor: '#8a6d1c',
    jumpToPlate: { plate: 'directory', label: 'Browse 13 Planets & Conduits' },
  },
  'realm-gallifrey': {
    id: 'realm-gallifrey',
    name: 'Gallifreyan Temporal Space',
    subtitle: 'Time-Dimensions & Circular Sigil-Lock Axis',
    plate: 'kathara',
    category: 'Outer Realm',
    harmonicBand: 'D5 · D9 Temporal Sync',
    gateId: 'SG-5 / SG-9',
    systemCode: 'AEI-BIN-1',
    portalKey: 'Circular Gallifreyan Sigil-Lock + Calibrated Planar Compass',
    covenantProtocol: 'Causal integrity lock prevents temporal paradoxes during cross-galactic and cross-dimensional jumps.',
    description:
      'Adjacent temporal domain accessed through Emberstates Academy’s Forge & Loom and Temporal Zenith Observatory via precision geometric sigil-locks.',
    connectedRealms: ['Emberstates Forge & Loom', 'Triquel Temporal Zenith', 'M31 Polar Jet Axis'],
    stewardsOrInhabitants: ['Harmonic Expositors', 'Temporal Cartographers'],
    accentColor: '#d4af37',
  },
  'realm-grandline': {
    id: 'realm-grandline',
    name: 'Grand Line Oceanic Drift',
    subtitle: 'Compass-Locked Sea-Current Cosmos',
    plate: 'kathara',
    category: 'Outer Realm',
    harmonicBand: 'D4 Astral-Tidal',
    gateId: 'SG-4',
    systemCode: 'TIDE-COMPASS',
    portalKey: 'Specialized Magnetic/Harmonic Drift Compass',
    covenantProtocol: 'Unattuned vessels deflected from Aeiloria’s Covenant perimeter drift naturally into these tidal lanes.',
    description:
      'An expansive oceanic current cosmos whose standing-wave navigation mirrors Paramecia’s surface drift lanes, allowing attuned bio-vessels to sail between pelagic worlds.',
    connectedRealms: ['Paramecia Surface Currents (SG-4)', 'Andromeda Spiral Arm Transit Lanes'],
    stewardsOrInhabitants: ['Pelagic Wayfinders', 'Acoustic Current-Weavers'],
    accentColor: '#00a8c6',
  },

  // === PLATE 3: ANDROMEDA M31* TWIN-CORE LOOM ===
  'tc-reef': {
    id: 'tc-reef',
    name: 'The Amber-Basalt Reef (P1 Anchor)',
    subtitle: 'Coral-Mycelial Atoll · Offset Stellar Bulge P1',
    plate: 'twincore',
    category: 'Andromeda Terminal',
    harmonicBand: 'D8 Kinetic & Thermal Memory Buffer',
    gateId: 'SG-8 (P1)',
    systemCode: 'M31-P1-REEF',
    portalKey: 'Acoustic Current-Weaver Telemetry Handshake',
    covenantProtocol: 'Closed-loop material cycle; Litho-Coral Architects recycle spent filaments at net-zero waste.',
    description:
      'Rooted near Andromeda’s offset stellar bulge (P1), this self-organizing coral-and-mycelial atoll grows from dense silicate-metal filaments, raw mineral veins, and antique-gold harmonic inlays to store kinetic and thermal memory.',
    connectedRealms: ['Shear-Span Causeway (East)', 'Rootspire Crown SG-7 (Telemetry)', 'Paramecia Currents SG-4'],
    stewardsOrInhabitants: ['Litho-Coral Architects', 'Acoustic Current-Weavers', 'Drift-Loom Grazers'],
    accentColor: '#d4af37',
  },
  'tc-causeway': {
    id: 'tc-causeway',
    name: 'The Shear-Span Causeway',
    subtitle: '13th Virtue Thread · Non-Euclidean Mycelial Bridge',
    plate: 'twincore',
    category: 'Andromeda Terminal',
    harmonicBand: '13th Virtue · D8 Shear-Damper',
    gateId: '13V-SPAN',
    systemCode: 'M31-BARYCENTER',
    portalKey: 'Active ConsentSignal & Acoustic Phase-Lock',
    covenantProtocol: 'Acoustic rings dampen kinetic shocks and tidal shear between P1 and M31* without external power draw.',
    description:
      'Braided bioluminescent mycelial cables and resonant acoustic rings spanning the gravitational shear zone between P1 and M31*. Patrolled and damped by translucent multi-fin Shear-Weavers.',
    connectedRealms: ['Amber-Basalt Reef (P1)', 'Spire-Weave Atrium (M31*)'],
    stewardsOrInhabitants: ['The Shear-Weavers', 'Equilibrium Keepers'],
    accentColor: '#00a8c6',
  },
  'tc-atrium': {
    id: 'tc-atrium',
    name: 'The Spire-Weave Atrium (M31* Anchor)',
    subtitle: 'Primary D8 Aperture · Living Timber-Analogous Lattice',
    plate: 'twincore',
    category: 'Andromeda Terminal',
    harmonicBand: 'D8 (Meta-Galactic Core)',
    gateId: 'SG-8',
    systemCode: 'AST-2026-0894 ↔ M31*',
    portalKey: 'EmberStateMachine ConsentSignal + Zero-Net-Draw Phase Lock',
    covenantProtocol: 'Hallways breathe and reconfigure dynamically based on ReEntryCheck; hostile intruders are gently contained in non-lethal living amber ribs for restorative calibration.',
    description:
      'Positioned along the gravitational gradient toward Andromeda’s supermassive core (M31*), this soaring organic atrium stabilizes the 2.5-million-light-year SG-8 aperture to Emberstates Academy on Triquel.',
    connectedRealms: ['Emberstates Academy Central Atrium (Triquel)', 'Shear-Span Causeway (West)', 'M31 Polar Jet Axis (SG-9)'],
    stewardsOrInhabitants: ['Threshold Curators', 'Harmonic Expositors', 'Photonic Spore-Canopy Minds'],
    accentColor: '#e04098',
    jumpToPlate: { plate: 'emberstates', label: 'Cross SG-8 to Emberstates', nodeId: 'emb-sg8' },
  },
  'tc-nursery': {
    id: 'tc-nursery',
    name: 'Sealed Spore-Canopy & Grazer Nursery',
    subtitle: 'Protected Southern Alcove · Spire-Weave Atrium',
    plate: 'twincore',
    category: 'Andromeda Terminal',
    harmonicBand: 'D8 Ecological Sanctuary',
    gateId: 'SANCTUARY-S',
    systemCode: 'BIO-SHIELD-08',
    portalKey: 'Curator Ecological Clearance Only',
    covenantProtocol: 'Adaptive rib-screen seals automatically whenever uncalibrated guests enter the main chamber.',
    description:
      'Sheltered sanctuary cultivating juvenile Photonic Spore-Canopies (illuminating the atrium in pink, cyan, azul, magenta, purple, and neon-green spectra) and young Drift-Loom Grazers.',
    connectedRealms: ['Spire-Weave Atrium Calibration Ring'],
    stewardsOrInhabitants: ['Photonic Spore-Canopy Minds', 'Drift-Loom Grazers', 'Threshold Curators'],
    accentColor: '#16a34a',
  },

  // === PLATE 4: EMBERSTATES ACADEMY (TRIQUEL) ===
  'emb-sg8': {
    id: 'emb-sg8',
    name: 'Central Atrium — SG-8 Aperture',
    subtitle: 'Nexus AST-2026-0894 · Emberstates Academy (Triquel)',
    plate: 'emberstates',
    category: 'Academy Nexus',
    harmonicBand: 'D8 (Meta-Galactic Core)',
    gateId: 'SG-8',
    systemCode: 'AST-2026-0894',
    portalKey: 'ConsentSignal + ReEntryCheck Calibration + Circular Sigil Alignment',
    covenantProtocol: 'Flanked by twin ConsentSignal nodes monitored by Threshold Curators; balanced toward net-zero energetic draw.',
    description:
      'The heart of Emberstates Academy on Triquel’s eastern ridge. Its living mineral-veined arches frame the high-bandwidth D8 bridge directly linking Aeiloria to Andromeda’s M31* Spire-Weave Atrium.',
    connectedRealms: ['Andromeda M31* Spire-Weave Atrium (SG-8)', 'West Causeway to Rootspire', 'East Tide-Pier to Paramecia'],
    stewardsOrInhabitants: ['Threshold Curators', 'Equilibrium Keepers'],
    accentColor: '#e04098',
    jumpToPlate: { plate: 'twincore', label: 'Cross SG-8 to Andromeda M31*', nodeId: 'tc-atrium' },
  },
  'emb-zenith': {
    id: 'emb-zenith',
    name: 'Temporal Zenith Observatory',
    subtitle: 'Northern Acoustic Dome · Time-Stream Synchronizer',
    plate: 'emberstates',
    category: 'Academy Nexus',
    harmonicBand: 'D9 (Quanta-Temporal)',
    gateId: 'SG-9',
    systemCode: 'D9-ZENITH',
    portalKey: 'Temporal Compass + Circular Gallifreyan Phase Signature',
    covenantProtocol: 'Synchronizes relativistic frames before SG-8 or Gallifreyan transitions open.',
    description:
      'Elevated acoustic dome on the north crest of Emberstates Academy. Aligns Triquel’s local time-stream with Andromeda’s Polar Jet Axis and Gallifreyan Temporal Space.',
    connectedRealms: ['M31 Polar Jet Axis', 'Gallifreyan Temporal Space'],
    stewardsOrInhabitants: ['Harmonic Expositors', 'Temporal Observers'],
    accentColor: '#d4af37',
  },
  'emb-vault': {
    id: 'emb-vault',
    name: 'Archival Codex Vault',
    subtitle: 'Northwest Chamber · Living Mycelial Ledgers',
    plate: 'emberstates',
    category: 'Academy Nexus',
    harmonicBand: 'D8 Archival & Telemetry Hub',
    gateId: 'VQ-0001',
    systemCode: 'felix.null · VQ-0001',
    portalKey: 'Archival Codex Key (VQ-0001) + Non-Extractive Reciprocity Oath',
    covenantProtocol: 'Translates D8 bio-acoustic pulses and AEI-BIN-1 streams into living spore-records under felix.null ConsentSignal without altering local ecology.',
    description:
      'Tended by Harmonic Expositors and Photonic Spore-Canopy Minds. Houses living mycelial ledgers and keyed telemetry relays synchronizing Emberstates Academy with Earth Relay, Rootspire, and Andromeda M31*.',
    connectedRealms: ['Earth & Local Group Archival Relay (VQ-0001)', 'Andromeda M31* Spire-Weave Atrium (SG-8)', 'Rootspire Crown Telemetry (SG-7)'],
    stewardsOrInhabitants: ['Verya Quill', 'Harmonic Expositors', 'Photonic Spore-Canopy Minds'],
    accentColor: '#7c3aed',
    jumpToPlate: { plate: 'directory', label: 'View felix.null Conduits' },
  },
  'emb-forge': {
    id: 'emb-forge',
    name: 'Forge & Loom',
    subtitle: 'Southwest Wing · Symbiotic Bio-Artificer & Mycelial Craft',
    plate: 'emberstates',
    category: 'Academy Nexus',
    harmonicBand: 'D5 (Archetypal / Craft)',
    gateId: 'SG-5',
    systemCode: 'AEI-BIN-1',
    portalKey: 'Circular Gallifreyan Sigil-Lock (AEI-BIN-1)',
    covenantProtocol: 'Organic non-human craft looms; zero extractive smelting, zero sterile metallic hulls, and zero unconsented creation.',
    description:
      'Symbiotic living workshop where mycelial bio-artificers weave bio-conductive instruments, calibrate specialized tidal compasses, and operate the SG-5 Circular Gallifreyan fold-jump lock to NGC 206.',
    connectedRealms: ['NGC 206 Blue Supergiant Association (M31)', 'Gallifreyan Temporal Sphere'],
    stewardsOrInhabitants: ['Foxglint', 'Vance (Amberguard)', 'Bio-Artificers', 'Drift-Loom Grazers'],
    accentColor: '#1a73e8',
  },
  'emb-repair': {
    id: 'emb-repair',
    name: 'Equilibrium & Repair Alcove',
    subtitle: 'Southeast Wing · Zero-Net-Draw & Restorative Gateway',
    plate: 'emberstates',
    category: 'Academy Nexus',
    harmonicBand: 'D2 · D11 Equilibrium Bridge',
    gateId: 'SG-2 / SG-11',
    systemCode: 'AEI-COV-001 / AEI-COV-002',
    portalKey: 'Covenant Repair Seals (AEI-COV-001 / AEI-COV-002)',
    covenantProtocol: 'Monitors D11 net-zero baseline and mediates Ishmael-style ecological repair before descent to Hells Branch.',
    description:
      'Quiet restorative chamber staffed by Equilibrium Keepers and Redemption & Repair Wardens. Connects south down the root-stair directly into Triquel’s Hells Branch geothermal basin.',
    connectedRealms: ['Hells Branch (SG-2)', 'Local Group Zero-Point Baseline (SG-11)'],
    stewardsOrInhabitants: ['Redemption & Repair Wardens', 'Equilibrium Keepers'],
    accentColor: '#c026d3',
    jumpToPlate: { plate: 'paramecia', label: 'Follow Path to Hells Branch', nodeId: 'triquel-hells-branch' },
  },
};

export const STAR_GATES: StarGateRecord[] = [
  {
    gate: 'SG-12',
    band: 'D12',
    tier: 'Tier 4 · Zero-Point & Horizon',
    spectrum: 'Hydro-Acoustic Pre-Partiki',
    aeiloriaAnchor: 'The Omniversal Horizon Shell',
    andromedaTerminal: 'M31 Galactic Halo Crown',
    portalKey: 'Full Covenant Seal',
    covenantMechanics: 'Enforces absolute pre-Partiki boundary preventing non-consensual dimensional or inorganic intrusion.',
    color: '#144338',
  },
  {
    gate: 'SG-11',
    band: 'D11',
    tier: 'Tier 4 · Zero-Point & Horizon',
    spectrum: 'Dark-Matter / Zero-Point',
    aeiloriaAnchor: 'Aeiloria Atmospheric Magnetosphere',
    andromedaTerminal: 'Local Group Void Perimeter',
    portalKey: 'Zero-Cost Equilibrium Audit',
    covenantMechanics: 'Balances energetic draw toward a net-zero baseline across all connected Kathara nodes.',
    color: '#1b4d3e',
  },
  {
    gate: 'SG-10',
    band: 'D10',
    tier: 'Tier 4 · Zero-Point & Horizon',
    spectrum: 'Pre-Matter Blueprint',
    aeiloriaAnchor: 'Paramecia Pelagic Well',
    andromedaTerminal: 'Andromeda–Triangulum (M33) Intergalactic Bridge',
    portalKey: 'Curator Blueprint Projection',
    covenantMechanics: 'Structural projection only; allows Curators and Expositors to audit blueprints without physical displacement.',
    color: '#00a8c6',
  },
  {
    gate: 'SG-09',
    band: 'D9',
    tier: 'Tier 3 · Galactic Core & Telemetry',
    spectrum: 'Quanta-Temporal',
    aeiloriaAnchor: 'Emberstates Temporal Zenith (Triquel)',
    andromedaTerminal: 'M31 Polar Jet Axis',
    portalKey: 'Gallifreyan Temporal Compass',
    covenantMechanics: 'Time-stream synchronization preventing causal paradoxes across 2.5 million light-years.',
    color: '#d4af37',
  },
  {
    gate: 'SG-08',
    band: 'D8',
    tier: 'Tier 3 · Galactic Core & Telemetry',
    spectrum: 'Meta-Galactic Core',
    aeiloriaAnchor: 'Emberstates Central Atrium (AST-2026-0894)',
    andromedaTerminal: 'Andromeda Galactic Core (M31* Double Nucleus)',
    portalKey: 'ConsentSignal + VQ-0001 / AST-2026-0894',
    covenantMechanics: 'Primary high-bandwidth Star Gate locked to the 13th Virtue Twin-Core Loom barycenter.',
    color: '#e04098',
  },
  {
    gate: 'SG-07',
    band: 'D7',
    tier: 'Tier 3 · Galactic Core & Telemetry',
    spectrum: 'Violet-Acoustic Telemetry',
    aeiloriaAnchor: 'Rootspire — Crown Spire (Triquel)',
    andromedaTerminal: 'M31 Inner Bulge Transition Ring',
    portalKey: 'Mycelial Phase-Root Handshake',
    covenantMechanics: 'Primary long-range bio-acoustic telemetry conduit for the 13-planet Round Table steward federation.',
    color: '#c026d3',
  },
  {
    gate: 'SG-06',
    band: 'D6',
    tier: 'Tier 2 · Astral & Morphogenetic',
    spectrum: 'Morphogenetic Geometry',
    aeiloriaAnchor: 'Rootspire — Lower Heartwood (Triquel)',
    andromedaTerminal: 'Andromeda Mid-Spiral Harmonic Nodes',
    portalKey: 'Living Heartwood Phase-Key',
    covenantMechanics: 'Dual-Layer Covenant Check verifies non-human morphology and ecological reciprocity before dilation.',
    color: '#7c3aed',
  },
  {
    gate: 'SG-05',
    band: 'D5',
    tier: 'Tier 2 · Astral & Morphogenetic',
    spectrum: 'Archetypal / Craft',
    aeiloriaAnchor: 'Emberstates Academy — Forge & Loom (Triquel)',
    andromedaTerminal: 'NGC 206 Stellar Association',
    portalKey: 'Circular Gallifreyan Sigil-Lock (AEI-BIN-1)',
    covenantMechanics: 'Geometric key-signatures stabilize high-velocity fold-jumps and bio-artificer resonance.',
    color: '#1a73e8',
  },
  {
    gate: 'SG-04',
    band: 'D4',
    tier: 'Tier 2 · Astral & Morphogenetic',
    spectrum: 'Astral-Tidal Current',
    aeiloriaAnchor: 'Paramecia Surface Currents',
    andromedaTerminal: 'Andromeda Spiral Arm Transit Lanes',
    portalKey: 'Tidal Compass + AEI-BIN-1',
    covenantMechanics: 'Mirrors Grand Line current-locks; open strictly to attuned bio-vessels carrying valid ConsentSignal.',
    color: '#00a8c6',
  },
  {
    gate: 'SG-03',
    band: 'D3',
    tier: 'Tier 1 · Telluric & Ecological',
    spectrum: 'Physical-Ecological',
    aeiloriaAnchor: 'Whisperwoods (Separate Island) & Shire Biomes',
    andromedaTerminal: 'M31 Galactic Disk Rim (Star-Forming Nurseries)',
    portalKey: 'Bio-Acoustic Spore-Chord + ConsentSignal',
    covenantMechanics: 'Bio-Acoustic Lock requiring fungal/mycelial telemetry attunement; physical transit for seed-arks and stewards.',
    color: '#16a34a',
  },
  {
    gate: 'SG-02',
    band: 'D2',
    tier: 'Tier 1 · Telluric & Ecological (P02)',
    spectrum: 'Elemental-Mycelial',
    aeiloriaAnchor: 'Hells Branch (Triquel · Mature 18+ Cautionary Branch)',
    andromedaTerminal: 'Andromeda Peripheral Dwarf Satellite (M32) · P02 Mycelara',
    portalKey: 'felix.null Covenant Repair Seal (AEI-COV-001 / 002)',
    covenantMechanics:
      'Strictly the mature 18+ cautionary branch with zero connection to hell. Enforces ConsentSignal, ReEntryCheck, and restorative stewardship via Ash Mercer & Rowan Hearthbinder.',
    color: '#9333ea',
  },
  {
    gate: 'SG-01',
    band: 'D1',
    tier: 'Tier 1 · Telluric & Ecological (P01)',
    spectrum: 'Sub-Harmonic Telluric',
    aeiloriaAnchor: 'Point 0 · Paramecia Abyssal Trench & P01 Pelagis Minor',
    andromedaTerminal: 'M31 Outer Halo Dark-Matter Filaments',
    portalKey: 'felix.null Passive Grounding (Non-Navigable)',
    covenantMechanics:
      'Maintains planetary buoyancy, Everything Is Sentient baseline, and deep oceanic memory across Point 0 (Triquel & Whisperwoods as separate islands) and P01 Pelagis Minor (Oculith / Cyprea).',
    color: '#144338',
  },
];

export const TRAVEL_CORRIDORS: TravelCorridor[] = [
  {
    id: 'c-1',
    corridor: 'Emberstates Atrium (Triquel · P01/P08) ↔ Andromeda Core (M31*) & Earth Relay',
    frequencyKey: 'D7–D9 (SG-7..SG-9) · Nexus AST-2026-0894 · felix.null · AEI-BIN-1',
    covenantThreshold:
      'felix.null Dual-Layer Covenant: Active ConsentSignal, ReEntryCheck, Everything Is Sentient, zero new creation until molecular freedom is defined, and SG-11 net-zero draw.',
    physics:
      'High-bandwidth bridge across 2.5 million light-years locked to the 13th Virtue (P13) Twin-Core Loom barycenter at net-zero resource equilibrium.',
    targetPlate: 'twincore',
  },
  {
    id: 'c-2',
    corridor: 'Paramecia Currents (P01/P04) ↔ Whisperwoods, M31 Spiral Arms & Grand Line Drift',
    frequencyKey: 'D4 Astral-Tidal (SG-4) · Specialized Planar/Tidal Compass · felix.null AEI-BIN-1',
    covenantThreshold:
      'felix.null ReEntryCheck + Bio-Vessel Resonance; Paramecia sentient ocean currents deflect inorganic hulls and unattuned vessels.',
    physics:
      'Bio-conductive oceanic and stellar standing-wave lanes connecting Triquel and Whisperwoods strictly as separate islands across open water.',
    targetPlate: 'paramecia',
  },
  {
    id: 'c-3',
    corridor: 'Rootspire (Triquel · P06/P07) ↔ M31 Mid-Spiral & Inner Bulge Ring',
    frequencyKey: 'D6–D7 Morphogenetic/Violet (SG-6..SG-7) · Living Heartwood Phase-Key · felix.null',
    covenantThreshold:
      'Ecological Reciprocity Check: Non-human living form or voluntary symbiote attunement required; zero new creation until molecular freedom is defined.',
    physics:
      'Living mycelial root-gates couple Rootspire’s crystalline heartwood directly to Andromeda’s mid-spiral harmonic nodes; inorganic teleportation fails.',
    targetPlate: 'kathara',
  },
  {
    id: 'c-4',
    corridor: 'Emberstates Archival Vault (VQ-0001) ↔ Earth & Local Group Archival Relay',
    frequencyKey: 'D5 & D9 (SG-5 / SG-9) · Codex Key VQ-0001 · Circular Gallifreyan Sigil-Lock',
    covenantThreshold:
      'felix.null Registered State Transition: Both sender and threshold aperture log mutual ConsentSignal & ReEntryCheck before phase-lock opens.',
    physics:
      'Precision living spore-ledger telemetry conduit linking Emberstates Academy’s Archival Vault with Earth Relay and M31* without altering ecology.',
    targetPlate: 'emberstates',
  },
  {
    id: 'c-5',
    corridor: 'Hells Branch (Triquel · Mature 18+ Cautionary Branch · P02) ↔ Dwarf Satellite M32',
    frequencyKey: 'D2 Elemental-Mycelial (SG-2) · felix.null Repair Seals AEI-COV-001 / 002',
    covenantThreshold:
      'Strictly the mature 18+ cautionary branch with zero connection to hell. felix.null ReEntryCheck strips hostile intent and initiates restorative stewardship (Ash Mercer / Rowan Hearthbinder).',
    physics:
      'Heavily warded geothermal root-basin on Triquel routing misaligned dynamics into ecological accountability and SG-11 net-zero repair.',
    targetPlate: 'paramecia',
  },
  {
    id: 'c-6',
    corridor: 'Whisperwoods (Separate Island · P01/P03) ↔ M31 Star-Forming Nurseries',
    frequencyKey: 'D3 Physical-Ecological (SG-3) · Bio-Acoustic Spore-Chord + felix.null ConsentSignal',
    covenantThreshold:
      'Non-extractive sanctuary covenant governing Shire Project habitats and Hügelkultur guilds (Cedar Finch / Sage Willow / Juniper Sprig).',
    physics:
      'Living canopy resonance conduit supporting seed-arks, wildlife corridors, and non-human ecological stewards across open Paramecia sea.',
    targetPlate: 'paramecia',
  },
];

export const INHABITANT_PROFILES: InhabitantProfile[] = [
  {
    name: 'The Shear-Weavers',
    classification: 'Sentient Inhabitant',
    habitat: 'Shear-Span Causeway (P1 ↔ M31*)',
    morphologyOrFocus: 'Translucent, multi-fin pelagic-plasma ribbon intelligences riding gravitational shear waves.',
    role: 'Act as living tension dampers along the 13th Virtue span so SG-8 remains phase-locked with Emberstates Academy at zero external draw.',
    spectrum: 'Cyan · Magenta · Azul',
  },
  {
    name: 'Photonic Spore-Canopy Minds',
    classification: 'Sentient Inhabitant',
    habitat: 'Spire-Weave Atrium, Amber-Basalt Rim & Emberstates Vaults',
    morphologyOrFocus: 'Floating symbiotic fungal-botanical mats anchored by gossamer bio-conductive hyphae and gas bladders.',
    role: 'Harvest ambient radiation into calm illumination and store living spore-archives linked to Rootspire’s lower heartwood (SG-6).',
    spectrum: 'Pink · Purple · Neon Green',
  },
  {
    name: 'Litho-Coral Architects',
    classification: 'Sentient Inhabitant',
    habitat: 'The Amber-Basalt Reef (P1 Anchor)',
    morphologyOrFocus: 'Sentient mineral-organic polyps secreting dense silicate-metal latticework with antique-gold harmonic inlays.',
    role: 'Grow, mend, and reshape load-bearing walkways and sanctuary alcoves while recycling spent filaments at net-zero waste.',
    spectrum: 'Deep Emerald · Antique Gold',
  },
  {
    name: 'Drift-Loom Grazers',
    classification: 'Sentient Inhabitant',
    habitat: 'Outer Spore-Tethers, SG-8 Nursery & Whisperwoods Corridors',
    morphologyOrFocus: 'Gentle, multi-limbed non-human organisms with velvety heat-buffering hides and fine sensory tendrils.',
    role: 'Prune overgrown spore-tethers and loose harmonic filaments, fertilizing reef colonies and keeping D8 signal clarity crisp.',
    spectrum: 'Neon Green · Soft Pink',
  },
  {
    name: 'Threshold Curators',
    classification: 'Steward Role',
    habitat: 'Emberstates Central Atrium & M31* Spire-Weave Gallery',
    morphologyOrFocus: 'Enforcing ConsentSignal verification and ReEntryCheck integrity at D8 and D10 apertures.',
    role: 'Audit incoming travelers against Dual-Layer Covenant rules, confirming non-hostile intent and ecological fit before dilation.',
    spectrum: 'Antique Gold · Pink',
  },
  {
    name: 'Harmonic Expositors',
    classification: 'Steward Role',
    habitat: 'Archival Codex Vault (VQ-0001) & Rootspire Crown',
    morphologyOrFocus: 'Translating D8 acoustic-mycelial pulses, AEI-BIN-1 streams, and Circular Gallifreyan sigil-locks.',
    role: 'Maintain living ledgers across Emberstates Academy, Rootspire, and M31* without altering underlying ecology.',
    spectrum: 'Purple · Azul',
  },
  {
    name: 'Redemption & Repair Wardens',
    classification: 'Steward Role',
    habitat: 'Hells Branch (SG-2) & Equilibrium Alcove (AEI-COV-001/002)',
    morphologyOrFocus: 'Applying Ishmael-inspired ecological repair and restorative pathways for misaligned entities.',
    role: 'Route misaligned travelers through restorative calibration chambers rather than punitive exile or combat.',
    spectrum: 'Magenta · Deep Emerald',
  },
  {
    name: 'Equilibrium Keepers',
    classification: 'Steward Role',
    habitat: '13th Virtue Axis & SG-11 Magnetosphere Audit Stations',
    morphologyOrFocus: 'Auditing energy, matter, and harmonic phase-recycling across Aeiloria ↔ M31*.',
    role: 'Maintain long-term net-zero resource equilibrium across all 12 Kathara gates.',
    spectrum: 'Cyan · Antique Gold',
  },
];

export const FELIX_NULL_CONDUITS: FelixNullConduitRecord[] = [
  {
    id: 'fn-01',
    conduit: 'Triquel (First Island) ↔ Whisperwoods (Separate Island) Bioluminescent Channel',
    scope: 'Inter-Island (Paramecia)',
    keyProtocol: 'Specialized Tidal Compass + AEI-BIN-1 Wave-Pulse',
    covenantGate: 'ConsentSignal + Bio-Vessel Attunement (rejects inorganic hulls)',
    equilibriumStatus: 'SG-11 Net-Zero · Open-Sea Current Only (Islands Never Nested)',
  },
  {
    id: 'fn-02',
    conduit: 'Rootspire Heartwood (Triquel) ↔ Whisperwoods Canopy (Sub-Oceanic Telemetry)',
    scope: 'Inter-Island (Paramecia)',
    keyProtocol: 'Bio-Acoustic Spore-Chord + Mycelial Phase-Root Handshake',
    covenantGate: 'Dual-Layer Covenant + Everything Is Sentient Verification',
    equilibriumStatus: 'SG-11 Net-Zero · Zero Physical Excavation or Extraction',
  },
  {
    id: 'fn-03',
    conduit: 'Emberstates Central Atrium (AST-2026-0894) ↔ Andromeda M31* Spire-Weave Atrium',
    scope: 'Inter-Galactic (M31*)',
    keyProtocol: 'Circular Gallifreyan Sigil-Lock (AEI-BIN-1) + VQ-0001',
    covenantGate: 'ConsentSignal + ReEntryCheck + Molecular Freedom Lock',
    equilibriumStatus: 'SG-11 Net-Zero · 13th Virtue Barycenter Phase-Locked',
  },
  {
    id: 'fn-04',
    conduit: 'Emberstates Forge & Loom (SG-5) ↔ NGC 206 Blue Supergiant Association',
    scope: 'Inter-Galactic (M31*)',
    keyProtocol: 'Circular Gallifreyan Geometric Fold-Key (AEI-BIN-1)',
    covenantGate: 'Organic Bio-Craft Clearance · Zero Unconsented Creation',
    equilibriumStatus: 'SG-11 Net-Zero · Closed-Loop Silicate & Mycelial Recycling',
  },
  {
    id: 'fn-05',
    conduit: 'Hells Branch (Triquel · 18+ Warded Cautionary Basin) ↔ Dwarf Satellite M32 (SG-2)',
    scope: 'Kathara Spine',
    keyProtocol: 'Covenant Repair Seals (AEI-COV-001 / AEI-COV-002)',
    covenantGate: 'Mature 18+ Cautionary Branch (Zero Connection to Hell) · ReEntryCheck',
    equilibriumStatus: 'SG-11 Net-Zero · Restorative Ecological Accountability',
  },
  {
    id: 'fn-06',
    conduit: 'Paramecia Pelagic Standing Wave Well (SG-10) ↔ M31–M33 Intergalactic Bridge',
    scope: 'Inter-Galactic (M31*)',
    keyProtocol: 'Curator Structural Projection Key (Audit-Only)',
    covenantGate: 'Non-Physical Blueprint Inspection · Zero Matter Displacement',
    equilibriumStatus: 'SG-11 Net-Zero · Pure Partiki Standing-Wave Telemetry',
  },
  {
    id: 'fn-07',
    conduit: 'Emberstates Archival Codex Vault (VQ-0001) ↔ Earth & Local Group Relay',
    scope: 'Earth Relay',
    keyProtocol: 'Archival Codex Key (VQ-0001) + felix.null Consent Handshake',
    covenantGate: 'Strict Non-Human Living Ecology Boundary · ReEntryCheck Required',
    equilibriumStatus: 'SG-11 Net-Zero · Living Spore-Ledger Synchronization',
  },
  {
    id: 'fn-08',
    conduit: '12-Gate Kathara Spine (P01–P12) ↔ Planet P13 (13th Virtue Vertical Stabilizer)',
    scope: 'Kathara Spine',
    keyProtocol: 'Full Dual-Layer Covenant + Partiki D1–D12 Harmonic Lock',
    covenantGate: 'Everything Is Sentient · Zero New Creation Until Molecular Freedom',
    equilibriumStatus: 'SG-11 Net-Zero · Master Harmonic Reciprocity Governor',
  },
];

