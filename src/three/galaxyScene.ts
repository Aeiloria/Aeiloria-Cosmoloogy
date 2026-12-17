import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GALAXY_LANDMARKS, GALAXY_OVERVIEW_CAMERA, GalaxyLandmark } from '../data/galaxyData';
import { AEILORIA_PLANETS } from '../data/atlasData';
import {
  create3DLabelSprite,
  createMineralBumpTexture,
  createNebulaWispTexture,
  createOceanWaveBumpTexture,
  createSoftGlowTexture,
  detectSoftwareWebGL,
} from './proceduralTextures';
import { GLSL_PERLIN_TURBULENCE } from './perlinStardustShader';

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

function createGalaxyStarField(): {
  points: THREE.Points;
  material: THREE.ShaderMaterial;
} {
  const count = 18500;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);
  const sparkles = new Float32Array(count);

  const cCoreGold = new THREE.Color('#ffe8ad');
  const cPearl = new THREE.Color('#e0f4ff');
  const cPink = new THREE.Color('#ff5cb0');
  const cCyan = new THREE.Color('#00dff5');
  const cAzul = new THREE.Color('#3b8eff');
  const cPurple = new THREE.Color('#a78bfa');
  const cEmerald = new THREE.Color('#34d399');
  const cTemp = new THREE.Color();

  const arms = 4;
  const maxRadius = 39;

  // Deterministic pseudo-random generator for stable, crisp galaxy composition
  let seed = 13379;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const isHalo = i > count * 0.87;

    let x = 0;
    let y = 0;
    let z = 0;
    let radiusNorm = 0;

    if (isHalo) {
      // Spherical halo stars & subtle tidal stream (keep clear eye around Point 0)
      const r = 12.5 + Math.pow(rand(), 0.72) * 35;
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      x = r * Math.sin(phi) * Math.cos(theta);
      y = r * Math.cos(phi) * 0.44;
      z = r * Math.sin(phi) * Math.sin(theta);
      radiusNorm = Math.min(1, r / maxRadius);
    } else {
      const armIndex = i % arms;
      // Carve a clean central eye (r >= 5.2) so Point 0 and its orbital sanctuary stay crisp
      const r = 5.2 + Math.pow(rand(), 1.44) * (maxRadius - 5.2);
      radiusNorm = r / maxRadius;
      const spinAngle = r * 0.245;
      const branchAngle = (armIndex / arms) * Math.PI * 2;

      const spread = (0.4 + radiusNorm * 1.85) * (rand() < 0.76 ? 0.58 : 1.6);
      const rx = (rand() - 0.5) * spread * 2.2;
      const rz = (rand() - 0.5) * spread * 2.2;
      const ry = (rand() - 0.5) * (1.45 * Math.exp(-radiusNorm * 1.75) + 0.3) * 1.85;

      x = Math.cos(branchAngle + spinAngle) * r + rx;
      y = ry;
      z = Math.sin(branchAngle + spinAngle) * r + rz;
    }

    positions[i3] = x;
    positions[i3 + 1] = y;
    positions[i3 + 2] = z;

    // Color blend following Aeiloria's photonic spore & celestial spectrum
    if (radiusNorm < 0.22) {
      const pick = rand();
      if (pick < 0.48) cTemp.copy(cCoreGold).lerp(cPearl, rand() * 0.35);
      else if (pick < 0.78) cTemp.copy(cCyan);
      else cTemp.copy(cPink);
    } else if (radiusNorm < 0.56) {
      const pick = rand();
      if (pick < 0.34) cTemp.copy(cCyan);
      else if (pick < 0.58) cTemp.copy(cPink);
      else if (pick < 0.78) cTemp.copy(cAzul);
      else if (pick < 0.9) cTemp.copy(cCoreGold);
      else cTemp.copy(cPearl);
    } else {
      const pick = rand();
      if (pick < 0.38) cTemp.copy(cAzul);
      else if (pick < 0.66) cTemp.copy(cPurple);
      else if (pick < 0.84) cTemp.copy(cCyan);
      else if (pick < 0.94) cTemp.copy(cEmerald);
      else cTemp.copy(cPearl);
    }

    colors[i3] = cTemp.r;
    colors[i3 + 1] = cTemp.g;
    colors[i3 + 2] = cTemp.b;

    const isBrightStar = rand() < 0.045;
    sizes[i] = isBrightStar
      ? (2.0 + rand() * 1.9) * (1.15 - radiusNorm * 0.35)
      : (0.62 + Math.pow(rand(), 2.6) * 1.85) * (1.15 - radiusNorm * 0.42);
    phases[i] = rand() * Math.PI * 2;
    sparkles[i] = isBrightStar ? 1.0 : 0.0;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geometry.setAttribute('aSparkle', new THREE.BufferAttribute(sparkles, 1));

  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: 1 },
    },
    vertexShader: `
      attribute float aSize;
      attribute float aPhase;
      attribute float aSparkle;
      varying vec3 vColor;
      varying float vTwinkle;
      varying float vSparkle;
      uniform float uTime;
      uniform float uPixelRatio;

      void main() {
        vColor = color;
        vSparkle = aSparkle;
        float rate = mix(0.65, 1.15, aSparkle);
        vTwinkle = 0.88 + 0.12 * sin(uTime * rate + aPhase);
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * uPixelRatio * (150.0 / max(12.0, -mvPosition.z));
        gl_PointSize = clamp(gl_PointSize, 1.15, 16.5);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vTwinkle;
      varying float vSparkle;

      void main() {
        vec2 uv = gl_PointCoord - vec2(0.5);
        float dist = length(uv);
        if (dist > 0.5) discard;

        float core = smoothstep(0.5, 0.05, dist);
        float baseGlow = pow(core, 2.5);

        // Subtle 4-point optical glint on rare hero stars only
        float ax = exp(-abs(uv.x) * 30.0) * exp(-abs(uv.y) * 6.5);
        float ay = exp(-abs(uv.y) * 30.0) * exp(-abs(uv.x) * 6.5);
        float crossGlint = (ax + ay) * 0.24 * vSparkle;

        float intensity = clamp(baseGlow + crossGlint, 0.0, 1.0);
        float alpha = intensity * vTwinkle * 0.56;
        vec3 col = mix(vColor, vec3(1.0, 0.985, 0.94), pow(core, 4.2) * 0.4 + crossGlint * 0.25);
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

function createNebulaClouds(wispTex: THREE.CanvasTexture): {
  points: THREE.Points;
  material: THREE.ShaderMaterial;
} {
  const count = 560;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const angles = new Float32Array(count);
  const phases = new Float32Array(count);

  const palette = [
    new THREE.Color('#ff5ab0'),
    new THREE.Color('#00d6ee'),
    new THREE.Color('#8b5cf6'),
    new THREE.Color('#257cff'),
    new THREE.Color('#22c55e'),
    new THREE.Color('#e0ba4c'),
    new THREE.Color('#38bdf8'),
  ];

  let seed = 88421;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < count; i++) {
    const isInnerCradle = i < 44;
    if (isInnerCradle) {
      // Whisper-soft golden-cyan haze softly framing Point 0 outside its sanctuary ring
      const r = 6.8 + rand() * 4.4;
      const angle = rand() * Math.PI * 2;
      positions[i * 3] = Math.cos(angle) * r;
      positions[i * 3 + 1] = (rand() - 0.5) * 1.1;
      positions[i * 3 + 2] = Math.sin(angle) * r;

      const c = rand() < 0.5 ? palette[5] : palette[1];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;

      sizes[i] = 3.8 + rand() * 3.4;
    } else {
      const arm = i % 4;
      const r = 8.4 + Math.pow(rand(), 1.18) * 28.5;
      const angle = (arm / 4) * Math.PI * 2 + r * 0.245 + (rand() - 0.5) * 0.5;
      positions[i * 3] = Math.cos(angle) * r;
      positions[i * 3 + 1] = (rand() - 0.5) * (1.8 * Math.exp(-r / 34) + 0.45);
      positions[i * 3 + 2] = Math.sin(angle) * r;

      const c = palette[Math.floor(rand() * palette.length)];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;

      sizes[i] = 4.8 + rand() * 6.4;
    }

    angles[i] = rand() * Math.PI * 2;
    phases[i] = rand() * Math.PI * 2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aAngle', new THREE.BufferAttribute(angles, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

  const material = new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: wispTex },
      uTime: { value: 0 },
      uPixelRatio: { value: 1 },
      uNoiseScale: { value: 0.065 },
      uTurbulenceAmp: { value: 0.52 },
      uFlowSpeed: { value: 0.042 },
    },
    vertexShader: `
      attribute float aSize;
      attribute float aAngle;
      attribute float aPhase;
      varying vec3 vColor;
      varying float vAngle;
      varying float vAlpha;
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
        float flowWave = 0.5 + 0.5 * perlinPotential(position * (uNoiseScale * 1.1) + vec3(uTime * uFlowSpeed, 0.0, -uTime * uFlowSpeed * 0.6));
        vAngle = aAngle + uTime * 0.018 * (mod(aPhase, 2.0) - 1.0) + curl.y * 0.22;
        vAlpha = 0.048 + 0.016 * flowWave;
        vec4 mvPosition = modelViewMatrix * vec4(flowPos, 1.0);
        gl_PointSize = aSize * uPixelRatio * (215.0 / max(16.0, -mvPosition.z));
        gl_PointSize = clamp(gl_PointSize, 6.0, 104.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      varying vec3 vColor;
      varying float vAngle;
      varying float vAlpha;

      void main() {
        vec2 centered = gl_PointCoord - vec2(0.5);
        float c = cos(vAngle);
        float s = sin(vAngle);
        vec2 rotUv = vec2(centered.x * c - centered.y * s, centered.x * s + centered.y * c) + vec2(0.5);
        vec4 tex = texture2D(uMap, rotUv);
        float alpha = tex.a * vAlpha;
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(vColor * tex.rgb, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    fog: false,
    blending: THREE.AdditiveBlending,
    vertexColors: true,
  });

  const clouds = new THREE.Points(geo, material);
  clouds.frustumCulled = false;
  return { points: clouds, material };
}

