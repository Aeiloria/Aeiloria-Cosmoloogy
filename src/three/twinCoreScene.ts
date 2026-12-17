import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  create3DLabelSprite,
  createContactShadowTexture,
  createMineralBumpTexture,
  createSoftGlowTexture,
  detectSoftwareWebGL,
} from './proceduralTextures';
import { GLSL_PERLIN_TURBULENCE } from './perlinStardustShader';

export interface TwinCore3DLandmark {
  id: string;
  atlasNodeId: string;
  label: string;
  shortLabel: string;
  position: [number, number, number];
  cameraOffset: [number, number, number];
}

export const TWIN_CORE_3D_LANDMARKS: TwinCore3DLandmark[] = [
  {
    id: 'reef',
    atlasNodeId: 'tc-reef',
    label: 'Amber-Basalt Reef · P1 Anchor (SG-8)',
    shortLabel: 'Amber-Basalt Reef',
    position: [-14.0, 1.8, 0.0],
    cameraOffset: [-7.5, 9.5, 16.5],
  },
  {
    id: 'causeway',
    atlasNodeId: 'tc-causeway',
    label: 'Shear-Span Causeway · 13th Virtue Thread',
    shortLabel: 'Shear-Span',
    position: [0.0, 2.2, 0.0],
    cameraOffset: [0.0, 8.8, 17.0],
  },
  {
    id: 'atrium',
    atlasNodeId: 'tc-atrium',
    label: 'Spire-Weave Atrium · M31* Anchor (SG-8)',
    shortLabel: 'Spire-Weave Atrium',
    position: [14.0, 3.2, -0.5],
    cameraOffset: [8.5, 10.5, 17.5],
  },
  {
    id: 'nursery',
    atlasNodeId: 'tc-nursery',
    label: 'Sealed Spore-Canopy & Grazer Nursery',
    shortLabel: 'Spore Nursery',
    position: [13.5, 1.6, 9.2],
    cameraOffset: [5.5, 6.2, 11.2],
  },
];

export interface TwinCore3DOptions {
  showSpores: boolean;
  showTelemetry: boolean;
  showWeavers: boolean;
  showLabels: boolean;
  autoOrbit: boolean;
}

export interface TwinCore3DCallbacks {
  onSelectNode: (atlasNodeId: string) => void;
  onHoverNode: (label: string | null) => void;
  onContextLost: () => void;
  onContextRestored: () => void;
}

export interface TwinCore3DController {
  updateOptions: (opts: TwinCore3DOptions) => void;
  focusLandmark: (atlasNodeId: string | null) => void;
  resetCamera: () => void;
  capturePng: () => string | null;
  dispose: () => void;
}

const DEFAULT_CAMERA_POS = new THREE.Vector3(2.5, 18.5, 36.5);
const DEFAULT_CAMERA_TARGET = new THREE.Vector3(0.5, 3.2, 0.5);

