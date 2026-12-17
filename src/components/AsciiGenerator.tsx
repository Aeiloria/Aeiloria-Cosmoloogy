import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Copy,
  Download,
  RefreshCw,
  RotateCcw,
  Terminal,
} from 'lucide-react';

export type AsciiRenderStyle =
  | 'retro-print'
  | 'classic-terminal'
  | 'compressed-compact'
  | 'archival-blueprint';

interface RenderStyleMeta {
  id: AsciiRenderStyle;
  label: string;
  hint: string;
  innerW: number;
  innerH: number;
}

const RENDER_STYLES: RenderStyleMeta[] = [
  {
    id: 'retro-print',
    label: 'Retro Print',
    hint: 'Double-ruled archival cartography on warm ivory stock',
    innerW: 36,
    innerH: 17,
  },
  {
    id: 'classic-terminal',
    label: 'Classic Terminal',
    hint: 'Pure 7-bit ASCII glyphs on deep emerald-teal phosphor',
    innerW: 36,
    innerH: 17,
  },
  {
    id: 'compressed-compact',
    label: 'Compressed Compact',
    hint: 'Dense 28×11 mini-chart built for tight notes & terminals',
    innerW: 28,
    innerH: 11,
  },
  {
    id: 'archival-blueprint',
    label: 'Archival Blueprint',
    hint: 'Ivory-gold Unicode drafting lines on deep emerald slate',
    innerW: 36,
    innerH: 17,
  },
];

interface AsciiGeneratorProps {
  regionName?: string;
  initialDescription?: string;
  gateId?: string;
  harmonicBand?: string;
}

interface LegendItem {
  glyph: string;
  label: string;
}

interface GeneratedAsciiMap {
  output: string;
  legend: LegendItem[];
  detectedTraits: string[];
  width: number;
  height: number;
}

interface RegionPreset {
  label: string;
  name: string;
  description: string;
}

const REGION_PRESETS: RegionPreset[] = [
  {
    label: 'Whisperwoods Isle',
    name: 'Whisperwoods Sanctuary',
    description:
      'Separate emerald island surrounded by calm Paramecia ocean currents, dense ancient whispering forest canopy, winding moss trails, and a quiet central Star Gate shrine.',
  },
  {
    label: 'Triquel Ridge',
    name: 'Triquel & Emberstates',
    description:
      'Volcanic eastern mountain ridge overlooking coastal reefs, featuring the Emberstates Academy courtyard, obsidian Rootspire pinnacle, thermal vents, and SG-8 portal conduit.',
  },
  {
    label: 'Twin-Core Reef',
    name: 'Andromeda M31* Loom',
    description:
      'Dual-lobe cosmic basin with amber basalt reefs, glowing spore nursery groves, crystalline bridge span, and a central Spire-Weave Atrium vortex anchored to Point 0.',
  },
];

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) || 1;
}

function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function valueNoise2D(x: number, y: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;

  const hash2 = (ix: number, iy: number) => {
    let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
    n = (n ^ (n >>> 13)) * 1274126177;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };

  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);

  const a = hash2(xi, yi);
  const b = hash2(xi + 1, yi);
  const c = hash2(xi, yi + 1);
  const d = hash2(xi + 1, yi + 1);

  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function fbm2D(x: number, y: number, seed: number): number {
  let sum = 0;
  let amp = 0.58;
  let freq = 1;
  let norm = 0;
  for (let o = 0; o < 3; o++) {
    sum += valueNoise2D(x * freq, y * freq, seed + o * 97) * amp;
    norm += amp;
    amp *= 0.48;
    freq *= 2.05;
  }
  return sum / norm;
}

