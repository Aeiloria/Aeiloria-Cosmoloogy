import * as THREE from 'three';

/**
 * Shared GLSL ES 1.00 Classic 3D Perlin Gradient Noise + Divergence-Free Curl Turbulence Field.
 *
 * Designed specifically for Point Zero's stardust and photonic mist systems:
 * - Uses Ken Perlin's quintic fade curve (6t^5 - 15t^4 + 10t^3) for C2-continuous motion
 * - Evaluates a softly damped 2-octave potential (secondary octave weighted at 0.22) to reduce
 *   high-frequency chatter and harsh noise intensity
 * - Computes an incompressible finite-difference curl (∇ × Ψ) so neighboring stardust motes
 *   stream together in laminar ribbons and graceful eddies rather than scattering chaotically
 */
export const GLSL_PERLIN_TURBULENCE = /* glsl */ `
vec4 _pMod289(vec4 x) {
  return x - floor(x * (1.0 / 289.0)) * 289.0;
}

vec4 _pPermute(vec4 x) {
  return _pMod289(((x * 34.0) + 1.0) * x);
}

vec4 _pTaylorInvSqrt(vec4 r) {
  return 1.79284291400159 - 0.85373472095314 * r;
}

vec3 _pFade(vec3 t) {
  return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
}

// Classic 3D Perlin gradient noise in [-1, 1]
float cnoise(vec3 P) {
  vec3 Pi0 = floor(P);
  vec3 Pi1 = Pi0 + vec3(1.0);
  Pi0 = mod(Pi0, 289.0);
  Pi1 = mod(Pi1, 289.0);
  vec3 Pf0 = fract(P);
  vec3 Pf1 = Pf0 - vec3(1.0);
  vec4 ix = vec4(Pi0.x, Pi1.x, Pi0.x, Pi1.x);
  vec4 iy = vec4(Pi0.yy, Pi1.yy);
  vec4 iz0 = Pi0.zzzz;
  vec4 iz1 = Pi1.zzzz;

  vec4 ixy = _pPermute(_pPermute(ix) + iy);
  vec4 ixy0 = _pPermute(ixy + iz0);
  vec4 ixy1 = _pPermute(ixy + iz1);

  vec4 gx0 = ixy0 * (1.0 / 7.0);
  vec4 gy0 = fract(floor(gx0) * (1.0 / 7.0)) - 0.5;
  gx0 = fract(gx0);
  vec4 gz0 = vec4(0.5) - abs(gx0) - abs(gy0);
  vec4 sz0 = step(gz0, vec4(0.0));
  gx0 -= sz0 * (step(0.0, gx0) - 0.5);
  gy0 -= sz0 * (step(0.0, gy0) - 0.5);

  vec4 gx1 = ixy1 * (1.0 / 7.0);
  vec4 gy1 = fract(floor(gx1) * (1.0 / 7.0)) - 0.5;
  gx1 = fract(gx1);
  vec4 gz1 = vec4(0.5) - abs(gx1) - abs(gy1);
  vec4 sz1 = step(gz1, vec4(0.0));
  gx1 -= sz1 * (step(0.0, gx1) - 0.5);
  gy1 -= sz1 * (step(0.0, gy1) - 0.5);

  vec3 g000 = vec3(gx0.x, gy0.x, gz0.x);
  vec3 g100 = vec3(gx0.y, gy0.y, gz0.y);
  vec3 g010 = vec3(gx0.z, gy0.z, gz0.z);
  vec3 g110 = vec3(gx0.w, gy0.w, gz0.w);
  vec3 g001 = vec3(gx1.x, gy1.x, gz1.x);
  vec3 g101 = vec3(gx1.y, gy1.y, gz1.y);
  vec3 g011 = vec3(gx1.z, gy1.z, gz1.z);
  vec3 g111 = vec3(gx1.w, gy1.w, gz1.w);

  vec4 norm0 = _pTaylorInvSqrt(vec4(dot(g000, g000), dot(g010, g010), dot(g100, g100), dot(g110, g110)));
  g000 *= norm0.x;
  g010 *= norm0.y;
  g100 *= norm0.z;
  g110 *= norm0.w;
  vec4 norm1 = _pTaylorInvSqrt(vec4(dot(g001, g001), dot(g011, g011), dot(g101, g101), dot(g111, g111)));
  g001 *= norm1.x;
  g011 *= norm1.y;
  g101 *= norm1.z;
  g111 *= norm1.w;

  float n000 = dot(g000, Pf0);
  float n100 = dot(g100, vec3(Pf1.x, Pf0.yz));
  float n010 = dot(g010, vec3(Pf0.x, Pf1.y, Pf0.z));
  float n110 = dot(g110, vec3(Pf1.xy, Pf0.z));
  float n001 = dot(g001, vec3(Pf0.xy, Pf1.z));
  float n101 = dot(g101, vec3(Pf1.x, Pf0.y, Pf1.z));
  float n011 = dot(g011, vec3(Pf0.x, Pf1.yz));
  float n111 = dot(g111, Pf1);

  vec3 fade_xyz = _pFade(Pf0);
  vec4 n_z = mix(vec4(n000, n100, n010, n110), vec4(n001, n101, n011, n111), fade_xyz.z);
  vec2 n_yz = mix(n_z.xy, n_z.zw, fade_xyz.y);
  float n_xyz = mix(n_yz.x, n_yz.y, fade_xyz.x);
  return 2.2 * n_xyz;
}

// Low-noise 2-octave laminar Perlin scalar potential (heavily damped 2nd octave for silk-like flow)
float perlinPotential(vec3 p) {
  float n1 = cnoise(p);
  float n2 = cnoise(p * 1.85 + vec3(13.4, -7.1, 5.8));
  return (n1 + 0.22 * n2) * 0.819672;
}

// Smooth 3-channel Perlin vector potential
vec3 perlinVecPotential(vec3 p) {
  return vec3(
    perlinPotential(p),
    perlinPotential(p + vec3(31.416, -17.32, 11.73)),
    perlinPotential(p + vec3(-19.84, 27.18, -23.51))
  );
}

// Divergence-free Perlin curl turbulence vector field for coherent fluid-like stardust currents
vec3 perlinCurlField(vec3 worldPos, float t, float noiseScale, float flowSpeed) {
  vec3 p = worldPos * noiseScale + vec3(t * flowSpeed * 0.55, -t * flowSpeed * 0.25, t * flowSpeed * 0.42);
  const float e = 0.09;
  const float inv2e = 0.5 / e;

  vec3 dx1 = perlinVecPotential(p + vec3(e, 0.0, 0.0));
  vec3 dx0 = perlinVecPotential(p - vec3(e, 0.0, 0.0));
  vec3 dy1 = perlinVecPotential(p + vec3(0.0, e, 0.0));
  vec3 dy0 = perlinVecPotential(p - vec3(0.0, e, 0.0));
  vec3 dz1 = perlinVecPotential(p + vec3(0.0, 0.0, e));
  vec3 dz0 = perlinVecPotential(p - vec3(0.0, 0.0, e));

  float cx = (dy1.z - dy0.z) - (dz1.y - dz0.y);
  float cy = (dz1.x - dz0.x) - (dx1.z - dx0.z);
  float cz = (dx1.y - dx0.y) - (dy1.x - dy0.x);

  // Soft hyperbolic-like compression keeps curl displacement graceful and bounded
  vec3 curl = vec3(cx, cy, cz) * inv2e;
  return curl / (1.0 + 0.35 * length(curl));
}
`;

