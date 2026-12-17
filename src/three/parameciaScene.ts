import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  create3DLabelSprite,
  createContactShadowTexture,
  createMineralBumpTexture,
  createOceanWaveBumpTexture,
  detectSoftwareWebGL,
} from './proceduralTextures';
import { createPerlinAtmosphericStardust } from './perlinStardustShader';

export interface Paramecia3DLandmark {
  id: string;
  atlasNodeId: string;
  name: string;
  shortLabel: string;
  gateId: string;
  position: [number, number, number];
  cameraOffset: [number, number, number];
}

export const PARAMECIA_3D_OVERVIEW = {
  position: [0, 20, 34] as [number, number, number],
  target: [0, 1.5, 0] as [number, number, number],
};

export const PARAMECIA_3D_LANDMARKS: Paramecia3DLandmark[] = [
  {
    id: 'p3d-triquel',
    atlasNodeId: 'triquel-island',
    name: 'Triquel (Island I)',
    shortLabel: 'Triquel',
    gateId: 'SG-2 / SG-5..9',
    position: [-11.5, 1.2, 1.5],
    cameraOffset: [-4, 11, 16],
  },
  {
    id: 'p3d-rootspire',
    atlasNodeId: 'triquel-rootspire',
    name: 'Rootspire',
    shortLabel: 'Rootspire',
    gateId: 'SG-6 · SG-7 · 13V',
    position: [-12.2, 3.8, 0.2],
    cameraOffset: [-5, 6, 10.5],
  },
  {
    id: 'p3d-emberstates',
    atlasNodeId: 'triquel-emberstates',
    name: 'Emberstates Academy',
    shortLabel: 'Emberstates',
    gateId: 'SG-8 · AST-2026-0894',
    position: [-7.2, 2.2, 1.2],
    cameraOffset: [4, 5.5, 9.5],
  },
  {
    id: 'p3d-hellsbranch',
    atlasNodeId: 'triquel-hells-branch',
    name: 'Hells Branch (18+ Cautionary)',
    shortLabel: 'Hells Branch (18+)',
    gateId: 'SG-2 · P02 · 18+ Cautionary',
    position: [-10.8, 1.2, 6.2],
    cameraOffset: [-3, 5.5, 9.5],
  },
  {
    id: 'p3d-whisperwoods',
    atlasNodeId: 'whisperwoods-island',
    name: 'Whisperwoods (Island II)',
    shortLabel: 'Whisperwoods',
    gateId: 'SG-3 (D3)',
    position: [12.5, 1.4, -1.2],
    cameraOffset: [4, 10, 14.5],
  },
  {
    id: 'p3d-sg10',
    atlasNodeId: 'paramecia-sg10',
    name: 'Pelagic Standing Wave Well',
    shortLabel: 'Pelagic SG-10',
    gateId: 'SG-10 (D10)',
    position: [0.5, 0.25, -8.5],
    cameraOffset: [0, 8, 12],
  },
];

export interface Paramecia3DOptions {
  showCurrents: boolean;
  showTelemetry: boolean;
  showGates: boolean;
  showLabels: boolean;
  autoOrbit: boolean;
}

export interface Paramecia3DController {
  focusLandmark: (atlasNodeId: string | null) => void;
  resetCamera: () => void;
  updateOptions: (next: Partial<Paramecia3DOptions>) => void;
  capturePng: () => string | null;
  dispose: () => void;
}

const _pointer = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();
const _camGoal = new THREE.Vector3(...PARAMECIA_3D_OVERVIEW.position);
const _lookGoal = new THREE.Vector3(...PARAMECIA_3D_OVERVIEW.target);
const _scratch = new THREE.Vector3();
const _pPulseMat = new THREE.Matrix4();
const _pPulsePos = new THREE.Vector3();
const _pPulseQuat = new THREE.Quaternion();
const _pPulseScale = new THREE.Vector3(1, 1, 1);

function createOrganicIslandShape(points: [number, number][]): THREE.Shape {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 0; i < points.length; i++) {
    const p0 = points[i];
    const p1 = points[(i + 1) % points.length];
    const midX = (p0[0] + p1[0]) * 0.5;
    const midY = (p0[1] + p1[1]) * 0.5;
    shape.quadraticCurveTo(p0[0], p0[1], midX, midY);
  }
  shape.closePath();
  return shape;
}

/**
 * Composite 8-part Rootspire Model (LatheGeometry crystalline-wood spire + TubeGeometry buttress roots
 * + SG-6 violet heartwood ring + SG-7 crown halo + 13th Virtue gold ray, bottom-center pivoted).
 */