function createHexShape(radius: number): THREE.Shape {
  const shape = new THREE.Shape();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const x = Math.cos(a) * radius;
    const y = Math.sin(a) * radius;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

function createOrganicAtollShape(radiusX: number, radiusZ: number): THREE.Shape {
  const shape = new THREE.Shape();
  const pts: THREE.Vector2[] = [];
  const count = 18;
  for (let i = 0; i < count; i++) {
    const t = (i / count) * Math.PI * 2;
    const wobble = 1 + Math.sin(t * 3) * 0.12 + Math.cos(t * 5) * 0.07;
    pts.push(new THREE.Vector2(Math.cos(t) * radiusX * wobble, Math.sin(t) * radiusZ * wobble));
  }
  shape.moveTo(pts[0].x, pts[0].y);
  for (let i = 0; i < pts.length; i++) {
    const p1 = pts[(i + 1) % pts.length];
    const p2 = pts[(i + 2) % pts.length];
    const midX = (p1.x + p2.x) * 0.5;
    const midY = (p1.y + p2.y) * 0.5;
    shape.quadraticCurveTo(p1.x, p1.y, midX, midY);
  }
  shape.closePath();
  return shape;
}

export function initTwinCore3DScene(
  container: HTMLElement,
  initialOptions: TwinCore3DOptions,
  callbacks: TwinCore3DCallbacks
): TwinCore3DController {
  const isSoftware = detectSoftwareWebGL();
  let opts: TwinCore3DOptions = { ...initialOptions };

  // 1. Renderer — studio PBR tone-mapped luminous oceanic teal space (0x174857, zero black)
  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftware,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftware ? 1 : 2));
  renderer.setSize(container.clientWidth || 960, container.clientHeight || 600);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = !isSoftware;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  container.appendChild(renderer.domElement);

  const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());

  // 2. Scene, Fog & Studio PMREM Environment
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x174857);
  scene.fog = new THREE.FogExp2(0x174857, 0.0072);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envRT = pmrem.fromScene(roomEnv, 0.04);
  roomEnv.dispose();
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.62;
  pmrem.dispose();

  // 3. Camera & Damped OrbitControls
  const camera = new THREE.PerspectiveCamera(
    44,
    (container.clientWidth || 960) / Math.max(1, container.clientHeight || 600),
    0.2,
    240
  );
  camera.position.copy(DEFAULT_CAMERA_POS);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = !isSoftware;
  controls.dampingFactor = 0.06;
  controls.minDistance = 8;
  controls.maxDistance = 72;
  controls.maxPolarAngle = Math.PI * 0.485;
  controls.target.copy(DEFAULT_CAMERA_TARGET);
  controls.update();

  // 4. Studio Lighting Rig
  const hemiLight = new THREE.HemisphereLight(0x9beeff, 0x1d584e, 0.92);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.1);
  keyLight.position.set(18, 28, 20);
  if (!isSoftware) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 4;
    keyLight.shadow.camera.far = 84;
    keyLight.shadow.camera.left = -28;
    keyLight.shadow.camera.right = 28;
    keyLight.shadow.camera.top = 24;
    keyLight.shadow.camera.bottom = -24;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
  }
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xe04098, 0.85);
  rimLight.position.set(-22, 12, -18);
  scene.add(rimLight);

  const p1Light = new THREE.PointLight(0xffd27d, 16, 28, 1.5);
  p1Light.position.set(-14, 9.2, 0);
  scene.add(p1Light);

  const m31Light = new THREE.PointLight(0xe04098, 18, 30, 1.5);
  m31Light.position.set(14, 9.8, -0.5);
  scene.add(m31Light);

  // 5. Procedural Textures
  const glowTex = createSoftGlowTexture(maxAniso);
  const shadowTex = createContactShadowTexture(maxAniso);
  const mineralBump = createMineralBumpTexture(maxAniso);

  // Shared PBR Materials with deliberate roughness/metalness contrast (>= 0.25)
  const basaltMat = new THREE.MeshStandardMaterial({
    color: 0x162b26,
    roughness: 0.82,
    metalness: 0.1,
    bumpMap: mineralBump,
    bumpScale: 0.14,
  });
  const amberCoralMat = new THREE.MeshStandardMaterial({
    color: 0x5c3e1a,
    roughness: 0.66,
    metalness: 0.22,
    bumpMap: mineralBump,
    bumpScale: 0.12,
  });
  const goldInlayMat = new THREE.MeshStandardMaterial({
    color: 0xd4af37,
    roughness: 0.22,
    metalness: 0.86,
    emissive: 0x423007,
    emissiveIntensity: 0.35,
  });
  const livingTimberMat = new THREE.MeshStandardMaterial({
    color: 0x19473a,
    roughness: 0.62,
    metalness: 0.12,
    bumpMap: mineralBump,
    bumpScale: 0.1,
  });
  const atriumDeckMat = new THREE.MeshStandardMaterial({
    color: 0x1e5c52,
    roughness: 0.74,
    metalness: 0.16,
    bumpMap: mineralBump,
    bumpScale: 0.08,
  });
  const cyanBioMat = new THREE.MeshStandardMaterial({
    color: 0x00cfe8,
    roughness: 0.24,
    metalness: 0.18,
    emissive: 0x008ba3,
    emissiveIntensity: 0.75,
  });
  const pinkGateMat = new THREE.MeshStandardMaterial({
    color: 0xe04098,
    roughness: 0.2,
    metalness: 0.25,
    emissive: 0xb82475,
    emissiveIntensity: 0.9,
  });
  const violetRingMat = new THREE.MeshStandardMaterial({
    color: 0x7c3aed,
    roughness: 0.25,
    metalness: 0.35,
    emissive: 0x4c1d95,
    emissiveIntensity: 0.7,
  });
  const sanctuaryMossMat = new THREE.MeshStandardMaterial({
    color: 0x155c3e,
    roughness: 0.76,
    metalness: 0.05,
    bumpMap: mineralBump,
    bumpScale: 0.11,
  });

  // 6. Ambient Andromeda Bulge Stardust Field (Low-Noise 3D Perlin Curl Turbulence)
  const starCount = 680;
  const starPos = new Float32Array(starCount * 3);
  const starCols = new Float32Array(starCount * 3);
  const starSizes = new Float32Array(starCount);
  const starPhases = new Float32Array(starCount);
  const starPalette = [
    new THREE.Color(0xeaf8f6),
    new THREE.Color(0xf7df9c),
    new THREE.Color(0x6ee7d8),
    new THREE.Color(0x5eead4),
    new THREE.Color(0xc4b5fd),
  ];
  let seed = 40921;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < starCount; i++) {
    const r = 34 + rand() * 82;
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(2 * rand() - 1);
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi) * 0.65 + 6;
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    const col = starPalette[i % starPalette.length];
    starCols[i * 3] = col.r;
    starCols[i * 3 + 1] = col.g;
    starCols[i * 3 + 2] = col.b;
    starSizes[i] = 0.72 + Math.pow(rand(), 2.2) * 1.15;
    starPhases[i] = rand() * Math.PI * 2;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starCols, 3));
  starGeo.setAttribute('aSize', new THREE.BufferAttribute(starSizes, 1));
  starGeo.setAttribute('aPhase', new THREE.BufferAttribute(starPhases, 1));

  const starMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: renderer.getPixelRatio() },
      uNoiseScale: { value: 0.042 },
      uTurbulenceAmp: { value: 0.75 },
      uFlowSpeed: { value: 0.048 },
      uOpacity: { value: 0.4 },
    },
    vertexShader: `
      attribute float aSize;
      attribute float aPhase;
      varying vec3 vColor;
      varying float vShimmer;
      uniform float uTime;
      uniform float uPixelRatio;
      uniform float uNoiseScale;
      uniform float uTurbulenceAmp;
      uniform float uFlowSpeed;

      ${GLSL_PERLIN_TURBULENCE}

      void main() {
        vColor = color;
        vec3 curl = perlinCurlField(position, uTime, uNoiseScale, uFlowSpeed);
        vec3 flowPos = position + curl * uTurbulenceAmp;
        float wave = 0.5 + 0.5 * perlinPotential(position * (uNoiseScale * 0.85) + vec3(uTime * uFlowSpeed * 0.6, 0.0, -uTime * uFlowSpeed * 0.4));
        vShimmer = (0.78 + 0.22 * wave) * (0.94 + 0.06 * sin(uTime * 0.55 + aPhase));
        vec4 mvPosition = modelViewMatrix * vec4(flowPos, 1.0);
        gl_PointSize = aSize * uPixelRatio * (170.0 / max(14.0, -mvPosition.z));
        gl_PointSize = clamp(gl_PointSize, 1.15, 11.2);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vShimmer;
      uniform float uOpacity;

      void main() {
        vec2 uv = gl_PointCoord - vec2(0.5);
        float dist = length(uv);
        if (dist > 0.5) discard;

        float radial = smoothstep(0.5, 0.04, dist);
        float halo = pow(radial, 2.55) * 0.84 + pow(radial, 1.5) * 0.16;
        vec3 col = mix(vColor, vec3(1.0, 0.99, 0.95), pow(radial, 4.0) * 0.3);
        gl_FragColor = vec4(col, halo * vShimmer * uOpacity);
      }
    `,
    transparent: true,
    depthWrite: false,
    fog: false,
    blending: THREE.AdditiveBlending,
    vertexColors: true,
  });
  const starField = new THREE.Points(starGeo, starMat);
  starField.frustumCulled = false;
  scene.add(starField);

  // Subtle translucent harmonic barycenter grid plane below the loom
  const baryPlane = new THREE.Mesh(
    new THREE.RingGeometry(1.5, 29, 64),
    new THREE.MeshBasicMaterial({
      color: 0x246b5e,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  baryPlane.rotation.x = -Math.PI / 2;
  baryPlane.position.y = -0.35;
  scene.add(baryPlane);

  // =========================================================================
  // STRUCTURE A: COMPOSITE 10-PART AMBER-BASALT REEF (P1 Anchor, West)
  // =========================================================================
  const reefGroup = new THREE.Group();
  reefGroup.position.set(-14.0, 0.0, 0.0);
  scene.add(reefGroup);

  const atollOuterShape = createOrganicAtollShape(6.2, 5.4);
  const atollBaseGeo = new THREE.ExtrudeGeometry(atollOuterShape, {
    depth: 1.15,
    bevelEnabled: true,
    bevelThickness: 0.24,
    bevelSize: 0.28,
    bevelSegments: 3,
  });
  atollBaseGeo.rotateX(-Math.PI / 2);
  const atollBase = new THREE.Mesh(atollBaseGeo, basaltMat);
  atollBase.position.y = 0.0;
  atollBase.castShadow = true;
  atollBase.receiveShadow = true;
  reefGroup.add(atollBase);

  const atollUpperShape = createOrganicAtollShape(4.1, 3.6);
  const atollUpperGeo = new THREE.ExtrudeGeometry(atollUpperShape, {
    depth: 0.85,
    bevelEnabled: true,
    bevelThickness: 0.16,
    bevelSize: 0.2,
    bevelSegments: 3,
  });
  atollUpperGeo.rotateX(-Math.PI / 2);
  const atollUpper = new THREE.Mesh(atollUpperGeo, amberCoralMat);
  atollUpper.position.set(-0.2, 1.15, 0.1);
  atollUpper.castShadow = true;
  atollUpper.receiveShadow = true;
  reefGroup.add(atollUpper);

  // Antique-gold harmonic inlay ring embedded flush on the terrace
  const reefInlayRing = new THREE.Mesh(new THREE.TorusGeometry(2.85, 0.09, 14, 48), goldInlayMat);
  reefInlayRing.rotation.x = Math.PI / 2;
  reefInlayRing.position.set(-0.2, 2.08, 0.1);
  reefGroup.add(reefInlayRing);

  // 5 LatheGeometry silicate-gold memory pylons around the reef
  const pylonProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.58, 0.0),
    new THREE.Vector2(0.46, 0.45),
    new THREE.Vector2(0.32, 1.4),
    new THREE.Vector2(0.42, 2.15),
    new THREE.Vector2(0.18, 3.1),
    new THREE.Vector2(0.0, 3.45),
  ];
  const pylonGeo = new THREE.LatheGeometry(pylonProfile, 18);
  const pylonCoords: [number, number, number][] = [
    [-2.8, 1.25, -1.6],
    [-1.4, 2.0, 2.1],
    [1.7, 2.0, -2.0],
    [2.6, 1.25, 1.8],
    [-0.2, 2.0, -0.1],
  ];
  pylonCoords.forEach(([px, py, pz], idx) => {
    const pGroup = new THREE.Group();
    pGroup.position.set(px, py, pz);
    const scale = idx === 4 ? 1.28 : 0.86 + (idx % 2) * 0.15;
    pGroup.scale.setScalar(scale);

    const spire = new THREE.Mesh(pylonGeo, idx === 4 ? goldInlayMat : basaltMat);
    spire.castShadow = true;
    spire.receiveShadow = true;
    pGroup.add(spire);

    const band = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.06, 10, 24), goldInlayMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = 1.95;
    pGroup.add(band);

    const tipBeacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), cyanBioMat);
    tipBeacon.position.y = 3.75;
    pGroup.add(tipBeacon);

    reefGroup.add(pGroup);
  });

  // Soft radial contact shadow beneath the reef terrace
  const reefShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(15.5, 14.0),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
    })
  );
  reefShadow.rotation.x = -Math.PI / 2;
  reefShadow.position.y = -0.25;
  reefGroup.add(reefShadow);

  // Offset Stellar Bulge P1 Cluster hovering above Amber-Basalt Reef
  const p1Group = new THREE.Group();
  p1Group.position.set(0.0, 9.2, 0.0);
  reefGroup.add(p1Group);

  const p1Core = new THREE.Mesh(
    new THREE.SphereGeometry(1.55, 28, 28),
    new THREE.MeshStandardMaterial({
      color: 0xffd573,
      emissive: 0xd48e1a,
      emissiveIntensity: 1.5,
      roughness: 0.25,
      metalness: 0.1,
    })
  );
  p1Group.add(p1Core);

  const p1Halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffca57,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  p1Halo.scale.set(9.2, 9.2, 1);
  p1Group.add(p1Halo);

  const p1OrbitRing = new THREE.Mesh(new THREE.TorusGeometry(2.65, 0.05, 12, 48), goldInlayMat);
  p1OrbitRing.rotation.x = Math.PI * 0.38;
  p1Group.add(p1OrbitRing);

  // =========================================================================
  // STRUCTURE B: COMPOSITE 8-PART BRAIDED SHEAR-SPAN CAUSEWAY (13th Virtue)
  // =========================================================================
  const causewayGroup = new THREE.Group();
  scene.add(causewayGroup);

  const braidCurves: THREE.CatmullRomCurve3[] = [];
  const braidSpecs = [
    { phase: 0, ampY: 0.42, ampZ: 0.72, mat: cyanBioMat, radius: 0.12 },
    { phase: (Math.PI * 2) / 3, ampY: 0.42, ampZ: 0.72, mat: pinkGateMat, radius: 0.11 },
    { phase: (Math.PI * 4) / 3, ampY: 0.38, ampZ: 0.65, mat: goldInlayMat, radius: 0.1 },
  ];

  braidSpecs.forEach((spec) => {
    const pts: THREE.Vector3[] = [];
    const steps = 28;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = -9.4 + t * 18.8;
      const archY = 2.0 + Math.sin(t * Math.PI) * 1.45;
      const twist = t * Math.PI * 4 + spec.phase;
      const env = Math.sin(t * Math.PI);
      const y = archY + Math.sin(twist) * spec.ampY * env;
      const z = Math.cos(twist) * spec.ampZ * env;
      pts.push(new THREE.Vector3(x, y, z));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    braidCurves.push(curve);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, spec.radius, 10, false), spec.mat);
    tube.castShadow = true;
    causewayGroup.add(tube);
  });

  // Living organic deck ribbon running down the center of the Shear-Span
  const deckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-9.4, 2.0, 0),
    new THREE.Vector3(-4.5, 3.05, 0),
    new THREE.Vector3(0, 3.42, 0),
    new THREE.Vector3(4.5, 3.05, 0),
    new THREE.Vector3(9.4, 2.0, 0),
  ]);
  const deckSpine = new THREE.Mesh(
    new THREE.TubeGeometry(deckCurve, 48, 0.24, 8, false),
    livingTimberMat
  );
  deckSpine.scale.set(1, 0.35, 2.4);
  causewayGroup.add(deckSpine);

  // 7 Acoustic Shear-Damper Rings spaced along the bridge
  const damperRings: THREE.Mesh[] = [];
  for (let i = 0; i < 7; i++) {
    const t = (i + 1) / 8;
    const pt = deckCurve.getPoint(t);
    const ringRadius = 1.35 + Math.sin(t * Math.PI) * 0.65;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(ringRadius, 0.065, 12, 42),
      i === 3 ? goldInlayMat : violetRingMat
    );
    ring.position.copy(pt);
    ring.rotation.y = Math.PI / 2;
    causewayGroup.add(ring);
    damperRings.push(ring);
  }

  // Animated Translucent Multi-Fin Shear-Weavers gliding around the span
  const weaversGroup = new THREE.Group();
  scene.add(weaversGroup);
  const weaverMat = new THREE.MeshPhysicalMaterial({
    color: 0x38e4f5,
    emissive: 0x0c6b78,
    emissiveIntensity: 0.55,
    roughness: 0.18,
    metalness: 0.08,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
  });
  const weaverBodies: { group: THREE.Group; phase: number; radius: number; speed: number }[] = [];
  for (let i = 0; i < 4; i++) {
    const wg = new THREE.Group();
    const core = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.9, 6, 12), weaverMat);
    core.rotation.z = Math.PI / 2;
    wg.add(core);
    for (let f = 0; f < 3; f++) {
      const fin = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.95, 5), weaverMat);
      fin.rotation.x = (f * Math.PI * 2) / 3;
      fin.rotation.z = -Math.PI * 0.35;
      fin.position.set(-0.2 + f * 0.25, 0, 0);
      wg.add(fin);
    }
    weaversGroup.add(wg);
    weaverBodies.push({
      group: wg,
      phase: (i / 4) * Math.PI * 2,
      radius: 2.2 + (i % 2) * 0.85,
      speed: 0.52 + i * 0.08,
    });
  }

  // =========================================================================
  // STRUCTURE C: COMPOSITE 12-PART SPIRE-WEAVE ATRIUM (M31* Anchor, East)
  // =========================================================================
  const atriumGroup = new THREE.Group();
  atriumGroup.position.set(14.0, 0.0, -0.5);
  scene.add(atriumGroup);

  // Beveled hexagonal calibration base plinth
  const atriumHexBaseGeo = new THREE.ExtrudeGeometry(createHexShape(6.2), {
    depth: 1.2,
    bevelEnabled: true,
    bevelThickness: 0.22,
    bevelSize: 0.24,
    bevelSegments: 3,
  });
  atriumHexBaseGeo.rotateX(-Math.PI / 2);
  const atriumBase = new THREE.Mesh(atriumHexBaseGeo, atriumDeckMat);
  atriumBase.castShadow = true;
  atriumBase.receiveShadow = true;
  atriumGroup.add(atriumBase);

  const atriumInnerHexGeo = new THREE.ExtrudeGeometry(createHexShape(4.4), {
    depth: 0.5,
    bevelEnabled: true,
    bevelThickness: 0.1,
    bevelSize: 0.12,
    bevelSegments: 2,
  });
  atriumInnerHexGeo.rotateX(-Math.PI / 2);
  const atriumInnerDeck = new THREE.Mesh(atriumInnerHexGeo, basaltMat);
  atriumInnerDeck.position.y = 1.2;
  atriumInnerDeck.receiveShadow = true;
  atriumGroup.add(atriumInnerDeck);

  // 6 soaring woven living timber-analogous rib-arches meeting at the crown
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const ribCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 5.2, 1.15, Math.sin(a) * 5.2),
      new THREE.Vector3(Math.cos(a) * 4.5, 4.4, Math.sin(a) * 4.5),
      new THREE.Vector3(Math.cos(a + 0.18) * 2.4, 7.1, Math.sin(a + 0.18) * 2.4),
      new THREE.Vector3(Math.cos(a + 0.3) * 0.9, 8.2, Math.sin(a + 0.3) * 0.9),
    ]);
    const ribMesh = new THREE.Mesh(
      new THREE.TubeGeometry(ribCurve, 28, 0.22, 10, false),
      livingTimberMat
    );
    ribMesh.castShadow = true;
    atriumGroup.add(ribMesh);

    const veinMesh = new THREE.Mesh(
      new THREE.TubeGeometry(ribCurve, 28, 0.055, 6, false),
      i % 2 === 0 ? goldInlayMat : cyanBioMat
    );
    veinMesh.position.y = 0.06;
    atriumGroup.add(veinMesh);
  }

  // Rotating ConsentSignal & ReEntryCheck calibration halo
  const consentHalo = new THREE.Group();
  consentHalo.position.y = 2.05;
  atriumGroup.add(consentHalo);

  const consentOuter = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.08, 12, 48), goldInlayMat);
  consentOuter.rotation.x = Math.PI / 2;
  consentHalo.add(consentOuter);

  const consentInner = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.06, 10, 36), violetRingMat);
  consentInner.rotation.x = Math.PI / 2;
  consentHalo.add(consentInner);

  // Glowing SG-8 Circular Aperture Portal (AST-2026-0894 ↔ M31*)
  const sg8Group = new THREE.Group();
  sg8Group.position.set(0, 4.35, 0);
  atriumGroup.add(sg8Group);

  const sg8Frame = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.16, 16, 48), pinkGateMat);
  sg8Frame.rotation.y = Math.PI * 0.18;
  sg8Group.add(sg8Frame);

  const sg8GoldGlyph = new THREE.Mesh(new THREE.TorusGeometry(2.28, 0.055, 12, 48), goldInlayMat);
  sg8GoldGlyph.rotation.y = Math.PI * 0.18;
  sg8Group.add(sg8GoldGlyph);

  const sg8Lens = new THREE.Mesh(
    new THREE.CircleGeometry(1.82, 36),
    new THREE.MeshBasicMaterial({
      color: 0xff62b7,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  sg8Lens.rotation.y = Math.PI * 0.18;
  sg8Group.add(sg8Lens);

  // Supermassive M31* Horizon + Accretion Torus + Polar Jet (SG-9) above Atrium
  const m31CoreGroup = new THREE.Group();
  m31CoreGroup.position.set(0, 11.2, 0);
  atriumGroup.add(m31CoreGroup);

  const m31EventHorizon = new THREE.Mesh(
    new THREE.SphereGeometry(1.45, 28, 28),
    new THREE.MeshStandardMaterial({
      color: 0x225a52,
      roughness: 0.18,
      metalness: 0.85,
      emissive: 0x170924,
      emissiveIntensity: 0.45,
    })
  );
  m31CoreGroup.add(m31EventHorizon);

  const m31AccretionOuter = new THREE.Mesh(
    new THREE.TorusGeometry(2.95, 0.22, 16, 64),
    pinkGateMat
  );
  m31AccretionOuter.rotation.x = Math.PI * 0.44;
  m31CoreGroup.add(m31AccretionOuter);

  const m31AccretionInner = new THREE.Mesh(
    new THREE.TorusGeometry(2.15, 0.1, 12, 48),
    cyanBioMat
  );
  m31AccretionInner.rotation.x = Math.PI * 0.44;
  m31CoreGroup.add(m31AccretionInner);

  const m31Halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xe04098,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  m31Halo.scale.set(10.5, 10.5, 1);
  m31CoreGroup.add(m31Halo);

  // Bipolar Polar Jet (SG-9 Temporal Axis)
  const jetMat = new THREE.MeshBasicMaterial({
    color: 0xd4af37,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const polarJetUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.42, 7.5, 14, 1, true), jetMat);
  polarJetUpper.position.y = 4.2;
  m31CoreGroup.add(polarJetUpper);

  const atriumShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 16),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    })
  );
  atriumShadow.rotation.x = -Math.PI / 2;
  atriumShadow.position.y = -0.25;
  atriumGroup.add(atriumShadow);

  // =========================================================================
  // STRUCTURE D: SEALED SPORE-CANOPY & GRAZER NURSERY (South-East)
  // =========================================================================
  const nurseryGroup = new THREE.Group();
  nurseryGroup.position.set(13.5, 0.0, 9.2);
  scene.add(nurseryGroup);

  const nurseryGeo = new THREE.ExtrudeGeometry(createOrganicAtollShape(3.5, 2.9), {
    depth: 0.85,
    bevelEnabled: true,
    bevelThickness: 0.16,
    bevelSize: 0.18,
    bevelSegments: 3,
  });
  nurseryGeo.rotateX(-Math.PI / 2);
  const nurseryTerrace = new THREE.Mesh(nurseryGeo, sanctuaryMossMat);
  nurseryTerrace.castShadow = true;
  nurseryTerrace.receiveShadow = true;
  nurseryGroup.add(nurseryTerrace);

  // Connecting walkway from Atrium to Nursery
  const nurseryBridgeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.4, 1.0, -5.6),
    new THREE.Vector3(0.2, 1.25, -3.5),
    new THREE.Vector3(0.0, 0.9, -1.9),
  ]);
  const nurseryBridge = new THREE.Mesh(
    new THREE.TubeGeometry(nurseryBridgeCurve, 20, 0.22, 8, false),
    livingTimberMat
  );
  nurseryBridge.scale.set(2.2, 0.4, 1);
  nurseryGroup.add(nurseryBridge);

  // Adaptive rib-screen dome shielding the nursery
  const screenMat = new THREE.MeshPhysicalMaterial({
    color: 0x22c55e,
    emissive: 0x0b4a26,
    emissiveIntensity: 0.35,
    roughness: 0.22,
    metalness: 0.08,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
  });
  const shieldDome = new THREE.Mesh(
    new THREE.SphereGeometry(2.9, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52),
    screenMat
  );
  shieldDome.position.y = 0.85;
  nurseryGroup.add(shieldDome);

  // =========================================================================
  // INSTANCED PHOTONIC SPORE-CANOPIES (48 instances, multi-spectral)
  // =========================================================================
  const sporeCount = 48;
  const sporeGeo = new THREE.IcosahedronGeometry(0.28, 1);
  const sporeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.25,
    metalness: 0.1,
    emissive: 0x2a1438,
    emissiveIntensity: 0.45,
  });
  const sporeMesh = new THREE.InstancedMesh(sporeGeo, sporeMat, sporeCount);
  const sporeColors = [
    new THREE.Color(0xff4da6),
    new THREE.Color(0x00cfe8),
    new THREE.Color(0x1a73e8),
    new THREE.Color(0xc026d3),
    new THREE.Color(0x7c3aed),
    new THREE.Color(0x22c55e),
  ];

  interface SporeState {
    baseX: number;
    baseY: number;
    baseZ: number;
    scale: number;
    phase: number;
    speed: number;
  }
  const sporeStates: SporeState[] = [];
  const dummy = new THREE.Object3D();

  for (let i = 0; i < sporeCount; i++) {
    let bx: number;
    let by: number;
    let bz: number;
    if (i < 22) {
      // Cluster inside & above the Sealed Spore-Canopy Nursery
      const a = rand() * Math.PI * 2;
      const r = 0.4 + rand() * 2.2;
      bx = 13.5 + Math.cos(a) * r;
      by = 1.55 + rand() * 2.2;
      bz = 9.2 + Math.sin(a) * r;
    } else if (i < 38) {
      // Drifting inside Spire-Weave Atrium ribs
      const a = rand() * Math.PI * 2;
      const r = 1.6 + rand() * 3.8;
      bx = 14.0 + Math.cos(a) * r;
      by = 2.4 + rand() * 5.2;
      bz = -0.5 + Math.sin(a) * r;
    } else {
      // Flanking Amber-Basalt Reef pylons
      const a = rand() * Math.PI * 2;
      const r = 1.8 + rand() * 3.6;
      bx = -14.0 + Math.cos(a) * r;
      by = 2.6 + rand() * 3.8;
      bz = Math.sin(a) * r;
    }

    const scale = 0.85 + rand() * 0.3; // ±15% natural scale variation
    sporeStates.push({
      baseX: bx,
      baseY: by,
      baseZ: bz,
      scale,
      phase: rand() * Math.PI * 2,
      speed: 0.65 + rand() * 0.75,
    });
    dummy.position.set(bx, by, bz);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    sporeMesh.setMatrixAt(i, dummy.matrix);
    sporeMesh.setColorAt(i, sporeColors[i % sporeColors.length]);
  }
  sporeMesh.instanceMatrix.needsUpdate = true;
  if (sporeMesh.instanceColor) sporeMesh.instanceColor.needsUpdate = true;
  sporeMesh.computeBoundingSphere();
  sporeMesh.visible = opts.showSpores;
  scene.add(sporeMesh);

  // =========================================================================
  // LIVE INSTANCED felix.null TELEMETRY PULSES ACROSS THE SHEAR-SPAN
  // =========================================================================
  const pulseCount = 27;
  const pulseGeo = new THREE.SphereGeometry(0.18, 10, 10);
  const pulseMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.92,
  });
  const pulseMesh = new THREE.InstancedMesh(pulseGeo, pulseMat, pulseCount);
  const pulsePalette = [
    new THREE.Color(0x00cfe8),
    new THREE.Color(0xff4da6),
    new THREE.Color(0xd4af37),
  ];
  for (let i = 0; i < pulseCount; i++) {
    pulseMesh.setColorAt(i, pulsePalette[i % pulsePalette.length]);
  }
  if (pulseMesh.instanceColor) pulseMesh.instanceColor.needsUpdate = true;
  pulseMesh.frustumCulled = false;
  pulseMesh.visible = opts.showTelemetry;
  scene.add(pulseMesh);

  // =========================================================================
  // DEDICATED LAYER-1 CLICKABLE PROXIES
  // =========================================================================
  const clickableProxies: THREE.Mesh[] = [];
  const labelTextures: THREE.CanvasTexture[] = [];
  const labelsGroup = new THREE.Group();
  labelsGroup.visible = opts.showLabels;
  scene.add(labelsGroup);

  const tcLabelAccents: Record<string, string> = {
    'tc-reef': '#d4af37',
    'tc-causeway': '#00cfe8',
    'tc-atrium': '#e04098',
    'tc-nursery': '#22c55e',
  };

  const tcLabelSubtitles: Record<string, string> = {
    'tc-reef': 'P1 ANCHOR · SG-8',
    'tc-causeway': '13TH VIRTUE THREAD',
    'tc-atrium': 'M31* ANCHOR · SG-8',
    'tc-nursery': 'SEALED CANOPY',
  };

  const proxyGeo = new THREE.SphereGeometry(3.6, 12, 12);
  const proxyMat = new THREE.MeshBasicMaterial({ visible: false });

  TWIN_CORE_3D_LANDMARKS.forEach((lm) => {
    const proxy = new THREE.Mesh(proxyGeo, proxyMat);
    proxy.position.set(...lm.position);
    proxy.layers.set(1);
    proxy.userData = { landmark: lm };
    scene.add(proxy);
    clickableProxies.push(proxy);

    const { sprite, texture } = create3DLabelSprite(
      lm.shortLabel,
      tcLabelSubtitles[lm.atlasNodeId] ?? 'M31* BASIN',
      tcLabelAccents[lm.atlasNodeId] ?? '#d4af37',
      5.2,
      'celestial'
    );
    sprite.position.set(lm.position[0], lm.position[1] + 5.8, lm.position[2]);
    sprite.renderOrder = 20;
    labelsGroup.add(sprite);
    labelTextures.push(texture);
  });

  // =========================================================================
  // INTERACTION, RAYCASTING & EXPONENTIAL CAMERA DAMPING
  // =========================================================================
  const raycaster = new THREE.Raycaster();
  raycaster.layers.set(1);
  const pointerNdc = new THREE.Vector2();
  const scratchVec = new THREE.Vector3();

  let flyGoalPos: THREE.Vector3 | null = null;
  let flyGoalTarget: THREE.Vector3 | null = null;
  let pointerDownX = 0;
  let pointerDownY = 0;

  const cancelFly = () => {
    flyGoalPos = null;
    flyGoalTarget = null;
  };
  controls.addEventListener('start', cancelFly);

  const pickLandmark = (clientX: number, clientY: number): TwinCore3DLandmark | null => {
    const rect = renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(clickableProxies, false);
    if (hits.length > 0 && hits[0].object.userData.landmark) {
      return hits[0].object.userData.landmark as TwinCore3DLandmark;
    }
    return null;
  };

  const onPointerMove = (e: PointerEvent) => {
    const hit = pickLandmark(e.clientX, e.clientY);
    renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
    callbacks.onHoverNode(hit ? hit.label : null);
  };

  const onPointerDown = (e: PointerEvent) => {
    pointerDownX = e.clientX;
    pointerDownY = e.clientY;
  };

  const onPointerUp = (e: PointerEvent) => {
    if (Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY) > 6) return;
    const hit = pickLandmark(e.clientX, e.clientY);
    if (hit) {
      callbacks.onSelectNode(hit.atlasNodeId);
      flyToLandmark(hit);
    }
  };

  const flyToLandmark = (lm: TwinCore3DLandmark) => {
    flyGoalTarget = new THREE.Vector3(...lm.position);
    flyGoalPos = new THREE.Vector3(
      lm.position[0] + lm.cameraOffset[0],
      lm.position[1] + lm.cameraOffset[1],
      lm.position[2] + lm.cameraOffset[2]
    );
  };

  renderer.domElement.addEventListener('pointermove', onPointerMove);
  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointerup', onPointerUp);

  // Context Loss / Restore
  const handleContextLost = (e: Event) => {
    e.preventDefault();
    callbacks.onContextLost();
  };
  const handleContextRestored = () => {
    callbacks.onContextRestored();
  };
  renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
  renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

  // ResizeObserver
  const resizeObserver = new ResizeObserver(() => {
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (w > 0 && h > 0) {
      const nextPixelRatio = Math.min(window.devicePixelRatio || 1, isSoftware ? 1 : 2);
      renderer.setPixelRatio(nextPixelRatio);
      starMat.uniforms.uPixelRatio.value = nextPixelRatio;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    }
  });
  resizeObserver.observe(container);

  // =========================================================================
  // ANIMATION LOOP (Software-WebGL Safe Pacing + Exponential Damping)
  // =========================================================================
  let disposed = false;
  let rafId = 0;
  let timerId = 0;
  let lastTime = performance.now();
  let elapsed = 0;

  const afterDraw = (fn: () => void) => {
    if (!isSoftware) {
      rafId = window.requestAnimationFrame(fn);
      return;
    }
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
        if (state === gl.UNSIGNALED) {
          timerId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          timerId = window.setTimeout(fn, 80);
        }
      };
      timerId = window.setTimeout(poll, 5);
    } else {
      timerId = window.setTimeout(fn, 80);
    }
  };

  const tick = () => {
    if (disposed) return;

    const now = performance.now();
    const delta = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    elapsed += delta;

    // Gentle living rotations
    p1OrbitRing.rotation.z = elapsed * 0.45;
    p1Group.position.y = 9.2 + Math.sin(elapsed * 0.9) * 0.25;
    m31AccretionOuter.rotation.z = -elapsed * 0.55;
    m31AccretionInner.rotation.z = elapsed * 0.85;
    consentHalo.rotation.y = elapsed * 0.35;
    sg8GoldGlyph.rotation.z = -elapsed * 0.4;
    starField.rotation.y = elapsed * 0.008;
    starMat.uniforms.uTime.value = elapsed;

    // Acoustic damper ring subtle resonance
    for (let i = 0; i < damperRings.length; i++) {
      const s = 1 + Math.sin(elapsed * 1.8 + i * 0.7) * 0.035;
      damperRings[i].scale.setScalar(s);
    }

    // Animated Shear-Weavers gliding around the causeway
    weaversGroup.visible = opts.showWeavers;
    if (opts.showWeavers) {
      for (let i = 0; i < weaverBodies.length; i++) {
        const w = weaverBodies[i];
        const t = ((elapsed * 0.075 * w.speed + i * 0.25) % 1 + 1) % 1;
        deckCurve.getPoint(t, scratchVec);
        const angle = elapsed * w.speed + w.phase;
        w.group.position.set(
          scratchVec.x,
          scratchVec.y + Math.sin(angle) * w.radius * 0.65,
          scratchVec.z + Math.cos(angle) * w.radius
        );
        w.group.rotation.y = Math.sin(angle) * 0.4;
        w.group.rotation.z = Math.cos(angle) * 0.25;
      }
    }

    // Floating Photonic Spore-Canopies
    sporeMesh.visible = opts.showSpores;
    if (opts.showSpores) {
      for (let i = 0; i < sporeCount; i++) {
        const s = sporeStates[i];
        dummy.position.set(
          s.baseX + Math.sin(elapsed * s.speed * 0.6 + s.phase) * 0.22,
          s.baseY + Math.sin(elapsed * s.speed + s.phase) * 0.32,
          s.baseZ + Math.cos(elapsed * s.speed * 0.5 + s.phase) * 0.22
        );
        dummy.rotation.set(elapsed * 0.4 + s.phase, elapsed * 0.5, 0);
        dummy.scale.setScalar(s.scale * (0.94 + Math.sin(elapsed * 2.0 + s.phase) * 0.08));
        dummy.updateMatrix();
        sporeMesh.setMatrixAt(i, dummy.matrix);
      }
      sporeMesh.instanceMatrix.needsUpdate = true;
    }

    // Live felix.null telemetry pulses along the 3 braided cables
    pulseMesh.visible = opts.showTelemetry;
    if (opts.showTelemetry) {
      for (let i = 0; i < pulseCount; i++) {
        const curve = braidCurves[i % braidCurves.length];
        const dir = i % 2 === 0 ? 1 : -1;
        const rawT = (elapsed * 0.16 + i / pulseCount) % 1;
        const t = dir > 0 ? rawT : 1 - rawT;
        curve.getPoint(t, scratchVec);
        dummy.position.copy(scratchVec);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(0.85 + Math.sin(elapsed * 4 + i) * 0.2);
        dummy.updateMatrix();
        pulseMesh.setMatrixAt(i, dummy.matrix);
      }
      pulseMesh.instanceMatrix.needsUpdate = true;
    }

    // Exponential camera damping for smooth fly-to
    if (flyGoalPos && flyGoalTarget) {
      const alpha = 1 - Math.exp(-4.8 * delta);
      camera.position.lerp(flyGoalPos, alpha);
      controls.target.lerp(flyGoalTarget, alpha);
      if (camera.position.distanceTo(flyGoalPos) < 0.08) {
        flyGoalPos = null;
        flyGoalTarget = null;
      }
    }

    controls.autoRotate = !isSoftware && opts.autoOrbit && !flyGoalPos;
    controls.autoRotateSpeed = 0.55;
    controls.update();

    renderer.render(scene, camera);
    afterDraw(tick);
  };

  tick();

  return {
    updateOptions(next: TwinCore3DOptions) {
      opts = { ...next };
      sporeMesh.visible = opts.showSpores;
      pulseMesh.visible = opts.showTelemetry;
      weaversGroup.visible = opts.showWeavers;
      labelsGroup.visible = opts.showLabels;
    },
    focusLandmark(atlasNodeId: string | null) {
      if (!atlasNodeId) {
        flyGoalPos = DEFAULT_CAMERA_POS.clone();
        flyGoalTarget = DEFAULT_CAMERA_TARGET.clone();
        return;
      }
      const found = TWIN_CORE_3D_LANDMARKS.find((lm) => lm.atlasNodeId === atlasNodeId);
      if (found) flyToLandmark(found);
    },
    resetCamera() {
      flyGoalPos = DEFAULT_CAMERA_POS.clone();
      flyGoalTarget = DEFAULT_CAMERA_TARGET.clone();
    },
    capturePng() {
      try {
        renderer.render(scene, camera);
        return renderer.domElement.toDataURL('image/png');
      } catch {
        return null;
      }
    },
    dispose() {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', cancelFly);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      controls.dispose();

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

      for (const tex of labelTextures) tex.dispose();
      glowTex.dispose();
      shadowTex.dispose();
      mineralBump.dispose();
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