/**
 * Serene Point 0 Perlin-Turbulence Stardust Veil (540 laminar motes)
 * Uses a low-noise divergence-free 3D Perlin curl field so antique-gold & photonic-aqua dust
 * glides around Point 0 (r = 3.65..9.6) in coherent fluid ribbons rather than noisy scatter.
 */
function createPointZeroStardust(): {
  points: THREE.Points;
  material: THREE.ShaderMaterial;
} {
  const count = 540;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const speeds = new Float32Array(count);
  const phases = new Float32Array(count);
  const flowWeights = new Float32Array(count);

  const cGold = new THREE.Color('#f7df9c');
  const cCyan = new THREE.Color('#38e2f5');
  const cAqua = new THREE.Color('#6ee7d8');
  const cPearl = new THREE.Color('#e6faf7');
  const cTemp = new THREE.Color();

  let seed = 29471;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const isInnerHalo = i < 160;

    if (isInnerHalo) {
      // Quiet Zero-Stillness shimmer just outside Paramecia's atmospheric rim
      const r = 3.65 + Math.pow(rand(), 0.92) * 1.8;
      const theta = rand() * Math.PI * 2;
      const elev = (rand() - 0.5) * Math.PI * 0.48;
      positions[i3] = Math.cos(theta) * Math.cos(elev) * r;
      positions[i3 + 1] = Math.sin(elev) * r * 0.62;
      positions[i3 + 2] = Math.sin(theta) * Math.cos(elev) * r;

      const pick = rand();
      if (pick < 0.48) cTemp.copy(cAqua);
      else if (pick < 0.82) cTemp.copy(cGold);
      else cTemp.copy(cPearl);

      sizes[i] = 0.62 + Math.pow(rand(), 2.5) * 1.18;
      speeds[i] = 0.048 + (1.0 - (r - 3.65) / 2.0) * 0.036;
      flowWeights[i] = 0.52 + rand() * 0.18;
    } else {
      // Two sleek, graceful spiral stardust ribbons flowing cleanly out toward P01–P04
      const stream = i % 2;
      const t = rand();
      const r = 5.4 + t * 4.2;
      const spiralAngle = stream * Math.PI + t * Math.PI * 2.15 + (rand() - 0.5) * 0.36;
      const ribbonY = Math.sin(spiralAngle * 2.0 + stream * Math.PI) * 0.28 + (rand() - 0.5) * 0.34;
      positions[i3] = Math.cos(spiralAngle) * r;
      positions[i3 + 1] = ribbonY;
      positions[i3 + 2] = Math.sin(spiralAngle) * r;

      if (stream === 0) {
        cTemp.copy(cGold).lerp(cPearl, rand() * 0.45);
      } else {
        cTemp.copy(cCyan).lerp(cAqua, rand() * 0.55);
      }

      sizes[i] = 0.62 + Math.pow(rand(), 2.6) * 1.25;
      speeds[i] = 0.026 + (1.0 - t) * 0.04;
      flowWeights[i] = 0.78 + t * 0.28;
    }

    colors[i3] = cTemp.r;
    colors[i3 + 1] = cTemp.g;
    colors[i3 + 2] = cTemp.b;
    phases[i] = rand() * Math.PI * 2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geo.setAttribute('aFlowWeight', new THREE.BufferAttribute(flowWeights, 1));

  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uOrbitTime: { value: 0 },
      uPixelRatio: { value: 1 },
      uNoiseScale: { value: 0.21 },
      uTurbulenceAmp: { value: 0.34 },
      uFlowSpeed: { value: 0.11 },
      uOpacity: { value: 0.31 },
    },
    vertexShader: `
      attribute float aSize;
      attribute float aSpeed;
      attribute float aPhase;
      attribute float aFlowWeight;
      varying vec3 vColor;
      varying float vTwinkle;
      varying float vSpark;
      varying float vFlowCrest;
      uniform float uTime;
      uniform float uOrbitTime;
      uniform float uPixelRatio;
      uniform float uNoiseScale;
      uniform float uTurbulenceAmp;
      uniform float uFlowSpeed;

      ${GLSL_PERLIN_TURBULENCE}

      void main() {
        vColor = color;
        float angle = uOrbitTime * aSpeed;
        float ca = cos(angle);
        float sa = sin(angle);
        vec3 p = position;
        vec3 rotated = vec3(
          p.x * ca + p.z * sa,
          p.y,
          -p.x * sa + p.z * ca
        );

        // Low-intensity divergence-free 3D Perlin curl turbulence for silky, coherent currents
        vec3 curl = perlinCurlField(rotated, uTime, uNoiseScale, uFlowSpeed);
        float radialCalm = smoothstep(3.4, 6.2, length(rotated.xz));
        vec3 flowed = rotated + curl * (uTurbulenceAmp * aFlowWeight * mix(0.55, 1.0, radialCalm));

        // Coherent Perlin luminance wave gently sweeps across ribbons instead of jittery flicker
        float wave = 0.5 + 0.5 * perlinPotential(rotated * (uNoiseScale * 0.9) + vec3(0.0, uTime * uFlowSpeed * 0.45, -uTime * uFlowSpeed * 0.6));
        vFlowCrest = wave;
        vTwinkle = (0.78 + 0.22 * wave) * (0.94 + 0.06 * sin(uTime * 0.62 + aPhase));
        vSpark = step(1.72, aSize);

        vec4 mvPosition = modelViewMatrix * vec4(flowed, 1.0);
        gl_PointSize = aSize * uPixelRatio * (142.0 / max(7.0, -mvPosition.z));
        gl_PointSize = clamp(gl_PointSize, 1.15, 13.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vTwinkle;
      varying float vSpark;
      varying float vFlowCrest;
      uniform float uOpacity;

      void main() {
        vec2 uv = gl_PointCoord - vec2(0.5);
        float dist = length(uv);
        if (dist > 0.5) discard;

        float radial = smoothstep(0.5, 0.04, dist);
        float halo = pow(radial, 2.55) * 0.82 + pow(radial, 1.45) * 0.18;
        float glint = (exp(-abs(uv.x) * 30.0) * exp(-abs(uv.y) * 6.5)
                     + exp(-abs(uv.y) * 30.0) * exp(-abs(uv.x) * 6.5)) * 0.12 * vSpark;
        float strength = clamp(halo + glint, 0.0, 1.0);
        vec3 crestTint = mix(vColor, vec3(1.0, 0.975, 0.9), vFlowCrest * 0.16);
        vec3 col = mix(crestTint, vec3(1.0, 0.99, 0.95), pow(halo, 3.8) * 0.34 + glint * 0.24);
        gl_FragColor = vec4(col, strength * vTwinkle * uOpacity);
      }
    `,
    transparent: true,
    depthWrite: false,
    fog: false,
    blending: THREE.AdditiveBlending,
    vertexColors: true,
  });

  const points = new THREE.Points(geo, material);
  points.frustumCulled = false;
  return { points, material };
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
 * Composite 12-part Hero Model: Point 0 ("Zero Stillness Core") — Aeiloria Living Cosmos Orb
 * Paramecia sentient ocean with wave-textured clearcoat + Fresnel atmospheric aura
 * + Sculpted Triquel island (Rootspire fluted spire + Emberstates ridge prism)
 * + SEPARATE Whisperwoods emerald island (multi-canopy mycelial grove) across open water
 * + Dual-Layer Covenant antique-gold & cyan gimbal rings with 12 Star Gate calibration nodes.
 */