function truncateLabel(text: string, maxLen: number): string {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, Math.max(1, maxLen - 1))}…`;
}

function synthesizeAsciiMap(
  rawDescription: string,
  regionName: string,
  style: AsciiRenderStyle,
  seedOffset: number,
  gateId?: string,
  harmonicBand?: string
): GeneratedAsciiMap {
  const description = rawDescription.trim() || 'A quiet uncharted sanctuary meadow with a coastal horizon.';
  const lower = `${regionName} ${description}`.toLowerCase();

  const styleMeta = RENDER_STYLES.find((s) => s.id === style) ?? RENDER_STYLES[0];
  const innerW = styleMeta.innerW;
  const innerH = styleMeta.innerH;
  const baseSeed = hashString(lower) ^ Math.imul(seedOffset + 1, 2654435761);
  const rand = createRng(baseSeed);

  // Semantic biome & feature detection
  const hasIsland = /\b(island|isle|archipelago|atoll|reef|paramecia|triquel|whisperwoods)\b/.test(lower);
  const hasWater =
    hasIsland ||
    /\b(ocean|sea|water|coast|shore|bay|lagoon|harbor|harbour|tidal|current|wave|lake|marsh)\b/.test(lower);
  const hasRiver = /\b(river|stream|channel|creek|brook|canal|estuary|bridge|span|conduit)\b/.test(lower);
  const hasForest =
    /\b(forest|wood|woods|whisperwoods|grove|canopy|tree|trees|moss|botanical|jungle|mycel|spore|nursery|sanctuary|garden)\b/.test(lower);
  const hasMountain =
    /\b(mountain|ridge|peak|spire|rootspire|cliff|crag|highland|canyon|basalt|obsidian|rock|stone|cave|cavern|volcan|crater)\b/.test(lower);
  const hasEmber = /\b(ember|fire|lava|magma|thermal|infernal|hells|ash|forge|hearth|solar|sun)\b/.test(lower);
  const hasStructure =
    /\b(academy|citadel|city|town|village|fort|castle|temple|shrine|atrium|tower|hall|courtyard|ruin|ruins|bastion|outpost|observatory|settlement)\b/.test(lower);
  const hasPortal =
    Boolean(gateId) ||
    /\b(gate|star gate|stargate|portal|loom|relay|vortex|nexus|point 0|point zero|kathara|twin-core|twincore|singularity|beacon|sg-\d+)\b/.test(lower);
  const hasRoad =
    hasStructure ||
    /\b(road|path|trail|walkway|bridge|corridor|avenue|passage|causeway)\b/.test(lower);

  const detectedTraits: string[] = [];
  if (hasIsland) detectedTraits.push('Archipelago');
  else if (hasWater) detectedTraits.push('Aquatic');
  if (hasRiver) detectedTraits.push('Channel');
  if (hasForest) detectedTraits.push('Canopy');
  if (hasMountain) detectedTraits.push('Highlands');
  if (hasEmber) detectedTraits.push('Thermal');
  if (hasStructure) detectedTraits.push('Citadel');
  if (hasPortal) detectedTraits.push('Portal Nexus');
  if (detectedTraits.length === 0) detectedTraits.push('Survey Terrain');

  const isPureAscii = style === 'classic-terminal';
  const isCompact = style === 'compressed-compact';
  const glyphs =
    style === 'classic-terminal'
      ? {
          deepWater: '~',
          shallowWater: '=',
          shore: '.',
          plain: ',',
          meadow: ':',
          forest: 'T',
          denseForest: 'Y',
          hill: 'n',
          mountain: '^',
          peak: 'A',
          ember: '%',
          road: '-',
          structure: '#',
          portal: '@',
          conduitH: '-',
          conduitV: '|',
          tl: '+',
          tr: '+',
          bl: '+',
          br: '+',
          h: '-',
          v: '|',
        }
      : style === 'compressed-compact'
      ? {
          deepWater: '~',
          shallowWater: '-',
          shore: '.',
          plain: ' ',
          meadow: '·',
          forest: '*',
          denseForest: '+',
          hill: 'n',
          mountain: '^',
          peak: '▲',
          ember: '!',
          road: '=',
          structure: '#',
          portal: '@',
          conduitH: '-',
          conduitV: '|',
          tl: '┌',
          tr: '┐',
          bl: '└',
          br: '┘',
          h: '─',
          v: '│',
        }
      : style === 'retro-print'
      ? {
          deepWater: '≈',
          shallowWater: '~',
          shore: '·',
          plain: '·',
          meadow: ':',
          forest: '♣',
          denseForest: '♠',
          hill: '∩',
          mountain: '▲',
          peak: '△',
          ember: '※',
          road: '═',
          structure: '╬',
          portal: '◎',
          conduitH: '─',
          conduitV: '│',
          tl: '╔',
          tr: '╗',
          bl: '╚',
          br: '╝',
          h: '═',
          v: '║',
        }
      : {
          deepWater: '≈',
          shallowWater: '~',
          shore: '·',
          plain: '·',
          meadow: ':',
          forest: '♣',
          denseForest: '♠',
          hill: '∩',
          mountain: '▲',
          peak: '△',
          ember: '※',
          road: '═',
          structure: '╬',
          portal: '◎',
          conduitH: '─',
          conduitV: '│',
          tl: '┌',
          tr: '┐',
          bl: '└',
          br: '┘',
          h: '─',
          v: '│',
        };

  const grid: string[][] = Array.from({ length: innerH }, () =>
    Array.from({ length: innerW }, () => glyphs.plain)
  );
  const usedKinds = new Set<string>();

  const cx = (innerW - 1) / 2;
  const cy = (innerH - 1) / 2;
  const twinLobes = /\b(twin|dual|double|separate|two|pair)\b/.test(lower);

  // 1. Base elevation & terrain pass
  for (let y = 0; y < innerH; y++) {
    for (let x = 0; x < innerW; x++) {
      const nx = (x - cx) / (innerW * 0.5);
      const ny = (y - cy) / (innerH * 0.5);
      const n = fbm2D(x * 0.14 + 3.1, y * 0.22 + 1.7, baseSeed);

      let dist = Math.hypot(nx * 1.05, ny * 1.15);
      if (twinLobes) {
        const dLeft = Math.hypot((nx + 0.42) * 1.45, (ny + 0.06) * 1.35);
        const dRight = Math.hypot((nx - 0.42) * 1.45, (ny - 0.06) * 1.35);
        dist = Math.min(dLeft, dRight);
      }

      let elevation = n;
      if (hasIsland) {
        elevation = n * 0.72 + (1.0 - Math.min(1.2, dist)) * 0.62 - 0.16;
      } else if (hasWater) {
        elevation = n * 0.8 + (1.0 - dist * 0.55) * 0.28 - 0.14;
      } else {
        elevation = n * 0.85 + 0.22;
      }

      if (hasMountain) {
        elevation += 0.14 * fbm2D(x * 0.21 + 11.4, y * 0.29 + 5.2, baseSeed + 51);
      }

      let ch = glyphs.plain;
      if (hasWater && elevation < 0.34) {
        ch = elevation < 0.22 ? glyphs.deepWater : glyphs.shallowWater;
        usedKinds.add('water');
      } else if (hasWater && elevation < 0.41) {
        ch = glyphs.shore;
        usedKinds.add('shore');
      } else if (hasMountain && elevation > 0.78) {
        ch = elevation > 0.88 ? glyphs.peak : glyphs.mountain;
        usedKinds.add('mountain');
      } else if (hasMountain && elevation > 0.68) {
        ch = glyphs.hill;
        usedKinds.add('mountain');
      } else if (hasForest && elevation > 0.45 && fbm2D(x * 0.26, y * 0.31, baseSeed + 131) > 0.44) {
        ch = elevation > 0.6 ? glyphs.denseForest : glyphs.forest;
        usedKinds.add('forest');
      } else if (hasEmber && elevation > 0.62 && fbm2D(x * 0.3, y * 0.3, baseSeed + 223) > 0.54) {
        ch = glyphs.ember;
        usedKinds.add('ember');
      } else if (elevation > 0.56) {
        ch = glyphs.meadow;
      } else {
        ch = glyphs.plain;
      }

      grid[y][x] = ch;
    }
  }

  // 2. Winding river / channel pass
  if (hasRiver) {
    const startY = Math.floor(innerH * (0.3 + rand() * 0.4));
    let ry = startY;
    for (let x = 0; x < innerW; x++) {
      const wave = Math.sin(x * 0.24 + (baseSeed % 17)) * 0.65;
      if (wave > 0.45 && ry < innerH - 2) ry += 1;
      else if (wave < -0.45 && ry > 1) ry -= 1;
      grid[ry][x] = glyphs.shallowWater;
      usedKinds.add('water');
    }
  }

  // 3. Key anchor points (Portal Nexus + Citadel / Structures)
  const portalX = Math.max(4, Math.min(innerW - 7, Math.round(cx + (rand() - 0.5) * 6)));
  const portalY = Math.max(3, Math.min(innerH - 4, Math.round(cy + (rand() - 0.5) * 3)));

  const structX = Math.max(
    4,
    Math.min(innerW - 8, twinLobes ? Math.round(innerW * 0.26) : portalX + (portalX > cx ? -8 : 8))
  );
  const structY = Math.max(3, Math.min(innerH - 4, Math.round(cy + (rand() - 0.5) * 5)));

  // 4. Connective road / ley-line path
  if (hasRoad && (hasStructure || hasPortal)) {
    const targetX = hasPortal ? portalX : Math.round(cx);
    const targetY = hasPortal ? portalY : Math.round(cy);
    let px = structX;
    let py = structY;
    let guard = 0;
    while ((px !== targetX || py !== targetY) && guard < 80) {
      guard++;
      if (px !== targetX) {
        px += px < targetX ? 1 : -1;
      } else if (py !== targetY) {
        py += py < targetY ? 1 : -1;
      }
      if (py >= 0 && py < innerH && px >= 0 && px < innerW) {
        grid[py][px] = glyphs.road;
        usedKinds.add('road');
      }
    }
  }

  // 5. Place structures
  if (hasStructure) {
    const offsets: Array<[number, number]> = [
      [0, 0],
      [-1, 0],
      [1, 0],
    ];
    for (const [dx, dy] of offsets) {
      const sx = structX + dx;
      const sy = structY + dy;
      if (sx >= 1 && sx < innerW - 1 && sy >= 1 && sy < innerH - 1) {
        grid[sy][sx] = glyphs.structure;
      }
    }
    usedKinds.add('structure');
  }

  // 6. Place Portal / Star Gate Nexus with soft axial conduits
  if (hasPortal) {
    if (portalX > 1) grid[portalY][portalX - 1] = glyphs.conduitH;
    if (portalX < innerW - 2) grid[portalY][portalX + 1] = glyphs.conduitH;
    if (portalY > 1) grid[portalY - 1][portalX] = glyphs.conduitV;
    if (portalY < innerH - 2) grid[portalY + 1][portalX] = glyphs.conduitV;
    grid[portalY][portalX] = glyphs.portal;
    usedKinds.add('portal');
  }

  // 7. Stamp minimal compass rose in top-right corner of grid
  const stampCompass = (row: number, startCol: number, text: string) => {
    for (let i = 0; i < text.length; i++) {
      const c = startCol + i;
      if (row >= 0 && row < innerH && c >= 0 && c < innerW) {
        grid[row][c] = text[i];
      }
    }
  };
  if (isCompact) {
    stampCompass(0, innerW - 3, ' N ');
    stampCompass(1, innerW - 3, 'W+E');
  } else {
    stampCompass(0, innerW - 5, '  N  ');
    stampCompass(1, innerW - 5, isPureAscii ? 'W + E' : 'W─┼─E');
    stampCompass(2, innerW - 5, '  S  ');
  }

  // 8. Frame the map with header & telemetry footer
  const headerTag = gateId ? `${regionName} [${gateId}]` : regionName || 'Uncharted Sector';
  const titleChunk = ` ${truncateLabel(headerTag.toUpperCase(), innerW - 6)} `;
  const leftPad = Math.max(1, Math.floor((innerW - titleChunk.length) / 2));
  const rightPad = Math.max(1, innerW - titleChunk.length - leftPad);
  const topBorder = `${glyphs.tl}${glyphs.h.repeat(leftPad)}${titleChunk}${glyphs.h.repeat(rightPad)}${glyphs.tr}`;

  const seedHex = (baseSeed & 0xffff).toString(16).toUpperCase().padStart(4, '0');
  const bandShort = harmonicBand ? truncateLabel(harmonicBand, isCompact ? 10 : 14) : 'POINT-0';
  const footerChunk = ` ${bandShort} · #${seedHex} `;
  const fLeft = Math.max(1, Math.floor((innerW - footerChunk.length) / 2));
  const fRight = Math.max(1, innerW - footerChunk.length - fLeft);
  const bottomBorder = `${glyphs.bl}${glyphs.h.repeat(fLeft)}${footerChunk}${glyphs.h.repeat(fRight)}${glyphs.br}`;

  const bodyLines = grid.map((row) => `${glyphs.v}${row.join('')}${glyphs.v}`);
  const output = [topBorder, ...bodyLines, bottomBorder].join('\n');

  const legend: LegendItem[] = [];
  if (usedKinds.has('water')) legend.push({ glyph: glyphs.shallowWater, label: 'Water / Current' });
  if (usedKinds.has('forest')) legend.push({ glyph: glyphs.forest, label: 'Canopy / Grove' });
  if (usedKinds.has('mountain')) legend.push({ glyph: glyphs.mountain, label: 'Ridge / Peak' });
  if (usedKinds.has('ember')) legend.push({ glyph: glyphs.ember, label: 'Thermal / Ember' });
  if (usedKinds.has('structure')) legend.push({ glyph: glyphs.structure, label: 'Sanctuary / Hall' });
  if (usedKinds.has('road')) legend.push({ glyph: glyphs.road, label: 'Trail / Span' });
  if (usedKinds.has('portal')) legend.push({ glyph: glyphs.portal, label: gateId ? `Gate ${gateId}` : 'Portal Nexus' });
  if (legend.length === 0) legend.push({ glyph: glyphs.meadow, label: 'Surveyed Terrain' });

  return {
    output,
    legend,
    detectedTraits,
    width: innerW + 2,
    height: innerH + 2,
  };
}

