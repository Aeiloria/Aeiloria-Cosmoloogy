import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GALAXY_LANDMARKS, GALAXY_OVERVIEW_CAMERA, GalaxyLandmark } from '../data/galaxyData';
import { AEILORIA_PLANETS } from '../data/atlasData';
import {
  createMineralBumpTexture,
  createSoftGlowTexture,
  detectSoftwareWebGL,
} from './proceduralTextures';

export interface GalaxySceneOptions {
  showKathara: boolean;
  showConduits: boolean;
  showNebula: boolean;
  showPlanets: boolean;
  showLabels: boolean;
  autoRotate: boolean;
  rotationSpeed: number;
}

export interface GalaxySceneController {
  focusLandmark: (landmarkId: string | null) => void;
  focusPlanet: (planetId: string) => void;
  resetCamera: () => void;
  updateOptions: (opts: Partial<GalaxySceneOptions>) => void;
  capturePng: () => string | null;
  dispose: () => void;
}

// Pre-allocated scratch helpers (zero GC inside animation loop)
const _pointer = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();
const _tmpVec = new THREE.Vector3();
const _pulseMat = new THREE.Matrix4();
const _pulsePos = new THREE.Vector3();
const _pulseQuat = new THREE.Quaternion();
const _pulseScale = new THREE.Vector3(1, 1, 1);

/**
 * Luminous Celestial Sapphire Sky Dome — deep royal indigo zenith to luminous teal-sapphire equator (strictly zero black).
 */
function createCelestialSkyDome(): THREE.Mesh {
  const geo = new THREE.SphereGeometry(240, 32, 24);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uZenith: { value: new THREE.Color('#102442') },
      uMid: { value: new THREE.Color('#173a61') },
      uEquator: { value: new THREE.Color('#1c5169') },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vWorldDir;
      uniform vec3 uZenith;
      uniform vec3 uMid;
      uniform vec3 uEquator;
      void main() {
        float h = abs(vWorldDir.y);
        vec3 col = mix(uEquator, uMid, smoothstep(0.0, 0.42, h));
        col = mix(col, uZenith, smoothstep(0.35, 0.92, h));
        // Subtle luminous cosmic band along galactic plane
        float band = exp(-pow(vWorldDir.y * 5.2, 2.0));
        col += vec3(0.04, 0.08, 0.11) * band;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const dome = new THREE.Mesh(geo, mat);
  dome.renderOrder = -10;
  return dome;
}

/**
 * Crisp 3D callout label sprite rendered via procedural CanvasTexture (zero external assets).
 */
function createLabelSprite(
  title: string,
  subtitle: string | null,
  accentHex: string,
  scaleWidth: number
): { sprite: THREE.Sprite; texture: THREE.CanvasTexture } {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = subtitle ? 128 : 96;
  const ctx = canvas.getContext('2d')!;

  const w = canvas.width;
  const h = canvas.height;
  const r = 18;

  // Archival translucent sapphire-teal pill with antique-gold accent rim (zero black)
  ctx.fillStyle = 'rgba(18, 52, 74, 0.88)';
  ctx.beginPath();
  ctx.moveTo(r, 4);
  ctx.lineTo(w - r, 4);
  ctx.quadraticCurveTo(w - 4, 4, w - 4, r);
  ctx.lineTo(w - 4, h - r);
  ctx.quadraticCurveTo(w - 4, h - 4, w - r, h - 4);
  ctx.lineTo(r, h - 4);
  ctx.quadraticCurveTo(4, h - 4, 4, h - r);
  ctx.lineTo(4, r);
  ctx.quadraticCurveTo(4, 4, r, 4);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4;
  ctx.stroke();

  // Accent indicator dot
  ctx.fillStyle = accentHex;
  ctx.beginPath();
  ctx.arc(34, h / 2, 11, 0, Math.PI * 2);
  ctx.fill();

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  if (subtitle) {
    ctx.fillStyle = '#F8F9FA';
    ctx.font = '700 34px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillText(title, 60, h * 0.36, w - 78);
    ctx.fillStyle = '#d4af37';
    ctx.font = '600 24px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(subtitle, 60, h * 0.72, w - 78);
  } else {
    ctx.fillStyle = '#F8F9FA';
    ctx.font = '700 34px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillText(title, 60, h * 0.52, w - 78);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;

  const mat = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: true,
    depthWrite: false,
    fog: false,
  });
  const sprite = new THREE.Sprite(mat);
  const aspect = h / w;
  sprite.scale.set(scaleWidth, scaleWidth * aspect, 1);
  return { sprite, texture };
}

