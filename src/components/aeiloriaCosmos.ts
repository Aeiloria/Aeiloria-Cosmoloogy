import type { PlateId } from '../data/atlasData';

export type StarGateAnchor =
  | 'SG-1'
  | 'SG-2'
  | 'SG-3'
  | 'SG-4'
  | 'SG-5'
  | 'SG-6'
  | 'SG-7'
  | 'SG-8'
  | 'SG-9'
  | 'SG-10'
  | 'SG-11'
  | 'SG-12'
  | '13th Virtue';

export type CovenantSignal = 'CONSENTED' | 'PAUSED' | 'WARDED';

export interface ReEntryGateCheck {
  had_water: boolean;
  stretched: boolean;
  calmed_down: boolean;
  reviewed: boolean;
}

export interface CovenantStatus {
  consentSignal: CovenantSignal;
  reEntryCheck: ReEntryGateCheck;
  molecularFreedomLock: 'LOCKED_VERIFIED' | 'CALIBRATING';
  covenantCode: 'AEI-COV-001' | 'AEI-COV-002';
}

export interface BiomeTelemetry {
  primaryBiome: string;
  mycelialResonanceHz: number;
  moistureEquilibriumPct: number;
  thermalDeltaC: number;
  netZeroBalanceIndex: number; // 0.00 target at SG-11 net-zero equilibrium
}

export interface StewardProfile {
  name: string;
  alternateDesignation?: string;
  role: string;
}

export interface AeiloriaPlanet {
  id: string;
  indexNumber: number;
  name: string;
  virtueOrGateLabel: string;
  starGateAnchor: StarGateAnchor;
  partikiHarmonicBand: string;
  cosmicRole: string;
  tier: string;
  steward: StewardProfile;
  biomeTelemetry: BiomeTelemetry;
  covenantStatus: CovenantStatus;
  nonHumanArchitectureNotes: string;
  accentColor: string;
  galaxyPosition: [number, number, number];
  linkedPlate: PlateId;
  linkedNodeId: string;
  andromedaLink: string;
}

export type AeiloriaCosmosPlanet = AeiloriaPlanet;

export const POINT_ZERO_ORIGIN = {
  id: 'POINT-0',
  name: 'Point 0 (Zero Stillness Core)',
  ocean: 'Paramecia',
  summary:
    'Central origin world of Aeiloria holding Paramecia—the vast, sentient primordial ocean—and two distinct, separate islands across open Paramecia waters: Triquel and Whisperwoods.',
  islands: [
    {
      name: 'Triquel',
      role: 'First Island',
      landmarks: [
        'Rootspire',
        'Emberstates Academy (Nexus AST-2026-0894)',
        'Hells Branch (18+ warded cautionary borderland, zero hell connection)',
      ],
    },
    {
      name: 'Whisperwoods',
      role: 'Separate Sanctuary Island across Paramecia',
      landmarks: [
        'Sentient Canopy',
        'The Shire Project Biomes',
        'Wildlife Corridors',
        'Terraced Hügelkultur Guilds',
      ],
    },
  ],
} as const;

