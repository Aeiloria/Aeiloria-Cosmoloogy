import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { AEILORIA_PLANETS, AeiloriaPlanet } from '../data/atlasData';
import {
  create3DLabelSprite,
  createContactShadowTexture,
  createMineralBumpTexture,
  createSoftGlowTexture,
  detectSoftwareWebGL,
} from './proceduralTextures';
import { createPerlinAtmosphericStardust } from './perlinStardustShader';

export interface Kathara3DOptions {
  showPlanets: boolean;
  showTelemetry: boolean;
  showPartiki: boolean;
  showLabels: boolean;
  autoOrbit: boolean;
}

export interface Kathara3DCallbacks {
  onSelectPlanet: (planetId: string) => void;
  onHoverPlanet: (label: string | null) => void;
  onContextLost: () => void;
  onContextRestored: () => void;
}

export interface Kathara3DController {
  updateOptions: (opts: Kathara3DOptions) => void;
  focusPlanet: (planetId: string | null) => void;
  resetCamera: () => void;
  capturePng: () => string | null;
  dispose: () => void;
}

const DEFAULT_CAMERA_POS = new THREE.Vector3(0.0, 15.5, 34.5);
const DEFAULT_CAMERA_TARGET = new THREE.Vector3(0.0, 12.2, 0.0);