function createAeiloriaWorldGroup(
  isSoftwareGl: boolean,
  mineralBump: THREE.CanvasTexture,
  oceanWaveBump: THREE.CanvasTexture
): {
  group: THREE.Group;
  covenantRingA: THREE.Group;
  covenantRingB: THREE.Group;
  innerMeridianRing: THREE.Mesh;
} {
  const group = new THREE.Group();

  const goldMat = new THREE.MeshPhysicalMaterial({
    color: '#d4af37',
    metalness: 0.92,
    roughness: 0.18,
    clearcoat: 0.5,
    emissive: '#59420b',
    emissiveIntensity: 0.38,
  });

  const cyanGlowMat = new THREE.MeshStandardMaterial({
    color: '#00e0f5',
    emissive: '#00b8d4',
    emissiveIntensity: 1.25,
    roughness: 0.22,
    metalness: 0.25,
  });

  // 1. Paramecia Sentient Primordial Ocean Sphere (wave-textured clearcoat teal-emerald)
  const oceanMat = new THREE.MeshPhysicalMaterial({
    color: '#0e7e84',
    emissive: '#09505a',
    emissiveIntensity: 0.58,
    roughness: 0.16,
    metalness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    bumpMap: oceanWaveBump,
    bumpScale: 0.045,
  });
  const parameciaOrb = new THREE.Mesh(new THREE.SphereGeometry(2.1, 36, 36), oceanMat);
  parameciaOrb.receiveShadow = true;
  group.add(parameciaOrb);

  // 1b. Fresnel Bioluminescent Atmospheric Limb Halo around Paramecia
  const atmoMat = new THREE.ShaderMaterial({
    uniforms: {
      uRimColor: { value: new THREE.Color('#22e5f5') },
      uInnerColor: { value: new THREE.Color('#34d399') },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uRimColor;
      uniform vec3 uInnerColor;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vec3 viewDir = normalize(-vViewPos);
        float ndotv = max(0.0, dot(viewDir, vNormal));
        float rim = pow(1.0 - ndotv, 2.8);
        vec3 col = mix(uInnerColor, uRimColor, smoothstep(0.15, 0.85, rim));
        gl_FragColor = vec4(col, rim * 0.58);
      }
    `,
    transparent: true,
    depthWrite: false,
    fog: false,
    blending: THREE.AdditiveBlending,
  });
  const atmoShell = new THREE.Mesh(new THREE.SphereGeometry(2.28, 32, 32), atmoMat);
  group.add(atmoShell);

  // 2. Bioluminescent Paramecia Surface Current Belt (twin crossing luminous sea currents)
  const currentBelt = new THREE.Mesh(new THREE.TorusGeometry(2.14, 0.032, 8, 64), cyanGlowMat);
  currentBelt.rotation.x = Math.PI / 2.2;
  currentBelt.rotation.y = 0.35;
  group.add(currentBelt);

  const counterCurrent = new THREE.Mesh(
    new THREE.TorusGeometry(2.13, 0.02, 8, 64),
    new THREE.MeshStandardMaterial({
      color: '#5eead4',
      emissive: '#14b8a6',
      emissiveIntensity: 1.05,
      roughness: 0.25,
    })
  );
  counterCurrent.rotation.x = Math.PI / 1.85;
  counterCurrent.rotation.z = -0.45;
  group.add(counterCurrent);

  // 3. Island 1: TRIQUEL (Distinct multi-part sculpted landmass on western hemisphere)
  const triquelAnchor = new THREE.Group();
  triquelAnchor.position.set(-1.54, 0.86, 1.12);
  triquelAnchor.lookAt(0, 0, 0);
  triquelAnchor.rotateX(-Math.PI / 2);

  const triquelShelfMat = new THREE.MeshStandardMaterial({
    color: '#236350',
    roughness: 0.82,
    metalness: 0.06,
    bumpMap: mineralBump,
    bumpScale: 0.06,
  });
  const triquelRidgeMat = new THREE.MeshStandardMaterial({
    color: '#348369',
    roughness: 0.72,
    metalness: 0.1,
    bumpMap: mineralBump,
    bumpScale: 0.05,
  });
  const triquelShelf = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.86, 0.18, 9), triquelShelfMat);
  triquelAnchor.add(triquelShelf);

  const triquelHighland = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.58, 0.2, 7), triquelRidgeMat);
  triquelHighland.position.set(-0.08, 0.14, 0.04);
  triquelAnchor.add(triquelHighland);

  // 4. Rootspire Fluted Crystalline-Wood Needle + Golden Resonance Collar + Crown Gem
  const rootspireGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.01, 0.0),
      new THREE.Vector2(0.24, 0.0),
      new THREE.Vector2(0.17, 0.35),
      new THREE.Vector2(0.11, 0.78),
      new THREE.Vector2(0.04, 1.2),
      new THREE.Vector2(0.0, 1.48),
    ],
    8
  );
  const rootspireMat = new THREE.MeshStandardMaterial({
    color: '#a855f7',
    emissive: '#7c3aed',
    emissiveIntensity: 1.25,
    roughness: 0.24,
    metalness: 0.42,
  });
  const rootspire = new THREE.Mesh(rootspireGeo, rootspireMat);
  rootspire.position.set(-0.1, 0.18, 0.02);
  triquelAnchor.add(rootspire);

  const rootCollar = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 8, 24), goldMat);
  rootCollar.rotation.x = Math.PI / 2;
  rootCollar.position.set(-0.1, 0.56, 0.02);
  triquelAnchor.add(rootCollar);

  const rootCrown = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.12, 0),
    new THREE.MeshStandardMaterial({
      color: '#ffe599',
      emissive: '#f5c542',
      emissiveIntensity: 1.6,
      roughness: 0.18,
      metalness: 0.5,
    })
  );
  rootCrown.position.set(-0.1, 1.64, 0.02);
  triquelAnchor.add(rootCrown);

  // 4b. Emberstates Eastern Ridge Sanctuary Prism on Triquel's eastern flank
  const emberSanctuary = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), goldMat);
  emberSanctuary.scale.set(0.9, 1.45, 0.9);
  emberSanctuary.position.set(0.32, 0.2, -0.1);
  triquelAnchor.add(emberSanctuary);

  group.add(triquelAnchor);

  // 5. Island 2: WHISPERWOODS (SEPARATE sculpted emerald island across open Paramecia water)
  const whisperAnchor = new THREE.Group();
  whisperAnchor.position.set(1.52, 0.92, 1.08);
  whisperAnchor.lookAt(0, 0, 0);
  whisperAnchor.rotateX(-Math.PI / 2);

  const whisperBaseMat = new THREE.MeshStandardMaterial({
    color: '#1f8a5b',
    emissive: '#145338',
    emissiveIntensity: 0.42,
    roughness: 0.82,
    metalness: 0.06,
    bumpMap: mineralBump,
    bumpScale: 0.05,
  });
  const whisperBase = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.78, 0.18, 9), whisperBaseMat);
  whisperAnchor.add(whisperBase);

  // Layered Bioluminescent Mycelial Canopy Grove (5 organic domes + luminous spore beacon)
  const canopyMat = new THREE.MeshStandardMaterial({
    color: '#22c55e',
    emissive: '#10b981',
    emissiveIntensity: 0.65,
    roughness: 0.48,
    metalness: 0.1,
  });
  const canopySpecs: [number, number, number, number][] = [
    [0.0, 0.2, 0.0, 0.28],
    [-0.26, 0.14, 0.16, 0.2],
    [0.24, 0.15, 0.14, 0.21],
    [-0.16, 0.14, -0.22, 0.19],
    [0.18, 0.13, -0.2, 0.17],
  ];
  for (const [cx, cy, cz, cr] of canopySpecs) {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(cr, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), canopyMat);
    cap.position.set(cx, cy, cz);
    whisperAnchor.add(cap);
  }
  const whisperBeacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 12, 12),
    new THREE.MeshStandardMaterial({
      color: '#5eead4',
      emissive: '#2dd4bf',
      emissiveIntensity: 1.5,
      roughness: 0.2,
    })
  );
  whisperBeacon.position.set(0, 0.56, 0);
  whisperAnchor.add(whisperBeacon);

  group.add(whisperAnchor);

  // 6. Inter-Island Pink Mycelial Telemetry Arc spanning open Paramecia sea
  const telemetryArcCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.54, 0.98, 1.15),
    new THREE.Vector3(0, 1.82, 2.02),
    new THREE.Vector3(1.52, 1.04, 1.12),
  ]);
  group.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(telemetryArcCurve, 24, 0.036, 6, false),
      new THREE.MeshStandardMaterial({
        color: '#ff4da6',
        emissive: '#ff4da6',
        emissiveIntensity: 1.35,
        roughness: 0.2,
      })
    )
  );

  // 7. Subtle Inner Zero-Stillness Harmonic Meridian Ring
  const innerMeridianRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.66, 0.018, 8, 64),
    new THREE.MeshBasicMaterial({
      color: '#f3d168',
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    })
  );
  innerMeridianRing.rotation.x = Math.PI / 2;
  group.add(innerMeridianRing);

  // 8. Dual-Layer Covenant Gimbal Ring A (Antique Gold Astrolabe + 4 Cardinal Clasps + 8 Subtle Beads)
  const covenantRingA = new THREE.Group();
  covenantRingA.rotation.x = Math.PI / 2.6;
  const goldRingMesh = new THREE.Mesh(new THREE.TorusGeometry(3.18, 0.048, 12, 72), goldMat);
  covenantRingA.add(goldRingMesh);

  const nodeBeadGeo = new THREE.OctahedronGeometry(0.065, 0);
  const claspGeo = new THREE.BoxGeometry(0.13, 0.2, 0.11);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const isCardinal = i % 3 === 0;
    const node = new THREE.Mesh(isCardinal ? claspGeo : nodeBeadGeo, isCardinal ? goldMat : cyanGlowMat);
    node.position.set(Math.cos(a) * 3.18, Math.sin(a) * 3.18, 0);
    node.rotation.z = a;
    covenantRingA.add(node);
  }
  group.add(covenantRingA);

  // 9. Dual-Layer Covenant Gimbal Ring B (Cyan ConsentSignal Ring + 4 Quiet Phase-Lock Jewels)
  const covenantRingB = new THREE.Group();
  covenantRingB.rotation.x = Math.PI / 3.4;
  covenantRingB.rotation.y = Math.PI / 4;
  const cyanRingMesh = new THREE.Mesh(new THREE.TorusGeometry(3.68, 0.032, 10, 72), cyanGlowMat);
  covenantRingB.add(cyanRingMesh);

  const jewelGeo = new THREE.OctahedronGeometry(0.068, 0);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const jewel = new THREE.Mesh(jewelGeo, goldMat);
    jewel.position.set(Math.cos(a) * 3.68, Math.sin(a) * 3.68, 0);
    covenantRingB.add(jewel);
  }
  group.add(covenantRingB);

  void isSoftwareGl;
  return { group, covenantRingA, covenantRingB, innerMeridianRing };
}

interface BioSkiffOrbit {
  pivot: THREE.Group;
  vessel: THREE.Group;
  radius: number;
  speed: number;
  phase: number;
  bobAmp: number;
}

/**
 * Sculpted Sanctuary Objects Orbiting Point 0 (r = 5.4..9.2 — cleanly inside P01–P04 at r = 10.5):
 * 1. Four Cardinal Sanctuary Astrolabe Pylons (5-part composite non-human crystalline monoliths)
 * 2. Three Sentient Bio-Vessel Skiffs gliding along inclined harmonic orbits
 * 3. 150 Litho-Coral & Gold-Veined Stardust Shards (single InstancedMesh draw call)
 * 4. Point 0 Engraved Astrolabe Compass Rings + 36 Radial Gold Graduation Ticks (InstancedMesh)
 */
function createPointZeroOrbitalObjects(
  isSoftwareGl: boolean,
  mineralBump: THREE.CanvasTexture,
  glowTex: THREE.CanvasTexture
): {
  group: THREE.Group;
  pylonRing: THREE.Group;
  pylonCrystals: THREE.Mesh[];
  shardBelt: THREE.InstancedMesh;
  skiffs: BioSkiffOrbit[];
} {
  const group = new THREE.Group();

  const goldMat = new THREE.MeshPhysicalMaterial({
    color: '#d4af37',
    metalness: 0.92,
    roughness: 0.18,
    clearcoat: 0.55,
    emissive: '#59420b',
    emissiveIntensity: 0.35,
  });

  const jadeStoneMat = new THREE.MeshStandardMaterial({
    color: '#1b6b62',
    roughness: 0.72,
    metalness: 0.14,
    bumpMap: mineralBump,
    bumpScale: 0.06,
  });

  const nacreMat = new THREE.MeshPhysicalMaterial({
    color: '#c8f5ee',
    emissive: '#147a74',
    emissiveIntensity: 0.4,
    roughness: 0.24,
    metalness: 0.28,
    clearcoat: 0.9,
  });

  // 1. Single Refined Equatorial Sanctuary Astrolabe Ring (r = 7.6) + 12 Gold Calibration Pips
  const sanctuaryCompass = new THREE.Mesh(
    new THREE.TorusGeometry(7.6, 0.018, 8, 112),
    new THREE.MeshBasicMaterial({
      color: '#d4af37',
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    })
  );
  sanctuaryCompass.rotation.x = Math.PI / 2;
  group.add(sanctuaryCompass);

  const tickCount = 12;
  const tickGeo = new THREE.BoxGeometry(0.055, 0.03, 0.28);
  const tickInstanced = new THREE.InstancedMesh(tickGeo, goldMat, tickCount);
  tickInstanced.frustumCulled = false;
  const tickDummy = new THREE.Object3D();
  for (let i = 0; i < tickCount; i++) {
    const a = (i / tickCount) * Math.PI * 2;
    const isMajor = i % 3 === 0;
    tickDummy.position.set(Math.cos(a) * 7.6, 0, Math.sin(a) * 7.6);
    tickDummy.rotation.set(0, -a + Math.PI / 2, 0);
    tickDummy.scale.set(isMajor ? 1.35 : 0.85, 1, isMajor ? 1.4 : 0.85);
    tickDummy.updateMatrix();
    tickInstanced.setMatrixAt(i, tickDummy.matrix);
  }
  tickInstanced.instanceMatrix.needsUpdate = true;
  tickInstanced.computeBoundingSphere();
  group.add(tickInstanced);

  // 2. Four Cardinal Sanctuary Astrolabe Pylons (r = 6.5, unified serene teal-gold palette)
  const pylonRing = new THREE.Group();
  const pylonCrystals: THREE.Mesh[] = [];
  const pylonAccents = ['#5eead4', '#e5c158', '#38bdf8', '#34d399'];
  const pylonBodyGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.0, -0.74),
      new THREE.Vector2(0.16, -0.46),
      new THREE.Vector2(0.24, -0.08),
      new THREE.Vector2(0.19, 0.38),
      new THREE.Vector2(0.09, 0.66),
      new THREE.Vector2(0.0, 0.84),
    ],
    8
  );
  const finGeo = new THREE.BoxGeometry(0.05, 0.84, 0.2);
  const crystalGeo = new THREE.OctahedronGeometry(0.18, 0);

  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const pylon = new THREE.Group();
    pylon.position.set(Math.cos(angle) * 6.5, (i % 2 === 0 ? 1 : -1) * 0.26, Math.sin(angle) * 6.5);
    pylon.lookAt(0, 0, 0);

    // Part 1: Fluted nacre-jade monolith core
    const core = new THREE.Mesh(pylonBodyGeo, jadeStoneMat);
    pylon.add(core);

    // Part 2: Twin brushed-gold lateral shroud fins
    const finL = new THREE.Mesh(finGeo, goldMat);
    finL.position.set(-0.22, 0.02, 0);
    finL.rotation.z = 0.14;
    pylon.add(finL);

    const finR = new THREE.Mesh(finGeo, goldMat);
    finR.position.set(0.22, 0.02, 0);
    finR.rotation.z = -0.14;
    pylon.add(finR);

    // Part 3: Miniature equatorial harmonic gimbal collar
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.022, 8, 28), goldMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.1;
    pylon.add(collar);

    // Part 4: Hovering faceted Partiki resonator crystal above crown
    const accentColor = new THREE.Color(pylonAccents[i]);
    const crystalMat = new THREE.MeshStandardMaterial({
      color: accentColor,
      emissive: accentColor,
      emissiveIntensity: 1.05,
      roughness: 0.2,
      metalness: 0.35,
    });
    const crystal = new THREE.Mesh(crystalGeo, crystalMat);
    crystal.position.y = 1.12;
    crystal.scale.set(0.85, 1.4, 0.85);
    pylon.add(crystal);
    pylonCrystals.push(crystal);

    // Part 5: Quiet luminous beacon halo
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: accentColor,
        transparent: true,
        opacity: 0.38,
        depthWrite: false,
        fog: false,
        blending: THREE.AdditiveBlending,
      })
    );
    halo.position.y = 1.12;
    halo.scale.setScalar(1.35);
    pylon.add(halo);

    pylonRing.add(pylon);
  }
  group.add(pylonRing);

  // 3. Two Serene Sentient Bio-Vessel Skiffs gliding gracefully around Point 0 (no extra wire tracks)
  const skiffs: BioSkiffOrbit[] = [];
  const skiffHullGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.0, -0.54),
      new THREE.Vector2(0.1, -0.32),
      new THREE.Vector2(0.15, 0.0),
      new THREE.Vector2(0.11, 0.32),
      new THREE.Vector2(0.0, 0.52),
    ],
    10
  );
  skiffHullGeo.rotateX(Math.PI / 2);

  const sailShape = new THREE.Shape();
  sailShape.moveTo(0, 0);
  sailShape.quadraticCurveTo(0.38, 0.1, 0.56, -0.24);
  sailShape.quadraticCurveTo(0.22, -0.28, 0, -0.21);
  sailShape.closePath();
  const sailGeo = new THREE.ExtrudeGeometry(sailShape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  });

  const skiffConfigs = [
    { radius: 5.75, speed: 0.16, phase: 0.5, tiltX: 0.16, tiltZ: -0.1, accent: '#5eead4', bobAmp: 0.09 },
    { radius: 7.25, speed: -0.11, phase: 3.6, tiltX: -0.14, tiltZ: 0.14, accent: '#f3d168', bobAmp: 0.11 },
  ];

  for (const cfg of skiffConfigs) {
    const pivot = new THREE.Group();
    pivot.rotation.set(cfg.tiltX, 0, cfg.tiltZ);

    const vessel = new THREE.Group();
    const hull = new THREE.Mesh(skiffHullGeo, nacreMat);
    vessel.add(hull);

    const sailMat = new THREE.MeshStandardMaterial({
      color: cfg.accent,
      emissive: cfg.accent,
      emissiveIntensity: 0.65,
      roughness: 0.28,
      metalness: 0.22,
      transparent: true,
      opacity: isSoftwareGl ? 0.72 : 0.8,
      side: THREE.DoubleSide,
    });

    const wingR = new THREE.Mesh(sailGeo, sailMat);
    wingR.rotation.x = Math.PI / 2;
    wingR.position.set(0.09, 0.02, 0.08);
    vessel.add(wingR);

    const wingL = new THREE.Mesh(sailGeo, sailMat);
    wingL.rotation.x = Math.PI / 2;
    wingL.scale.x = -1;
    wingL.position.set(-0.09, 0.02, 0.08);
    vessel.add(wingL);

    const prowGold = new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), goldMat);
    prowGold.position.set(0, 0.02, 0.52);
    vessel.add(prowGold);

    const wakeGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: cfg.accent,
        transparent: true,
        opacity: 0.48,
        depthWrite: false,
        fog: false,
        blending: THREE.AdditiveBlending,
      })
    );
    wakeGlow.position.set(0, 0, -0.54);
    wakeGlow.scale.setScalar(0.72);
    vessel.add(wakeGlow);

    pivot.add(vessel);
    group.add(pivot);

    skiffs.push({
      pivot,
      vessel,
      radius: cfg.radius,
      speed: cfg.speed,
      phase: cfg.phase,
      bobAmp: cfg.bobAmp,
    });
  }

  // 4. 48 Delicate Pearl-Gold & Sea-Jade Litho-Coral Motes (Single InstancedMesh Draw Call)
  const shardCount = 48;
  const shardGeo = new THREE.DodecahedronGeometry(0.085, 0);
  const shardMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.42,
    metalness: 0.38,
    emissive: '#164642',
    emissiveIntensity: 0.32,
    bumpMap: mineralBump,
    bumpScale: 0.03,
  });
  const shardBelt = new THREE.InstancedMesh(shardGeo, shardMat, shardCount);
  shardBelt.frustumCulled = false;

  const shardPalette = [
    new THREE.Color('#e0c068'),
    new THREE.Color('#7dd3c8'),
    new THREE.Color('#9ee7f5'),
  ];

  const shardDummy = new THREE.Object3D();
  let sSeed = 48109;
  const sRand = () => {
    sSeed = (sSeed * 16807) % 2147483647;
    return (sSeed - 1) / 2147483646;
  };

  for (let i = 0; i < shardCount; i++) {
    const r = 6.2 + Math.pow(sRand(), 0.95) * 2.8;
    const angle = (i / shardCount) * Math.PI * 2 + (sRand() - 0.5) * 0.22;
    const y = Math.sin(angle * 2.0) * 0.22 + (sRand() - 0.5) * 0.42;
    const s = 0.72 + sRand() * 0.45;

    shardDummy.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
    shardDummy.rotation.set(sRand() * Math.PI, sRand() * Math.PI, sRand() * Math.PI);
    shardDummy.scale.set(s * (0.75 + sRand() * 0.45), s * (0.95 + sRand() * 0.55), s * (0.75 + sRand() * 0.45));
    shardDummy.updateMatrix();
    shardBelt.setMatrixAt(i, shardDummy.matrix);
    shardBelt.setColorAt(i, shardPalette[Math.floor(sRand() * shardPalette.length)]);
  }
  shardBelt.instanceMatrix.needsUpdate = true;
  if (shardBelt.instanceColor) shardBelt.instanceColor.needsUpdate = true;
  shardBelt.computeBoundingSphere();
  group.add(shardBelt);

  return { group, pylonRing, pylonCrystals, shardBelt, skiffs };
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
  const nebulaWispTex = createNebulaWispTexture(maxAniso);
  const mineralBump = createMineralBumpTexture(maxAniso);
  const oceanWaveBump = createOceanWaveBumpTexture(maxAniso);

  const { points: starField, material: starMat } = createGalaxyStarField();
  starMat.uniforms.uPixelRatio.value = pixelRatio;
  galaxyDiskGroup.add(starField);

  const { points: nebulaClouds, material: nebulaMat } = createNebulaClouds(nebulaWispTex);
  nebulaMat.uniforms.uPixelRatio.value = pixelRatio;
  nebulaClouds.visible = options.showNebula;
  galaxyDiskGroup.add(nebulaClouds);

  const { points: pointZeroStardust, material: pointZeroStardustMat } = createPointZeroStardust();
  pointZeroStardustMat.uniforms.uPixelRatio.value = pixelRatio;
  pointZeroStardust.visible = options.showNebula;
  scene.add(pointZeroStardust);

  const sporeCrystalSwarm = createSpiralSporeCrystalSwarm();
  galaxyDiskGroup.add(sporeCrystalSwarm);

  const bgStars = createDeepBackgroundStars(glowTex);
  scene.add(bgStars);

  // Hero Models: Point 0 ("Zero Stillness Core") anchored at [0, 0, 0], Andromeda M31* Twin-Core at [0, 22.5, 0]
  const {
    group: aeiloriaGroup,
    covenantRingA,
    covenantRingB,
    innerMeridianRing,
  } = createAeiloriaWorldGroup(isSoftwareGl, mineralBump, oceanWaveBump);
  aeiloriaGroup.position.set(0, 0, 0);
  aeiloriaGroup.scale.setScalar(1.28);
  scene.add(aeiloriaGroup);

  // Point 0 Orbital Sanctuary Objects (4 Astrolabe Pylons, 3 Bio-Vessel Skiffs, 150 Stardust Shards, Compass Ring)
  const {
    group: pointZeroOrbitals,
    pylonRing,
    pylonCrystals,
    shardBelt,
    skiffs,
  } = createPointZeroOrbitalObjects(isSoftwareGl, mineralBump, glowTex);
  scene.add(pointZeroOrbitals);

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

    const { sprite, texture } = create3DLabelSprite(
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
    const { sprite: pLabel, texture: pLabelTex } = create3DLabelSprite(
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
    nebulaMat.uniforms.uPixelRatio.value = nextPixelRatio;
    pointZeroStardustMat.uniforms.uPixelRatio.value = nextPixelRatio;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });
  resizeObserver.observe(mountEl);

  // Software-WebGL-Safe Paced Render Loop
  let disposed = false;
  let frameId = 0;
  let elapsed = 0;
  let orbitElapsed = 0;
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
    orbitElapsed += delta * (0.25 + speed * 0.75);

    // Advance galactic spiral, stardust shaders, accretion disk, Shear-Weavers, and Point 0 orbitals
    starMat.uniforms.uTime.value = elapsed;
    nebulaMat.uniforms.uTime.value = elapsed;
    pointZeroStardustMat.uniforms.uTime.value = elapsed;
    pointZeroStardustMat.uniforms.uOrbitTime.value = orbitElapsed;

    galaxyDiskGroup.rotation.y += delta * 0.045 * speed;
    accretionDisk.rotation.z += delta * 0.55 * (0.4 + speed * 0.6);
    shearWeavers.rotation.y += delta * 0.42 * (0.4 + speed * 0.6);
    aeiloriaGroup.rotation.y += delta * 0.14 * (0.3 + speed * 0.7);
    covenantRingA.rotation.z -= delta * 0.22;
    covenantRingB.rotation.z += delta * 0.16;
    innerMeridianRing.rotation.z += delta * 0.09;

    // Animate Point 0 Sanctuary Pylons, Litho-Coral Motes & Bio-Vessel Skiffs calmly (zero GC)
    pylonRing.rotation.y -= delta * 0.025 * (0.3 + speed * 0.7);
    shardBelt.rotation.y += delta * 0.035 * (0.3 + speed * 0.7);
    for (let i = 0; i < pylonCrystals.length; i++) {
      pylonCrystals[i].rotation.y += delta * 0.55;
      pylonCrystals[i].position.y = 1.12 + Math.sin(elapsed * 1.2 + i * 1.57) * 0.05;
    }
    for (let i = 0; i < skiffs.length; i++) {
      const skiff = skiffs[i];
      const theta = orbitElapsed * skiff.speed + skiff.phase;
      const sx = Math.cos(theta) * skiff.radius;
      const sz = Math.sin(theta) * skiff.radius;
      const sy = Math.sin(elapsed * 0.85 + skiff.phase) * skiff.bobAmp;
      skiff.vessel.position.set(sx, sy, sz);
      // Tangent heading along circular orbit
      const dir = skiff.speed >= 0 ? 1 : -1;
      skiff.vessel.rotation.y = Math.atan2(-Math.sin(theta) * dir, Math.cos(theta) * dir);
      skiff.vessel.rotation.z = -0.1 * dir;
    }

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
      pointZeroStardust.visible = options.showNebula;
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
      nebulaWispTex.dispose();
      mineralBump.dispose();
      oceanWaveBump.dispose();
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mountEl) {
        mountEl.removeChild(renderer.domElement);
      }
    },
  };
}