export const AEILORIA_COSMOS_PLANETS: AeiloriaPlanet[] = [
  {
    id: 'P01',
    indexNumber: 1,
    name: 'Pelagis Minor',
    virtueOrGateLabel: 'Threshold Stillness',
    starGateAnchor: 'SG-1',
    partikiHarmonicBand: 'D1-Partiki-01',
    cosmicRole:
      'Inner orbital anchor harmonizing Point 0 tidal basins with M31 outer halo filaments',
    tier: 'Tier 1 · Telluric & Ecological',
    steward: {
      name: 'felix.null',
      role: 'Origin Sentinel & Molecular Freedom Lock Steward',
    },
    biomeTelemetry: {
      primaryBiome:
        'Bioluminescent tidal shoals, self-regulating current basins, and crystalline reef arches',
      mycelialResonanceHz: 118.4,
      moistureEquilibriumPct: 98.2,
      thermalDeltaC: 0.1,
      netZeroBalanceIndex: 0.0,
    },
    covenantStatus: {
      consentSignal: 'CONSENTED',
      reEntryCheck: {
        had_water: true,
        stretched: true,
        calmed_down: true,
        reviewed: true,
      },
      molecularFreedomLock: 'LOCKED_VERIFIED',
      covenantCode: 'AEI-COV-001',
    },
    nonHumanArchitectureNotes:
      'Living coral-lattice tide gates and responsive hydro-current channels with zero human structures.',
    accentColor: '#00a8c6',
    galaxyPosition: [10.5, -0.8, 0.0],
    linkedPlate: 'paramecia',
    linkedNodeId: 'paramecia-sea',
    andromedaLink: 'M31 Outer Halo Dark-Matter Filaments (SG-1)',
  },
  {
    id: 'P02',
    indexNumber: 2,
    name: 'Mycelara',
    virtueOrGateLabel: 'Spore Resonance',
    starGateAnchor: 'SG-2',
    partikiHarmonicBand: 'D2-Partiki-02',
    cosmicRole:
      'Bio-conductive archival world bridging Point 0 mycelial currents to M32 dwarf satellite',
    tier: 'Tier 1 · Telluric & Ecological',
    steward: {
      name: 'Verya Quill',
      role: 'Glyph Chronicler & Archival Signal Steward',
    },
    biomeTelemetry: {
      primaryBiome:
        'Subterranean bio-conductive fungal webs, glowing spore-groves, and living parchment canopies',
      mycelialResonanceHz: 142.8,
      moistureEquilibriumPct: 84.5,
      thermalDeltaC: -0.2,
      netZeroBalanceIndex: 0.01,
    },
    covenantStatus: {
      consentSignal: 'CONSENTED',
      reEntryCheck: {
        had_water: true,
        stretched: true,
        calmed_down: true,
        reviewed: true,
      },
      molecularFreedomLock: 'LOCKED_VERIFIED',
      covenantCode: 'AEI-COV-001',
    },
    nonHumanArchitectureNotes:
      'Sentient spore-vaults and self-indexing fungal filament conduits.',
    accentColor: '#9333ea',
    galaxyPosition: [0.0, 0.9, 10.5],
    linkedPlate: 'emberstates',
    linkedNodeId: 'emb-vault',
    andromedaLink: 'Andromeda Peripheral Dwarf Satellite M32 (SG-2)',
  },
  {
    id: 'P03',
    indexNumber: 3,
    name: 'Solis-Vael',
    virtueOrGateLabel: 'Harmonic Radiance',
    starGateAnchor: 'SG-3',
    partikiHarmonicBand: 'D3-Partiki-03',
    cosmicRole:
      'Celestial cartography world relaying star-line bearings between Point 0 and M31 disk nurseries',
    tier: 'Tier 1 · Telluric & Ecological',
    steward: {
      name: 'Orion Vale',
      role: 'Celestial Cartographer & Star-Line Steward',
    },
    biomeTelemetry: {
      primaryBiome:
        'High-altitude prism-reed steppes, solar-reflective mineral terraces, and wind-harp ridges',
      mycelialResonanceHz: 164.0,
      moistureEquilibriumPct: 52.0,
      thermalDeltaC: 0.4,
      netZeroBalanceIndex: 0.0,
    },
    covenantStatus: {
      consentSignal: 'CONSENTED',
      reEntryCheck: {
        had_water: true,
        stretched: true,
        calmed_down: true,
        reviewed: true,
      },
      molecularFreedomLock: 'LOCKED_VERIFIED',
      covenantCode: 'AEI-COV-002',
    },
    nonHumanArchitectureNotes:
      'Acoustic wind-reed towers and mineral refraction lenses tuned to cosmic conduits.',
    accentColor: '#eab308',
    galaxyPosition: [-10.5, -0.6, 0.0],
    linkedPlate: 'paramecia',
    linkedNodeId: 'paramecia-sg4',
    andromedaLink: 'M31 Galactic Disk Rim Star-Forming Nurseries (SG-3)',
  },
  {
    id: 'P04',
    indexNumber: 4,
    name: 'Umbrath',
    virtueOrGateLabel: 'Warded Shadow-Threshold',
    starGateAnchor: 'SG-4',
    partikiHarmonicBand: 'D4-Partiki-04',
    cosmicRole:
      'Boundary threshold world enforcing restorative de-escalation and Veyr’s four-part ReEntryCheck',
    tier: 'Tier 2 · Astral & Morphogenetic',
    steward: {
      name: 'Veyr / Veyr Blackthorne',
      role: 'Boundary Warden & Re-Entry Gatekeeper',
    },
    biomeTelemetry: {
      primaryBiome:
        'Deep twilight moss-basalt caverns, mist-veiled thorn-weirs, and quiet recovery hollows',
      mycelialResonanceHz: 96.5,
      moistureEquilibriumPct: 89.0,
      thermalDeltaC: -0.6,
      netZeroBalanceIndex: 0.0,
    },
    covenantStatus: {
      consentSignal: 'WARDED',
      reEntryCheck: {
        had_water: true,
        stretched: true,
        calmed_down: true,
        reviewed: false,
      },
      molecularFreedomLock: 'LOCKED_VERIFIED',
      covenantCode: 'AEI-COV-002',
    },
    nonHumanArchitectureNotes:
      'Living basalt-and-bramble threshold arches enforcing voluntary de-escalation and re-entry checks.',
    accentColor: '#7c3aed',
    galaxyPosition: [0.0, 1.0, -10.5],
    linkedPlate: 'paramecia',
    linkedNodeId: 'triquel-hells-branch',
    andromedaLink: 'Andromeda Spiral Arm Transit Lanes (SG-4)',
  },
  {
    id: 'P05',
    indexNumber: 5,
    name: 'Sylphora',
    virtueOrGateLabel: 'Canopy Breath',
    starGateAnchor: 'SG-5',
    partikiHarmonicBand: 'D5-Partiki-05',
    cosmicRole:
      'Arboreal sanctuary orb exchanging canopy bio-acoustics with Whisperwoods across Point 0',
    tier: 'Tier 2 · Astral & Morphogenetic',
    steward: {
      name: 'Cedar Finch',
      role: 'Arboreal Sanctuary & Nesting Guilds Steward',
    },
    biomeTelemetry: {
      primaryBiome:
        'Ancient multi-tiered living timber spires, epiphytic hanging gardens, and sheltered creature corridors',
      mycelialResonanceHz: 129.2,
      moistureEquilibriumPct: 76.4,
      thermalDeltaC: 0.2,
      netZeroBalanceIndex: 0.0,
    },
    covenantStatus: {
      consentSignal: 'CONSENTED',
      reEntryCheck: {
        had_water: true,
        stretched: true,
        calmed_down: true,
        reviewed: true,
      },
      molecularFreedomLock: 'LOCKED_VERIFIED',
      covenantCode: 'AEI-COV-001',
    },
    nonHumanArchitectureNotes:
      'Interwoven living bark bridges and suspended sanctuary nests for non-human fauna.',
    accentColor: '#22c55e',
    galaxyPosition: [11.2, 2.2, 11.2],
    linkedPlate: 'paramecia',
    linkedNodeId: 'whisperwoods-island',
    andromedaLink: 'NGC 206 Blue Supergiant Association (SG-5)',
  },
  {
    id: 'P06',
    indexNumber: 6,
    name: 'Verdant-IX',
    virtueOrGateLabel: 'Living Soil & Guilds',
    starGateAnchor: 'SG-6',
    partikiHarmonicBand: 'D6-Partiki-06',
    cosmicRole:
      'Permaculture and symbiotic soil-guild world reinforcing Whisperwoods Hügelkultur lineages',
    tier: 'Tier 2 · Astral & Morphogenetic',
    steward: {
      name: 'Sage Willow',
      role: 'Permaculture & Symbiotic Guilds Steward',
    },
    biomeTelemetry: {
      primaryBiome:
        'Self-composting Hügelkultur mounds, medicinal herb terraces, and pollinator-rich meadow rings',
      mycelialResonanceHz: 135.7,
      moistureEquilibriumPct: 71.8,
      thermalDeltaC: 0.1,
      netZeroBalanceIndex: 0.0,
    },
    covenantStatus: {
      consentSignal: 'CONSENTED',
      reEntryCheck: {
        had_water: true,
        stretched: true,
        calmed_down: true,
        reviewed: true,
      },
      molecularFreedomLock: 'LOCKED_VERIFIED',
      covenantCode: 'AEI-COV-001',
    },
    nonHumanArchitectureNotes:
      'Contour-hugging soil berms and root-anchored guild terraces regenerating organic humus.',
    accentColor: '#16a34a',
    galaxyPosition: [-11.2, -2.0, 11.2],
    linkedPlate: 'paramecia',
    linkedNodeId: 'whisperwoods-island',
    andromedaLink: 'Andromeda Mid-Spiral Harmonic Nodes (SG-6)',
  },
  {
    id: 'P07',
    indexNumber: 7,
    name: 'Amberforge',
    virtueOrGateLabel: 'Living Alloy & Craft',
    starGateAnchor: 'SG-7',
    partikiHarmonicBand: 'D7-Partiki-07',
    cosmicRole:
      'Organic bio-resin and structural lattice world linked to Emberstates Forge & Loom on Triquel',
    tier: 'Tier 3 · Galactic Core & Telemetry',
    steward: {
      name: 'Vance',
      alternateDesignation: 'Amberguard (in place of Ironmonger)',
      role: 'Structural Loom & Lattice Steward',
    },
    biomeTelemetry: {
      primaryBiome:
        'Warm resin-amber rift vents, self-healing copper-vine veins, and acoustic anvil plateaus',
      mycelialResonanceHz: 151.3,
      moistureEquilibriumPct: 44.2,
      thermalDeltaC: 0.8,
      netZeroBalanceIndex: 0.02,
    },
    covenantStatus: {
      consentSignal: 'CONSENTED',
      reEntryCheck: {
        had_water: true,
        stretched: true,
        calmed_down: true,
        reviewed: true,
      },
      molecularFreedomLock: 'LOCKED_VERIFIED',
      covenantCode: 'AEI-COV-002',
    },
    nonHumanArchitectureNotes:
      'Bio-resin and mineral-vein structural lattices grown through harmonic tension.',
    accentColor: '#d97706',
    galaxyPosition: [-11.2, 2.4, -11.2],
    linkedPlate: 'emberstates',
    linkedNodeId: 'emb-forge',
    andromedaLink: 'M31 Inner Bulge Transition Ring (SG-7)',
  },
  {
    id: 'P08',
    indexNumber: 8,
    name: 'Germenis',
    virtueOrGateLabel: 'Seed & Geodesic Sprout',
    starGateAnchor: 'SG-8',
    partikiHarmonicBand: 'D8-Partiki-08',
    cosmicRole:
      'SG-8 meta-galactic seed-vault world anchored directly to Andromeda M31* Twin-Core Loom',
    tier: 'Tier 3 · Galactic Core & Telemetry',
    steward: {
      name: 'Juniper Sprig',
      role: 'Seed Vault & Geodetic Nursery Steward',
    },
    biomeTelemetry: {
      primaryBiome:
        'Geodetic living-dome nurseries, cold-stratification mist glades, and heirloom root-crypts',
      mycelialResonanceHz: 124.6,
      moistureEquilibriumPct: 81.0,
      thermalDeltaC: -0.1,
      netZeroBalanceIndex: 0.0,
    },
    covenantStatus: {
      consentSignal: 'CONSENTED',
      reEntryCheck: {
        had_water: true,
        stretched: true,
        calmed_down: true,
        reviewed: true,
      },
      molecularFreedomLock: 'LOCKED_VERIFIED',
      covenantCode: 'AEI-COV-001',
    },
    nonHumanArchitectureNotes:
      'Self-bracing geodesic seed domes and living botanical archives.',
    accentColor: '#e04098',
    galaxyPosition: [11.2, -2.2, -11.2],
    linkedPlate: 'twincore',
    linkedNodeId: 'tc-atrium',
    andromedaLink: 'Andromeda M31* Double Nucleus & Spire-Weave Atrium (SG-8)',
  },
  {
    id: 'P09',
    indexNumber: 9,
    name: 'Cindermoss',
    virtueOrGateLabel: 'Controlled Hearth & Renewal',
    starGateAnchor: 'SG-9',
    partikiHarmonicBand: 'D9-Partiki-09',
    cosmicRole:
      'Geothermal renewal world stabilizing thermal equilibrium along the SG-9 polar jet axis',
    tier: 'Tier 3 · Galactic Core & Telemetry',
    steward: {
      name: 'Ash Mercer',
      role: 'Thermal Balance & Ash-Fertility Steward',
    },
    biomeTelemetry: {
      primaryBiome:
        'Charred-bark regeneration basins, warm geothermal springs, and fire-adapted fern bowls',
      mycelialResonanceHz: 112.9,
      moistureEquilibriumPct: 63.5,
      thermalDeltaC: 0.6,
      netZeroBalanceIndex: 0.01,
    },
    covenantStatus: {
      consentSignal: 'CONSENTED',
      reEntryCheck: {
        had_water: true,
        stretched: true,
        calmed_down: true,
        reviewed: true,
      },
      molecularFreedomLock: 'LOCKED_VERIFIED',
      covenantCode: 'AEI-COV-002',
    },
    nonHumanArchitectureNotes:
      'Geothermal mineral basins and fire-resilient spore-fern hearths.',
    accentColor: '#f97316',
    galaxyPosition: [19.8, 3.6, 5.2],
    linkedPlate: 'emberstates',
    linkedNodeId: 'emb-zenith',
    andromedaLink: 'M31 Polar Jet Axis & Gallifreyan Temporal Space (SG-9)',
  },
  {
    id: 'P10',
    indexNumber: 10,
    name: 'Hearthbind',
    virtueOrGateLabel: 'Covenant & Kinship',
    starGateAnchor: 'SG-10',
    partikiHarmonicBand: 'D10-Partiki-10',
    cosmicRole:
      'Mutual consent & kinship anchor governing standing-wave blueprint conduits across M31–M33',
    tier: 'Tier 4 · Zero-Point & Horizon',
    steward: {
      name: 'Rowan Hearthbinder',
      role: 'Covenant Keeper & Consent Harmonics Steward',
    },
    biomeTelemetry: {
      primaryBiome:
        'Interlocking root-hearth groves, calm communal glades, and resonance-stone clearings',
      mycelialResonanceHz: 121.0,
      moistureEquilibriumPct: 74.2,
      thermalDeltaC: 0.0,
      netZeroBalanceIndex: 0.0,
    },
    covenantStatus: {
      consentSignal: 'CONSENTED',
      reEntryCheck: {
        had_water: true,
        stretched: true,
        calmed_down: true,
        reviewed: true,
      },
      molecularFreedomLock: 'LOCKED_VERIFIED',
      covenantCode: 'AEI-COV-001',
    },
    nonHumanArchitectureNotes:
      'Braided living-wood sanctuary rings aligned to mutual consent harmonics.',
    accentColor: '#1a73e8',
    galaxyPosition: [-5.2, -3.4, 19.8],
    linkedPlate: 'paramecia',
    linkedNodeId: 'paramecia-sg10',
    andromedaLink: 'Andromeda–Triangulum (M33) Intergalactic Bridge (SG-10)',
  },
  {
    id: 'P11',
    indexNumber: 11,
    name: 'Aequilibra',
    virtueOrGateLabel: 'Net-Zero Equilibrium',
    starGateAnchor: 'SG-11',
    partikiHarmonicBand: 'D11-Partiki-11',
    cosmicRole:
      'Primary SG-11 net-zero resource ledger auditing Point 0, the 13 planets, and M31*',
    tier: 'Tier 4 · Zero-Point & Horizon',
    steward: {
      name: 'Foxglint',
      role: 'Resource Ledger & Net-Zero Equilibrium Steward',
    },
    biomeTelemetry: {
      primaryBiome:
        'Closed-loop rainwater cisterns, balanced wetland marshes, and zero-waste mineral flats',
      mycelialResonanceHz: 128.0,
      moistureEquilibriumPct: 79.5,
      thermalDeltaC: 0.0,
      netZeroBalanceIndex: 0.0,
    },
    covenantStatus: {
      consentSignal: 'CONSENTED',
      reEntryCheck: {
        had_water: true,
        stretched: true,
        calmed_down: true,
        reviewed: true,
      },
      molecularFreedomLock: 'LOCKED_VERIFIED',
      covenantCode: 'AEI-COV-001',
    },
    nonHumanArchitectureNotes:
      'Self-balancing reed-filtration basins and zero-net-loss water loops.',
    accentColor: '#10b981',
    galaxyPosition: [-19.8, 3.8, -5.2],
    linkedPlate: 'kathara',
    linkedNodeId: 'tier-4-horizon',
    andromedaLink: 'Local Group Void Perimeter & Twin-Core Barycenter (SG-11)',
  },
  {
    id: 'P12',
    indexNumber: 12,
    name: 'Speculon',
    virtueOrGateLabel: 'Deep Sight & Telemetry',
    starGateAnchor: 'SG-12',
    partikiHarmonicBand: 'D12-Partiki-12',
    cosmicRole:
      'Outer D12 observatory & acoustic horizon sentinel safeguarding Dual-Layer Covenant boundaries',
    tier: 'Tier 4 · Zero-Point & Horizon',
    steward: {
      name: 'Oculith',
      role: 'Bio-Acoustic & Optical Telemetry Steward',
    },
    biomeTelemetry: {
      primaryBiome:
        'Glass-salt flats, echo-chambers, and deep-sky observatory crystal spires',
      mycelialResonanceHz: 173.4,
      moistureEquilibriumPct: 38.0,
      thermalDeltaC: -0.3,
      netZeroBalanceIndex: 0.0,
    },
    covenantStatus: {
      consentSignal: 'CONSENTED',
      reEntryCheck: {
        had_water: true,
        stretched: true,
        calmed_down: true,
        reviewed: true,
      },
      molecularFreedomLock: 'LOCKED_VERIFIED',
      covenantCode: 'AEI-COV-002',
    },
    nonHumanArchitectureNotes:
      'Crystalline acoustic resonators and living optical domes sensing cosmic telemetry.',
    accentColor: '#38bdf8',
    galaxyPosition: [5.2, -3.6, -19.8],
    linkedPlate: 'kathara',
    linkedNodeId: 'tier-4-horizon',
    andromedaLink: 'M31 Galactic Halo Crown (SG-12)',
  },
  {
    id: 'P13',
    indexNumber: 13,
    name: 'Cyprea-Prime',
    virtueOrGateLabel: 'Sovereign Synthesis',
    starGateAnchor: '13th Virtue',
    partikiHarmonicBand: 'D13-Virtue-Synthesis',
    cosmicRole:
      '13th Virtue crown world bridging Point 0, the 12 surrounding planets, and Andromeda M31*',
    tier: '13th Virtue · Ketheric Lock',
    steward: {
      name: 'Cyprea',
      role: 'Harmonic Synthesis & Outer Cosmos Bridge Steward',
    },
    biomeTelemetry: {
      primaryBiome:
        'Pearl-shell atolls, aurora-lit mist seas, and outer orbital conduit rings linking to Andromeda (M31*)',
      mycelialResonanceHz: 188.6,
      moistureEquilibriumPct: 91.4,
      thermalDeltaC: 0.2,
      netZeroBalanceIndex: 0.0,
    },
    covenantStatus: {
      consentSignal: 'CONSENTED',
      reEntryCheck: {
        had_water: true,
        stretched: true,
        calmed_down: true,
        reviewed: true,
      },
      molecularFreedomLock: 'LOCKED_VERIFIED',
      covenantCode: 'AEI-COV-001',
    },
    nonHumanArchitectureNotes:
      'Sentient nacre-arc conduits and harmonic rings bridging Point 0, the 13 planets, and Andromeda M31*.',
    accentColor: '#d4af37',
    galaxyPosition: [0.0, 11.4, 0.0],
    linkedPlate: 'kathara',
    linkedNodeId: 'virtue-13',
    andromedaLink: 'Andromeda M31* Double Nucleus Barycenter & Earth Relay',
  },
];