function createDodecagonShape(radius: number): THREE.Shape {
  const shape = new THREE.Shape();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const x = Math.cos(a) * radius;
    const y = Math.sin(a) * radius;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

export function initKathara3DScene(
  container: HTMLElement,
  initialOptions: Kathara3DOptions,
  callbacks: Kathara3DCallbacks
): Kathara3DController {
  const isSoftware = detectSoftwareWebGL();
  let opts: Kathara3DOptions = { ...initialOptions };

  // 1. Renderer — luminous emerald-mist architectural studio (#eef6f5)
  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftware,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftware ? 1 : 2));
  renderer.setSize(container.clientWidth || 960, container.clientHeight || 600);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.shadowMap.enabled = !isSoftware;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  container.appendChild(renderer.domElement);

  const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());

  // 2. Scene, Fog & Studio PMREM Environment
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xeef6f5);
  scene.fog = new THREE.FogExp2(0xeef6f5, 0.0085);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envRT = pmrem.fromScene(roomEnv, 0.04);
  roomEnv.dispose();
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.72;
  pmrem.dispose();

  // 3. Camera & Damped OrbitControls
  const camera = new THREE.PerspectiveCamera(
    42,
    (container.clientWidth || 960) / Math.max(1, container.clientHeight || 600),
    0.2,
    200
  );
  camera.position.copy(DEFAULT_CAMERA_POS);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = !isSoftware;
  controls.dampingFactor = 0.06;
  controls.minDistance = 8.5;
  controls.maxDistance = 60;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.target.copy(DEFAULT_CAMERA_TARGET);
  controls.update();

  // 4. Studio Lighting Rig
  const hemiLight = new THREE.HemisphereLight(0xf6fbfa, 0x99bfb4, 0.92);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff5e0, 1.95);
  keyLight.position.set(16, 32, 18);
  if (!isSoftware) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 4;
    keyLight.shadow.camera.far = 76;
    keyLight.shadow.camera.left = -22;
    keyLight.shadow.camera.right = 22;
    keyLight.shadow.camera.top = 28;
    keyLight.shadow.camera.bottom = -16;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
  }
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0x9ce3ee, 0.65);
  fillLight.position.set(-18, 14, -14);
  scene.add(fillLight);

  // 5. Procedural Textures
  const glowTex = createSoftGlowTexture(maxAniso);
  const shadowTex = createContactShadowTexture(maxAniso);
  const mineralBump = createMineralBumpTexture(maxAniso);

  // Shared PBR Materials (deliberate roughness/metalness contrast >= 0.25)
  const emeraldMarbleMat = new THREE.MeshStandardMaterial({
    color: 0xdceae6,
    roughness: 0.72,
    metalness: 0.06,
    bumpMap: mineralBump,
    bumpScale: 0.06,
  });
  const deepEmeraldMat = new THREE.MeshStandardMaterial({
    color: 0x165245,
    roughness: 0.62,
    metalness: 0.14,
    bumpMap: mineralBump,
    bumpScale: 0.08,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd4af37,
    roughness: 0.22,
    metalness: 0.86,
    emissive: 0x3b2a04,
    emissiveIntensity: 0.22,
  });
  const crystalAxisMat = new THREE.MeshPhysicalMaterial({
    color: 0xbff2ea,
    roughness: 0.14,
    metalness: 0.08,
    transmission: isSoftware ? 0 : 0.45,
    thickness: 1.2,
    ior: 1.42,
    transparent: true,
    opacity: isSoftware ? 0.62 : 0.86,
  });

  // =========================================================================
  // GROUNDED TELLURIC PLINTH (Y = 0) + CONTACT SHADOW
  // =========================================================================
  const floorPlane = new THREE.Mesh(
    new THREE.CircleGeometry(46, 64),
    new THREE.MeshStandardMaterial({
      color: 0xe6f1ef,
      roughness: 0.88,
      metalness: 0.02,
    })
  );
  floorPlane.rotation.x = -Math.PI / 2;
  floorPlane.position.y = -0.02;
  floorPlane.receiveShadow = true;
  scene.add(floorPlane);

  const plinthShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 24),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    })
  );
  plinthShadow.rotation.x = -Math.PI / 2;
  plinthShadow.position.y = 0.01;
  scene.add(plinthShadow);

  const basePlinthGeo = new THREE.ExtrudeGeometry(createDodecagonShape(9.5), {
    depth: 0.65,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.16,
    bevelSegments: 3,
  });
  basePlinthGeo.rotateX(-Math.PI / 2);
  const basePlinth = new THREE.Mesh(basePlinthGeo, emeraldMarbleMat);
  basePlinth.position.y = 0.0;
  basePlinth.castShadow = true;
  basePlinth.receiveShadow = true;
  scene.add(basePlinth);

  const innerPlinthGeo = new THREE.ExtrudeGeometry(createDodecagonShape(6.2), {
    depth: 0.45,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.1,
    bevelSegments: 2,
  });
  innerPlinthGeo.rotateX(-Math.PI / 2);
  const innerPlinth = new THREE.Mesh(innerPlinthGeo, deepEmeraldMat);
  innerPlinth.position.y = 0.65;
  innerPlinth.castShadow = true;
  innerPlinth.receiveShadow = true;
  scene.add(innerPlinth);

  const plinthGoldRing = new THREE.Mesh(new THREE.TorusGeometry(6.15, 0.07, 12, 64), goldMat);
  plinthGoldRing.rotation.x = Math.PI / 2;
  plinthGoldRing.position.y = 1.14;
  scene.add(plinthGoldRing);

  // Point 0 ("Zero Stillness Core"): Paramecia basin holding separate Triquel & Whisperwoods emblems
  const pointZeroBasin = new THREE.Mesh(
    new THREE.CylinderGeometry(5.5, 5.7, 0.08, 48),
    new THREE.MeshStandardMaterial({
      color: 0x0b6b6e,
      roughness: 0.18,
      metalness: 0.16,
      emissive: 0x053a40,
      emissiveIntensity: 0.35,
    })
  );
  pointZeroBasin.position.y = 1.12;
  scene.add(pointZeroBasin);

  const triquelOriginAnchor = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.42, 0),
    new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.25, metalness: 0.82 })
  );
  triquelOriginAnchor.position.set(-3.2, 1.45, 0.4);
  scene.add(triquelOriginAnchor);

  const whisperOriginAnchor = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.38, 0),
    new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.55, metalness: 0.1 })
  );
  whisperOriginAnchor.position.set(3.2, 1.42, -0.4);
  scene.add(whisperOriginAnchor);

  // =========================================================================
  // CENTRAL 13TH VIRTUE KETHERIC PILLAR (LatheGeometry Spine)
  // =========================================================================
  const spinePoints: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 1.05),
    new THREE.Vector2(1.45, 1.05),
    new THREE.Vector2(1.1, 1.85),
    new THREE.Vector2(0.56, 3.2),
    new THREE.Vector2(0.42, 8.0),
    new THREE.Vector2(0.55, 12.2),
    new THREE.Vector2(0.4, 16.5),
    new THREE.Vector2(0.52, 20.5),
    new THREE.Vector2(0.32, 23.6),
    new THREE.Vector2(0.68, 24.4),
    new THREE.Vector2(0.0, 24.8),
  ];
  const spineColumn = new THREE.Mesh(new THREE.LatheGeometry(spinePoints, 24), crystalAxisMat);
  spineColumn.castShadow = true;
  scene.add(spineColumn);

  // Inner antique-gold core rod running strictly vertically through the 13th Virtue
  const coreRod = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 23.5, 16), goldMat);
  coreRod.position.y = 12.8;
  scene.add(coreRod);

  // =========================================================================
  // DOUBLE-HELIX felix.null TELEMETRY CONDUIT (P01 -> P13)
  // =========================================================================
  const helixCurves: THREE.CatmullRomCurve3[] = [];
  const helixMats = [
    new THREE.MeshStandardMaterial({
      color: 0x00a8c6,
      roughness: 0.24,
      metalness: 0.2,
      emissive: 0x007b94,
      emissiveIntensity: 0.45,
    }),
    goldMat,
  ];
  for (let strand = 0; strand < 2; strand++) {
    const pts: THREE.Vector3[] = [];
    const steps = 64;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const y = 1.6 + t * 22.8;
      const angle = t * Math.PI * 6 + strand * Math.PI;
      const r = 1.45 + Math.sin(t * Math.PI) * 0.55;
      pts.push(new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    helixCurves.push(curve);
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 96, 0.06, 8, false),
      helixMats[strand]
    );
    scene.add(tube);
  }

  // Live InstancedMesh felix.null telemetry pulses climbing the helix
  const pulseCount = 36;
  const pulseGeo = new THREE.SphereGeometry(0.16, 10, 10);
  const pulseMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const pulseMesh = new THREE.InstancedMesh(pulseGeo, pulseMat, pulseCount);
  const pulseColors = [
    new THREE.Color(0x00a8c6),
    new THREE.Color(0xd4af37),
    new THREE.Color(0xe04098),
    new THREE.Color(0x16a34a),
  ];
  for (let i = 0; i < pulseCount; i++) {
    pulseMesh.setColorAt(i, pulseColors[i % pulseColors.length]);
  }
  if (pulseMesh.instanceColor) pulseMesh.instanceColor.needsUpdate = true;
  pulseMesh.frustumCulled = false;
  pulseMesh.visible = opts.showTelemetry;
  scene.add(pulseMesh);

  // =========================================================================
  // ALL 12 KATHARA TIER RINGS + 13 COMPOSITE PLANETS (P01–P13)
  // =========================================================================
  const planetsGroup = new THREE.Group();
  planetsGroup.visible = opts.showPlanets;
  scene.add(planetsGroup);

  interface PlanetAnchor {
    planet: AeiloriaPlanet;
    worldGroup: THREE.Group;
    haloRing: THREE.Mesh;
    tierRing: THREE.Mesh | null;
    proxy: THREE.Mesh;
    baseY: number;
    orbitRadius: number;
    baseAngle: number;
    isCrown: boolean;
  }

  const planetAnchors: PlanetAnchor[] = [];
  const clickableProxies: THREE.Mesh[] = [];
  const labelSprites: THREE.Sprite[] = [];
  const labelTextures: THREE.CanvasTexture[] = [];
  const proxyGeo = new THREE.SphereGeometry(1.55, 10, 10);
  const proxyMat = new THREE.MeshBasicMaterial({ visible: false });

  AEILORIA_PLANETS.forEach((planet, idx) => {
    const isCrown = planet.id === 'P13';
    const color = new THREE.Color(planet.accentColor);

    const baseY = isCrown ? 25.4 : 2.3 + idx * 1.82;
    // Gentle amphitheater curve in radius across the 12 Kathara bands
    const orbitRadius = isCrown ? 0 : 4.2 + Math.sin((idx / 11) * Math.PI) * 3.1;
    const baseAngle = isCrown ? 0 : (idx / 12) * Math.PI * 2 - Math.PI / 2;

    let tierRing: THREE.Mesh | null = null;
    if (!isCrown) {
      const ringMat = new THREE.MeshStandardMaterial({
        color: color,
        roughness: 0.34,
        metalness: 0.45,
        emissive: color,
        emissiveIntensity: 0.14,
      });
      tierRing = new THREE.Mesh(new THREE.TorusGeometry(orbitRadius, 0.055, 12, 64), ringMat);
      tierRing.rotation.x = Math.PI / 2;
      tierRing.position.y = baseY;
      scene.add(tierRing);

      // Gate collar node on the central spine
      const gateNode = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.075, 10, 24), ringMat);
      gateNode.rotation.x = Math.PI / 2;
      gateNode.position.y = baseY;
      scene.add(gateNode);
    }

    // Composite 3-part living world (planetary body + contrasting antique-gold ring + spore halo)
    const worldGroup = new THREE.Group();
    const px = Math.cos(baseAngle) * orbitRadius;
    const pz = Math.sin(baseAngle) * orbitRadius;
    worldGroup.position.set(px, baseY, pz);
    planetsGroup.add(worldGroup);

    const bodyRadius = isCrown ? 1.15 : planet.id === 'P01' || planet.id === 'P08' || planet.id === 'P11' ? 0.78 : 0.64;
    const bodyMat = new THREE.MeshStandardMaterial({
      color: color,
      roughness: 0.68,
      metalness: 0.12,
      bumpMap: mineralBump,
      bumpScale: 0.07,
      emissive: color,
      emissiveIntensity: isCrown ? 0.32 : 0.16,
    });
    const bodyMesh = new THREE.Mesh(new THREE.SphereGeometry(bodyRadius, 24, 24), bodyMat);
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    worldGroup.add(bodyMesh);

    const haloRing = new THREE.Mesh(
      new THREE.TorusGeometry(bodyRadius * 1.48, isCrown ? 0.09 : 0.055, 12, 36),
      goldMat
    );
    haloRing.rotation.x = Math.PI * 0.36;
    haloRing.rotation.y = idx * 0.4;
    worldGroup.add(haloRing);

    // Extra bioluminescent reef ring on P01 Pelagis Minor (felix.null)
    if (planet.id === 'P01') {
      const reefRing = new THREE.Mesh(
        new THREE.TorusGeometry(bodyRadius * 1.85, 0.035, 10, 36),
        new THREE.MeshStandardMaterial({
          color: 0x00cfe8,
          emissive: 0x00a8c6,
          emissiveIntensity: 0.45,
          roughness: 0.25,
          metalness: 0.3,
        })
      );
      reefRing.rotation.x = Math.PI * 0.5;
      worldGroup.add(reefRing);
    }

    // Extra secondary crown halo on P13 (13th Virtue Ketheric Lock)
    if (isCrown) {
      const crownOuter = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.075, 14, 48), goldMat);
      crownOuter.rotation.x = Math.PI * 0.48;
      worldGroup.add(crownOuter);
    }

    const glowSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: color,
        transparent: true,
        opacity: isCrown ? 0.65 : 0.45,
        depthWrite: false,
      })
    );
    glowSprite.scale.setScalar(bodyRadius * 4.2);
    worldGroup.add(glowSprite);

    const { sprite: labelSprite, texture: labelTex } = create3DLabelSprite(
      `${planet.id} · ${planet.name}`,
      planet.gate,
      planet.accentColor,
      isCrown ? 4.4 : 3.2,
      'archival'
    );
    labelSprite.position.set(0, bodyRadius + 1.15, 0);
    labelSprite.visible = opts.showLabels;
    worldGroup.add(labelSprite);
    labelSprites.push(labelSprite);
    labelTextures.push(labelTex);

    // Dedicated Layer-1 Clickable Proxy
    const proxy = new THREE.Mesh(proxyGeo, proxyMat);
    proxy.position.set(px, baseY, pz);
    proxy.layers.set(1);
    proxy.userData = { planet };
    scene.add(proxy);
    clickableProxies.push(proxy);

    planetAnchors.push({
      planet,
      worldGroup,
      haloRing,
      tierRing,
      proxy,
      baseY,
      orbitRadius,
      baseAngle,
      isCrown,
    });
  });

  // =========================================================================
  // 48-INSTANCE HARMONIC PARTIKI CRYSTAL FIELD
  // =========================================================================
  const partikiCount = 48;
  const partikiGeo = new THREE.OctahedronGeometry(0.24, 0);
  const partikiMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.22,
    metalness: 0.45,
  });
  const partikiMesh = new THREE.InstancedMesh(partikiGeo, partikiMat, partikiCount);
  const partikiPalette = [
    new THREE.Color(0xd4af37),
    new THREE.Color(0x00a8c6),
    new THREE.Color(0xe04098),
    new THREE.Color(0x7c3aed),
    new THREE.Color(0x16a34a),
    new THREE.Color(0x1a73e8),
  ];

  interface PartikiState {
    angle: number;
    radius: number;
    y: number;
    scale: number;
    speed: number;
    phase: number;
  }
  const partikiStates: PartikiState[] = [];
  const dummy = new THREE.Object3D();
  let seed = 73319;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < partikiCount; i++) {
    const angle = rand() * Math.PI * 2;
    const radius = 8.4 + rand() * 5.8;
    const y = 2.0 + rand() * 23.0;
    const scale = 0.85 + rand() * 0.3; // ±15% natural scale variation
    partikiStates.push({
      angle,
      radius,
      y,
      scale,
      speed: 0.14 + rand() * 0.2,
      phase: rand() * Math.PI * 2,
    });
    dummy.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    partikiMesh.setMatrixAt(i, dummy.matrix);
    partikiMesh.setColorAt(i, partikiPalette[i % partikiPalette.length]);
  }
  partikiMesh.instanceMatrix.needsUpdate = true;
  if (partikiMesh.instanceColor) partikiMesh.instanceColor.needsUpdate = true;
  partikiMesh.computeBoundingSphere();
  partikiMesh.visible = opts.showPartiki;
  scene.add(partikiMesh);

  // Serene Point Zero Ascending Stardust Veil (3D Perlin Curl Turbulence rising from Point 0 basin)
  const { points: pointZeroVeil, material: pointZeroVeilMat } =
    createPerlinAtmosphericStardust({
      count: 180,
      seed: 81937,
      minRadius: 2.2,
      maxRadius: 11.8,
      minY: 1.3,
      maxY: 26.2,
      palette: ['#008fa8', '#c69926', '#16967a', '#7c3aed'],
      noiseScale: 0.14,
      turbulenceAmp: 0.48,
      flowSpeed: 0.09,
      swirlSpeed: 0.038,
      verticalDrift: 0.32,
      baseOpacity: 0.22,
      pointScale: 134,
      maxPointSize: 11.0,
      blending: THREE.NormalBlending,
      lightBackdrop: true,
    });
  pointZeroVeilMat.uniforms.uPixelRatio.value = renderer.getPixelRatio();
  pointZeroVeil.visible = opts.showPartiki;
  scene.add(pointZeroVeil);

  // =========================================================================
  // RAYCASTING, CAMERA FLY-TO & RESIZE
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

  const flyToAnchor = (anchor: PlanetAnchor) => {
    const pos = anchor.worldGroup.position;
    flyGoalTarget = pos.clone();
    const outDir = anchor.isCrown
      ? new THREE.Vector3(0.4, 0.25, 1).normalize()
      : new THREE.Vector3(pos.x, 0.0, pos.z).normalize();
    if (outDir.lengthSq() < 0.01) outDir.set(0, 0, 1);
    const dist = anchor.isCrown ? 11.5 : 10.5;
    flyGoalPos = new THREE.Vector3(
      pos.x + outDir.x * dist,
      Math.max(3.5, pos.y + 3.2),
      pos.z + outDir.z * dist
    );
  };

  const pickPlanet = (clientX: number, clientY: number): PlanetAnchor | null => {
    const rect = renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(clickableProxies, false);
    if (hits.length > 0 && hits[0].object.userData.planet) {
      const p = hits[0].object.userData.planet as AeiloriaPlanet;
      return planetAnchors.find((a) => a.planet.id === p.id) ?? null;
    }
    return null;
  };

  const onPointerMove = (e: PointerEvent) => {
    const hit = pickPlanet(e.clientX, e.clientY);
    renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
    callbacks.onHoverPlanet(
      hit ? `${hit.planet.id} · ${hit.planet.name} (${hit.planet.gate})` : null
    );
  };

  const onPointerDown = (e: PointerEvent) => {
    pointerDownX = e.clientX;
    pointerDownY = e.clientY;
  };

  const onPointerUp = (e: PointerEvent) => {
    if (Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY) > 6) return;
    const hit = pickPlanet(e.clientX, e.clientY);
    if (hit) {
      callbacks.onSelectPlanet(hit.planet.id);
      flyToAnchor(hit);
    }
  };

  renderer.domElement.addEventListener('pointermove', onPointerMove);
  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointerup', onPointerUp);

  const handleContextLost = (e: Event) => {
    e.preventDefault();
    callbacks.onContextLost();
  };
  const handleContextRestored = () => {
    callbacks.onContextRestored();
  };
  renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
  renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

  const resizeObserver = new ResizeObserver(() => {
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (w > 0 && h > 0) {
      const nextPixelRatio = Math.min(window.devicePixelRatio || 1, isSoftware ? 1 : 2);
      renderer.setPixelRatio(nextPixelRatio);
      pointZeroVeilMat.uniforms.uPixelRatio.value = nextPixelRatio;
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

    // Gentle orbital breathing of all 13 planets
    planetsGroup.visible = opts.showPlanets;
    for (let i = 0; i < planetAnchors.length; i++) {
      const a = planetAnchors[i];
      if (a.isCrown) {
        a.worldGroup.position.y = a.baseY + Math.sin(elapsed * 1.1) * 0.25;
        a.worldGroup.rotation.y = elapsed * 0.42;
        a.haloRing.rotation.z = -elapsed * 0.65;
        a.proxy.position.copy(a.worldGroup.position);
      } else {
        const theta = a.baseAngle + elapsed * (0.09 + (i % 3) * 0.015);
        const px = Math.cos(theta) * a.orbitRadius;
        const pz = Math.sin(theta) * a.orbitRadius;
        const py = a.baseY + Math.sin(elapsed * 1.3 + i * 0.6) * 0.14;
        a.worldGroup.position.set(px, py, pz);
        a.worldGroup.rotation.y = elapsed * 0.35 + i;
        a.haloRing.rotation.z = elapsed * 0.55;
        a.proxy.position.set(px, py, pz);
      }
    }

    // Live felix.null telemetry pulses climbing both helical conduits
    pulseMesh.visible = opts.showTelemetry;
    if (opts.showTelemetry) {
      for (let i = 0; i < pulseCount; i++) {
        const curve = helixCurves[i % helixCurves.length];
        const t = (elapsed * 0.11 + i / pulseCount) % 1;
        curve.getPoint(t, scratchVec);
        dummy.position.copy(scratchVec);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(0.85 + Math.sin(elapsed * 3.5 + i) * 0.2);
        dummy.updateMatrix();
        pulseMesh.setMatrixAt(i, dummy.matrix);
      }
      pulseMesh.instanceMatrix.needsUpdate = true;
    }

    // Floating Partiki crystal field + Point Zero Perlin-turbulence stardust veil
    partikiMesh.visible = opts.showPartiki;
    pointZeroVeil.visible = opts.showPartiki;
    pointZeroVeilMat.uniforms.uTime.value = elapsed;
    if (opts.showPartiki) {
      for (let i = 0; i < partikiCount; i++) {
        const p = partikiStates[i];
        const ang = p.angle + elapsed * p.speed;
        dummy.position.set(
          Math.cos(ang) * p.radius,
          p.y + Math.sin(elapsed * 0.9 + p.phase) * 0.38,
          Math.sin(ang) * p.radius
        );
        dummy.rotation.set(elapsed * 0.5 + p.phase, elapsed * 0.6, 0);
        dummy.scale.setScalar(p.scale);
        dummy.updateMatrix();
        partikiMesh.setMatrixAt(i, dummy.matrix);
      }
      partikiMesh.instanceMatrix.needsUpdate = true;
    }

    // Exponential camera damping
    if (flyGoalPos && flyGoalTarget) {
      const alpha = 1 - Math.exp(-4.8 * delta);
      camera.position.lerp(flyGoalPos, alpha);
      controls.target.lerp(flyGoalTarget, alpha);
      if (camera.position.distanceTo(flyGoalPos) < 0.09) {
        flyGoalPos = null;
        flyGoalTarget = null;
      }
    }

    controls.autoRotate = !isSoftware && opts.autoOrbit && !flyGoalPos;
    controls.autoRotateSpeed = 0.5;
    controls.update();

    renderer.render(scene, camera);
    afterDraw(tick);
  };

  tick();

  return {
    updateOptions(next: Kathara3DOptions) {
      opts = { ...next };
      planetsGroup.visible = opts.showPlanets;
      pulseMesh.visible = opts.showTelemetry;
      partikiMesh.visible = opts.showPartiki;
      pointZeroVeil.visible = opts.showPartiki;
      for (const s of labelSprites) {
        s.visible = opts.showLabels && opts.showPlanets;
      }
    },
    focusPlanet(planetId: string | null) {
      if (!planetId) {
        flyGoalPos = DEFAULT_CAMERA_POS.clone();
        flyGoalTarget = DEFAULT_CAMERA_TARGET.clone();
        return;
      }
      const anchor = planetAnchors.find((a) => a.planet.id === planetId);
      if (anchor) flyToAnchor(anchor);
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