function createGalaxyStarField(): {
  points: THREE.Points;
  material: THREE.ShaderMaterial;
} {
  const count = 20000;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);

  const cCoreGold = new THREE.Color('#ffe39f');
  const cPink = new THREE.Color('#ff4da6');
  const cCyan = new THREE.Color('#00cfe8');
  const cAzul = new THREE.Color('#2b82ff');
  const cPurple = new THREE.Color('#8b5cf6');
  const cEmerald = new THREE.Color('#22c55e');
  const cTemp = new THREE.Color();

  const arms = 4;
  const maxRadius = 38;

  // Deterministic pseudo-random generator for stable, crisp galaxy composition
  let seed = 13379;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const isHalo = i > count * 0.88;

    let x = 0;
    let y = 0;
    let z = 0;
    let radiusNorm = 0;

    if (isHalo) {
      // Spherical halo stars & subtle tidal stream (keep clear eye around Point 0)
      const r = 12 + Math.pow(rand(), 0.72) * 34;
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      x = r * Math.sin(phi) * Math.cos(theta);
      y = r * Math.cos(phi) * 0.42;
      z = r * Math.sin(phi) * Math.sin(theta);
      radiusNorm = Math.min(1, r / maxRadius);
    } else {
      const armIndex = i % arms;
      // Carve a clean central eye (r >= 4.6) so Point 0 (Paramecia, Triquel, Whisperwoods) stays crisp and unobstructed
      const r = 4.6 + Math.pow(rand(), 1.48) * (maxRadius - 4.6);
      radiusNorm = r / maxRadius;
      const spinAngle = r * 0.245;
      const branchAngle = (armIndex / arms) * Math.PI * 2;

      const spread = (0.38 + radiusNorm * 1.8) * (rand() < 0.78 ? 0.62 : 1.55);
      const rx = (rand() - 0.5) * spread * 2.2;
      const rz = (rand() - 0.5) * spread * 2.2;
      const ry = (rand() - 0.5) * (1.4 * Math.exp(-radiusNorm * 1.8) + 0.28) * 1.85;

      x = Math.cos(branchAngle + spinAngle) * r + rx;
      y = ry;
      z = Math.sin(branchAngle + spinAngle) * r + rz;
    }

    positions[i3] = x;
    positions[i3 + 1] = y;
    positions[i3 + 2] = z;

    // Color blend following Aeiloria's photonic spore & celestial spectrum
    if (radiusNorm < 0.18) {
      cTemp.copy(cCoreGold).lerp(cPink, rand() * 0.35);
    } else if (radiusNorm < 0.52) {
      const pick = rand();
      if (pick < 0.38) cTemp.copy(cCyan);
      else if (pick < 0.65) cTemp.copy(cPink);
      else if (pick < 0.85) cTemp.copy(cAzul);
      else cTemp.copy(cCoreGold);
    } else {
      const pick = rand();
      if (pick < 0.42) cTemp.copy(cAzul);
      else if (pick < 0.72) cTemp.copy(cPurple);
      else if (pick < 0.9) cTemp.copy(cCyan);
      else cTemp.copy(cEmerald);
    }

    colors[i3] = cTemp.r;
    colors[i3 + 1] = cTemp.g;
    colors[i3 + 2] = cTemp.b;

    sizes[i] = (0.75 + Math.pow(rand(), 2.8) * 3.8) * (1.25 - radiusNorm * 0.45);
    phases[i] = rand() * Math.PI * 2;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: 1 },
    },
    vertexShader: `
      attribute float aSize;
      attribute float aPhase;
      varying vec3 vColor;
      varying float vTwinkle;
      uniform float uTime;
      uniform float uPixelRatio;

      void main() {
        vColor = color;
        vTwinkle = 0.78 + 0.22 * sin(uTime * 1.8 + aPhase);
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * uPixelRatio * (165.0 / max(10.0, -mvPosition.z));
        gl_PointSize = clamp(gl_PointSize, 1.5, 22.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vTwinkle;

      void main() {
        float dist = distance(gl_PointCoord, vec2(0.5));
        if (dist > 0.5) discard;
        float core = smoothstep(0.5, 0.04, dist);
        float alpha = pow(core, 2.3) * vTwinkle * 0.88;
        vec3 col = mix(vColor, vec3(1.0, 0.98, 0.94), pow(core, 4.5) * 0.55);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    fog: false,
    blending: THREE.AdditiveBlending,
    vertexColors: true,
  });

  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  return { points, material };
}

function createNebulaClouds(glowTex: THREE.CanvasTexture): THREE.Points {
  const count = 900;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);

  const palette = [
    new THREE.Color('#ff4da6'),
    new THREE.Color('#00cfe8'),
    new THREE.Color('#7c3aed'),
    new THREE.Color('#1a73e8'),
    new THREE.Color('#22c55e'),
    new THREE.Color('#d4af37'),
  ];

  let seed = 88421;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < count; i++) {
    const arm = i % 4;
    const r = 6.2 + Math.pow(rand(), 1.2) * 29;
    const angle = (arm / 4) * Math.PI * 2 + r * 0.245 + (rand() - 0.5) * 0.5;
    positions[i * 3] = Math.cos(angle) * r;
    positions[i * 3 + 1] = (rand() - 0.5) * 2.0;
    positions[i * 3 + 2] = Math.sin(angle) * r;

    const c = palette[Math.floor(rand() * palette.length)];
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.PointsMaterial({
    size: 5.2,
    map: glowTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    fog: false,
    blending: THREE.AdditiveBlending,
  });

  const clouds = new THREE.Points(geo, mat);
  clouds.frustumCulled = false;
  return clouds;
}

function createDeepBackgroundStars(glowTex: THREE.CanvasTexture): THREE.Points {
  const count = 2400;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  let seed = 42071;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const cA = new THREE.Color('#c8eef7');
  const cB = new THREE.Color('#f7e6bd');
  const cC = new THREE.Color('#d8b4fe');
  const c = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const r = 95 + rand() * 110;
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(2 * rand() - 1);
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.cos(phi);
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

    const p = rand();
    if (p < 0.5) c.copy(cA);
    else if (p < 0.8) c.copy(cB);
    else c.copy(cC);

    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.PointsMaterial({
    size: 1.45,
    map: glowTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    fog: false,
    blending: THREE.AdditiveBlending,
  });

  return new THREE.Points(geo, mat);
}

/**
 * InstancedMesh Swarm: 160 Photonic Spore-Crystals & Litho-Coral Nodes orbiting Andromeda's spiral arms
 * Uses ±15% scale variation + per-instance setColorAt tint variation in a single GPU draw call.
 */
function createSpiralSporeCrystalSwarm(): THREE.InstancedMesh {
  const count = 160;
  const geo = new THREE.OctahedronGeometry(0.26, 0);
  const mat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.28,
    metalness: 0.35,
    emissive: '#17362e',
    emissiveIntensity: 0.55,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.frustumCulled = false;

  const palette = [
    new THREE.Color('#ff4da6'),
    new THREE.Color('#00cfe8'),
    new THREE.Color('#1a73e8'),
    new THREE.Color('#c026d3'),
    new THREE.Color('#7c3aed'),
    new THREE.Color('#22c55e'),
    new THREE.Color('#d4af37'),
  ];

  const dummy = new THREE.Object3D();
  let seed = 73915;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < count; i++) {
    const arm = i % 4;
    const r = 4.2 + Math.pow(rand(), 1.15) * 28.5;
    const angle = (arm / 4) * Math.PI * 2 + r * 0.245 + (rand() - 0.5) * 0.38;
    const x = Math.cos(angle) * r;
    const z = Math.sin(angle) * r;
    const y = (rand() - 0.5) * 1.9;
    const s = 0.85 + rand() * 0.3; // ±15% scale variation

    dummy.position.set(x, y, z);
    dummy.rotation.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
    dummy.scale.set(s * 0.85, s * 1.45, s * 0.85);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    mesh.setColorAt(i, palette[Math.floor(rand() * palette.length)]);
  }

  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.computeBoundingSphere();
  return mesh;
}

/**
 * Composite 12-part Hero Model: M31* Double Nucleus & The Twin-Core Loom
 * Includes M31* Supermassive Core, Accretion Disk, Dual SG-9 Polar Jets,
 * LatheGeometry Spire-Weave Finials, Beveled ExtrudeGeometry Amber-Basalt Reef Atoll,
 * Braided Shear-Span Causeway, Acoustic Damper Rings, and animated Shear-Weavers.
 */
function createTwinCoreLoomGroup(
  isSoftwareGl: boolean,
  mineralBump: THREE.CanvasTexture,
  glowTex: THREE.CanvasTexture
): {
  group: THREE.Group;
  shearWeavers: THREE.Group;
  accretionDisk: THREE.Mesh;
} {
  const group = new THREE.Group();

  const goldMat = new THREE.MeshPhysicalMaterial({
    color: '#d4af37',
    metalness: 0.9,
    roughness: 0.2,
    clearcoat: 0.6,
    emissive: '#57420c',
    emissiveIntensity: 0.35,
  });

  const emeraldObsidianMat = new THREE.MeshStandardMaterial({
    color: '#1d5a52',
    metalness: 0.35,
    roughness: 0.72,
    bumpMap: mineralBump,
    bumpScale: 0.06,
  });

  const magentaGlowMat = new THREE.MeshStandardMaterial({
    color: '#e04098',
    emissive: '#e04098',
    emissiveIntensity: 1.35,
    roughness: 0.25,
    metalness: 0.15,
  });

  const cyanCableMat = new THREE.MeshStandardMaterial({
    color: '#00cfe8',
    emissive: '#00a8c6',
    emissiveIntensity: 1.1,
    roughness: 0.3,
    metalness: 0.2,
  });

  // 1. M31* Primary Core (Offset +2.4 on X)
  const m31Anchor = new THREE.Group();
  m31Anchor.position.set(2.4, 0, 0);

  const coreHorizon = new THREE.Mesh(new THREE.SphereGeometry(1.05, 28, 28), emeraldObsidianMat);
  m31Anchor.add(coreHorizon);

  // 2. Relativistic Accretion Torus
  const accretionDisk = new THREE.Mesh(
    new THREE.TorusGeometry(2.05, 0.2, 18, 64),
    new THREE.MeshStandardMaterial({
      color: '#ff6bc0',
      emissive: '#e04098',
      emissiveIntensity: 1.4,
      roughness: 0.32,
      metalness: 0.2,
      transparent: true,
      opacity: 0.88,
    })
  );
  accretionDisk.rotation.x = Math.PI / 2.3;
  m31Anchor.add(accretionDisk);

  // 3. Spire-Weave Atrium Organic Woven Ribs (3 interlaced curved arches)
  for (let i = 0; i < 3; i++) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.06, 10, 48), goldMat);
    rib.rotation.x = Math.PI / 2 + (i - 1) * 0.45;
    rib.rotation.y = (i * Math.PI) / 3;
    m31Anchor.add(rib);
  }

  // 3b. Turned LatheGeometry Spire-Weave Atrium Crown Finials (North & South of M31*)
  const finialGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(0.55, 0),
      new THREE.Vector2(0.32, 0.45),
      new THREE.Vector2(0.16, 1.05),
      new THREE.Vector2(0.0, 1.35),
    ],
    14
  );
  const crownNorth = new THREE.Mesh(finialGeo, goldMat);
  crownNorth.position.y = 1.1;
  m31Anchor.add(crownNorth);
  const crownSouth = new THREE.Mesh(finialGeo, goldMat);
  crownSouth.position.y = -1.1;
  crownSouth.rotation.x = Math.PI;
  m31Anchor.add(crownSouth);

  // 4. Dual SG-9 Polar Jet Cones along ±Y
  const jetMat = new THREE.MeshBasicMaterial({
    color: '#f3d078',
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const jetNorth = new THREE.Mesh(new THREE.ConeGeometry(0.95, 7.8, 20, 1, true), jetMat);
  jetNorth.position.y = 4.6;
  jetNorth.rotation.x = Math.PI;
  m31Anchor.add(jetNorth);

  const jetSouth = new THREE.Mesh(new THREE.ConeGeometry(0.95, 7.8, 20, 1, true), jetMat);
  jetSouth.position.y = -4.6;
  m31Anchor.add(jetSouth);

  group.add(m31Anchor);

  // 5. P1 Offset Stellar Bulge & Beveled Amber-Basalt Reef (-2.6 on X)
  const p1Anchor = new THREE.Group();
  p1Anchor.position.set(-2.6, 0.15, 0.4);

  const p1Star = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.92, 2),
    new THREE.MeshStandardMaterial({
      color: '#ffe49e',
      emissive: '#d4af37',
      emissiveIntensity: 1.4,
      roughness: 0.3,
      metalness: 0.35,
    })
  );
  p1Star.castShadow = !isSoftwareGl;
  p1Anchor.add(p1Star);

  // Beveled ExtrudeGeometry Coral-Mycelial Reef Atoll Plate around P1
  const reefShape = new THREE.Shape();
  reefShape.absarc(0, 0, 1.92, 0, Math.PI * 2, false);
  const reefHole = new THREE.Path();
  reefHole.absarc(0, 0, 1.48, 0, Math.PI * 2, true);
  reefShape.holes.push(reefHole);
  const reefExtrudeGeo = new THREE.ExtrudeGeometry(reefShape, {
    depth: 0.18,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.06,
    bevelSegments: 3,
  });
  reefExtrudeGeo.rotateX(Math.PI / 2.1);
  const reefPlate = new THREE.Mesh(reefExtrudeGeo, emeraldObsidianMat);
  reefPlate.receiveShadow = true;
  p1Anchor.add(reefPlate);

  const reefInlay = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.045, 10, 36), goldMat);
  reefInlay.rotation.x = Math.PI / 2.1;
  reefInlay.position.y = 0.08;
  p1Anchor.add(reefInlay);

  group.add(p1Anchor);

  // 6. Braided Shear-Span Causeway (13th Virtue Thread between P1 and M31*)
  const curveA = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.6, 0.15, 0.4),
    new THREE.Vector3(-0.9, 0.65, 0.55),
    new THREE.Vector3(0.8, -0.45, -0.25),
    new THREE.Vector3(2.4, 0, 0),
  ]);
  const curveB = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.6, 0.15, 0.4),
    new THREE.Vector3(-0.9, -0.5, -0.3),
    new THREE.Vector3(0.8, 0.58, 0.45),
    new THREE.Vector3(2.4, 0, 0),
  ]);
  group.add(new THREE.Mesh(new THREE.TubeGeometry(curveA, 28, 0.075, 8, false), cyanCableMat));
  group.add(new THREE.Mesh(new THREE.TubeGeometry(curveB, 28, 0.07, 8, false), magentaGlowMat));

  // 7. Five Acoustic Damper Torus Rings along the Shear-Span
  for (let i = 1; i <= 5; i++) {
    const t = i / 6;
    const pos = curveA.getPoint(t).lerp(curveB.getPoint(t), 0.5);
    const damper = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.035, 8, 24), goldMat);
    damper.position.copy(pos);
    damper.rotation.y = Math.PI / 2;
    group.add(damper);
  }

  // 8. Animated Translucent Shear-Weavers orbiting the Shear-Span
  const shearWeavers = new THREE.Group();
  const weaverMat = new THREE.MeshPhysicalMaterial({
    color: '#00cfe8',
    emissive: '#00b8d4',
    emissiveIntensity: 0.9,
    roughness: 0.2,
    metalness: 0.1,
    transparent: true,
    opacity: isSoftwareGl ? 0.65 : 0.8,
  });
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2;
    const ribbonCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(angle) * 1.4, Math.sin(angle) * 0.5, Math.sin(angle) * 1.2),
      new THREE.Vector3(Math.cos(angle + 0.55) * 1.8, Math.sin(angle + 0.8) * 0.8, Math.sin(angle + 0.55) * 1.5),
      new THREE.Vector3(Math.cos(angle + 1.1) * 1.3, Math.sin(angle + 1.5) * 0.4, Math.sin(angle + 1.1) * 1.1),
    ]);
    const ribbon = new THREE.Mesh(new THREE.TubeGeometry(ribbonCurve, 16, 0.055, 6, false), weaverMat);
    shearWeavers.add(ribbon);
  }
  group.add(shearWeavers);

  // 9. Luminous Andromeda M31* Upper Spiral Crown Halo (miniature 2-arm galactic disk framing the Twin-Core Loom)
  const crownCount = 1600;
  const crownPositions = new Float32Array(crownCount * 3);
  const crownColors = new Float32Array(crownCount * 3);
  const crownA = new THREE.Color('#ff6bc0');
  const crownB = new THREE.Color('#ffe39f');
  const crownC = new THREE.Color('#00cfe8');
  const crownTmp = new THREE.Color();
  let cSeed = 51923;
  const cRand = () => {
    cSeed = (cSeed * 16807) % 2147483647;
    return (cSeed - 1) / 2147483646;
  };
  for (let i = 0; i < crownCount; i++) {
    const arm = i % 2;
    const r = 3.2 + Math.pow(cRand(), 1.35) * 10.5;
    const angle = arm * Math.PI + r * 0.42 + (cRand() - 0.5) * 0.55;
    crownPositions[i * 3] = Math.cos(angle) * r;
    crownPositions[i * 3 + 1] = (cRand() - 0.5) * (1.25 * Math.exp(-r * 0.14) + 0.18);
    crownPositions[i * 3 + 2] = Math.sin(angle) * r;
    const pick = cRand();
    if (pick < 0.42) crownTmp.copy(crownA);
    else if (pick < 0.76) crownTmp.copy(crownB);
    else crownTmp.copy(crownC);
    crownColors[i * 3] = crownTmp.r;
    crownColors[i * 3 + 1] = crownTmp.g;
    crownColors[i * 3 + 2] = crownTmp.b;
  }
  const crownGeo = new THREE.BufferGeometry();
  crownGeo.setAttribute('position', new THREE.BufferAttribute(crownPositions, 3));
  crownGeo.setAttribute('color', new THREE.BufferAttribute(crownColors, 3));
  const crownSpiral = new THREE.Points(
    crownGeo,
    new THREE.PointsMaterial({
      size: 0.72,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
      fog: false,
      blending: THREE.AdditiveBlending,
    })
  );
  crownSpiral.rotation.z = 0.14;
  group.add(crownSpiral);

  return { group, shearWeavers, accretionDisk };
}

/**
 * Composite 8-part Hero Model: Aeiloria Living Cosmos Orb
 * Paramecia sentient ocean shell + distinct Triquel island + Rootspire crystalline needle
 * + SEPARATE Whisperwoods emerald island + Dual-Layer Covenant antique-gold & cyan gimbal rings.
 */
function createAeiloriaWorldGroup(
  isSoftwareGl: boolean,
  mineralBump: THREE.CanvasTexture
): {
  group: THREE.Group;
  covenantRingA: THREE.Mesh;
  covenantRingB: THREE.Mesh;
} {
  const group = new THREE.Group();

  // 1. Paramecia Sentient Primordial Ocean Sphere (crisp clearcoat teal-emerald, zero expensive transmission pass)
  const oceanMat = new THREE.MeshPhysicalMaterial({
    color: '#0e787d',
    emissive: '#094a52',
    emissiveIntensity: 0.55,
    roughness: 0.16,
    metalness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.1,
  });
  const parameciaOrb = new THREE.Mesh(new THREE.SphereGeometry(2.1, 32, 32), oceanMat);
  parameciaOrb.receiveShadow = true;
  group.add(parameciaOrb);

  // 2. Bioluminescent Paramecia Surface Current Belt
  const currentBelt = new THREE.Mesh(
    new THREE.TorusGeometry(2.14, 0.032, 8, 64),
    new THREE.MeshStandardMaterial({
      color: '#00cfe8',
      emissive: '#00cfe8',
      emissiveIntensity: 1.4,
      roughness: 0.25,
    })
  );
  currentBelt.rotation.x = Math.PI / 2.2;
  currentBelt.rotation.y = 0.35;
  group.add(currentBelt);

  // 3. Island 1: TRIQUEL (Distinct raised organic landmass on western hemisphere)
  const triquelGeo = new THREE.CylinderGeometry(0.68, 0.82, 0.22, 7);
  const triquelMat = new THREE.MeshStandardMaterial({
    color: '#2e6f5b',
    roughness: 0.78,
    metalness: 0.08,
    bumpMap: mineralBump,
    bumpScale: 0.05,
  });
  const triquelMesh = new THREE.Mesh(triquelGeo, triquelMat);
  triquelMesh.position.set(-1.55, 0.85, 1.1);
  triquelMesh.lookAt(0, 0, 0);
  triquelMesh.rotateX(Math.PI / 2);
  group.add(triquelMesh);

  // 4. Rootspire Crystalline-Wood Needle rising out of Triquel
  const rootspire = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 1.35, 6),
    new THREE.MeshStandardMaterial({
      color: '#a855f7',
      emissive: '#7c3aed',
      emissiveIntensity: 1.2,
      roughness: 0.25,
      metalness: 0.4,
    })
  );
  rootspire.position.set(-1.95, 1.05, 1.38);
  rootspire.lookAt(0, 0, 0);
  rootspire.rotateX(-Math.PI / 2);
  group.add(rootspire);

  // 5. Island 2: WHISPERWOODS (SEPARATE island across open Paramecia water on eastern hemisphere)
  const whisperGeo = new THREE.CylinderGeometry(0.62, 0.74, 0.2, 8);
  const whisperMat = new THREE.MeshStandardMaterial({
    color: '#22c55e',
    emissive: '#15803d',
    emissiveIntensity: 0.45,
    roughness: 0.82,
    metalness: 0.05,
    bumpMap: mineralBump,
    bumpScale: 0.05,
  });
  const whisperMesh = new THREE.Mesh(whisperGeo, whisperMat);
  whisperMesh.position.set(1.52, 0.92, 1.08);
  whisperMesh.lookAt(0, 0, 0);
  whisperMesh.rotateX(Math.PI / 2);
  group.add(whisperMesh);

  // 6. Inter-Island Pink Mycelial Telemetry Arc spanning open Paramecia sea
  const telemetryArcCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.55, 0.98, 1.15),
    new THREE.Vector3(0, 1.75, 1.95),
    new THREE.Vector3(1.52, 1.02, 1.12),
  ]);
  group.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(telemetryArcCurve, 20, 0.035, 6, false),
      new THREE.MeshStandardMaterial({
        color: '#ff4da6',
        emissive: '#ff4da6',
        emissiveIntensity: 1.3,
        roughness: 0.2,
      })
    )
  );

  // 7 & 8. Dual-Layer Covenant Orbital Gimbal Rings (Antique Gold & Cyan)
  const covenantRingA = new THREE.Mesh(
    new THREE.TorusGeometry(3.15, 0.055, 12, 64),
    new THREE.MeshPhysicalMaterial({
      color: '#d4af37',
      metalness: 0.92,
      roughness: 0.18,
      emissive: '#59420b',
      emissiveIntensity: 0.35,
    })
  );
  covenantRingA.rotation.x = Math.PI / 2.6;
  group.add(covenantRingA);

  const covenantRingB = new THREE.Mesh(
    new THREE.TorusGeometry(3.6, 0.04, 10, 64),
    new THREE.MeshStandardMaterial({
      color: '#00cfe8',
      emissive: '#00a8c6',
      emissiveIntensity: 1.0,
      roughness: 0.25,
      metalness: 0.3,
    })
  );
  covenantRingB.rotation.x = Math.PI / 3.4;
  covenantRingB.rotation.y = Math.PI / 4;
  group.add(covenantRingB);

  return { group, covenantRingA, covenantRingB };
}

/**
 * 12-Gate Kathara Spine & 13th Virtue Vertical Pillar (SG-01 through SG-12)
 */
function createKatharaSpineGroup(): THREE.Group {
  const group = new THREE.Group();

  // Central 13th Virtue Luminous Filament (Y: 2.0 up to 20.4, passing cleanly through P13 Crown at 19.2)
  const spineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 2.0, 0),
    new THREE.Vector3(0, 11.2, 0),
    new THREE.Vector3(0, 20.4, 0),
  ]);
  const spineTube = new THREE.Mesh(
    new THREE.TubeGeometry(spineCurve, 24, 0.09, 10, false),
    new THREE.MeshStandardMaterial({
      color: '#d4af37',
      emissive: '#d4af37',
      emissiveIntensity: 1.15,
      roughness: 0.25,
      metalness: 0.7,
    })
  );
  group.add(spineTube);

  const gateColors = [
    '#16a34a', // SG-01
    '#9333ea', // SG-02
    '#22c55e', // SG-03
    '#00cfe8', // SG-04
    '#1a73e8', // SG-05
    '#7c3aed', // SG-06
    '#c026d3', // SG-07
    '#e04098', // SG-08
    '#d4af37', // SG-09
    '#00b8d4', // SG-10
    '#10b981', // SG-11
    '#f3d168', // SG-12
  ];

  // 12 Gate Crystalline-Gold Harmonic Rings stacked cleanly from Y: 3.0 to 17.3 (below P13 Crown at 19.2)
  for (let i = 0; i < 12; i++) {
    const y = 3.0 + i * 1.3;
    const radius = i === 7 ? 1.18 : 0.68 + (i % 3) * 0.14;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(radius, i === 7 ? 0.075 : 0.045, 10, 36),
      new THREE.MeshStandardMaterial({
        color: gateColors[i],
        emissive: gateColors[i],
        emissiveIntensity: i === 7 ? 1.6 : 1.0,
        roughness: 0.25,
        metalness: 0.45,
      })
    );
    ring.position.y = y;
    ring.rotation.x = Math.PI / 2;
    group.add(ring);
  }

  return group;
}

/**
 * Composite Multi-Part Beacons for Outer Galactic Landmarks
 */
function createLandmarkBeacon(landmark: GalaxyLandmark): THREE.Group {
  const group = new THREE.Group();
  group.position.set(...landmark.position);

  const accent = new THREE.Color(landmark.accentHex);
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: '#d4af37',
    metalness: 0.9,
    roughness: 0.22,
    emissive: '#4d3909',
    emissiveIntensity: 0.3,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: accent,
    emissive: accent,
    emissiveIntensity: 1.35,
    roughness: 0.25,
    metalness: 0.2,
  });

  if (landmark.id === 'prime-relay') {
    // Earth & Local Group Archival Relay Torus + Harmonic Ring (VQ-0001)
    const torus = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.34, 16, 48), goldMat);
    torus.rotation.x = Math.PI / 3;
    group.add(torus);
    const outerWheel = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.055, 10, 48), glowMat);
    outerWheel.rotation.x = Math.PI / 2.2;
    group.add(outerWheel);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.24, 3.2, 8), goldMat);
    spire.position.y = -1.8;
    group.add(spire);
  } else if (landmark.id === 'ngc-206') {
    // Blue Supergiant Association + Circular Gallifreyan Gimbal Rings
    const coreCluster = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 1), glowMat);
    group.add(coreCluster);
    for (let i = 0; i < 3; i++) {
      const gimbal = new THREE.Mesh(new THREE.TorusGeometry(1.45 + i * 0.42, 0.04, 8, 40), goldMat);
      gimbal.rotation.x = i * 0.7;
      gimbal.rotation.y = i * 0.9;
      group.add(gimbal);
    }
  } else if (landmark.id === 'm33-bridge') {
    // Mini Triangulum M33 Spiral Disk + Pelagic Standing Wave Ring
    const disk = new THREE.Mesh(
      new THREE.CylinderGeometry(2.2, 2.2, 0.16, 32),
      new THREE.MeshStandardMaterial({
        color: '#00cfe8',
        emissive: '#00a8c6',
        emissiveIntensity: 0.85,
        transparent: true,
        opacity: 0.65,
        roughness: 0.35,
      })
    );
    disk.rotation.z = 0.25;
    group.add(disk);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.65, 20, 20), glowMat);
    group.add(core);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.7, 0.05, 8, 48), goldMat);
    ring.rotation.x = Math.PI / 2;
    ring.rotation.y = 0.25;
    group.add(ring);
  } else {
    // M32 Dwarf Satellite & M31 Star-Forming Nurseries: Organic Crystal Beacon + Dual Rings
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.85, 1), glowMat);
    group.add(core);
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.05, 10, 36), goldMat);
    r1.rotation.x = Math.PI / 2.2;
    group.add(r1);
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.035, 8, 36), glowMat);
    r2.rotation.x = Math.PI / 3;
    r2.rotation.y = 0.6;
    group.add(r2);
  }

  return group;
}

export function initGalaxyScene(
  mountEl: HTMLDivElement,
  initialOptions: GalaxySceneOptions,
  callbacks: {
    onSelectLandmark: (landmarkId: string) => void;
    onSelectPlanet: (planetId: string) => void;
    onHoverTarget: (target: { kind: 'landmark' | 'planet'; id: string } | null) => void;
    onContextLost: () => void;
    onContextRestored: () => void;
  }
): GalaxySceneController {
  const isSoftwareGl = detectSoftwareWebGL();
  let options: GalaxySceneOptions = { ...initialOptions };

  const scene = new THREE.Scene();
  // Luminous celestial sapphire sky dome + whisper-light atmospheric fog (strictly zero black)
  scene.background = new THREE.Color('#132d50');
  scene.fog = new THREE.FogExp2('#153459', 0.00075);

  const skyDome = createCelestialSkyDome();
  scene.add(skyDome);

  const width = Math.max(1, mountEl.clientWidth || 960);
  const height = Math.max(1, mountEl.clientHeight || 600);
  const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 480);
  camera.position.set(...GALAXY_OVERVIEW_CAMERA.position);

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.16;
  const pixelRatio = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  mountEl.appendChild(renderer.domElement);

  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  // Studio Environment Map (RoomEnvironment + PMREMGenerator on every device)
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
  roomEnv.dispose();
  scene.environment = envRT.texture;
  pmremGenerator.dispose();

  // Balanced 3-Point Warm/Cool Studio Lighting Rig with Tight Shadow Frustum
  const hemiLight = new THREE.HemisphereLight('#9beeff', '#1c4f59', 1.05);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight('#ffebc2', 2.1);
  keyLight.position.set(28, 42, 30);
  keyLight.castShadow = !isSoftwareGl;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 5;
  keyLight.shadow.camera.far = 110;
  keyLight.shadow.camera.left = -32;
  keyLight.shadow.camera.right = 32;
  keyLight.shadow.camera.top = 32;
  keyLight.shadow.camera.bottom = -32;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.02;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight('#d946ef', 1.25);
  rimLight.position.set(-34, 18, -28);
  scene.add(rimLight);

  const corePointLight = new THREE.PointLight('#ff9ad0', 3.4, 48, 1.4);
  corePointLight.position.set(0, 2, 0);
  scene.add(corePointLight);

  // OrbitControls
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.06;
  controls.minDistance = 4.5;
  controls.maxDistance = 135;
  controls.target.set(...GALAXY_OVERVIEW_CAMERA.target);
  controls.update();

  // Galactic Disk Master Group (rotates smoothly)
  const galaxyDiskGroup = new THREE.Group();
  scene.add(galaxyDiskGroup);

  const glowTex = createSoftGlowTexture(maxAniso);
  const mineralBump = createMineralBumpTexture(maxAniso);

  const { points: starField, material: starMat } = createGalaxyStarField();
  starMat.uniforms.uPixelRatio.value = pixelRatio;
  galaxyDiskGroup.add(starField);

  const nebulaClouds = createNebulaClouds(glowTex);
  nebulaClouds.visible = options.showNebula;
  galaxyDiskGroup.add(nebulaClouds);

  const sporeCrystalSwarm = createSpiralSporeCrystalSwarm();
  galaxyDiskGroup.add(sporeCrystalSwarm);

  const bgStars = createDeepBackgroundStars(glowTex);
  scene.add(bgStars);

  // Hero Models: Point 0 ("Zero Stillness Core") anchored at [0, 0, 0], Andromeda M31* Twin-Core at [0, 22.5, 0]
  const { group: aeiloriaGroup, covenantRingA, covenantRingB } = createAeiloriaWorldGroup(
    isSoftwareGl,
    mineralBump
  );
  aeiloriaGroup.position.set(0, 0, 0);
  aeiloriaGroup.scale.setScalar(1.28);
  scene.add(aeiloriaGroup);

  const { group: twinCoreGroup, shearWeavers, accretionDisk } = createTwinCoreLoomGroup(
    isSoftwareGl,
    mineralBump,
    glowTex
  );
  twinCoreGroup.position.set(0, 22.5, 0);
  scene.add(twinCoreGroup);

  const katharaGroup = createKatharaSpineGroup();
  katharaGroup.visible = options.showKathara;
  scene.add(katharaGroup);

  // Outer Landmarks & Clickable Proxy Hit Spheres (dedicated raycast layer 1, split by group)
  const landmarkProxies: THREE.Mesh[] = [];
  const planetProxies: THREE.Mesh[] = [];
  const animatedBeacons: THREE.Group[] = [];
  const labelTextures: THREE.CanvasTexture[] = [];
  const landmarkLabelsGroup = new THREE.Group();
  landmarkLabelsGroup.visible = options.showLabels;
  scene.add(landmarkLabelsGroup);

  const planetLabelsGroup = new THREE.Group();
  planetLabelsGroup.visible = options.showLabels && options.showPlanets;
  scene.add(planetLabelsGroup);

  const selectionHalo = new THREE.Mesh(
    new THREE.TorusGeometry(3.8, 0.075, 12, 48),
    new THREE.MeshBasicMaterial({
      color: '#d4af37',
      transparent: true,
      opacity: 0.92,
    })
  );
  selectionHalo.rotation.x = Math.PI / 2;
  selectionHalo.visible = false;
  scene.add(selectionHalo);

  const proxyGeo = new THREE.SphereGeometry(3.2, 12, 12);
  const proxyMat = new THREE.MeshBasicMaterial({ visible: false });

  for (const lm of GALAXY_LANDMARKS) {
    if (lm.id !== 'm31-core' && lm.id !== 'aeiloria-cosmos' && lm.id !== 'kathara-spine') {
      const beacon = createLandmarkBeacon(lm);
      scene.add(beacon);
      animatedBeacons.push(beacon);
    }

    const proxy = new THREE.Mesh(proxyGeo, proxyMat);
    proxy.position.set(...lm.position);
    proxy.userData.landmarkId = lm.id;
    proxy.layers.set(1);
    scene.add(proxy);
    landmarkProxies.push(proxy);

    const { sprite, texture } = createLabelSprite(
      lm.shortLabel,
      lm.id === 'aeiloria-cosmos' ? 'POINT-0 CORE' : lm.gateId.split('·')[0].trim(),
      lm.accentHex,
      4.9
    );
    const yOffset =
      lm.id === 'aeiloria-cosmos'
        ? 4.7
        : lm.id === 'm31-core'
        ? 4.8
        : lm.id === 'kathara-spine'
        ? 2.2
        : 3.6;
    sprite.position.set(lm.position[0], lm.position[1] + yOffset, lm.position[2]);
    landmarkLabelsGroup.add(sprite);
    labelTextures.push(texture);
  }

  // === 13 COSMIC PLANETS OF AEILORIA (P01–P13) WITH LIVE KEPLERIAN ORBITS AROUND POINT 0 ===
  const planetsGroup = new THREE.Group();
  planetsGroup.visible = options.showPlanets;
  const planetMeshes: THREE.Group[] = [];
  interface PlanetOrbitState {
    id: string;
    pivot: THREE.Group;
    basePos: THREE.Vector3;
    radius: number;
    angularSpeed: number; // rad/s around Point 0 (0 for P13 Crown)
    angle: number;
    label: THREE.Sprite;
    proxy: THREE.Mesh;
    labelYOffset: number;
  }
  const planetOrbits: PlanetOrbitState[] = [];
  const planetOrbitById = new Map<string, PlanetOrbitState>();
  const planetProxyGeo = new THREE.SphereGeometry(1.75, 10, 10);
  const planetGoldMat = new THREE.MeshPhysicalMaterial({
    color: '#d4af37',
    metalness: 0.9,
    roughness: 0.2,
    emissive: '#4d3808',
    emissiveIntensity: 0.35,
  });

  // 3 Equatorial Harmonic Reference Rings surrounding Point 0 (Inner P01–P04, Mid P05–P08, Outer P09–P12)
  const orbitalRingConfigs: Array<{ radius: number; color: string }> = [
    { radius: 10.5, color: '#00cfe8' },
    { radius: 15.84, color: '#22c55e' },
    { radius: 20.47, color: '#d4af37' },
  ];
  for (const cfg of orbitalRingConfigs) {
    const orbitRing = new THREE.Mesh(
      new THREE.TorusGeometry(cfg.radius, 0.036, 8, 96),
      new THREE.MeshBasicMaterial({
        color: cfg.color,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      })
    );
    orbitRing.rotation.x = Math.PI / 2;
    planetsGroup.add(orbitRing);
  }

  // Vertical Harmonic Helix wrapping the 13th Virtue Axis (Point 0 -> P13 Crown -> M31* Core)
  const helixPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 36; i++) {
    const t = i / 36;
    const y = 2.0 + t * 18.4;
    const r = 1.45 - Math.sin(t * Math.PI) * 0.35;
    const a = t * Math.PI * 6;
    helixPts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
  }
  const harmonicHelixCurve = new THREE.CatmullRomCurve3(helixPts);
  const harmonicHelixTube = new THREE.Mesh(
    new THREE.TubeGeometry(harmonicHelixCurve, 84, 0.026, 6, false),
    new THREE.MeshBasicMaterial({
      color: '#d4af37',
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    })
  );
  planetsGroup.add(harmonicHelixTube);

  const originVec = new THREE.Vector3(0, 0, 0);
  const telemetryCurves: { curve: THREE.CatmullRomCurve3; speed: number; color: string }[] = [
    { curve: harmonicHelixCurve, speed: 0.16, color: '#d4af37' },
  ];

  for (const planet of AEILORIA_PLANETS) {
    const isCrownWorld = planet.id === 'P13';
    const isCoreGate = planet.id === 'P01' || planet.id === 'P08' || planet.id === 'P11';
    const radius = isCrownWorld ? 0.92 : isCoreGate ? 0.72 : 0.62;
    const horizRadius = Math.hypot(planet.galaxyPosition[0], planet.galaxyPosition[2]);

    // Per-planet orbital pivot at Point 0 so planet + radial conduit rotate cleanly with zero GC
    const orbitPivot = new THREE.Group();
    planetsGroup.add(orbitPivot);

    const pGroup = new THREE.Group();
    pGroup.position.set(...planet.galaxyPosition);

    const pColor = new THREE.Color(planet.accentColor);
    const orbMat = new THREE.MeshStandardMaterial({
      color: pColor,
      emissive: pColor,
      emissiveIntensity: isCrownWorld ? 1.05 : 0.75,
      roughness: 0.38,
      metalness: 0.22,
      bumpMap: mineralBump,
      bumpScale: 0.05,
    });
    const orb = new THREE.Mesh(new THREE.SphereGeometry(radius, 22, 22), orbMat);
    pGroup.add(orb);

    const haloRing = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 1.58, isCrownWorld ? 0.06 : 0.04, 8, 32),
      planetGoldMat
    );
    haloRing.rotation.x = Math.PI / 2.4;
    pGroup.add(haloRing);

    const glowSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: pColor,
        transparent: true,
        opacity: isCrownWorld ? 0.72 : 0.5,
        depthWrite: false,
        fog: false,
        blending: THREE.AdditiveBlending,
      })
    );
    glowSprite.scale.setScalar(radius * 4.4);
    pGroup.add(glowSprite);

    orbitPivot.add(pGroup);
    planetMeshes.push(pGroup);

    // Individual precision orbital track passing directly through each orbiting planet's elevation
    if (horizRadius > 1) {
      const planetTrack = new THREE.Mesh(
        new THREE.TorusGeometry(horizRadius, 0.016, 6, 80),
        new THREE.MeshBasicMaterial({
          color: planet.accentColor,
          transparent: true,
          opacity: 0.22,
          depthWrite: false,
        })
      );
      planetTrack.rotation.x = Math.PI / 2;
      planetTrack.position.y = planet.galaxyPosition[1];
      planetsGroup.add(planetTrack);
    }

    // Floating 3D Planet Label Sprite
    const labelYOffset = radius + 1.2;
    const { sprite: pLabel, texture: pLabelTex } = createLabelSprite(
      `${planet.id} · ${planet.name}`,
      planet.gate,
      planet.accentColor,
      isCrownWorld ? 3.8 : 3.3
    );
    pLabel.position.set(
      planet.galaxyPosition[0],
      planet.galaxyPosition[1] + labelYOffset,
      planet.galaxyPosition[2]
    );
    planetLabelsGroup.add(pLabel);
    labelTextures.push(pLabelTex);

    // Harmonic radial conduit rotating with the planet pivot directly back to Point 0 [0, 0, 0]
    const pVec = new THREE.Vector3(...planet.galaxyPosition);
    const midVec = pVec.clone().multiplyScalar(0.5);
    midVec.y += isCrownWorld ? 0 : 1.35;
    const radialCurve = new THREE.CatmullRomCurve3([originVec, midVec, pVec]);
    const radialTube = new THREE.Mesh(
      new THREE.TubeGeometry(radialCurve, 18, 0.022, 6, false),
      new THREE.MeshBasicMaterial({
        color: planet.accentColor,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    orbitPivot.add(radialTube);

    const pProxy = new THREE.Mesh(planetProxyGeo, proxyMat);
    pProxy.position.set(...planet.galaxyPosition);
    pProxy.userData.planetId = planet.id;
    pProxy.layers.set(1);
    scene.add(pProxy);
    planetProxies.push(pProxy);

    // Keplerian-style harmonic angular velocity (inner tier faster, outer tier stately; P13 stays crowned)
    const angularSpeed =
      horizRadius < 1 ? 0 : horizRadius < 13 ? 0.085 : horizRadius < 18 ? 0.055 : 0.036;
    const orbitState: PlanetOrbitState = {
      id: planet.id,
      pivot: orbitPivot,
      basePos: new THREE.Vector3(...planet.galaxyPosition),
      radius: horizRadius,
      angularSpeed,
      angle: 0,
      label: pLabel,
      proxy: pProxy,
      labelYOffset,
    };
    planetOrbits.push(orbitState);
    planetOrbitById.set(planet.id, orbitState);
  }
  scene.add(planetsGroup);

  // Bio-Conductive Inter-Node Harmonic Conduit Curves + Live felix.null Telemetry Pulses
  const conduitsGroup = new THREE.Group();
  conduitsGroup.visible = options.showConduits;
  const conduitPairs: [string, string, string][] = [
    ['aeiloria-cosmos', 'ngc-206', '#1a73e8'],
    ['aeiloria-cosmos', 'm31-nurseries', '#22c55e'],
    ['aeiloria-cosmos', 'm33-bridge', '#00cfe8'],
    ['aeiloria-cosmos', 'prime-relay', '#d4af37'],
    ['aeiloria-cosmos', 'm32-satellite', '#c026d3'],
    ['m31-core', 'ngc-206', '#00cfe8'],
    ['m31-core', 'm33-bridge', '#e04098'],
    ['m31-core', 'prime-relay', '#d4af37'],
  ];

  const byId = new Map(GALAXY_LANDMARKS.map((l) => [l.id, l]));

  for (const [fromId, toId, colorHex] of conduitPairs) {
    const a = byId.get(fromId);
    const b = byId.get(toId);
    if (!a || !b) continue;
    const pA = new THREE.Vector3(...a.position);
    const pB = new THREE.Vector3(...b.position);
    const mid = pA.clone().lerp(pB, 0.5);
    mid.y += 4.2;
    const curve = new THREE.CatmullRomCurve3([pA, mid, pB]);
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 32, 0.05, 6, false),
      new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    conduitsGroup.add(tube);
    telemetryCurves.push({ curve, speed: 0.18 + (telemetryCurves.length % 3) * 0.04, color: colorHex });
  }

  // Live felix.null Telemetry Signal Pulses (3 packets per conduit in a single InstancedMesh draw call)
  const pulsesPerCurve = 3;
  const totalPulses = telemetryCurves.length * pulsesPerCurve;
  const pulseGeo = new THREE.SphereGeometry(0.18, 10, 10);
  const pulseMat = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const pulseInstanced = new THREE.InstancedMesh(pulseGeo, pulseMat, totalPulses);
  pulseInstanced.frustumCulled = false;
  const pulseColor = new THREE.Color();
  for (let cIdx = 0; cIdx < telemetryCurves.length; cIdx++) {
    pulseColor.set(telemetryCurves[cIdx].color);
    for (let k = 0; k < pulsesPerCurve; k++) {
      pulseInstanced.setColorAt(cIdx * pulsesPerCurve + k, pulseColor);
    }
  }
  if (pulseInstanced.instanceColor) pulseInstanced.instanceColor.needsUpdate = true;
  conduitsGroup.add(pulseInstanced);

  scene.add(conduitsGroup);

  // Pre-warm shaders on hardware GPU
  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  // Per-instance Camera Fly-To Transition State (exponential damping, cancelled on user drag)
  const targetCamPos = new THREE.Vector3(...GALAXY_OVERVIEW_CAMERA.position);
  const targetLookAt = new THREE.Vector3(...GALAXY_OVERVIEW_CAMERA.target);
  const _livePlanetPos = new THREE.Vector3();
  const _prevPlanetPos = new THREE.Vector3();
  let focusedPlanetId: string | null = null;
  let transitioning = false;
  let transitionElapsed = 0;

  const getPlanetLivePos = (orbit: PlanetOrbitState, out: THREE.Vector3): THREE.Vector3 => {
    const cosA = Math.cos(orbit.angle);
    const sinA = Math.sin(orbit.angle);
    // Three.js rotation around +Y maps (x, z) -> (x*cos + z*sin, -x*sin + z*cos)
    const x = orbit.basePos.x * cosA + orbit.basePos.z * sinA;
    const z = -orbit.basePos.x * sinA + orbit.basePos.z * cosA;
    return out.set(x, orbit.basePos.y, z);
  };

  const cancelTransition = () => {
    transitioning = false;
  };
  controls.addEventListener('start', cancelTransition);

  const focusLandmark = (landmarkId: string | null) => {
    focusedPlanetId = null;
    if (!landmarkId) {
      selectionHalo.visible = false;
      targetCamPos.set(...GALAXY_OVERVIEW_CAMERA.position);
      targetLookAt.set(...GALAXY_OVERVIEW_CAMERA.target);
      transitionElapsed = 0;
      transitioning = true;
      return;
    }
    const lm = byId.get(landmarkId);
    if (!lm) return;
    selectionHalo.scale.set(1, 1, 1);
    selectionHalo.position.set(...lm.position);
    selectionHalo.visible = true;
    targetLookAt.set(...lm.position);
    targetCamPos.set(
      lm.position[0] + lm.cameraOffset[0],
      lm.position[1] + lm.cameraOffset[1],
      lm.position[2] + lm.cameraOffset[2]
    );
    transitionElapsed = 0;
    transitioning = true;
  };

  const focusPlanet = (planetId: string) => {
    const orbit = planetOrbitById.get(planetId);
    if (!orbit) return;
    focusedPlanetId = planetId;
    const pos = getPlanetLivePos(orbit, _livePlanetPos);
    selectionHalo.scale.set(0.38, 0.38, 0.38);
    selectionHalo.position.copy(pos);
    selectionHalo.visible = true;
    targetLookAt.copy(pos);
    const outX = Math.abs(pos.x) < 0.5 ? 5.6 : Math.sign(pos.x) * 6.0;
    const outZ = Math.abs(pos.z) < 0.5 ? 7.4 : Math.sign(pos.z) * 6.4;
    targetCamPos.set(pos.x + outX, pos.y + 3.2, pos.z + outZ);
    transitionElapsed = 0;
    transitioning = true;
  };

  // Dedicated Layer-1 Raycasting (respects showPlanets visibility; planets prioritized if tied)
  _raycaster.layers.set(1);
  let lastHoverCheck = 0;
  let pointerDownPos = { x: 0, y: 0 };

  const getActiveProxies = (): THREE.Mesh[] =>
    options.showPlanets ? [...planetProxies, ...landmarkProxies] : landmarkProxies;

  const updatePointer = (e: PointerEvent) => {
    const rect = renderer.domElement.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  };

  const onPointerDown = (e: PointerEvent) => {
    pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  const onPointerUp = (e: PointerEvent) => {
    const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
    if (dist > 6) return; // Ignore orbit drags
    updatePointer(e);
    _raycaster.setFromCamera(_pointer, camera);
    const hits = _raycaster.intersectObjects(getActiveProxies(), false);
    if (hits.length > 0) {
      const data = hits[0].object.userData;
      if (data.planetId) {
        const pid = data.planetId as string;
        focusPlanet(pid);
        callbacks.onSelectPlanet(pid);
      } else if (data.landmarkId) {
        const id = data.landmarkId as string;
        focusLandmark(id);
        callbacks.onSelectLandmark(id);
      }
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    const now = performance.now();
    if (now - lastHoverCheck < 55) return;
    lastHoverCheck = now;
    updatePointer(e);
    _raycaster.setFromCamera(_pointer, camera);
    const hits = _raycaster.intersectObjects(getActiveProxies(), false);
    if (hits.length > 0) {
      const data = hits[0].object.userData;
      renderer.domElement.style.cursor = 'pointer';
      if (data.planetId) {
        callbacks.onHoverTarget({ kind: 'planet', id: data.planetId as string });
      } else if (data.landmarkId) {
        callbacks.onHoverTarget({ kind: 'landmark', id: data.landmarkId as string });
      }
    } else {
      renderer.domElement.style.cursor = 'grab';
      callbacks.onHoverTarget(null);
    }
  };

  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointerup', onPointerUp);
  renderer.domElement.addEventListener('pointermove', onPointerMove);

  const onContextLost = (e: Event) => {
    e.preventDefault();
    callbacks.onContextLost();
  };
  const onContextRestored = () => {
    callbacks.onContextRestored();
  };
  renderer.domElement.addEventListener('webglcontextlost', onContextLost);
  renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

  // ResizeObserver for crisp full-container responsiveness
  const resizeObserver = new ResizeObserver(() => {
    const w = mountEl.clientWidth;
    const h = mountEl.clientHeight;
    if (w < 2 || h < 2) return;
    const nextPixelRatio = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(nextPixelRatio);
    starMat.uniforms.uPixelRatio.value = nextPixelRatio;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });
  resizeObserver.observe(mountEl);

  // Software-WebGL-Safe Paced Render Loop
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

  const tick = () => {
    if (disposed) return;
    const now = performance.now();
    const delta = Math.min(0.08, (now - lastTime) / 1000);
    lastTime = now;
    elapsed += delta;

    const speed = options.autoRotate ? options.rotationSpeed : 0;

    // Advance galactic spiral, accretion disk, Shear-Weavers, and Covenant gimbals
    starMat.uniforms.uTime.value = elapsed;
    galaxyDiskGroup.rotation.y += delta * 0.045 * speed;
    accretionDisk.rotation.z += delta * 0.55 * (0.4 + speed * 0.6);
    shearWeavers.rotation.y += delta * 0.42 * (0.4 + speed * 0.6);
    aeiloriaGroup.rotation.y += delta * 0.14 * (0.3 + speed * 0.7);
    covenantRingA.rotation.z -= delta * 0.22;
    covenantRingB.rotation.z += delta * 0.16;

    for (let i = 0; i < animatedBeacons.length; i++) {
      animatedBeacons[i].rotation.y += delta * (0.18 + (i % 3) * 0.06);
    }

    for (let i = 0; i < planetMeshes.length; i++) {
      planetMeshes[i].rotation.y += delta * (0.35 + (i % 4) * 0.08);
    }

    // Advance live Keplerian orbits for P01–P12 around Point 0 and sync labels, hit proxies, and focused camera
    if (speed > 0) {
      for (let i = 0; i < planetOrbits.length; i++) {
        const orbit = planetOrbits[i];
        if (orbit.angularSpeed === 0) continue;
        const isTracked = focusedPlanetId === orbit.id;
        if (isTracked) {
          getPlanetLivePos(orbit, _prevPlanetPos);
        }
        orbit.angle += delta * orbit.angularSpeed * speed;
        orbit.pivot.rotation.y = orbit.angle;
        const livePos = getPlanetLivePos(orbit, _livePlanetPos);
        orbit.proxy.position.copy(livePos);
        orbit.label.position.set(livePos.x, livePos.y + orbit.labelYOffset, livePos.z);

        if (isTracked) {
          selectionHalo.position.copy(livePos);
          // Carry camera & target smoothly along with the orbiting planet
          const dx = livePos.x - _prevPlanetPos.x;
          const dz = livePos.z - _prevPlanetPos.z;
          if (transitioning) {
            targetLookAt.x += dx;
            targetLookAt.z += dz;
            targetCamPos.x += dx;
            targetCamPos.z += dz;
          } else {
            controls.target.x += dx;
            controls.target.z += dz;
            camera.position.x += dx;
            camera.position.z += dz;
          }
        }
      }
    }

    // Animate live felix.null telemetry signal packets along all active conduits (zero GC)
    if (conduitsGroup.visible) {
      let idx = 0;
      for (let c = 0; c < telemetryCurves.length; c++) {
        const entry = telemetryCurves[c];
        for (let k = 0; k < pulsesPerCurve; k++) {
          const u = (elapsed * entry.speed + k / pulsesPerCurve) % 1;
          entry.curve.getPointAt(u, _pulsePos);
          const s = 0.85 + 0.35 * Math.sin(elapsed * 4 + idx);
          _pulseScale.set(s, s, s);
          _pulseMat.compose(_pulsePos, _pulseQuat, _pulseScale);
          pulseInstanced.setMatrixAt(idx, _pulseMat);
          idx++;
        }
      }
      pulseInstanced.instanceMatrix.needsUpdate = true;
    }

    if (selectionHalo.visible) {
      selectionHalo.rotation.z += delta * 0.65;
    }

    // Smooth frame-rate-independent exponential damping for camera fly-to presets
    if (transitioning) {
      transitionElapsed += delta;
      const alpha = 1 - Math.exp(-5.2 * delta);
      camera.position.lerp(targetCamPos, alpha);
      controls.target.lerp(targetLookAt, alpha);

      const camDistSq = _tmpVec.copy(camera.position).sub(targetCamPos).lengthSq();
      const targetDistSq = _tmpVec.copy(controls.target).sub(targetLookAt).lengthSq();
      if ((camDistSq < 0.04 && targetDistSq < 0.04) || transitionElapsed > 2.4) {
        camera.position.copy(targetCamPos);
        controls.target.copy(targetLookAt);
        transitioning = false;
      }
    }

    controls.update();
    renderer.render(scene, camera);

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }
  };

  tick();

  return {
    focusLandmark,
    focusPlanet,
    resetCamera: () => focusLandmark(null),
    updateOptions: (next) => {
      options = { ...options, ...next };
      katharaGroup.visible = options.showKathara;
      conduitsGroup.visible = options.showConduits;
      nebulaClouds.visible = options.showNebula;
      planetsGroup.visible = options.showPlanets;
      landmarkLabelsGroup.visible = options.showLabels;
      planetLabelsGroup.visible = options.showLabels && options.showPlanets;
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
      controls.removeEventListener('start', cancelTransition);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) {
          (obj as THREE.Mesh).geometry.dispose();
        }
        const mat = (obj as THREE.Mesh).material;
        if (mat) {
          if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
          else mat.dispose();
        }
      });

      for (const tex of labelTextures) {
        tex.dispose();
      }
      glowTex.dispose();
      mineralBump.dispose();
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mountEl) {
        mountEl.removeChild(renderer.domElement);
      }
    },
  };
}