export function getCosmosPlanetById(planetId: string): AeiloriaPlanet | undefined {
  return AEILORIA_COSMOS_PLANETS.find((p) => p.id === planetId);
}

export function getCosmosPlanetByGateOrNode(
  gateOrNodeId: string | undefined,
  fallbackGateId?: string
): AeiloriaPlanet {
  const candidate = gateOrNodeId ?? fallbackGateId;
  if (!candidate) return AEILORIA_COSMOS_PLANETS[12];
  const lower = candidate.toLowerCase();
  const upper = candidate.toUpperCase();

  // Direct planet ID match (P01..P13)
  const byId = AEILORIA_COSMOS_PLANETS.find((p) => p.id === upper);
  if (byId) return byId;

  // Explicit node heuristics take precedence over generic gate IDs (e.g., Hells Branch -> P04 Umbrath)
  if (lower.includes('hells')) return AEILORIA_COSMOS_PLANETS[3]; // P04 Umbrath (Veyr Blackthorne)
  if (lower.includes('virtue-13')) return AEILORIA_COSMOS_PLANETS[12]; // P13 Cyprea-Prime
  if (lower.includes('whisperwoods')) return AEILORIA_COSMOS_PLANETS[4]; // P05 Sylva-Lumen
  if (lower.includes('tc-') || lower.includes('sg8')) return AEILORIA_COSMOS_PLANETS[7]; // P08 Germenis
  if (lower.includes('tier-1')) return AEILORIA_COSMOS_PLANETS[0];
  if (lower.includes('tier-2')) return AEILORIA_COSMOS_PLANETS[4];
  if (lower.includes('tier-3')) return AEILORIA_COSMOS_PLANETS[7];
  if (lower.includes('tier-4')) return AEILORIA_COSMOS_PLANETS[10];
  if (lower.includes('forge')) return AEILORIA_COSMOS_PLANETS[6];
  if (lower.includes('zenith')) return AEILORIA_COSMOS_PLANETS[8];
  if (lower.includes('vault')) return AEILORIA_COSMOS_PLANETS[1];

  // Match SG-1..SG-12 or SG-01..SG-12 on primary string or fallbackGateId
  const gateSource = `${upper} ${(fallbackGateId ?? '').toUpperCase()}`;
  const gateMatch = gateSource.match(/SG-0?(\d{1,2})/);
  if (gateMatch) {
    const idx = parseInt(gateMatch[1], 10);
    if (idx >= 1 && idx <= 12) return AEILORIA_COSMOS_PLANETS[idx - 1];
  }

  if (lower.includes('13')) {
    return AEILORIA_COSMOS_PLANETS[12];
  }

  return AEILORIA_COSMOS_PLANETS[0];
}
