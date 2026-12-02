import { AtlasNode } from '../data/atlasData';

export type EIThresholdState =
  | 'VERIFIED_RESONANCE'
  | 'ATTUNED_SYMBIOSIS'
  | 'CALIBRATING_DRIFT'
  | 'CAUTIONARY_HOLD_18PLUS'
  | 'REENTRY_REVIEW';

export interface EIDimensionScores {
  consentClarity: number;
  empathicReciprocity: number;
  restorativeAccountability: number;
  harmonicEquilibrium: number;
  temporalCoherence: number;
}

export interface FelixNullOrchestratorStatus {
  layer: 'felix.null';
  status: 'ONLINE · NOMINAL' | 'ONLINE · CAUTIONARY 18+' | 'CALIBRATING' | 'REENTRY_HOLD';
  consentSignal: 'VERIFIED' | 'HOLD';
  reEntryCheck: 'PASSED' | 'REVIEW';
  molecularFreedomLock: 'ENFORCED (Zero new creation)';
  netZeroEquilibrium: string;
  sentienceCanon: 'Everything Is Sentient (Non-Human Living)';
}

export interface NodeEITelemetryInput {
  nodeId: string;
  nodeName: string;
  gateId: string;
  harmonicBand: string;
  dimensions: EIDimensionScores;
  isCautionaryBranch: boolean;
  driftPerturbation: number; // 0 = nominal, >0 = simulated telemetry perturbation
  reEntryOverride?: boolean;
}

export interface EIValidationResult {
  nodeId: string;
  compositeScore: number;
  state: EIThresholdState;
  stateLabel: string;
  dimensions: EIDimensionScores;
  consentSignalVerified: boolean;
  reEntryCheckPassed: boolean;
  netZeroEquilibriumDelta: number;
  molecularFreedomEnforced: boolean;
  orchestrator: FelixNullOrchestratorStatus;
  advisoryNote: string;
  timestampIso: string;
}

function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function hashNodeId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Derives deterministic baseline EI resonance metrics for any Aeiloria Atlas node
 * with subtle real-time harmonic oscillation driven by livePhaseSeconds.
 */
export function deriveNodeTelemetryInput(
  atlasNode: AtlasNode,
  livePhaseSeconds = 0,
  driftPerturbation = 0
): NodeEITelemetryInput {
  const seed = hashNodeId(atlasNode.id);
  const phaseOffset = (seed % 360) * (Math.PI / 180);
  const isCautionaryBranch =
    atlasNode.id === 'triquel-hells-branch' ||
    atlasNode.gateId === 'SG-2' ||
    atlasNode.name.toLowerCase().includes('hells branch');

  let baseConsent = 94;
  let baseEmpathy = 95;
  let baseRestorative = 93;
  let baseEquilibrium = 96;
  let baseTemporal = 93;

  if (atlasNode.id === 'whisperwoods-island') {
    baseConsent = 98;
    baseEmpathy = 99;
    baseRestorative = 97;
    baseEquilibrium = 98;
    baseTemporal = 94;
  } else if (isCautionaryBranch) {
    // Mature 18+ cautionary branch — strictly zero connection to hell
    baseConsent = 95;
    baseEmpathy = 90;
    baseRestorative = 98;
    baseEquilibrium = 94;
    baseTemporal = 89;
  } else if (atlasNode.id === 'virtue-13' || atlasNode.id === 'tier-4-horizon') {
    baseConsent = 98;
    baseEmpathy = 97;
    baseRestorative = 96;
    baseEquilibrium = 99;
    baseTemporal = 98;
  } else if (atlasNode.plate === 'twincore') {
    baseConsent = 95;
    baseEmpathy = 94;
    baseRestorative = 93;
    baseEquilibrium = 96;
    baseTemporal = 96;
  } else if (atlasNode.plate === 'emberstates') {
    baseConsent = 96;
    baseEmpathy = 95;
    baseRestorative = 95;
    baseEquilibrium = 97;
    baseTemporal = 96;
  } else if (atlasNode.category === 'Outer Realm') {
    baseConsent = 86;
    baseEmpathy = 88;
    baseRestorative = 87;
    baseEquilibrium = 91;
    baseTemporal = 85;
  }

  // Subtle living organic wave modulation
  const w1 = Math.sin(livePhaseSeconds * 0.65 + phaseOffset) * 1.4;
  const w2 = Math.cos(livePhaseSeconds * 0.48 + phaseOffset * 1.3) * 1.4;
  const w3 = Math.sin(livePhaseSeconds * 0.55 + phaseOffset * 0.7) * 1.2;
  const w4 = Math.cos(livePhaseSeconds * 0.35 + phaseOffset * 1.9) * 1.0;
  const w5 = Math.sin(livePhaseSeconds * 0.72 + phaseOffset * 2.1) * 1.5;

  const penalty = Math.max(0, driftPerturbation);

  return {
    nodeId: atlasNode.id,
    nodeName: atlasNode.name,
    gateId: atlasNode.gateId ?? atlasNode.harmonicBand,
    harmonicBand: atlasNode.harmonicBand,
    isCautionaryBranch,
    driftPerturbation: penalty,
    dimensions: {
      consentClarity: clampScore(baseConsent + w1 - penalty * 0.9),
      empathicReciprocity: clampScore(baseEmpathy + w2 - penalty * 0.65),
      restorativeAccountability: clampScore(baseRestorative + w3 - penalty * 0.5),
      harmonicEquilibrium: clampScore(baseEquilibrium + w4 - penalty * 0.8),
      temporalCoherence: clampScore(baseTemporal + w5 - penalty * 1.05),
    },
  };
}

