import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { AEILORIA_PLANETS } from '../data/atlasData';
import {
  createContactShadowTexture,
  createMineralBumpTexture,
  createOceanWaveBumpTexture,
  createSoftGlowTexture,
  detectSoftwareWebGL,
} from '../three/proceduralTextures';
import { DriftAudioSynth } from './gameAudio';

export type GamePhase = 'title' | 'playing' | 'paused' | 'victory' | 'gameover';

export interface DriftHudSnapshot {
  phase: GamePhase;
  score: number;
  bestScore: number;
  combo: number;
  maxCombo: number;
  shields: number;
  maxShields: number;
  planetsHarmonized: number;
  targetPlanets: number;
  currentPlanetLabel: string;
  wave: number;
  pulseReady: number; // 0..1
  dashReady: number; // 0..1
  endless: boolean;
  bannerText: string | null;
}

export interface ParameciaDriftController {
  startGame: (endless?: boolean) => void;
  continueEndless: () => void;
  setPaused: (paused: boolean) => void;
  returnToTitle: () => void;
  setMuted: (muted: boolean) => void;
  triggerPulse: () => void;
  triggerDash: () => void;
  setVirtualStick: (x: number, z: number) => void;
  dispose: () => void;
}

const BEST_SCORE_KEY = 'aeiloria_paramecia_drift_best_v1';

// Module-scope scratch objects — zero per-frame GC allocation
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

interface SporeNodeEntity {
  group: THREE.Group;
  core: THREE.Mesh;
  ring: THREE.Mesh;
  x: number;
  z: number;
  vx: number;
  vz: number;
  phase: number;
  planetIdx: number;
  active: boolean;
}

type HazardKind = 'eddy' | 'ripple' | 'husk';

interface HazardEntity {
  kind: HazardKind;
  group: THREE.Group;
  telegraphRing: THREE.Mesh;
  telegraphMat: THREE.MeshBasicMaterial;
  bodyMesh: THREE.Mesh;
  x: number;
  z: number;
  vx: number;
  vz: number;
  radius: number;
  windup: number;
  maxWindup: number;
  age: number;
  maxAge: number;
  active: boolean;
}

interface BurstParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
  r: number;
  g: number;
  b: number;
}

function createIslandSilhouette(radiusX: number, radiusZ: number, seedOffset: number): THREE.Shape {
  const shape = new THREE.Shape();
  const count = 16;
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i < count; i++) {
    const t = (i / count) * Math.PI * 2;
    const mod = 1 + Math.sin(t * 3 + seedOffset) * 0.16 + Math.cos(t * 5 - seedOffset) * 0.08;
    pts.push(new THREE.Vector2(Math.cos(t) * radiusX * mod, Math.sin(t) * radiusZ * mod));
  }
  shape.moveTo(pts[0].x, pts[0].y);
  for (let i = 0; i < count; i++) {
    const p1 = pts[(i + 1) % count];
    const p2 = pts[(i + 2) % count];
    shape.quadraticCurveTo(p1.x, p1.y, (p1.x + p2.x) * 0.5, (p1.y + p2.y) * 0.5);
  }
  shape.closePath();
  return shape;
}

function createWingFinShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(0.85, 0.32, 1.85, 0.05, 2.25, -0.78);
  s.bezierCurveTo(1.55, -0.95, 0.65, -0.82, 0, -0.42);
  s.closePath();
  return s;
}