export interface PerlinAtmosphericStardustOptions {
  count: number;
  seed: number;
  minRadius: number;
  maxRadius: number;
  minY: number;
  maxY: number;
  palette: string[];
  noiseScale: number;
  turbulenceAmp: number;
  flowSpeed: number;
  swirlSpeed: number;
  verticalDrift: number;
  baseOpacity: number;
  pointScale: number;
  maxPointSize: number;
  blending: THREE.Blending;
  lightBackdrop?: boolean;
}

/**
 * Reusable Point Zero Perlin-Turbulence Atmospheric Stardust System.
 * Used across Point Zero's surface (Paramecia), vertical spine (Kathara), and Twin-Core scenes
 * for consistent, low-noise laminar photonic currents.
 */
export function createPerlinAtmosphericStardust(
  opts: PerlinAtmosphericStardustOptions
): {
  points: THREE.Points;
  material: THREE.ShaderMaterial;
} {
  const { count } = opts;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const speeds = new Float32Array(count);
  const phases = new Float32Array(count);

  const paletteColors = opts.palette.map((hex) => new THREE.Color(hex));
  const cTemp = new THREE.Color();

  let seed = opts.seed;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    const tR = Math.pow(rand(), 0.72);
    const r = opts.minRadius + tR * (opts.maxRadius - opts.minRadius);
    const theta = rand() * Math.PI * 2;
    const y = opts.minY + rand() * (opts.maxY - opts.minY);

    positions[i3] = Math.cos(theta) * r;
    positions[i3 + 1] = y;
    positions[i3 + 2] = Math.sin(theta) * r;

    const cA = paletteColors[Math.floor(rand() * paletteColors.length)];
    const cB = paletteColors[Math.floor(rand() * paletteColors.length)];
    cTemp.copy(cA).lerp(cB, rand() * 0.38);
    colors[i3] = cTemp.r;
    colors[i3 + 1] = cTemp.g;
    colors[i3 + 2] = cTemp.b;

    sizes[i] = 0.72 + Math.pow(rand(), 2.2) * 1.18;
    speeds[i] = opts.swirlSpeed * (0.65 + (1.0 - tR) * 0.7);
    phases[i] = rand() * Math.PI * 2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: 1 },
      uNoiseScale: { value: opts.noiseScale },
      uTurbulenceAmp: { value: opts.turbulenceAmp },
      uFlowSpeed: { value: opts.flowSpeed },
      uVerticalDrift: { value: opts.verticalDrift },
      uMinY: { value: opts.minY },
      uSpanY: { value: Math.max(0.5, opts.maxY - opts.minY) },
      uBaseOpacity: { value: opts.baseOpacity },
      uPointScale: { value: opts.pointScale },
      uMaxPointSize: { value: opts.maxPointSize },
      uCoreHighlight: { value: opts.lightBackdrop ? 0.14 : 0.34 },
    },
    vertexShader: `
      attribute float aSize;
      attribute float aSpeed;
      attribute float aPhase;
      varying vec3 vColor;
      varying float vFlowShimmer;
      varying float vEdgeFade;
      uniform float uTime;
      uniform float uPixelRatio;
      uniform float uNoiseScale;
      uniform float uTurbulenceAmp;
      uniform float uFlowSpeed;
      uniform float uVerticalDrift;
      uniform float uMinY;
      uniform float uSpanY;
      uniform float uPointScale;
      uniform float uMaxPointSize;

      ${GLSL_PERLIN_TURBULENCE}

      void main() {
        vColor = color;

        // Smooth laminar swirl around the vertical Point Zero axis
        float swirl = uTime * aSpeed;
        float cs = cos(swirl);
        float sn = sin(swirl);
        vec3 basePos = vec3(
          position.x * cs + position.z * sn,
          position.y,
          -position.x * sn + position.z * cs
        );

        // Optional graceful vertical circulation with soft wrap fade at top/bottom
        float normY = fract((basePos.y - uMinY + uTime * uVerticalDrift) / uSpanY);
        basePos.y = uMinY + normY * uSpanY;
        vEdgeFade = smoothstep(0.0, 0.16, normY) * smoothstep(1.0, 0.84, normY);

        // Divergence-free 3D Perlin curl turbulence displacement (low noise, high coherence)
        vec3 curl = perlinCurlField(basePos, uTime, uNoiseScale, uFlowSpeed);
        vec3 displaced = basePos + curl * uTurbulenceAmp;

        // Coherent Perlin flow wave modulates brightness gently instead of frantic random flicker
        float wave = 0.5 + 0.5 * perlinPotential(basePos * (uNoiseScale * 0.85) + vec3(0.0, -uTime * uFlowSpeed * 0.7, uTime * uFlowSpeed * 0.5));
        vFlowShimmer = (0.78 + 0.22 * wave) * (0.94 + 0.06 * sin(uTime * 0.55 + aPhase));

        vec4 mvPosition = modelViewMatrix * vec4(displaced, 1.0);
        gl_PointSize = aSize * uPixelRatio * (uPointScale / max(6.0, -mvPosition.z));
        gl_PointSize = clamp(gl_PointSize, 1.2, uMaxPointSize);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vFlowShimmer;
      varying float vEdgeFade;
      uniform float uBaseOpacity;
      uniform float uCoreHighlight;

      void main() {
        vec2 uv = gl_PointCoord - vec2(0.5);
        float dist = length(uv);
        if (dist > 0.5) discard;

        // Velvety dual-layer Gaussian halo preserves ethereal mist at lower particle density
        float radial = smoothstep(0.5, 0.03, dist);
        float halo = pow(radial, 2.55) * 0.82 + pow(radial, 1.45) * 0.18;
        vec3 col = mix(vColor, vec3(1.0, 0.985, 0.94), pow(radial, 4.2) * uCoreHighlight);
        float alpha = halo * vFlowShimmer * vEdgeFade * uBaseOpacity;
        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    fog: false,
    blending: opts.blending,
    vertexColors: true,
  });

  const points = new THREE.Points(geo, material);
  points.frustumCulled = false;
  return { points, material };
}