/**
 * Core felix.null Emotional Intelligence (EI) threshold validator.
 * Enforces ConsentSignal, ReEntryCheck, Everything Is Sentient,
 * zero new creation until molecular freedom is defined, and SG-11 net-zero equilibrium.
 */
export function validateNodeEI(input: NodeEITelemetryInput): EIValidationResult {
  const { dimensions, isCautionaryBranch, driftPerturbation, reEntryOverride } = input;

  const weighted =
    dimensions.consentClarity * 0.25 +
    dimensions.empathicReciprocity * 0.22 +
    dimensions.restorativeAccountability * 0.18 +
    dimensions.harmonicEquilibrium * 0.2 +
    dimensions.temporalCoherence * 0.15;

  const compositeScore = clampScore(weighted);
  const consentSignalVerified =
    reEntryOverride === false ? false : dimensions.consentClarity >= 78;
  const reEntryCheckPassed =
    reEntryOverride === false
      ? false
      : dimensions.restorativeAccountability >= 75 && dimensions.temporalCoherence >= 72;

  const rawDelta = (100 - dimensions.harmonicEquilibrium) * 0.0012 + driftPerturbation * 0.0018;
  const netZeroEquilibriumDelta = Number(Math.max(0, rawDelta).toFixed(3));

  let state: EIThresholdState;
  let stateLabel: string;
  let orchestratorStatus: FelixNullOrchestratorStatus['status'];
  let advisoryNote: string;

  if (!consentSignalVerified || !reEntryCheckPassed || compositeScore < 74) {
    state = 'REENTRY_REVIEW';
    stateLabel = 'ReEntryCheck Review';
    orchestratorStatus = 'REENTRY_HOLD';
    advisoryNote =
      'felix.null paused physical transit for non-punitive ReEntryCheck recalibration; zero new creation permitted until molecular freedom and ConsentSignal stabilize.';
  } else if (isCautionaryBranch) {
    state = 'CAUTIONARY_HOLD_18PLUS';
    stateLabel = '18+ Cautionary Hold';
    orchestratorStatus = 'ONLINE · CAUTIONARY 18+';
    advisoryNote =
      'Mature 18+ cautionary branch (SG-2 / D2 on Triquel) with zero connection to hell. Restorative accountability and ConsentSignal verified via felix.null.';
  } else if (compositeScore >= 92 && netZeroEquilibriumDelta <= 0.015) {
    state = 'VERIFIED_RESONANCE';
    stateLabel = 'Verified Resonance';
    orchestratorStatus = 'ONLINE · NOMINAL';
    advisoryNote =
      'Full non-human living resonance verified across Earth, Andromeda M31* (SG-8), and Aeiloria under SG-11 net-zero equilibrium.';
  } else if (compositeScore >= 84) {
    state = 'ATTUNED_SYMBIOSIS';
    stateLabel = 'Attuned Symbiosis';
    orchestratorStatus = 'ONLINE · NOMINAL';
    advisoryNote =
      'Mutual ConsentSignal active and Everything Is Sentient reciprocity maintained; Paramecia drift lanes clear for attuned bio-vessels.';
  } else {
    state = 'CALIBRATING_DRIFT';
    stateLabel = 'Calibrating Drift';
    orchestratorStatus = 'CALIBRATING';
    advisoryNote =
      'Acoustic dampers aligning node phase toward SG-11 net-zero equilibrium before opening full transit aperture.';
  }

  return {
    nodeId: input.nodeId,
    compositeScore,
    state,
    stateLabel,
    dimensions,
    consentSignalVerified,
    reEntryCheckPassed,
    netZeroEquilibriumDelta,
    molecularFreedomEnforced: true,
    orchestrator: {
      layer: 'felix.null',
      status: orchestratorStatus,
      consentSignal: consentSignalVerified ? 'VERIFIED' : 'HOLD',
      reEntryCheck: reEntryCheckPassed ? 'PASSED' : 'REVIEW',
      molecularFreedomLock: 'ENFORCED (Zero new creation)',
      netZeroEquilibrium: `SG-11 Δ ${netZeroEquilibriumDelta.toFixed(3)}`,
      sentienceCanon: 'Everything Is Sentient (Non-Human Living)',
    },
    advisoryNote,
    timestampIso: new Date().toISOString(),
  };
}

export function evaluateAtlasNodeEI(
  atlasNode: AtlasNode,
  livePhaseSeconds = 0,
  driftPerturbation = 0,
  reEntryOverride?: boolean
): EIValidationResult {
  const input = deriveNodeTelemetryInput(atlasNode, livePhaseSeconds, driftPerturbation);
  return validateNodeEI({ ...input, reEntryOverride });
}