export function AsciiGenerator({
  regionName = 'Point Zero Region',
  initialDescription = '',
  gateId,
  harmonicBand,
}: AsciiGeneratorProps) {
  const [title, setTitle] = useState<string>(regionName);
  const [description, setDescription] = useState<string>(initialDescription);
  const [renderStyle, setRenderStyle] = useState<AsciiRenderStyle>('retro-print');
  const [seedOffset, setSeedOffset] = useState<number>(0);
  const [copied, setCopied] = useState<boolean>(false);
  const [downloaded, setDownloaded] = useState<boolean>(false);

  const copyTimerRef = useRef<number | null>(null);
  const downloadTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setTitle(regionName);
    setDescription(initialDescription);
    setSeedOffset(0);
  }, [regionName, initialDescription]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      if (downloadTimerRef.current !== null) {
        window.clearTimeout(downloadTimerRef.current);
      }
    };
  }, []);

  const generated = useMemo(
    () => synthesizeAsciiMap(description, title, renderStyle, seedOffset, gateId, harmonicBand),
    [description, title, renderStyle, seedOffset, gateId, harmonicBand]
  );

  const activeStyleMeta = useMemo(
    () => RENDER_STYLES.find((s) => s.id === renderStyle) ?? RENDER_STYLES[0],
    [renderStyle]
  );

  // Build plain-text export with exact fixed-width spacing, preserved line breaks, and aligned legend
  const formattedPlainText = useMemo(() => {
    const legendLine = generated.legend
      .map((item) => `${item.glyph} ${item.label}`)
      .join('  |  ');
    return `${generated.output}\n\nLEGEND: ${legendLine}\n`;
  }, [generated]);

  const handleCopy = async () => {
    let success = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(formattedPlainText);
        success = true;
      }
    } catch {
      success = false;
    }

    if (!success) {
      // Fallback for sandboxed iframes where navigator.clipboard is restricted
      const textarea = document.createElement('textarea');
      textarea.value = formattedPlainText;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      textarea.style.pointerEvents = 'none';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        success = document.execCommand('copy');
      } catch {
        success = false;
      } finally {
        document.body.removeChild(textarea);
      }
    }

    if (success) {
      setCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleDownloadTxt = () => {
    const slug = (title || 'region')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    // Preserve exact fixed-width whitespace and UTF-8 characters (with BOM for Windows Notepad compatibility)
    const blob = new Blob(['\uFEFF', formattedPlainText], {
      type: 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `aeiloria-ascii-${slug || 'map'}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);

    setDownloaded(true);
    if (downloadTimerRef.current !== null) {
      window.clearTimeout(downloadTimerRef.current);
    }
    downloadTimerRef.current = window.setTimeout(() => setDownloaded(false), 1800);
  };

  const handleResetToNode = () => {
    setTitle(regionName);
    setDescription(initialDescription);
    setSeedOffset(0);
  };

  const isCustomEdited = description !== initialDescription || title !== regionName;

  const isDarkCanvas =
    renderStyle === 'classic-terminal' || renderStyle === 'archival-blueprint';

  const canvasStyles =
    renderStyle === 'classic-terminal'
      ? 'bg-[#10382f] text-[#8ef0dc] border-[#1f5c4e]'
      : renderStyle === 'archival-blueprint'
      ? 'bg-[#16443c] text-[#f3ebd0] border-[#2f6e62]'
      : renderStyle === 'compressed-compact'
      ? 'bg-[#F4F7F5] text-[#144338] border-[#c8d8d2]'
      : 'bg-[#f9f6ee] text-[#144338] border-[#d4af37]/70';

  const preTypography =
    renderStyle === 'compressed-compact'
      ? 'text-[9.5px] xl:text-[10px] leading-[1.12] tracking-normal'
      : 'text-[10px] xl:text-[10.5px] leading-[1.24] tracking-[0.02em]';

  return (
    <section
      aria-label="Experimental ASCII Map Generator"
      className="space-y-4"
    >
      {/* Header */}
      <div>
        <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#8a6d1c]">
          <Terminal className="w-3.5 h-3.5" />
          <span>Experimental Map Mode</span>
        </div>
        <h3 className="font-serif text-lg font-semibold text-[#144338] leading-snug mt-0.5">
          ASCII Cartographic Generator
        </h3>
      </div>

      {/* Rendering Style Selection Dropdown */}
      <div className="space-y-1">
        <label
          htmlFor="ascii-render-style"
          className="block text-xs font-medium text-[#526e65]"
        >
          Rendering Style
        </label>
        <div className="relative">
          <select
            id="ascii-render-style"
            value={renderStyle}
            onChange={(e) => setRenderStyle(e.target.value as AsciiRenderStyle)}
            className="w-full appearance-none rounded border border-[#dce5e1] bg-[#F8F9FA] pl-3 pr-8 py-2 text-xs font-medium text-[#144338] hover:border-[#145244] focus:outline-none focus:border-[#145244] focus:bg-[#FFFFFF] transition-colors cursor-pointer"
          >
            {RENDER_STYLES.map((styleOpt) => (
              <option key={styleOpt.id} value={styleOpt.id}>
                {styleOpt.label}
              </option>
            ))}
          </select>
          <ChevronDown
            aria-hidden="true"
            className="w-3.5 h-3.5 text-[#8a6d1c] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
          />
        </div>
        <p className="text-[11px] text-[#526e65] leading-snug">
          {activeStyleMeta.hint}
        </p>
      </div>

      {/* Text-Based Region Description Input */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="ascii-region-description"
            className="text-xs font-medium text-[#526e65]"
          >
            Region Description
          </label>
          {isCustomEdited && (
            <button
              type="button"
              onClick={handleResetToNode}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[#8a6d1c] hover:text-[#144338] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Sync Active Node</span>
            </button>
          )}
        </div>

        <textarea
          id="ascii-region-description"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe terrain, islands, forests, ridges, sanctuaries, rivers, or Star Gates..."
          className="w-full rounded border border-[#dce5e1] bg-[#F8F9FA] px-3 py-2 text-xs text-[#144338] placeholder:text-[#7a9289] leading-relaxed focus:outline-none focus:border-[#145244] focus:bg-[#FFFFFF] transition-colors resize-y"
        />

        {/* Quick Region Presets */}
        <div className="flex flex-wrap items-center gap-1.5">
          {REGION_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                setTitle(preset.name);
                setDescription(preset.description);
                setSeedOffset(0);
              }}
              className="px-2 py-1 text-[11px] font-medium rounded border border-[#dce5e1] bg-[#FFFFFF] text-[#2c4a41] hover:border-[#145244] hover:text-[#144338] transition-colors cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Fixed-Width ASCII Layout Display Area */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#526e65]">
          <span className="truncate">
            {generated.detectedTraits.join(' · ')}
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <span className="tabular-nums">
              {generated.width}×{generated.height}
            </span>
            <button
              type="button"
              onClick={() => setSeedOffset((s) => s + 1)}
              title="Regenerate terrain contour seed"
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-[#dce5e1] bg-[#F8F9FA] text-[10px] font-sans font-medium text-[#144338] hover:border-[#145244] hover:bg-[#FFFFFF] transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3 h-3 text-[#8a6d1c]" />
              <span>Reseed</span>
            </button>
          </div>
        </div>

        <div
          className={`rounded-md border overflow-hidden shadow-inner transition-colors ${canvasStyles}`}
        >
          {/* Fixed-Width Preformatted Canvas */}
          <div className={renderStyle === 'compressed-compact' ? 'p-2.5 overflow-x-auto' : 'p-3 overflow-x-auto'}>
            <pre
              aria-label={`ASCII map for ${title} (${activeStyleMeta.label})`}
              className={`font-mono whitespace-pre select-all m-0 ${preTypography}`}
            >
              {generated.output}
            </pre>
          </div>

          {/* Embedded Display Action Footer: Copy to Clipboard & Download .txt */}
          <div
            className={`px-2.5 py-2 border-t flex flex-wrap items-center justify-between gap-2 ${
              isDarkCanvas
                ? 'border-[#1f5c4e] bg-[#0d2e26]'
                : 'border-[#dce5e1] bg-[#FFFFFF]'
            }`}
          >
            <button
              type="button"
              onClick={handleCopy}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                isDarkCanvas
                  ? 'border-[#2b7a67] bg-[#144338] text-[#e6faf7] hover:bg-[#1a5446]'
                  : 'border-[#dce5e1] bg-[#F8F9FA] text-[#144338] hover:border-[#145244] hover:bg-[#edf5f2]'
              }`}
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#d4af37]" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-[#8a6d1c]" />
                  <span>Copy to Clipboard</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleDownloadTxt}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded bg-[#145244] text-[#F8F9FA] text-xs font-medium hover:bg-[#1a6655] transition-colors cursor-pointer whitespace-nowrap"
            >
              {downloaded ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#d4af37]" />
                  <span>Saved .txt</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5 text-[#d4af37]" />
                  <span>Download .txt</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Dynamic Cartographic Legend */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-1 text-[11px] text-[#3d5950]">
          {generated.legend.map((item) => (
            <span key={item.label} className="inline-flex items-center gap-1">
              <code className="font-mono font-semibold text-[#8a6d1c]">
                {item.glyph}
              </code>
              <span>{item.label}</span>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