function buildRootspireModel(
  mineralBump: THREE.CanvasTexture,
  goldMat: THREE.MeshPhysicalMaterial,
  contactShadowTex: THREE.CanvasTexture
): { group: THREE.Group; crownRing: THREE.Mesh } {
  const group = new THREE.Group();

  // Soft contact shadow flush on island ground
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(5.4, 5.4),
    new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, depthWrite: false, opacity: 0.5 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  group.add(shadow);

  // Turned fluted LatheGeometry crystalline-wood spire (bottom-center at Y=0)
  const lathePts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(1.45, 0),
    new THREE.Vector2(1.1, 0.8),
    new THREE.Vector2(0.88, 2.2),
    new THREE.Vector2(0.56, 4.1),
    new THREE.Vector2(0.32, 5.8),
    new THREE.Vector2(0.08, 7.2),
    new THREE.Vector2(0.0, 7.6),
  ];
  const spireGeo = new THREE.LatheGeometry(lathePts, 14);
  const spireMat = new THREE.MeshStandardMaterial({
    color: '#1b4d3e',
    roughness: 0.58,
    metalness: 0.22,
    bumpMap: mineralBump,
    bumpScale: 0.08,
  });
  const spireMesh = new THREE.Mesh(spireGeo, spireMat);
  spireMesh.castShadow = true;
  spireMesh.receiveShadow = true;
  group.add(spireMesh);

  // 4 curving TubeGeometry organic root buttresses anchored at Y=0
  const rootMat = new THREE.MeshStandardMaterial({
    color: '#144338',
    roughness: 0.78,
    metalness: 0.08,
    bumpMap: mineralBump,
    bumpScale: 0.05,
  });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.45, 3.6, Math.sin(a) * 0.45),
      new THREE.Vector3(Math.cos(a) * 1.35, 1.5, Math.sin(a) * 1.35),
      new THREE.Vector3(Math.cos(a) * 2.25, 0.04, Math.sin(a) * 2.25),
    ]);
    const buttress = new THREE.Mesh(new THREE.TubeGeometry(c, 16, 0.22, 8, false), rootMat);
    buttress.castShadow = true;
    group.add(buttress);
  }

  // SG-6 Lower Heartwood Violet Ring
  const sg6Ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.38, 0.075, 10, 40),
    new THREE.MeshStandardMaterial({
      color: '#7c3aed',
      emissive: '#7c3aed',
      emissiveIntensity: 1.15,
      roughness: 0.25,
      metalness: 0.4,
    })
  );
  sg6Ring.rotation.x = Math.PI / 2;
  sg6Ring.position.y = 2.45;
  group.add(sg6Ring);

  // SG-7 Crown Spire Halo (animated)
  const crownRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.065, 10, 36),
    new THREE.MeshStandardMaterial({
      color: '#e04098',
      emissive: '#e04098',
      emissiveIntensity: 1.3,
      roughness: 0.22,
      metalness: 0.35,
    })
  );
  crownRing.rotation.x = Math.PI / 2.2;
  crownRing.position.y = 6.7;
  group.add(crownRing);

  // Antique-gold 13th Virtue Vertical Beacon Needle
  const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), goldMat);
  finial.position.y = 7.85;
  group.add(finial);

  return { group, crownRing };
}

/**
 * Composite 10-part Emberstates Academy Model (Beveled hexagonal sanctuary terrace + LatheGeometry organic domes
 * + Rotating Circular Gallifreyan gold sigil rings + SG-8 pink atrium aperture + East Paramecia tide-pier).
 */