export function initParameciaDriftGame(
  container: HTMLElement,
  onHudUpdate: (snapshot: DriftHudSnapshot) => void
): ParameciaDriftController {
  const isSoftware = detectSoftwareWebGL();
  const audio = new DriftAudioSynth();

  let bestScore = 0;
  try {
    bestScore = Number(window.localStorage.getItem(BEST_SCORE_KEY) || '0') || 0;
  } catch {
    bestScore = 0;
  }

  // 1. Renderer — Studio PBR Luminous Paramecia Ocean
  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftware,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(isSoftware ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(container.clientWidth || 1024, container.clientHeight || 640);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = !isSoftware;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  container.appendChild(renderer.domElement);

  const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());

  // 2. Scene, Horizon Fog & Studio PMREM Environment
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xeef6f5);
  scene.fog = new THREE.FogExp2(0xeef6f5, 0.0092);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envRT = pmrem.fromScene(roomEnv, 0.04);
  roomEnv.dispose();
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.72;
  pmrem.dispose();

  // 3. Camera
  const camera = new THREE.PerspectiveCamera(
    46,
    (container.clientWidth || 1024) / Math.max(1, container.clientHeight || 640),
    0.2,
    220
  );
  camera.position.set(0, 18, 28);

  // 4. Studio 3-Point Lighting Rig
  const hemiLight = new THREE.HemisphereLight(0xf6fbfa, 0x8bbdb2, 0.95);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff5df, 2.05);
  keyLight.position.set(22, 34, 18);
  if (!isSoftware) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 6;
    keyLight.shadow.camera.far = 96;
    keyLight.shadow.camera.left = -32;
    keyLight.shadow.camera.right = 32;
    keyLight.shadow.camera.top = 32;
    keyLight.shadow.camera.bottom = -32;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
  }
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x5de6f5, 0.7);
  rimLight.position.set(-24, 14, -22);
  scene.add(rimLight);

  // 5. Procedural Textures
  const waveBump = createOceanWaveBumpTexture(maxAniso);
  waveBump.repeat.set(16, 16);
  const mineralBump = createMineralBumpTexture(maxAniso);
  const glowTex = createSoftGlowTexture(maxAniso);
  const shadowTex = createContactShadowTexture(maxAniso);

  // =========================================================================
  // EXPANSIVE PARAMECIA OCEAN & NATURAL HORIZON ISLANDS (Triquel & Whisperwoods)
  // =========================================================================
  const oceanGeo = new THREE.PlaneGeometry(240, 240, 1, 1);
  const oceanMat = new THREE.MeshStandardMaterial({
    color: 0xcbe8e4,
    roughness: 0.24,
    metalness: 0.14,
    bumpMap: waveBump,
    bumpScale: 0.22,
  });
  const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
  oceanMesh.rotation.x = -Math.PI / 2;
  oceanMesh.position.y = 0;
  oceanMesh.receiveShadow = true;
  scene.add(oceanMesh);

  // Subtle submerged pelagic current rings indicating the open playable arena (R = 23)
  const arenaRadius = 23.0;
  const arenaRingOuter = new THREE.Mesh(
    new THREE.RingGeometry(arenaRadius - 0.16, arenaRadius + 0.16, 96),
    new THREE.MeshBasicMaterial({
      color: 0x00a8c6,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  arenaRingOuter.rotation.x = -Math.PI / 2;
  arenaRingOuter.position.y = 0.04;
  scene.add(arenaRingOuter);

  const arenaRingInner = new THREE.Mesh(
    new THREE.RingGeometry(11.4, 11.55, 72),
    new THREE.MeshBasicMaterial({
      color: 0xd4af37,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  arenaRingInner.rotation.x = -Math.PI / 2;
  arenaRingInner.position.y = 0.03;
  scene.add(arenaRingInner);

  // Distant Western Horizon: Triquel Island + Rootspire (distinct island)
  const islandStoneMat = new THREE.MeshStandardMaterial({
    color: 0x1a4a3d,
    roughness: 0.82,
    metalness: 0.08,
    bumpMap: mineralBump,
    bumpScale: 0.18,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd4af37,
    roughness: 0.22,
    metalness: 0.86,
    emissive: 0x3b2a04,
    emissiveIntensity: 0.2,
  });

  const triquelHorizon = new THREE.Group();
  triquelHorizon.position.set(-48, 0, -18);
  scene.add(triquelHorizon);

  const triquelGeo = new THREE.ExtrudeGeometry(createIslandSilhouette(15, 11, 0.4), {
    depth: 3.4,
    bevelEnabled: true,
    bevelThickness: 0.7,
    bevelSize: 0.9,
    bevelSegments: 3,
  });
  triquelGeo.rotateX(-Math.PI / 2);
  const triquelMass = new THREE.Mesh(triquelGeo, islandStoneMat);
  triquelHorizon.add(triquelMass);

  // Soaring Rootspire on Triquel horizon
  const rootspireProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(2.6, 0),
    new THREE.Vector2(1.8, 4.5),
    new THREE.Vector2(1.1, 11.0),
    new THREE.Vector2(1.4, 14.5),
    new THREE.Vector2(0.45, 20.0),
    new THREE.Vector2(0, 22.5),
  ];
  const rootspire = new THREE.Mesh(
    new THREE.LatheGeometry(rootspireProfile, 16),
    new THREE.MeshStandardMaterial({
      color: 0x265e4d,
      roughness: 0.56,
      metalness: 0.18,
      bumpMap: mineralBump,
      bumpScale: 0.14,
    })
  );
  rootspire.position.set(1.5, 3.2, -1.0);
  triquelHorizon.add(rootspire);

  const rootspireCrown = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.16, 10, 32), goldMat);
  rootspireCrown.rotation.x = Math.PI / 2;
  rootspireCrown.position.set(1.5, 18.2, -1.0);
  triquelHorizon.add(rootspireCrown);

  // Distant Eastern Horizon: Whisperwoods Island (separate island across Paramecia)
  const whisperHorizon = new THREE.Group();
  whisperHorizon.position.set(48, 0, -14);
  scene.add(whisperHorizon);

  const whisperGeo = new THREE.ExtrudeGeometry(createIslandSilhouette(14, 10.5, 2.2), {
    depth: 2.6,
    bevelEnabled: true,
    bevelThickness: 0.6,
    bevelSize: 0.85,
    bevelSegments: 3,
  });
  whisperGeo.rotateX(-Math.PI / 2);
  const whisperMass = new THREE.Mesh(
    whisperGeo,
    new THREE.MeshStandardMaterial({
      color: 0x1e6144,
      roughness: 0.84,
      metalness: 0.05,
      bumpMap: mineralBump,
      bumpScale: 0.15,
    })
  );
  whisperHorizon.add(whisperMass);

  // Instanced Living Canopy on Whisperwoods Horizon (36 trees with ±15% scale & tint variance)
  const canopyGeo = new THREE.ConeGeometry(1.45, 3.6, 7);
  canopyGeo.translate(0, 1.8, 0);
  const canopyMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.78,
    metalness: 0.04,
  });
  const canopyCount = 36;
  const canopyInst = new THREE.InstancedMesh(canopyGeo, canopyMat, canopyCount);
  const canopyPalette = [
    new THREE.Color(0x16a34a),
    new THREE.Color(0x15803d),
    new THREE.Color(0x0d9488),
    new THREE.Color(0x22c55e),
  ];
  let worldSeed = 11337;
  const worldRand = () => {
    worldSeed = (worldSeed * 16807) % 2147483647;
    return (worldSeed - 1) / 2147483646;
  };
  for (let i = 0; i < canopyCount; i++) {
    const a = worldRand() * Math.PI * 2;
    const r = 1.5 + worldRand() * 9.5;
    const sc = 0.85 + worldRand() * 0.35;
    _dummy.position.set(Math.cos(a) * r, 2.5, Math.sin(a) * r * 0.78);
    _dummy.rotation.set(0, worldRand() * Math.PI * 2, 0);
    _dummy.scale.set(sc, sc * (0.9 + worldRand() * 0.3), sc);
    _dummy.updateMatrix();
    canopyInst.setMatrixAt(i, _dummy.matrix);
    canopyInst.setColorAt(i, canopyPalette[i % canopyPalette.length]);
  }
  canopyInst.instanceMatrix.needsUpdate = true;
  if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;
  canopyInst.computeBoundingSphere();
  whisperHorizon.add(canopyInst);

  // Natural Coral-Basalt Reef Arch Outcrops ringing the distant perimeter
  const outcropCount = 12;
  const outcropGeo = new THREE.DodecahedronGeometry(2.4, 1);
  const outcropMat = new THREE.MeshStandardMaterial({
    color: 0x3b6e65,
    roughness: 0.86,
    metalness: 0.06,
    bumpMap: mineralBump,
    bumpScale: 0.16,
  });
  for (let i = 0; i < outcropCount; i++) {
    const a = (i / outcropCount) * Math.PI * 2 + 0.22;
    const dist = 29.5 + (i % 3) * 2.8;
    const rock = new THREE.Mesh(outcropGeo, outcropMat);
    rock.position.set(Math.cos(a) * dist, 0.25, Math.sin(a) * dist);
    rock.scale.set(1.1 + (i % 2) * 0.5, 0.7 + (i % 3) * 0.4, 0.9 + (i % 2) * 0.35);
    rock.rotation.y = a;
    scene.add(rock);
  }

  // =========================================================================
  // HERO COMPOSITE 10-PART LIVING BIO-VESSEL (Bottom-Center Grounded)
  // =========================================================================
  const playerRoot = new THREE.Group();
  playerRoot.position.set(0, 0.85, 0);
  scene.add(playerRoot);

  const vesselBodyGroup = new THREE.Group();
  playerRoot.add(vesselBodyGroup);

  // 1. Primary Silhouette: Sculpted LatheGeometry Nautilus-Ray Carapace
  const hullProfile = [
    new THREE.Vector2(0.0, -1.65),
    new THREE.Vector2(0.32, -1.3),
    new THREE.Vector2(0.72, -0.55),
    new THREE.Vector2(0.84, 0.15),
    new THREE.Vector2(0.62, 0.95),
    new THREE.Vector2(0.24, 1.55),
    new THREE.Vector2(0.0, 1.82),
  ];
  const hullGeo = new THREE.LatheGeometry(hullProfile, 22);
  hullGeo.rotateX(Math.PI / 2);
  hullGeo.scale(1.0, 0.52, 1.0);
  const hullMat = new THREE.MeshStandardMaterial({
    color: 0x165c4e,
    roughness: 0.54,
    metalness: 0.16,
    bumpMap: mineralBump,
    bumpScale: 0.07,
    emissive: 0x0e3d34,
    emissiveIntensity: 0.25,
  });
  const hullMesh = new THREE.Mesh(hullGeo, hullMat);
  hullMesh.castShadow = true;
  hullMesh.receiveShadow = true;
  vesselBodyGroup.add(hullMesh);

  // 2 & 3. Secondary Read: Twin Swept Bioluminescent Membrane Wing-Fins (Beveled ExtrudeGeometry)
  const wingGeo = new THREE.ExtrudeGeometry(createWingFinShape(), {
    depth: 0.1,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  wingGeo.rotateX(Math.PI / 2);
  const wingMat = new THREE.MeshStandardMaterial({
    color: 0x00b8d4,
    roughness: 0.22,
    metalness: 0.15,
    emissive: 0x007c94,
    emissiveIntensity: 0.45,
    transparent: true,
    opacity: 0.92,
  });
  const rightWing = new THREE.Mesh(wingGeo, wingMat);
  rightWing.position.set(0.42, 0.04, 0.3);
  rightWing.castShadow = true;
  vesselBodyGroup.add(rightWing);

  const leftWing = new THREE.Mesh(wingGeo, wingMat);
  leftWing.scale.x = -1;
  leftWing.position.set(-0.42, 0.04, 0.3);
  leftWing.castShadow = true;
  vesselBodyGroup.add(leftWing);

  // 4. Dorsal Antique-Gold Harmonic Crest (High Metalness Contrast >= 0.25)
  const crestCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.28, -1.25),
    new THREE.Vector3(0, 0.62, -0.2),
    new THREE.Vector3(0, 0.52, 0.85),
    new THREE.Vector3(0, 0.16, 1.55),
  ]);
  const crestMesh = new THREE.Mesh(new THREE.TubeGeometry(crestCurve, 20, 0.09, 8, false), goldMat);
  crestMesh.castShadow = true;
  vesselBodyGroup.add(crestMesh);

  // 5. Harmonic Lantern Core Dome (Luminous Rose-Gold)
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xffd573,
    emissive: 0xe09f24,
    emissiveIntensity: 1.15,
    roughness: 0.18,
    metalness: 0.2,
  });
  const lanternCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 1), lanternMat);
  lanternCore.position.set(0, 0.36, 0.05);
  vesselBodyGroup.add(lanternCore);

  // 6. Rotating ConsentSignal Ring around vessel core
  const vesselHalo = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.045, 10, 32), goldMat);
  vesselHalo.rotation.x = Math.PI / 2;
  vesselHalo.position.set(0, 0.12, 0.0);
  vesselBodyGroup.add(vesselHalo);

  // 7 & 8. Twin Trailing Luminous Mycelial Tendrils
  const tendrilMat = new THREE.MeshStandardMaterial({
    color: 0xff4da6,
    emissive: 0xc02685,
    emissiveIntensity: 0.65,
    roughness: 0.25,
    metalness: 0.1,
  });
  const leftTendrilCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.34, 0.0, 1.1),
    new THREE.Vector3(-0.48, -0.05, 1.85),
    new THREE.Vector3(-0.28, 0.04, 2.55),
  ]);
  const rightTendrilCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.34, 0.0, 1.1),
    new THREE.Vector3(0.48, -0.05, 1.85),
    new THREE.Vector3(0.28, 0.04, 2.55),
  ]);
  const leftTendril = new THREE.Mesh(
    new THREE.TubeGeometry(leftTendrilCurve, 14, 0.055, 6, false),
    tendrilMat
  );
  const rightTendril = new THREE.Mesh(
    new THREE.TubeGeometry(rightTendrilCurve, 14, 0.055, 6, false),
    tendrilMat
  );
  vesselBodyGroup.add(leftTendril);
  vesselBodyGroup.add(rightTendril);

  // 9. Prow Acoustic Beacon
  const prowBeacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0x7ef2ff })
  );
  prowBeacon.position.set(0, 0.12, -1.68);
  vesselBodyGroup.add(prowBeacon);

  // 10. Grounded Contact Shadow directly beneath Bio-Vessel on Paramecia surface
  const vesselShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 4.4),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    })
  );
  vesselShadow.rotation.x = -Math.PI / 2;
  vesselShadow.position.y = -0.8;
  playerRoot.add(vesselShadow);

  // Expanding ConsentSignal Pulse Shockwave Mesh
  const pulseWaveMat = new THREE.MeshBasicMaterial({
    color: 0x00cfe8,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const pulseWaveRing = new THREE.Mesh(new THREE.RingGeometry(0.76, 1.0, 48), pulseWaveMat);
  pulseWaveRing.rotation.x = -Math.PI / 2;
  pulseWaveRing.position.y = 0.25;
  pulseWaveRing.visible = false;
  scene.add(pulseWaveRing);

  const pulseInnerMat = new THREE.MeshBasicMaterial({
    color: 0xd4af37,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const pulseInnerRing = new THREE.Mesh(new THREE.RingGeometry(0.48, 0.62, 48), pulseInnerMat);
  pulseInnerRing.rotation.x = -Math.PI / 2;
  pulseInnerRing.position.y = 0.28;
  pulseInnerRing.visible = false;
  scene.add(pulseInnerRing);

  // =========================================================================
  // POOLED INSTANCED PARTICLE BURSTS (140 particles, zero runtime GC)
  // =========================================================================
  const MAX_PARTICLES = 140;
  const particleGeo = new THREE.OctahedronGeometry(0.19, 0);
  const particleMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const particleMesh = new THREE.InstancedMesh(particleGeo, particleMat, MAX_PARTICLES);
  particleMesh.frustumCulled = false;
  scene.add(particleMesh);

  const particles: BurstParticle[] = [];
  for (let i = 0; i < MAX_PARTICLES; i++) {
    particles.push({
      x: 0,
      y: -99,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      life: 0,
      maxLife: 1,
      scale: 0,
      r: 1,
      g: 1,
      b: 1,
    });
    _dummy.position.set(0, -99, 0);
    _dummy.scale.setScalar(0);
    _dummy.updateMatrix();
    particleMesh.setMatrixAt(i, _dummy.matrix);
    particleMesh.setColorAt(i, _color.setHex(0xffffff));
  }
  particleMesh.instanceMatrix.needsUpdate = true;
  if (particleMesh.instanceColor) particleMesh.instanceColor.needsUpdate = true;

  let particleCursor = 0;
  const spawnBurst = (
    x: number,
    y: number,
    z: number,
    hexColor: number,
    count: number,
    speed: number
  ) => {
    _color.setHex(hexColor);
    for (let i = 0; i < count; i++) {
      const p = particles[particleCursor];
      particleCursor = (particleCursor + 1) % MAX_PARTICLES;
      const a = Math.random() * Math.PI * 2;
      const up = 0.35 + Math.random() * 0.9;
      const sp = speed * (0.45 + Math.random() * 0.8);
      p.x = x;
      p.y = y;
      p.z = z;
      p.vx = Math.cos(a) * sp;
      p.vy = up * sp * 0.75;
      p.vz = Math.sin(a) * sp;
      p.maxLife = 0.36 + Math.random() * 0.36;
      p.life = p.maxLife;
      p.scale = 0.7 + Math.random() * 0.85;
      p.r = _color.r;
      p.g = _color.g;
      p.b = _color.b;
    }
  };

  // =========================================================================
  // SPORE-NODE COLLECTIBLES & HAZARD POOLS
  // =========================================================================
  const sporeEntities: SporeNodeEntity[] = [];
  const sporeCoreGeo = new THREE.OctahedronGeometry(0.62, 1);
  const sporeRingGeo = new THREE.TorusGeometry(1.05, 0.06, 10, 28);

  const createSporeEntity = (): SporeNodeEntity => {
    const group = new THREE.Group();
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0xff4da6,
      emissive: 0xb82475,
      emissiveIntensity: 0.7,
      roughness: 0.22,
      metalness: 0.15,
    });
    const core = new THREE.Mesh(sporeCoreGeo, coreMat);
    core.castShadow = true;
    group.add(core);

    const ring = new THREE.Mesh(sporeRingGeo, goldMat);
    ring.rotation.x = Math.PI * 0.35;
    group.add(ring);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xffd573,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      })
    );
    halo.scale.set(3.2, 3.2, 1);
    group.add(halo);

    group.visible = false;
    scene.add(group);
    return {
      group,
      core,
      ring,
      x: 0,
      z: 0,
      vx: 0,
      vz: 0,
      phase: Math.random() * Math.PI * 2,
      planetIdx: 0,
      active: false,
    };
  };

  for (let i = 0; i < 6; i++) {
    sporeEntities.push(createSporeEntity());
  }

  const hazardEntities: HazardEntity[] = [];
  const eddyGeo = new THREE.TorusKnotGeometry(0.85, 0.24, 36, 8, 2, 3);
  const rippleGeo = new THREE.CylinderGeometry(1.15, 1.35, 0.45, 16);
  const huskGeo = new THREE.IcosahedronGeometry(0.95, 0);
  const telegraphGeo = new THREE.RingGeometry(0.82, 1.0, 32);

  const createHazardEntity = (kind: HazardKind): HazardEntity => {
    const group = new THREE.Group();
    const isEddy = kind === 'eddy';
    const isRipple = kind === 'ripple';

    const bodyMat = new THREE.MeshStandardMaterial({
      color: isEddy ? 0x5b21b6 : isRipple ? 0xe04098 : 0x3f4756,
      emissive: isEddy ? 0x3b0764 : isRipple ? 0x9d174d : 0x1e1b4b,
      emissiveIntensity: 0.5,
      roughness: isEddy ? 0.38 : isRipple ? 0.22 : 0.72,
      metalness: isEddy ? 0.25 : isRipple ? 0.2 : 0.65,
    });

    const bodyMesh = new THREE.Mesh(isEddy ? eddyGeo : isRipple ? rippleGeo : huskGeo, bodyMat);
    bodyMesh.position.y = 0.85;
    bodyMesh.castShadow = true;
    group.add(bodyMesh);

    const telegraphMat = new THREE.MeshBasicMaterial({
      color: isEddy ? 0xa855f7 : isRipple ? 0xf43f5e : 0xf59e0b,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const telegraphRing = new THREE.Mesh(telegraphGeo, telegraphMat);
    telegraphRing.rotation.x = -Math.PI / 2;
    telegraphRing.position.y = 0.1;
    group.add(telegraphRing);

    group.visible = false;
    scene.add(group);
    return {
      kind,
      group,
      telegraphRing,
      telegraphMat,
      bodyMesh,
      x: 0,
      z: 0,
      vx: 0,
      vz: 0,
      radius: isEddy ? 1.55 : isRipple ? 1.45 : 1.35,
      windup: 0,
      maxWindup: 0.85,
      age: 0,
      maxAge: 12,
      active: false,
    };
  };

  for (let i = 0; i < 6; i++) hazardEntities.push(createHazardEntity('eddy'));
  for (let i = 0; i < 4; i++) hazardEntities.push(createHazardEntity('ripple'));
  for (let i = 0; i < 4; i++) hazardEntities.push(createHazardEntity('husk'));

  // =========================================================================
  // GAME STATE & INPUT BUFFERS
  // =========================================================================
  let phase: GamePhase = 'title';
  let endless = false;
  let score = 0;
  let combo = 0;
  let maxCombo = 0;
  let comboTimer = 0;
  let shields = 3;
  const maxShields = 3;
  let planetsHarmonized = 0;
  const targetPlanets = 13;
  let wave = 1;
  let bannerText: string | null = null;
  let bannerTimer = 0;

  // Player kinematics
  let px = 0;
  let pz = 0;
  let pvx = 0;
  let pvz = 0;
  let heading = 0;
  let bankRoll = 0;
  let squashScaleX = 1;
  let squashScaleY = 1;
  let squashScaleZ = 1;
  let invulnTimer = 0;
  let hitFlashTimer = 0;

  // Action cooldowns, pulse wave, hitstop & camera shake
  let pulseCooldown = 0;
  const PULSE_CD = 1.65;
  let pulseActiveTimer = 0;
  const PULSE_DURATION = 0.42;
  let pulseMaxRadius = 7.4;
  let pulseOriginX = 0;
  let pulseOriginZ = 0;

  let dashCooldown = 0;
  const DASH_CD = 1.35;
  let dashActiveTimer = 0;

  let pulseBufferTimer = 0;
  let dashBufferTimer = 0;

  let hitstopTimer = 0;
  let shakeIntensity = 0;

  let hazardSpawnTimer = 1.4;
  let elapsed = 0;
  let lastHudSync = 0;

  // Input state (continuous held keys + virtual stick)
  const held: Record<string, boolean> = {};
  let virtualX = 0;
  let virtualZ = 0;

  const emitHud = () => {
    const pIdx = Math.min(AEILORIA_PLANETS.length - 1, planetsHarmonized);
    const planet = AEILORIA_PLANETS[pIdx];
    onHudUpdate({
      phase,
      score,
      bestScore,
      combo,
      maxCombo,
      shields,
      maxShields,
      planetsHarmonized,
      targetPlanets,
      currentPlanetLabel: `${planet.id} · ${planet.gate} (${planet.band})`,
      wave,
      pulseReady: Math.max(0, Math.min(1, 1 - pulseCooldown / PULSE_CD)),
      dashReady: Math.max(0, Math.min(1, 1 - dashCooldown / DASH_CD)),
      endless,
      bannerText: bannerTimer > 0 ? bannerText : null,
    });
  };

  const updateBestScore = () => {
    if (score > bestScore) {
      bestScore = score;
      try {
        window.localStorage.setItem(BEST_SCORE_KEY, String(bestScore));
      } catch {
        // Ignore storage restrictions
      }
    }
  };

  const spawnSporeNode = (entity: SporeNodeEntity, planetIdx: number) => {
    const p = AEILORIA_PLANETS[planetIdx % AEILORIA_PLANETS.length];
    let sx = 0;
    let sz = 0;
    for (let tries = 0; tries < 10; tries++) {
      const a = Math.random() * Math.PI * 2;
      const r = 6.5 + Math.random() * (arenaRadius - 9.0);
      sx = Math.cos(a) * r;
      sz = Math.sin(a) * r;
      if (Math.hypot(sx - px, sz - pz) > 6.5) break;
    }
    entity.x = sx;
    entity.z = sz;
    const driftA = Math.random() * Math.PI * 2;
    const driftSpd = 0.9 + wave * 0.25;
    entity.vx = Math.cos(driftA) * driftSpd;
    entity.vz = Math.sin(driftA) * driftSpd;
    entity.planetIdx = planetIdx % AEILORIA_PLANETS.length;
    entity.active = true;
    entity.group.visible = true;
    entity.group.position.set(sx, 1.05, sz);
    const mat = entity.core.material as THREE.MeshStandardMaterial;
    mat.color.set(p.accentColor);
    mat.emissive.set(p.accentColor);
  };

  const spawnHazard = () => {
    // Difficulty ramp: wave 1 = eddies; wave 2 adds ripples; wave 3+ adds husks
    const roll = Math.random();
    let desiredKind: HazardKind = 'eddy';
    if (wave >= 3 && roll > 0.65) desiredKind = 'husk';
    else if (wave >= 2 && roll > 0.42) desiredKind = 'ripple';

    const entity = hazardEntities.find((h) => !h.active && h.kind === desiredKind);
    if (!entity) return;

    const spawnAngle = Math.random() * Math.PI * 2;
    const spawnDist = desiredKind === 'eddy' ? 7 + Math.random() * 12 : arenaRadius - 1.2;
    let hx = Math.cos(spawnAngle) * spawnDist;
    let hz = Math.sin(spawnAngle) * spawnDist;
    if (desiredKind === 'eddy' && Math.hypot(hx - px, hz - pz) < 6.0) {
      hx = -hx;
      hz = -hz;
    }

    entity.x = hx;
    entity.z = hz;
    entity.age = 0;
    entity.maxWindup = desiredKind === 'ripple' ? 0.85 : 0.78;
    entity.windup = entity.maxWindup;
    entity.maxAge = desiredKind === 'eddy' ? 9.5 : 10.5;

    const toPlayerAngle = Math.atan2(pz - hz, px - hx);
    if (desiredKind === 'eddy') {
      const a = Math.random() * Math.PI * 2;
      const spd = 2.6 + wave * 0.65;
      entity.vx = Math.cos(a) * spd;
      entity.vz = Math.sin(a) * spd;
    } else if (desiredKind === 'ripple') {
      const spd = 8.4 + wave * 1.1;
      entity.vx = Math.cos(toPlayerAngle) * spd;
      entity.vz = Math.sin(toPlayerAngle) * spd;
    } else {
      const spd = 5.4 + wave * 0.75;
      entity.vx = Math.cos(toPlayerAngle) * spd;
      entity.vz = Math.sin(toPlayerAngle) * spd;
    }

    entity.active = true;
    entity.group.visible = true;
    entity.group.position.set(hx, 0, hz);
    entity.bodyMesh.scale.setScalar(0.15);
  };

  const resetRun = (isEndless: boolean) => {
    endless = isEndless;
    score = 0;
    combo = 0;
    maxCombo = 0;
    comboTimer = 0;
    shields = maxShields;
    planetsHarmonized = 0;
    wave = 1;
    bannerText = 'Wave 1 · Paramecia Drift';
    bannerTimer = 2.2;

    px = 0;
    pz = 4;
    pvx = 0;
    pvz = 0;
    heading = 0;
    bankRoll = 0;
    squashScaleX = 1;
    squashScaleY = 1;
    squashScaleZ = 1;
    invulnTimer = 0.8;
    hitFlashTimer = 0;
    pulseCooldown = 0;
    pulseActiveTimer = 0;
    dashCooldown = 0;
    dashActiveTimer = 0;
    pulseBufferTimer = 0;
    dashBufferTimer = 0;
    hitstopTimer = 0;
    shakeIntensity = 0;
    hazardSpawnTimer = 1.25;
    pulseWaveRing.visible = false;
    pulseInnerRing.visible = false;

    hazardEntities.forEach((h) => {
      h.active = false;
      h.group.visible = false;
    });

    sporeEntities.forEach((s, idx) => {
      if (idx < 4) {
        spawnSporeNode(s, idx);
      } else {
        s.active = false;
        s.group.visible = false;
      }
    });

    phase = 'playing';
    audio.unlock();
    audio.playPulse();
    emitHud();
  };

  const executePulse = () => {
    pulseCooldown = PULSE_CD;
    pulseActiveTimer = PULSE_DURATION;
    pulseOriginX = px;
    pulseOriginZ = pz;
    pulseWaveRing.position.set(px, 0.25, pz);
    pulseInnerRing.position.set(px, 0.28, pz);
    pulseWaveRing.scale.setScalar(0.5);
    pulseInnerRing.scale.setScalar(0.4);
    pulseWaveRing.visible = true;
    pulseInnerRing.visible = true;

    squashScaleX = 1.32;
    squashScaleY = 0.72;
    squashScaleZ = 1.32;
    shakeIntensity = Math.max(shakeIntensity, 0.16);
    spawnBurst(px, 0.9, pz, 0x00cfe8, 18, 7.5);
    audio.playPulse();
  };

  const executeDash = () => {
    dashCooldown = DASH_CD;
    dashActiveTimer = 0.24;
    invulnTimer = Math.max(invulnTimer, 0.34);

    let dx = (held['KeyD'] || held['ArrowRight'] ? 1 : 0) - (held['KeyA'] || held['ArrowLeft'] ? 1 : 0) + virtualX;
    let dz = (held['KeyS'] || held['ArrowDown'] ? 1 : 0) - (held['KeyW'] || held['ArrowUp'] ? 1 : 0) + virtualZ;
    const len = Math.hypot(dx, dz);
    if (len > 0.08) {
      dx /= len;
      dz /= len;
    } else {
      dx = -Math.sin(heading);
      dz = -Math.cos(heading);
    }
    pvx = dx * 26.5;
    pvz = dz * 26.5;
    heading = Math.atan2(-dx, -dz);

    squashScaleX = 0.76;
    squashScaleY = 0.85;
    squashScaleZ = 1.48;
    spawnBurst(px, 0.8, pz, 0xd4af37, 14, 6.2);
    audio.playDash();
  };

  // =========================================================================
  // KEYBOARD & POINTER INPUT LISTENERS (Clear held keys on window blur!)
  // =========================================================================
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

    if (e.code === 'Escape') {
      if (phase === 'playing') {
        phase = 'paused';
        emitHud();
      } else if (phase === 'paused') {
        phase = 'playing';
        emitHud();
      }
      return;
    }

    if (e.code === 'Enter' || e.code === 'Space') {
      if (phase === 'title' || phase === 'gameover') {
        e.preventDefault();
        resetRun(false);
        return;
      }
    }

    if (phase !== 'playing') return;

    if (
      e.code === 'ArrowUp' ||
      e.code === 'ArrowDown' ||
      e.code === 'ArrowLeft' ||
      e.code === 'ArrowRight' ||
      e.code === 'Space'
    ) {
      e.preventDefault();
    }

    const wasDown = held[e.code];
    held[e.code] = true;

    // Edge-triggered actions with input buffering
    if (!wasDown && e.code === 'Space') {
      pulseBufferTimer = 0.14;
    }
    if (!wasDown && (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyE')) {
      dashBufferTimer = 0.14;
    }
  };

  const onKeyUp = (e: KeyboardEvent) => {
    held[e.code] = false;
  };

  const onWindowBlur = () => {
    for (const k of Object.keys(held)) held[k] = false;
    virtualX = 0;
    virtualZ = 0;
    if (phase === 'playing') {
      phase = 'paused';
      emitHud();
    }
  };

  const onCanvasPointerDown = (e: PointerEvent) => {
    if (phase !== 'playing') return;
    audio.unlock();
    if (e.button === 2) {
      dashBufferTimer = 0.14;
    } else {
      pulseBufferTimer = 0.14;
    }
  };

  const onContextMenu = (e: MouseEvent) => e.preventDefault();

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onWindowBlur);
  renderer.domElement.addEventListener('pointerdown', onCanvasPointerDown);
  renderer.domElement.addEventListener('contextmenu', onContextMenu);

  // ResizeObserver
  const resizeObserver = new ResizeObserver(() => {
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (w > 0 && h > 0) {
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    }
  });
  resizeObserver.observe(container);

  // =========================================================================
  // MAIN 60FPS SIMULATION LOOP (Clamped dt, Hitstop, Software-WebGL Pacing)
  // =========================================================================
  let disposed = false;
  let frameId = 0;
  let lastTime = performance.now();

  const afterDraw = (cb: () => void) => {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    } else {
      frameId = window.setTimeout(cb, 80);
    }
  };

  const stepSimulation = (dt: number) => {
    elapsed += dt;

    // Gentle living ocean wave scroll
    waveBump.offset.x = (elapsed * 0.045) % 1;
    waveBump.offset.y = (elapsed * 0.032) % 1;
    vesselHalo.rotation.z = elapsed * 1.4;
    lanternCore.rotation.y = elapsed * 1.8;

    if (phase === 'title') {
      // Atmospheric live-world orbital showcase over Paramecia & Living Bio-Vessel
      px = Math.cos(elapsed * 0.35) * 4.5;
      pz = Math.sin(elapsed * 0.35) * 3.2;
      heading = Math.atan2(Math.sin(elapsed * 0.35) * 4.5, -Math.cos(elapsed * 0.35) * 3.2);
      playerRoot.position.set(px, 0.95 + Math.sin(elapsed * 2.2) * 0.14, pz);
      vesselBodyGroup.rotation.set(0, heading, Math.sin(elapsed * 0.7) * 0.14);
      vesselBodyGroup.scale.set(1, 1, 1);

      const camAngle = elapsed * 0.14;
      camera.position.set(Math.sin(camAngle) * 26, 15.5 + Math.sin(elapsed * 0.3) * 1.2, Math.cos(camAngle) * 26);
      camera.lookAt(0, 1.4, -2);
      return;
    }

    if (phase !== 'playing') {
      // Keep gentle hover visuals while paused / victory / game over
      vesselBodyGroup.position.y = Math.sin(elapsed * 2.1) * 0.12;
      return;
    }

    // Hitstop freezes physical motion for 45–65ms on heavy impact while decaying camera shake
    if (hitstopTimer > 0) {
      hitstopTimer = Math.max(0, hitstopTimer - dt);
      shakeIntensity = Math.max(0, shakeIntensity - dt * 2.4);
      return;
    }

    // Timers
    if (pulseCooldown > 0) pulseCooldown = Math.max(0, pulseCooldown - dt);
    if (dashCooldown > 0) dashCooldown = Math.max(0, dashCooldown - dt);
    if (dashActiveTimer > 0) dashActiveTimer = Math.max(0, dashActiveTimer - dt);
    if (invulnTimer > 0) invulnTimer = Math.max(0, invulnTimer - dt);
    if (hitFlashTimer > 0) hitFlashTimer = Math.max(0, hitFlashTimer - dt);
    if (bannerTimer > 0) bannerTimer = Math.max(0, bannerTimer - dt);
    if (comboTimer > 0) {
      comboTimer -= dt;
      if (comboTimer <= 0) combo = 0;
    }

    // Process buffered edge actions
    if (pulseBufferTimer > 0) {
      pulseBufferTimer = Math.max(0, pulseBufferTimer - dt);
      if (pulseCooldown <= 0) {
        pulseBufferTimer = 0;
        executePulse();
      }
    }
    if (dashBufferTimer > 0) {
      dashBufferTimer = Math.max(0, dashBufferTimer - dt);
      if (dashCooldown <= 0) {
        dashBufferTimer = 0;
        executeDash();
      }
    }

    // Player Steering (smooth acceleration + aquatic drag + dynamic bank roll)
    let ix = (held['KeyD'] || held['ArrowRight'] ? 1 : 0) - (held['KeyA'] || held['ArrowLeft'] ? 1 : 0) + virtualX;
    let iz = (held['KeyS'] || held['ArrowDown'] ? 1 : 0) - (held['KeyW'] || held['ArrowUp'] ? 1 : 0) + virtualZ;
    const ilen = Math.hypot(ix, iz);
    if (ilen > 1) {
      ix /= ilen;
      iz /= ilen;
    }

    const accel = dashActiveTimer > 0 ? 14 : 46;
    pvx += ix * accel * dt;
    pvz += iz * accel * dt;

    const drag = Math.exp(-(dashActiveTimer > 0 ? 2.4 : 4.2) * dt);
    pvx *= drag;
    pvz *= drag;

    px += pvx * dt;
    pz += pvz * dt;

    // Gentle organic boundary current pushback along the pelagic arena perimeter
    const distFromCenter = Math.hypot(px, pz);
    if (distFromCenter > arenaRadius - 1.2) {
      const nx = px / distFromCenter;
      const nz = pz / distFromCenter;
      px = nx * (arenaRadius - 1.2);
      pz = nz * (arenaRadius - 1.2);
      const outward = pvx * nx + pvz * nz;
      if (outward > 0) {
        pvx -= nx * outward * 1.25;
        pvz -= nz * outward * 1.25;
      }
    }

    // Heading & Banking
    const speed = Math.hypot(pvx, pvz);
    if (speed > 0.35) {
      const targetHeading = Math.atan2(-pvx, -pvz);
      let diff = targetHeading - heading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      heading += diff * (1 - Math.exp(-12 * dt));
      bankRoll = THREE.MathUtils.damp(bankRoll, THREE.MathUtils.clamp(-diff * 0.9, -0.52, 0.52), 10, dt);
    } else {
      bankRoll = THREE.MathUtils.damp(bankRoll, 0, 8, dt);
    }

    // Spring-recover squash-and-stretch
    squashScaleX = THREE.MathUtils.damp(squashScaleX, 1, 11, dt);
    squashScaleY = THREE.MathUtils.damp(squashScaleY, 1, 11, dt);
    squashScaleZ = THREE.MathUtils.damp(squashScaleZ, 1, 11, dt);

    // Hit flash visual feedback
    if (hitFlashTimer > 0) {
      hullMat.emissive.setHex(0xffffff);
      hullMat.emissiveIntensity = 1.2;
    } else if (dashActiveTimer > 0) {
      hullMat.emissive.setHex(0xd4af37);
      hullMat.emissiveIntensity = 0.7;
    } else {
      hullMat.emissive.setHex(0x0e3d34);
      hullMat.emissiveIntensity = 0.25;
    }

    playerRoot.position.set(px, 0.88 + Math.sin(elapsed * 3.0) * 0.1, pz);
    vesselBodyGroup.rotation.set(0, heading, bankRoll);
    vesselBodyGroup.scale.set(squashScaleX, squashScaleY, squashScaleZ);

    // Wing flap subtle liveliness
    const wingFlap = Math.sin(elapsed * 6.5) * 0.1 + Math.min(0.18, speed * 0.012);
    rightWing.rotation.z = wingFlap;
    leftWing.rotation.z = -wingFlap;

    // Update Active ConsentSignal Pulse Shockwave
    let activePulseRadius = 0;
    if (pulseActiveTimer > 0) {
      pulseActiveTimer = Math.max(0, pulseActiveTimer - dt);
      const progress = 1 - pulseActiveTimer / PULSE_DURATION;
      activePulseRadius = 1.0 + progress * pulseMaxRadius;
      pulseWaveRing.scale.setScalar(activePulseRadius);
      pulseInnerRing.scale.setScalar(activePulseRadius * 0.85);
      pulseWaveMat.opacity = (1 - progress) * 0.82;
      pulseInnerMat.opacity = (1 - progress) * 0.65;
      if (pulseActiveTimer <= 0) {
        pulseWaveRing.visible = false;
        pulseInnerRing.visible = false;
      }
    }

    // Update Spore-Nodes (Collectibles)
    for (let i = 0; i < sporeEntities.length; i++) {
      const s = sporeEntities[i];
      if (!s.active) continue;

      s.x += s.vx * dt;
      s.z += s.vz * dt;
      const r = Math.hypot(s.x, s.z);
      if (r > arenaRadius - 2.2) {
        const nx = s.x / r;
        const nz = s.z / r;
        const dot = s.vx * nx + s.vz * nz;
        if (dot > 0) {
          s.vx -= 2 * dot * nx;
          s.vz -= 2 * dot * nz;
        }
      }

      // Gentle harmonic attraction when inside pulse or very close
      const dist = Math.hypot(s.x - px, s.z - pz);
      if (dist < 4.8) {
        s.x += ((px - s.x) / Math.max(0.1, dist)) * 5.2 * dt;
        s.z += ((pz - s.z) / Math.max(0.1, dist)) * 5.2 * dt;
      }

      s.group.position.set(s.x, 1.0 + Math.sin(elapsed * 2.8 + s.phase) * 0.22, s.z);
      s.core.rotation.y = elapsed * 1.9 + s.phase;
      s.ring.rotation.z = -elapsed * 2.2;

      if (dist < 1.95) {
        // Harmonized!
        combo += 1;
        maxCombo = Math.max(maxCombo, combo);
        comboTimer = 5.5;
        planetsHarmonized += 1;
        score += 100 * combo;
        updateBestScore();

        const p = AEILORIA_PLANETS[s.planetIdx];
        spawnBurst(s.x, 1.1, s.z, new THREE.Color(p.accentColor).getHex(), 18, 6.8);
        audio.playSporeCollect(combo);

        squashScaleX = 1.18;
        squashScaleY = 1.18;
        squashScaleZ = 0.88;

        // Wave & Victory Progression
        if (!endless && planetsHarmonized >= targetPlanets) {
          phase = 'victory';
          audio.playVictory();
          emitHud();
          return;
        } else {
          const nextWave = Math.min(5, 1 + Math.floor(planetsHarmonized / 4));
          if (nextWave > wave) {
            wave = nextWave;
            bannerText =
              wave === 2
                ? 'Wave 2 · Rootspire Current'
                : wave === 3
                ? 'Wave 3 · SG-8 M31* Confluence'
                : `Wave ${wave} · Endless Harmonics`;
            bannerTimer = 2.4;
            audio.playVictory();
          }
          spawnSporeNode(s, planetsHarmonized + 3);
        }
        emitHud();
      }
    }

    // Spawn Hazards with smooth difficulty ramp
    hazardSpawnTimer -= dt;
    if (hazardSpawnTimer <= 0) {
      spawnHazard();
      hazardSpawnTimer = Math.max(0.85, 2.35 - wave * 0.34);
    }

    // Update Hazards (Windup Telegraph -> Active Motion -> Pulse Repel / Shield Collision)
    for (let i = 0; i < hazardEntities.length; i++) {
      const h = hazardEntities[i];
      if (!h.active) continue;

      h.age += dt;
      if (h.age > h.maxAge) {
        h.active = false;
        h.group.visible = false;
        continue;
      }

      if (h.windup > 0) {
        // Clear telegraph phase before hazard activates
        h.windup = Math.max(0, h.windup - dt);
        const wProg = 1 - h.windup / h.maxWindup;
        h.telegraphRing.scale.setScalar(0.5 + wProg * (h.radius * 1.1));
        h.telegraphMat.opacity = 0.28 + wProg * 0.65;
        h.bodyMesh.scale.setScalar(0.15 + wProg * 0.85);
        h.bodyMesh.rotation.y = elapsed * 3.5;
        continue;
      }

      // Active Hazard Motion
      if (h.kind === 'husk') {
        // Gentle homing steer toward player
        const toAngle = Math.atan2(pz - h.z, px - h.x);
        const spd = 5.4 + wave * 0.7;
        h.vx = THREE.MathUtils.damp(h.vx, Math.cos(toAngle) * spd, 1.9, dt);
        h.vz = THREE.MathUtils.damp(h.vz, Math.sin(toAngle) * spd, 1.9, dt);
      }

      h.x += h.vx * dt;
      h.z += h.vz * dt;
      h.group.position.set(h.x, 0, h.z);
      h.bodyMesh.rotation.y += dt * (h.kind === 'eddy' ? 3.2 : 2.1);
      h.bodyMesh.rotation.x += dt * 1.1;
      h.telegraphRing.scale.setScalar(h.radius * 1.05);
      h.telegraphMat.opacity = 0.32;

      // Despawn ripples/husks once past outer boundary
      const hr = Math.hypot(h.x, h.z);
      if (hr > arenaRadius + 3.5) {
        h.active = false;
        h.group.visible = false;
        continue;
      }

      // Check ConsentSignal Pulse Repel (Recycles hazard at SG-11 Net-Zero for bonus points + hitstop!)
      if (activePulseRadius > 0) {
        const pDist = Math.hypot(h.x - pulseOriginX, h.z - pulseOriginZ);
        if (pDist < activePulseRadius + h.radius * 0.65) {
          h.active = false;
          h.group.visible = false;
          combo += 1;
          maxCombo = Math.max(maxCombo, combo);
          comboTimer = 5.5;
          score += 150 * combo;
          updateBestScore();

          hitstopTimer = 0.055; // Crisp 55ms impact hitstop
          shakeIntensity = Math.max(shakeIntensity, 0.36);
          spawnBurst(h.x, 1.0, h.z, 0xd4af37, 24, 9.2);
          audio.playRepel();
          emitHud();
          continue;
        }
      }

      // Check Player Collision (respecting Dash invulnerability)
      const distPlayer = Math.hypot(h.x - px, h.z - pz);
      if (distPlayer < h.radius + 0.95 && invulnTimer <= 0) {
        h.active = false;
        h.group.visible = false;
        shields -= 1;
        combo = 0;
        invulnTimer = 1.35;
        hitFlashTimer = 0.18;
        hitstopTimer = 0.068; // Weighty 68ms impact hitstop
        shakeIntensity = 0.68;

        // Knockback impulse away from hazard
        const knx = (px - h.x) / Math.max(0.1, distPlayer);
        const knz = (pz - h.z) / Math.max(0.1, distPlayer);
        pvx = knx * 16;
        pvz = knz * 16;

        spawnBurst(px, 1.0, pz, 0xe04098, 28, 10.0);
        audio.playHit();

        if (shields <= 0) {
          phase = 'gameover';
          updateBestScore();
        }
        emitHud();
        if (phase === 'gameover') return;
      }
    }

    // Update Pooled Particles
    let anyParticle = false;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = particles[i];
      if (p.life > 0) {
        anyParticle = true;
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.vy -= 9.5 * dt;
        if (p.y < 0.12) {
          p.y = 0.12;
          p.vy *= -0.35;
        }
        const t = Math.max(0, p.life / p.maxLife);
        _dummy.position.set(p.x, p.y, p.z);
        _dummy.rotation.set(elapsed * 4 + i, elapsed * 3, 0);
        _dummy.scale.setScalar(p.scale * t);
        _dummy.updateMatrix();
        particleMesh.setMatrixAt(i, _dummy.matrix);
        _color.setRGB(p.r, p.g, p.b);
        particleMesh.setColorAt(i, _color);
      } else if (p.scale !== 0) {
        anyParticle = true;
        p.scale = 0;
        _dummy.position.set(0, -99, 0);
        _dummy.scale.setScalar(0);
        _dummy.updateMatrix();
        particleMesh.setMatrixAt(i, _dummy.matrix);
      }
    }
    if (anyParticle) {
      particleMesh.instanceMatrix.needsUpdate = true;
      if (particleMesh.instanceColor) particleMesh.instanceColor.needsUpdate = true;
    }

    // Smooth Damped Chase Camera + Decaying Trauma Shake
    shakeIntensity = Math.max(0, shakeIntensity - dt * 1.9);
    const sx = (Math.random() - 0.5) * shakeIntensity * 1.3;
    const sy = (Math.random() - 0.5) * shakeIntensity * 1.0;

    _vecA.set(px * 0.62 + sx, 19.5 + sy, pz * 0.62 + 19.5);
    camera.position.lerp(_vecA, 1 - Math.exp(-5.4 * dt));
    _vecB.set(px * 0.72, 0.7, pz * 0.72 - 1.0);
    camera.lookAt(_vecB);

    // Throttled HUD sync for smooth cooldown bars (15Hz)
    if (elapsed - lastHudSync > 0.065) {
      lastHudSync = elapsed;
      emitHud();
    }
  };

  if (!isSoftware) {
    renderer.compile(scene, camera);
  }
  emitHud();

  const tick = () => {
    if (disposed) return;

    const now = performance.now();
    const rawDt = (now - lastTime) / 1000;
    lastTime = now;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));

    stepSimulation(dt);
    renderer.render(scene, camera);

    if (isSoftware) {
      afterDraw(tick);
    } else {
      frameId = window.requestAnimationFrame(tick);
    }
  };

  tick();

  return {
    startGame(isEndless = false) {
      resetRun(isEndless);
    },
    continueEndless() {
      endless = true;
      phase = 'playing';
      bannerText = 'Endless Harmonics · SG-11 Net-Zero';
      bannerTimer = 2.4;
      emitHud();
    },
    setPaused(paused: boolean) {
      if (paused && phase === 'playing') {
        phase = 'paused';
        emitHud();
      } else if (!paused && phase === 'paused') {
        phase = 'playing';
        lastTime = performance.now();
        emitHud();
      }
    },
    returnToTitle() {
      phase = 'title';
      hazardEntities.forEach((h) => {
        h.active = false;
        h.group.visible = false;
      });
      sporeEntities.forEach((s) => {
        s.active = false;
        s.group.visible = false;
      });
      pulseWaveRing.visible = false;
      pulseInnerRing.visible = false;
      emitHud();
    },
    setMuted(muted: boolean) {
      audio.setMuted(muted);
    },
    triggerPulse() {
      if (phase === 'playing') {
        audio.unlock();
        pulseBufferTimer = 0.14;
      }
    },
    triggerDash() {
      if (phase === 'playing') {
        audio.unlock();
        dashBufferTimer = 0.14;
      }
    },
    setVirtualStick(x: number, z: number) {
      virtualX = x;
      virtualZ = z;
    },
    dispose() {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
      renderer.domElement.removeEventListener('pointerdown', onCanvasPointerDown);
      renderer.domElement.removeEventListener('contextmenu', onContextMenu);
      audio.dispose();

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) {
          (obj as THREE.Mesh).geometry.dispose();
        }
        const mat = (obj as THREE.Mesh).material;
        if (Array.isArray(mat)) {
          mat.forEach((m) => m.dispose());
        } else if (mat) {
          mat.dispose();
        }
      });

      waveBump.dispose();
      mineralBump.dispose();
      glowTex.dispose();
      shadowTex.dispose();
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
