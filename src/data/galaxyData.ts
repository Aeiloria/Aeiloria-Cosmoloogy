import { PlateId } from './atlasData';

export interface GalaxyLandmark {
  id: string;
  name: string;
  shortLabel: string;
  gateId: string;
  harmonicBand: string;
  systemCode: string;
  position: [number, number, number];
  cameraOffset: [number, number, number];
  accentHex: string;
  portalKey: string;
  covenantProtocol: string;
  summary: string;
  stewards: string;
  linkedPlate?: {
    plate: PlateId;
    nodeId?: string;
    label: string;
  };
}

export const GALAXY_OVERVIEW_CAMERA = {
  position: [0, 30, 58] as [number, number, number],
  target: [0, 6.5, 0] as [number, number, number],
};

export const GALAXY_LANDMARKS: GalaxyLandmark[] = [
  {
    id: 'aeiloria-cosmos',
    name: 'Point 0 (Zero Stillness Core) — Paramecia, Triquel & Whisperwoods',
    shortLabel: 'Point 0',
    gateId: 'POINT-0 · PARAMECIA',
    harmonicBand: 'Origin Core · Surrounded by 13 Planets (P01–P13)',
    systemCode: 'felix.null · POINT-0',
    position: [0, 0, 0],
    cameraOffset: [10.5, 7.2, 15.5],
    accentHex: '#00cfe8',
    portalKey: 'felix.null Dual-Layer Covenant + Mutual ConsentSignal & Veyr ReEntryCheck',
    covenantProtocol:
      'Everything Is Sentient; strictly non-human living architecture (zero humans, zero New Age tropes). Enforces zero new creation until molecular freedom is defined and SG-11 net-zero equilibrium.',
    summary:
      'The central origin world ("Zero Stillness Core") of Aeiloria, holding Paramecia (sentient primordial ocean) with Triquel (Rootspire, Emberstates Academy AST-2026-0894, Hells Branch 18+) and Whisperwoods rising strictly as two separate islands across open water, orbited by all 13 cosmic planets.',
    stewards: 'Round Table Steward Federation (13 Stewards) via felix.null',
    linkedPlate: {
      plate: 'paramecia',
      nodeId: 'whisperwoods-island',
      label: 'Open Paramecia Sea Chart',
    },
  },
  {
    id: 'm31-core',
    name: 'Andromeda M31* Double Nucleus & Twin-Core Loom',
    shortLabel: 'M31* Core',
    gateId: 'SG-8 · SG-9 · P08',
    harmonicBand: 'D8 Meta-Galactic Core · D9 Polar Jet',
    systemCode: 'felix.null · AST-2026-0894 ↔ M31*',
    position: [0, 22.5, 0],
    cameraOffset: [0, 7.5, 16.5],
    accentHex: '#e04098',
    portalKey: 'felix.null ConsentSignal + ReEntryCheck · VQ-0001 / AST-2026-0894',
    covenantProtocol:
      'Orchestrated by felix.null across Point 0, the 13 cosmic planets, Andromeda M31* (SG-8), and Earth Relay: enforces Everything Is Sentient, Molecular Freedom Lock, and SG-11 net-zero draw.',
    summary:
      'Andromeda’s dual-nucleus terminal linked to Point 0 and P13 Cyprea-Prime via the 12-Gate Kathara Spine. Anchored by living non-human silicate-coral and timber-analogous architecture where Shear-Weavers dampen tidal shear at net-zero equilibrium.',
    stewards: 'Juniper Sprig (P08) · Cyprea (P13) · Verya Quill (P02) · Shear-Weavers',
    linkedPlate: {
      plate: 'twincore',
      nodeId: 'tc-atrium',
      label: 'Open Twin-Core Loom Plate',
    },
  },
  {
    id: 'kathara-spine',
    name: '12-Gate Kathara Harmonic Spine & 13th Virtue',
    shortLabel: 'Kathara Spine',
    gateId: 'SG-1..SG-12 · 13V',
    harmonicBand: 'D1–D12 Partiki Harmonic Physics + 13th Virtue',
    systemCode: '13V-KETHERIC-LOCK',
    position: [0, 11.4, 0],
    cameraOffset: [16, 4.5, 22],
    accentHex: '#d4af37',
    portalKey: 'Tiered D1–D12 Partiki Keys · SG-11 Net-Zero Audit (Foxglint)',
    covenantProtocol:
      'Phase-locks Point 0 and the 13 surrounding planets to Andromeda M31*’s twin-nucleus barycenter across 2.5 million light-years under strict Dual-Layer Covenant gating.',
    summary:
      'Vertical luminous axis uniting Point 0 ("Zero Stillness Core"), P13 Cyprea-Prime (13th Virtue), and all 12 Star Gate bands up into the Andromeda M31* Twin-Core terminal.',
    stewards: 'Cyprea (P13) · Foxglint (P11) · Oculith (P12)',
    linkedPlate: {
      plate: 'kathara',
      nodeId: 'virtue-13',
      label: 'Open Kathara Spine Plate',
    },
  },
  {
    id: 'ngc-206',
    name: 'NGC 206 Stellar Association',
    shortLabel: 'NGC 206',
    gateId: 'SG-5 · P05',
    harmonicBand: 'D5 Canopy Breath & Living Craft',
    systemCode: 'AEI-BIN-1',
    position: [-25, 4.5, 15.5],
    cameraOffset: [-8, 6, 13],
    accentHex: '#1a73e8',
    portalKey: 'Circular Gallifreyan Sigil-Lock (AEI-BIN-1)',
    covenantProtocol:
      'Geometric key-signatures stabilize high-velocity fold-jumps between Emberstates Forge & Loom (Triquel), P05 Sylphora, P07 Amberforge, and Andromeda’s brightest star cloud.',
    summary:
      'A blazing association of young blue supergiants nestled along Andromeda’s southwestern spiral arm, encircled by antique-gold Circular Gallifreyan temporal gimbals.',
    stewards: 'Cedar Finch (P05) · Vance / Amberguard (P07) · Bio-Artificers',
    linkedPlate: {
      plate: 'emberstates',
      nodeId: 'emb-forge',
      label: 'Open Emberstates Forge & Loom',
    },
  },
  {
    id: 'm31-nurseries',
    name: 'M31 Spiral Disk Star-Forming Nurseries',
    shortLabel: 'Nurseries',
    gateId: 'SG-3 · P03',
    harmonicBand: 'D3 Harmonic Radiance & Ecological Sanctuary',
    systemCode: 'SG-3 / BIO-CHORD',
    position: [24, 3.2, 13],
    cameraOffset: [9, 6, 13],
    accentHex: '#22c55e',
    portalKey: 'Bio-Acoustic Spore-Chord + ConsentSignal',
    covenantProtocol:
      'Non-extractive sanctuary conduit linking Whisperwoods’ separate-island canopy on Point 0 and P03 Solis-Vael to M31’s luminous H-II star cradles.',
    summary:
      'Radiant pink and emerald-teal nebular nurseries curving along Andromeda’s spiral rim where seed-arks and non-human ecological stewards exchange harmonic telemetry.',
    stewards: 'Orion Vale (P03) · Sage Willow (P06) · Shire Project Stewards',
    linkedPlate: {
      plate: 'paramecia',
      nodeId: 'whisperwoods-island',
      label: 'Inspect Whisperwoods Island',
    },
  },
  {
    id: 'm32-satellite',
    name: 'Andromeda Peripheral Dwarf Satellite (M32)',
    shortLabel: 'M32 Satellite',
    gateId: 'SG-2 · P02',
    harmonicBand: 'D2 Spore Resonance',
    systemCode: 'felix.null · AEI-COV-001/002',
    position: [-18, -8.5, -16],
    cameraOffset: [-7, 4.5, 13.5],
    accentHex: '#c026d3',
    portalKey: 'felix.null Covenant Repair Seal (AEI-COV-001 / AEI-COV-002)',
    covenantProtocol:
      'Linked to Hells Branch on Triquel (Point 0)—strictly the mature 18+ cautionary branch with zero connection to hell. Enforces ConsentSignal, Veyr’s ReEntryCheck, and restorative stewardship.',
    summary:
      'Compact elliptical dwarf galaxy orbiting beneath the cosmic plane, anchored to P02 Mycelara, P04 Umbrath, and Triquel’s mature 18+ cautionary Hells Branch basin (zero hell connection).',
    stewards: 'Verya Quill (P02) · Veyr Blackthorne (P04) · Ash Mercer (P09)',
    linkedPlate: {
      plate: 'paramecia',
      nodeId: 'triquel-hells-branch',
      label: 'Inspect Hells Branch (18+ Cautionary)',
    },
  },
  {
    id: 'm33-bridge',
    name: 'M31–M33 Intergalactic Bridge & Triangulum',
    shortLabel: 'M33 Bridge',
    gateId: 'SG-10 · P10',
    harmonicBand: 'D10 Covenant & Kinship Blueprint',
    systemCode: 'felix.null · D10-PELAGIC-WELL',
    position: [32, 6.5, -18],
    cameraOffset: [10, 7, 16],
    accentHex: '#00b8d4',
    portalKey: 'felix.null Curator Structural Projection (Non-Physical Audit Only)',
    covenantProtocol:
      'Anchored to P10 Hearthbind and Paramecia’s Pelagic Standing Wave Well on Point 0; permits structural blueprint auditing without physical displacement.',
    summary:
      'A sweeping hydrogen and bio-conductive telemetry stream arching across intergalactic space from Andromeda’s outer halo to the Triangulum spiral galaxy (M33).',
    stewards: 'Rowan Hearthbinder (P10) · Oculith (P12) · Threshold Curators',
    linkedPlate: {
      plate: 'paramecia',
      nodeId: 'paramecia-sg10',
      label: 'Inspect Paramecia Pelagic Well',
    },
  },
  {
    id: 'prime-relay',
    name: 'Earth & Local Group Archival Relay (VQ-0001)',
    shortLabel: 'Earth Relay',
    gateId: 'VQ-0001 · EARTH RELAY',
    harmonicBand: 'D8 Archival Telemetry · Local Group',
    systemCode: 'felix.null · EARTH-RELAY',
    position: [-28, 16.5, -17],
    cameraOffset: [-8, 5, 14.5],
    accentHex: '#d4af37',
    portalKey: 'felix.null Archival Codex Key (VQ-0001) · ConsentSignal & ReEntryCheck',
    covenantProtocol:
      'felix.null orchestrates ConsentSignal, ReEntryCheck, Everything Is Sentient, zero new creation until molecular freedom is defined, and SG-11 net-zero balance across Earth Relay, M31*, Point 0, and all 13 planets.',
    summary:
      'A gleaming antique-gold bio-acoustic relay beacon linking Earth and Local Group archival telemetry toward Emberstates Academy (VQ-0001) without altering Aeiloria’s strictly non-human living ecology.',
    stewards: 'Verya Quill (P02) · Cyprea (P13) · Foxglint (P11)',
    linkedPlate: {
      plate: 'directory',
      label: 'Browse 13 Planets & Conduits',
    },
  },
];