function buildEmberstatesModel(
  mineralBump: THREE.CanvasTexture,
  goldMat: THREE.MeshPhysicalMaterial,
  contactShadowTex: THREE.CanvasTexture
): { group: THREE.Group; sigilRings: THREE.Group } {
  const group = new THREE.Group();

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 5.6),
    new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, depthWrite: false, opacity: 0.45 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  group.add(shadow);

  // Beveled ExtrudeGeometry organic terrace plinth
  const hexShape = new THREE.Shape();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const x = Math.cos(a) * 2.1;
    const y = Math.sin(a) * 2.1;
    if (i === 0) hexShape.moveTo(x, y);
    else hexShape.lineTo(x, y);
  }
  hexShape.closePath();

  const plinthGeo = new THREE.ExtrudeGeometry(hexShape, {
    depth: 0.45,
    bevelEnabled: true,
    bevelThickness: 0.1,
    bevelSize: 0.12,
    bevelSegments: 3,
  });
  plinthGeo.rotateX(-Math.PI / 2);
  const plinthMat = new THREE.MeshStandardMaterial({
    color: '#dce8e2',
    roughness: 0.72,
    metalness: 0.08,
    bumpMap: mineralBump,
    bumpScale: 0.04,
  });
  const plinth = new THREE.Mesh(plinthGeo, plinthMat);
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  // Main Atrium Woven Dome (LatheGeometry)
  const domePts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(1.35, 0),
    new THREE.Vector2(1.28, 0.85),
    new THREE.Vector2(0.95, 1.55),
    new THREE.Vector2(0.45, 2.0),
    new THREE.Vector2(0.0, 2.15),
  ];
  const domeMat = new THREE.MeshPhysicalMaterial({
    color: '#eef6f2',
    roughness: 0.32,
    metalness: 0.12,
    clearcoat: 0.5,
  });
  const mainDome = new THREE.Mesh(new THREE.LatheGeometry(domePts, 20), domeMat);
  mainDome.position.y = 0.5;
  mainDome.castShadow = true;
  group.add(mainDome);

  // Two secondary wings (Forge & Loom SW + Archival Vault NW)
  const wingGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(0.68, 0),
      new THREE.Vector2(0.6, 0.65),
      new THREE.Vector2(0.0, 1.15),
    ],
    14
  );
  const wingA = new THREE.Mesh(wingGeo, plinthMat);
  wingA.position.set(-1.15, 0.5, -0.85);
  wingA.castShadow = true;
  group.add(wingA);

  const wingB = new THREE.Mesh(wingGeo, plinthMat);
  wingB.position.set(-1.15, 0.5, 0.9);
  wingB.castShadow = true;
  group.add(wingB);

  // SG-8 Luminous Pink Core Aperture at Atrium Crown
  const sg8Core = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 20, 20),
    new THREE.MeshStandardMaterial({
      color: '#e04098',
      emissive: '#e04098',
      emissiveIntensity: 1.5,
      roughness: 0.2,
    })
  );
  sg8Core.position.y = 2.85;
  group.add(sg8Core);

  // Rotating Circular Gallifreyan Sigil-Lock Rings (AEI-BIN-1)
  const sigilRings = new THREE.Group();
  sigilRings.position.y = 2.85;
  const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.045, 10, 44), goldMat);
  r1.rotation.x = Math.PI / 2.6;
  sigilRings.add(r1);
  const r2 = new THREE.Mesh(
    new THREE.TorusGeometry(1.3, 0.035, 8, 44),
    new THREE.MeshStandardMaterial({
      color: '#1a73e8',
      emissive: '#1a73e8',
      emissiveIntensity: 1.0,
      roughness: 0.25,
    })
  );
  r2.rotation.x = Math.PI / 3.4;
  r2.rotation.y = 0.7;
  sigilRings.add(r2);
  group.add(sigilRings);

  // East Paramecia Tide-Pier extending toward open water
  const pier = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.18, 0.75), plinthMat);
  pier.position.set(2.35, 0.25, 0);
  pier.castShadow = true;
  group.add(pier);

  return { group, sigilRings };
}

/**
 * Composite 6-part Whisperwoods SG-3 Sanctuary Archway (TubeGeometry organic living canopy ribs
 * + glowing neon-emerald spore core + antique-gold ConsentSignal ring).
 */
function buildWhisperwoodsShrine(
  goldMat: THREE.MeshPhysicalMaterial,
  contactShadowTex: THREE.CanvasTexture
): THREE.Group {
  const group = new THREE.Group();

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 4.4),
    new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, depthWrite: false, opacity: 0.45 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  group.add(shadow);

  const woodMat = new THREE.MeshStandardMaterial({
    color: '#155e3c',
    roughness: 0.76,
    metalness: 0.06,
  });

  // Twin living woven arches (TubeGeometry)
  for (let i = 0; i < 2; i++) {
    const angle = (i * Math.PI) / 2;
    const archCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.45, 0, 0),
      new THREE.Vector3(-0.95, 2.2, 0),
      new THREE.Vector3(0, 2.85, 0),
      new THREE.Vector3(0.95, 2.2, 0),
      new THREE.Vector3(1.45, 0, 0),
    ]);
    const arch = new THREE.Mesh(new THREE.TubeGeometry(archCurve, 24, 0.16, 8, false), woodMat);
    arch.rotation.y = angle;
    arch.castShadow = true;
    group.add(arch);
  }

  // Gold ConsentSignal Halo + SG-3 Neon-Green Spore-Chord Core
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.045, 10, 36), goldMat);
  ring.position.y = 1.45;
  group.add(ring);

  const sporeCore = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.42, 1),
    new THREE.MeshStandardMaterial({
      color: '#22c55e',
      emissive: '#16a34a',
      emissiveIntensity: 1.35,
      roughness: 0.25,
    })
  );
  sporeCore.position.y = 1.45;
  group.add(sporeCore);

  return group;
}

