import * as THREE from 'three';

/**
 * 100% Procedural CanvasTexture generators (Zero external files / 404s).
 * Color/glow maps use SRGBColorSpace; bump/roughness data maps stay linear.
 */

export function createSoftGlowTexture(maxAnisotropy = 1): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1.0)');
  grad.addColorStop(0.24, 'rgba(255, 255, 255, 0.7)');
  grad.addColorStop(0.58, 'rgba(255, 255, 255, 0.16)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createNebulaWispTexture(maxAnisotropy = 1): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  // Soft central core
  const centerGrad = ctx.createRadialGradient(
    size * 0.5,
    size * 0.5,
    size * 0.02,
    size * 0.5,
    size * 0.5,
    size * 0.48
  );
  centerGrad.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
  centerGrad.addColorStop(0.32, 'rgba(255, 255, 255, 0.34)');
  centerGrad.addColorStop(0.68, 'rgba(255, 255, 255, 0.08)');
  centerGrad.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = centerGrad;
  ctx.fillRect(0, 0, size, size);

  // Asymmetric wispy stardust lobes so rotated sprites look organic & cloudlike
  let seed = 61429;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2 + (rand() - 0.5) * 0.45;
    const dist = (0.08 + rand() * 0.22) * size;
    const cx = size * 0.5 + Math.cos(angle) * dist;
    const cy = size * 0.5 + Math.sin(angle) * dist;
    const r = (0.12 + rand() * 0.16) * size;
    const alpha = 0.09 + rand() * 0.12;

    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, `rgba(255, 255, 255, ${alpha.toFixed(3)})`);
    g.addColorStop(0.55, `rgba(255, 255, 255, ${(alpha * 0.35).toFixed(3)})`);
    g.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle fine stardust pinpoints embedded inside the cloud puff
  for (let i = 0; i < 24; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = Math.pow(rand(), 0.7) * size * 0.34;
    const x = size * 0.5 + Math.cos(angle) * dist;
    const y = size * 0.5 + Math.sin(angle) * dist;
    const pr = 0.8 + rand() * 1.4;
    ctx.fillStyle = `rgba(255, 255, 255, ${(0.25 + rand() * 0.4).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(x, y, pr, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createContactShadowTexture(maxAnisotropy = 1): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size * 0.48);
  // Deep emerald shadow tint — zero pure #000000
  grad.addColorStop(0, 'rgba(20, 67, 56, 0.46)');
  grad.addColorStop(0.5, 'rgba(20, 67, 56, 0.22)');
  grad.addColorStop(1, 'rgba(20, 67, 56, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createMineralBumpTexture(maxAnisotropy = 1): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  // Deterministic organic mineral veins & cellular ripples
  let seed = 918273;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 3 + rand() * 18;
    const shade = Math.floor(90 + rand() * 90);
    ctx.fillStyle = `rgba(${shade}, ${shade}, ${shade}, 0.28)`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine horizontal geological striations
  for (let y = 0; y < size; y += 6) {
    const v = Math.floor(110 + Math.sin(y * 0.14) * 30);
    ctx.strokeStyle = `rgba(${v}, ${v}, ${v}, 0.22)`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(size * 0.33, y + Math.sin(y) * 4, size * 0.66, y - Math.cos(y) * 4, size, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = maxAnisotropy;
  // Data map: keep in linear color space
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createOceanWaveBumpTexture(maxAnisotropy = 1): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#7c7c7c';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 64; i++) {
    const y = (i / 64) * size;
    const amp = 4 + (i % 5) * 2;
    const shade = 128 + Math.floor(Math.sin(i * 0.4) * 45);
    ctx.strokeStyle = `rgba(${shade}, ${shade}, ${shade}, 0.4)`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 0; x <= size; x += 16) {
      const wy = y + Math.sin((x / size) * Math.PI * 4 + i * 0.7) * amp;
      if (x === 0) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.anisotropy = maxAnisotropy;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

/**
 * Shared procedural 3D callout label sprite generator (zero external assets, zero black).
 * - 'celestial': deep sapphire-teal badge for Galaxy 3D & Twin-Core 3D
 * - 'archival': warm ivory-paper badge for luminous daytime scenes (Paramecia 3D & Kathara 3D)
 */
export function create3DLabelSprite(
  title: string,
  subtitle: string | null,
  accentHex: string,
  scaleWidth: number,
  theme: 'celestial' | 'archival' = 'celestial'
): { sprite: THREE.Sprite; texture: THREE.CanvasTexture } {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = subtitle ? 128 : 96;
  const ctx = canvas.getContext('2d')!;

  const w = canvas.width;
  const h = canvas.height;
  const r = 18;

  ctx.fillStyle =
    theme === 'archival' ? 'rgba(248, 249, 250, 0.94)' : 'rgba(18, 52, 74, 0.88)';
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

  ctx.fillStyle = accentHex;
  ctx.beginPath();
  ctx.arc(34, h / 2, 11, 0, Math.PI * 2);
  ctx.fill();

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  const titleColor = theme === 'archival' ? '#144338' : '#F8F9FA';
  const subColor = theme === 'archival' ? '#7c6318' : '#d4af37';

  if (subtitle) {
    ctx.fillStyle = titleColor;
    ctx.font = '700 34px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillText(title, 60, h * 0.36, w - 78);
    ctx.fillStyle = subColor;
    ctx.font = '600 24px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(subtitle, 60, h * 0.72, w - 78);
  } else {
    ctx.fillStyle = titleColor;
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