export function initParamecia3DScene(
  mountEl: HTMLDivElement,
  initialOptions: Paramecia3DOptions,
  callbacks: {
    onSelectNode: (atlasNodeId: string) => void;
    onHoverNode: (label: string | null) => void;
    onContextLost: () => void;
    onContextRestored: () => void;
  }
): Paramecia3DController {
  const isSoftwareGl = detectSoftwareWebGL();
  let options: Paramecia3DOptions = { ...initialOptions };

  const scene = new THREE.Scene();
  // Luminous off-white mist horizon matching Aeiloria's #F8F9FA palette (zero #000000)
  scene.background = new THREE.Color('#eef6f5');
  scene.fog = new THREE.FogExp2('#eef6f5', 0.0085);

  const width = Math.max(1, mountEl.clientWidth);
  const height = Math.max(1, mountEl.clientHeight);
  const camera = new THREE.PerspectiveCamera(44, width / height, 0.2, 260);
  camera.position.set(...PARAMECIA_3D_OVERVIEW.position);

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  mountEl.appendChild(renderer.domElement);

  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  // Studio RoomEnvironment PMREM for PBR metallic & clearcoat reflections
  const pmrem = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envRT = pmrem.fromScene(roomEnv, 0.04);
  roomEnv.dispose();
  scene.environment = envRT.texture;
  pmrem.dispose();

  // Procedural CanvasTextures (zero external URLs)
  const mineralBump = createMineralBumpTexture(maxAniso);
  const oceanBump = createOceanWaveBumpTexture(maxAniso);
  const contactShadowTex = createContactShadowTexture(maxAniso);

  // Balanced 3-Point Warm/Cool Lighting Rig with Tight Shadow Frustum
  const hemiLight = new THREE.HemisphereLight('#f2fbfa', '#164538', 1.15);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight('#fff2d6', 2.25);
  keyLight.position.set(18, 32, 22);
  keyLight.castShadow = !isSoftwareGl;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 4;
  keyLight.shadow.camera.far = 90;
  keyLight.shadow.camera.left = -26;
  keyLight.shadow.camera.right = 26;
  keyLight.shadow.camera.top = 24;
  keyLight.shadow.camera.bottom = -24;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.02;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight('#9ef0f8', 0.85);
  rimLight.position.set(-26, 14, -22);
  scene.add(rimLight);

  // OrbitControls with polar limit so camera stays gracefully above Paramecia sea
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.06;
  controls.maxPolarAngle = Math.PI / 2.12;
  controls.minDistance = 8;
  controls.maxDistance = 68;
  controls.target.set(...PARAMECIA_3D_OVERVIEW.target);
  controls.update();

  // Shared Antique Gold PBR Material
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: '#d4af37',
    metalness: 0.92,
    roughness: 0.18,
    clearcoat: 0.7,
    emissive: '#4d3a08',
    emissiveIntensity: 0.25,
  });

  // === PARAMECIA SENTIENT PRIMORDIAL OCEAN (Extended Natural Horizon) ===
  const oceanGeo = new THREE.CircleGeometry(145, 72);
  oceanGeo.rotateX(-Math.PI / 2);
  const oceanMat = new THREE.MeshPhysicalMaterial({
    color: '#cde9e5',
    roughness: 0.22,
    metalness: 0.08,
    clearcoat: 0.85,
    clearcoatRoughness: 0.16,
    bumpMap: oceanBump,
    bumpScale: 0.14,
  });
  const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
  oceanMesh.receiveShadow = true;
  scene.add(oceanMesh);

  // =========================================================================
  // ISLAND 1: TRIQUEL (WEST — DISTINCT ELEVATED ISLAND IN PARAMECIA)
  // =========================================================================
  const triquelGroup = new THREE.Group();
  triquelGroup.position.set(-11.2, 0, 1.5);

  const triquelShape = createOrganicIslandShape([
    [-7.5, -1.5],
    [-5.8, -5.8],
    [0.5, -6.5],
    [6.8, -4.0],
    [7.4, 1.5],
    [4.2, 6.4],
    [-2.5, 6.8],
    [-6.9, 3.4],
  ]);
  const triquelGeo = new THREE.ExtrudeGeometry(triquelShape, {
    depth: 1.05,
    bevelEnabled: true,
    bevelThickness: 0.35,
    bevelSize: 0.65,
    bevelSegments: 4,
  });
  triquelGeo.rotateX(-Math.PI / 2);
  const triquelMat = new THREE.MeshStandardMaterial({
    color: '#c9e0d5',
    roughness: 0.78,
    metalness: 0.05,
    bumpMap: mineralBump,
    bumpScale: 0.09,
  });
  const triquelLand = new THREE.Mesh(triquelGeo, triquelMat);
  triquelLand.position.y = -0.15;
  triquelLand.castShadow = true;
  triquelLand.receiveShadow = true;
  triquelGroup.add(triquelLand);

  // Triquel Landmarks grounded flush at Y = 1.25 (island deck height)
  const { group: rootspireModel, crownRing: rootspireCrown } = buildRootspireModel(
    mineralBump,
    goldMat,
    contactShadowTex
  );
  rootspireModel.position.set(-1.0, 1.22, -1.3);
  triquelGroup.add(rootspireModel);

  const { group: emberstatesModel, sigilRings: emberSigils } = buildEmberstatesModel(
    mineralBump,
    goldMat,
    contactShadowTex
  );
  emberstatesModel.position.set(4.0, 1.22, -0.3);
  triquelGroup.add(emberstatesModel);

  // Hells Branch Geothermal Basalt Basin (South edge of Triquel)
  const hellsGroup = new THREE.Group();
  hellsGroup.position.set(0.4, 1.22, 4.7);
  const basinRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.55, 0.24, 12, 32),
    new THREE.MeshStandardMaterial({
      color: '#2b4039',
      roughness: 0.82,
      metalness: 0.14,
      bumpMap: mineralBump,
      bumpScale: 0.08,
    })
  );
  basinRing.rotation.x = Math.PI / 2;
  basinRing.position.y = 0.12;
  hellsGroup.add(basinRing);

  const repairSeal = new THREE.Mesh(
    new THREE.TorusGeometry(1.05, 0.06, 10, 32),
    new THREE.MeshStandardMaterial({
      color: '#c026d3',
      emissive: '#c026d3',
      emissiveIntensity: 1.35,
      roughness: 0.25,
    })
  );
  repairSeal.rotation.x = Math.PI / 2;
  repairSeal.position.y = 0.32;
  hellsGroup.add(repairSeal);
  triquelGroup.add(hellsGroup);

  scene.add(triquelGroup);

  // =========================================================================
  // ISLAND 2: WHISPERWOODS (EAST — COMPLETELY SEPARATE ISLAND ACROSS SEA)
  // =========================================================================
  const whisperGroup = new THREE.Group();
  whisperGroup.position.set(12.5, 0, -1.2);

  const whisperShape = createOrganicIslandShape([
    [-6.6, -1.2],
    [-4.5, -5.2],
    [1.8, -5.8],
    [6.8, -2.5],
    [6.6, 2.8],
    [2.4, 5.8],
    [-3.6, 5.0],
    [-6.4, 2.2],
  ]);
  const whisperGeo = new THREE.ExtrudeGeometry(whisperShape, {
    depth: 1.0,
    bevelEnabled: true,
    bevelThickness: 0.34,
    bevelSize: 0.6,
    bevelSegments: 4,
  });
  whisperGeo.rotateX(-Math.PI / 2);
  const whisperMat = new THREE.MeshStandardMaterial({
    color: '#c2e4ce',
    roughness: 0.8,
    metalness: 0.04,
    bumpMap: mineralBump,
    bumpScale: 0.08,
  });
  const whisperLand = new THREE.Mesh(whisperGeo, whisperMat);
  whisperLand.position.y = -0.15;
  whisperLand.castShadow = true;
  whisperLand.receiveShadow = true;
  whisperGroup.add(whisperLand);

  // Whisperwoods SG-3 Sanctuary Shrine
  const whisperShrine = buildWhisperwoodsShrine(goldMat, contactShadowTex);
  whisperShrine.position.set(0.2, 1.18, 0.1);
  whisperGroup.add(whisperShrine);

  // InstancedMesh Living Organic Canopy Groves & Hügelkultur Mounds (64 instances with ±15% scale & color variation)
  const canopyCount = 64;
  const canopyGeo = new THREE.DodecahedronGeometry(0.68, 1);
  const canopyMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.72,
    metalness: 0.05,
  });
  const canopyInstanced = new THREE.InstancedMesh(canopyGeo, canopyMat, canopyCount);
  canopyInstanced.castShadow = !isSoftwareGl;
  canopyInstanced.receiveShadow = true;

  const trunkGeo = new THREE.CylinderGeometry(0.12, 0.22, 0.9, 6);
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#1b4332', roughness: 0.85, metalness: 0.04 });
  const trunkInstanced = new THREE.InstancedMesh(trunkGeo, trunkMat, canopyCount);

  const dummy = new THREE.Object3D();
  const tintPalette = [
    new THREE.Color('#22c55e'),
    new THREE.Color('#16a34a'),
    new THREE.Color('#15803d'),
    new THREE.Color('#a855f7'),
    new THREE.Color('#ec4899'),
    new THREE.Color('#34d399'),
  ];

  let seed = 54321;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < canopyCount; i++) {
    const angle = rand() * Math.PI * 2;
    const radius = 1.9 + rand() * 3.6;
    const tx = Math.cos(angle) * radius;
    const tz = Math.sin(angle) * radius * 0.85;
    const scale = 0.85 + rand() * 0.3; // ±15% variation

    // Grounded trunk flush on Whisperwoods surface (Y=1.18)
    dummy.position.set(tx, 1.18 + 0.45 * scale, tz);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.set(scale, scale, scale);
    dummy.updateMatrix();
    trunkInstanced.setMatrixAt(i, dummy.matrix);

    // Living canopy crown perched on trunk
    dummy.position.set(tx, 1.18 + 1.05 * scale, tz);
    dummy.scale.set(scale * 1.15, scale * 0.82, scale * 1.15);
    dummy.updateMatrix();
    canopyInstanced.setMatrixAt(i, dummy.matrix);

    const tint = tintPalette[Math.floor(rand() * tintPalette.length)];
    canopyInstanced.setColorAt(i, tint);
  }
  trunkInstanced.instanceMatrix.needsUpdate = true;
  canopyInstanced.instanceMatrix.needsUpdate = true;
  if (canopyInstanced.instanceColor) canopyInstanced.instanceColor.needsUpdate = true;
  trunkInstanced.computeBoundingSphere();
  canopyInstanced.computeBoundingSphere();
  whisperGroup.add(trunkInstanced);
  whisperGroup.add(canopyInstanced);

  scene.add(whisperGroup);

  // =========================================================================
  // OPEN-WATER OCEAN CURRENTS (SG-4), PELAGIC WELL (SG-10) & TELEMETRY ARCS
  // =========================================================================
  const currentsGroup = new THREE.Group();
  currentsGroup.visible = options.showCurrents;

  const currentSpecs: { pts: [number, number, number][]; color: string }[] = [
    {
      pts: [
        [-26, 0.14, -7],
        [-11, 0.14, -9.5],
        [1, 0.14, -8.2],
        [14, 0.14, -10.5],
        [28, 0.14, -6],
      ],
      color: '#00cfe8',
    },
    {
      pts: [
        [-1.8, 0.14, 18],
        [0.4, 0.14, 7],
        [1.2, 0.14, -1],
        [2.2, 0.14, -9],
        [5.5, 0.14, -18],
      ],
      color: '#1a73e8',
    },
    {
      pts: [
        [-25, 0.14, 11],
        [-9, 0.14, 12.5],
        [2.5, 0.14, 6.5],
        [16, 0.14, 9.5],
        [27, 0.14, 5],
      ],
      color: '#22c55e',
    },
  ];

  for (const spec of currentSpecs) {
    const curve = new THREE.CatmullRomCurve3(spec.pts.map((p) => new THREE.Vector3(...p)));
    const ribbon = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 48, 0.12, 6, false),
      new THREE.MeshBasicMaterial({
        color: spec.color,
        transparent: true,
        opacity: 0.72,
      })
    );
    currentsGroup.add(ribbon);
  }
  scene.add(currentsGroup);

  // Inter-Island Bio-Acoustic & Mycelial Telemetry Arcs orchestrated by felix.null
  const telemetryGroup = new THREE.Group();
  telemetryGroup.visible = options.showTelemetry;
  const arcSpecs: { from: [number, number, number]; peak: [number, number, number]; to: [number, number, number]; color: string }[] = [
    { from: [-12.2, 7.6, 0.2], peak: [0.2, 11.4, -1.6], to: [12.7, 3.6, -1.1], color: '#7c3aed' },
    { from: [-7.2, 4.0, 1.2], peak: [2.4, 6.6, 0.4], to: [12.7, 2.8, -1.1], color: '#ff4da6' },
    { from: [-10.8, 1.8, 6.2], peak: [0.6, 4.8, 3.6], to: [12.7, 2.2, -1.1], color: '#00cfe8' },
  ];
  const telemetryCurves: { curve: THREE.CatmullRomCurve3; color: string; speed: number }[] = [];
  for (let i = 0; i < arcSpecs.length; i++) {
    const arc = arcSpecs[i];
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(...arc.from),
      new THREE.Vector3(...arc.peak),
      new THREE.Vector3(...arc.to),
    ]);
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 36, 0.075, 8, false),
      new THREE.MeshStandardMaterial({
        color: arc.color,
        emissive: arc.color,
        emissiveIntensity: 1.25,
        roughness: 0.25,
      })
    );
    telemetryGroup.add(tube);
    telemetryCurves.push({ curve, color: arc.color, speed: 0.24 + i * 0.05 });
  }

  // Live felix.null ConsentSignal / ReEntryCheck telemetry packets gliding across open Paramecia sea
  const packetsPerArc = 4;
  const telemetryPackets = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.22, 10, 10),
    new THREE.MeshBasicMaterial({ color: '#ffffff' }),
    telemetryCurves.length * packetsPerArc
  );
  telemetryPackets.frustumCulled = false;
  const pktColor = new THREE.Color();
  for (let a = 0; a < telemetryCurves.length; a++) {
    pktColor.set(telemetryCurves[a].color);
    for (let k = 0; k < packetsPerArc; k++) {
      telemetryPackets.setColorAt(a * packetsPerArc + k, pktColor);
    }
  }
  if (telemetryPackets.instanceColor) telemetryPackets.instanceColor.needsUpdate = true;
  telemetryGroup.add(telemetryPackets);
  scene.add(telemetryGroup);

  // Pelagic Standing Wave Well (SG-10) in Northern Open Water
  const gatesGroup = new THREE.Group();
  gatesGroup.visible = options.showGates;
  const wellGroup = new THREE.Group();
  wellGroup.position.set(0.5, 0.16, -8.5);
  [2.8, 1.9, 1.0].forEach((r, idx) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(r, 0.06, 8, 48),
      idx === 1
        ? goldMat
        : new THREE.MeshStandardMaterial({
            color: '#00b8d4',
            emissive: '#00b8d4',
            emissiveIntensity: 1.1,
            roughness: 0.2,
          })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = idx * 0.06;
    wellGroup.add(ring);
  });
  gatesGroup.add(wellGroup);
  scene.add(gatesGroup);

  // Serene Point Zero Atmospheric Stardust & Photonic Sea-Mist (3D Perlin Curl Turbulence)
  const { points: pointZeroStardust, material: pointZeroStardustMat } =
    createPerlinAtmosphericStardust({
      count: 200,
      seed: 61423,
      minRadius: 2.4,
      maxRadius: 26.0,
      minY: 0.7,
      maxY: 11.5,
      palette: ['#0e8c87', '#c99b2a', '#2ea89c', '#6d4cd6', '#16a34a'],
      noiseScale: 0.13,
      turbulenceAmp: 0.56,
      flowSpeed: 0.085,
      swirlSpeed: 0.026,
      verticalDrift: 0.14,
      baseOpacity: 0.22,
      pointScale: 132,
      maxPointSize: 11.0,
      blending: THREE.NormalBlending,
      lightBackdrop: true,
    });
  pointZeroStardustMat.uniforms.uPixelRatio.value = renderer.getPixelRatio();
  scene.add(pointZeroStardust);

  // Dedicated Layer-1 Raycast Proxy Spheres + Floating 3D Landmark Labels
  const proxyMeshes: THREE.Mesh[] = [];
  const labelTextures: THREE.CanvasTexture[] = [];
  const labelsGroup = new THREE.Group();
  labelsGroup.visible = options.showLabels;
  scene.add(labelsGroup);

  const labelAccents: Record<string, string> = {
    'triquel-island': '#145244',
    'triquel-rootspire': '#7c3aed',
    'triquel-emberstates': '#e04098',
    'triquel-hells-branch': '#c026d3',
    'whisperwoods-island': '#16a34a',
    'paramecia-sg10': '#00a8c6',
  };

  const proxyGeo = new THREE.SphereGeometry(2.6, 10, 10);
  const proxyMat = new THREE.MeshBasicMaterial({ visible: false });
  for (const lm of PARAMECIA_3D_LANDMARKS) {
    const p = new THREE.Mesh(proxyGeo, proxyMat);
    p.position.set(...lm.position);
    p.userData.atlasNodeId = lm.atlasNodeId;
    p.userData.label = lm.name;
    p.layers.set(1);
    scene.add(p);
    proxyMeshes.push(p);

    const accent = labelAccents[lm.atlasNodeId] ?? '#d4af37';
    const { sprite, texture } = create3DLabelSprite(
      lm.shortLabel,
      lm.gateId,
      accent,
      lm.atlasNodeId === 'triquel-island' || lm.atlasNodeId === 'whisperwoods-island' ? 5.2 : 4.2,
      'archival'
    );
    const yLift =
      lm.atlasNodeId === 'triquel-island'
        ? 5.6
        : lm.atlasNodeId === 'triquel-rootspire'
        ? 4.4
        : lm.atlasNodeId === 'whisperwoods-island'
        ? 3.8
        : 2.8;
    sprite.position.set(lm.position[0], lm.position[1] + yLift, lm.position[2]);
    sprite.renderOrder = 20;
    labelsGroup.add(sprite);
    labelTextures.push(texture);
  }

  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  let transitioning = false;
  controls.addEventListener('start', () => {
    transitioning = false;
  });

  const focusLandmark = (atlasNodeId: string | null) => {
    if (!atlasNodeId) {
      _camGoal.set(...PARAMECIA_3D_OVERVIEW.position);
      _lookGoal.set(...PARAMECIA_3D_OVERVIEW.target);
      transitioning = true;
      return;
    }
    const lm = PARAMECIA_3D_LANDMARKS.find((l) => l.atlasNodeId === atlasNodeId);
    if (!lm) return;
    _lookGoal.set(...lm.position);
    _camGoal.set(
      lm.position[0] + lm.cameraOffset[0],
      lm.position[1] + lm.cameraOffset[1],
      lm.position[2] + lm.cameraOffset[2]
    );
    transitioning = true;
  };

  // Throttled Layer-1 Raycasting
  _raycaster.layers.set(1);
  let lastHover = 0;
  let downPos = { x: 0, y: 0 };

  const setPointer = (e: PointerEvent) => {
    const rect = renderer.domElement.getBoundingClientRect();
    _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  };

  const onPointerDown = (e: PointerEvent) => {
    downPos = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e: PointerEvent) => {
    if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) return;
    setPointer(e);
    _raycaster.setFromCamera(_pointer, camera);
    const hits = _raycaster.intersectObjects(proxyMeshes, false);
    if (hits.length > 0) {
      const id = hits[0].object.userData.atlasNodeId as string;
      focusLandmark(id);
      callbacks.onSelectNode(id);
    }
  };
  const onPointerMove = (e: PointerEvent) => {
    const now = performance.now();
    if (now - lastHover < 55) return;
    lastHover = now;
    setPointer(e);
    _raycaster.setFromCamera(_pointer, camera);
    const hits = _raycaster.intersectObjects(proxyMeshes, false);
    if (hits.length > 0) {
      renderer.domElement.style.cursor = 'pointer';
      callbacks.onHoverNode(hits[0].object.userData.label as string);
    } else {
      renderer.domElement.style.cursor = 'grab';
      callbacks.onHoverNode(null);
    }
  };

  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointerup', onPointerUp);
  renderer.domElement.addEventListener('pointermove', onPointerMove);

  const onContextLost = (e: Event) => {
    e.preventDefault();
    callbacks.onContextLost();
  };
  const onContextRestored = () => callbacks.onContextRestored();
  renderer.domElement.addEventListener('webglcontextlost', onContextLost);
  renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

  const resizeObserver = new ResizeObserver(() => {
    const w = Math.max(1, mountEl.clientWidth);
    const h = Math.max(1, mountEl.clientHeight);
    const nextPixelRatio = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(nextPixelRatio);
    pointZeroStardustMat.uniforms.uPixelRatio.value = nextPixelRatio;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });
  resizeObserver.observe(mountEl);

  let disposed = false;
  let frameId = 0;
  let elapsed = 0;
  let lastTime = performance.now();

  const afterDraw = (cb: () => void) => {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) frameId = window.setTimeout(poll, 5);
        else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    } else {
      frameId = window.setTimeout(cb, 80);
    }
  };

  const tick = () => {
    if (disposed) return;
    const now = performance.now();
    const delta = Math.min(0.08, (now - lastTime) / 1000);
    lastTime = now;
    elapsed += delta;

    // Gentle living animations, Perlin stardust flow & live felix.null telemetry across Paramecia sea
    pointZeroStardustMat.uniforms.uTime.value = elapsed;
    oceanBump.offset.x += delta * 0.025;
    oceanBump.offset.y += delta * 0.015;
    rootspireCrown.rotation.z += delta * 0.55;
    emberSigils.rotation.y += delta * 0.42;
    wellGroup.rotation.y -= delta * 0.35;

    if (telemetryGroup.visible) {
      let idx = 0;
      for (let a = 0; a < telemetryCurves.length; a++) {
        const entry = telemetryCurves[a];
        for (let k = 0; k < packetsPerArc; k++) {
          const u = (elapsed * entry.speed + k / packetsPerArc) % 1;
          entry.curve.getPointAt(u, _pPulsePos);
          const s = 0.8 + 0.32 * Math.sin(elapsed * 5 + idx);
          _pPulseScale.set(s, s, s);
          _pPulseMat.compose(_pPulsePos, _pPulseQuat, _pPulseScale);
          telemetryPackets.setMatrixAt(idx, _pPulseMat);
          idx++;
        }
      }
      telemetryPackets.instanceMatrix.needsUpdate = true;
    }

    if (options.autoOrbit && !transitioning) {
      const angle = delta * 0.08;
      const cx = camera.position.x - controls.target.x;
      const cz = camera.position.z - controls.target.z;
      camera.position.x = controls.target.x + cx * Math.cos(angle) - cz * Math.sin(angle);
      camera.position.z = controls.target.z + cx * Math.sin(angle) + cz * Math.cos(angle);
    }

    if (transitioning) {
      const alpha = 1 - Math.exp(-4.8 * delta);
      camera.position.lerp(_camGoal, alpha);
      controls.target.lerp(_lookGoal, alpha);
      _scratch.copy(camera.position).sub(_camGoal);
      if (_scratch.lengthSq() < 0.025) {
        transitioning = false;
      }
    }

    controls.update();
    renderer.render(scene, camera);

    if (isSoftwareGl) afterDraw(tick);
    else frameId = requestAnimationFrame(tick);
  };

  tick();

  return {
    focusLandmark,
    resetCamera: () => focusLandmark(null),
    updateOptions: (next) => {
      options = { ...options, ...next };
      currentsGroup.visible = options.showCurrents;
      telemetryGroup.visible = options.showTelemetry;
      gatesGroup.visible = options.showGates;
      labelsGroup.visible = options.showLabels;
    },
    capturePng: () => {
      if (disposed) return null;
      renderer.render(scene, camera);
      return renderer.domElement.toDataURL('image/png');
    },
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) (obj as THREE.Mesh).geometry.dispose();
        const mat = (obj as THREE.Mesh).material;
        if (mat) {
          if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
          else mat.dispose();
        }
      });

      for (const tex of labelTextures) tex.dispose();
      mineralBump.dispose();
      oceanBump.dispose();
      contactShadowTex.dispose();
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mountEl) {
        mountEl.removeChild(renderer.domElement);
      }
    },
  };
}
