import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Compass,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  DriftHudSnapshot,
  initParameciaDriftGame,
  ParameciaDriftController,
} from '../game/parameciaDriftEngine';

interface ParameciaDriftGameProps {
  onOpenAtlas: () => void;
}

const INITIAL_HUD: DriftHudSnapshot = {
  phase: 'title',
  score: 0,
  bestScore: 0,
  combo: 0,
  maxCombo: 0,
  shields: 3,
  maxShields: 3,
  planetsHarmonized: 0,
  targetPlanets: 13,
  currentPlanetLabel: 'P01 · SG-01 (D1 Telluric)',
  wave: 1,
  pulseReady: 1,
  dashReady: 1,
  endless: false,
  bannerText: null,
};

function ShieldPetalIcon({ filled }: { filled: boolean }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        d="M12 2.5C15.8 5.2 19 9.2 19 13.8C19 17.8 15.9 21 12 21.5C8.1 21 5 17.8 5 13.8C5 9.2 8.2 5.2 12 2.5Z"
        fill={filled ? '#00a8c6' : 'rgba(20, 67, 56, 0.12)'}
        stroke={filled ? '#144338' : 'rgba(20, 67, 56, 0.3)'}
        strokeWidth="1.5"
      />
      {filled && (
        <path
          d="M12 6.2V18.2M12 10.5L15 8.5M12 13.5L9 11.5"
          stroke="#F8F9FA"
          strokeWidth="1.35"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

export function ParameciaDriftGame({ onOpenAtlas }: ParameciaDriftGameProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<ParameciaDriftController | null>(null);
  const [hud, setHud] = useState<DriftHudSnapshot>(INITIAL_HUD);
  const [muted, setMuted] = useState<boolean>(false);

  // Isolated WebGL canvas mount — React HUD updates never remount the 60fps loop
  useEffect(() => {
    const mountEl = mountRef.current;
    if (!mountEl) return;

    const ctrl = initParameciaDriftGame(mountEl, (snapshot) => {
      setHud(snapshot);
    });
    controllerRef.current = ctrl;

    return () => {
      ctrl.dispose();
      controllerRef.current = null;
    };
  }, []);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      controllerRef.current?.setMuted(next);
      return next;
    });
  }, []);

  // Global M shortcut for audio mute toggle
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'm' || e.key === 'M') {
        toggleMute();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggleMute]);

  const handleStart = useCallback(() => {
    controllerRef.current?.startGame(false);
  }, []);

  const handleContinueEndless = useCallback(() => {
    controllerRef.current?.continueEndless();
  }, []);

  const handleResume = useCallback(() => {
    controllerRef.current?.setPaused(false);
  }, []);

  const handlePause = useCallback(() => {
    controllerRef.current?.setPaused(true);
  }, []);

  const handleReturnTitle = useCallback(() => {
    controllerRef.current?.returnToTitle();
  }, []);

  return (
    <div className="fixed inset-0 z-50 w-screen h-screen bg-[#eef6f5] text-[#144338] overflow-hidden select-none">
      {/* Isolated Full-Viewport 3D Game Canvas */}
      <div
        ref={mountRef}
        className="absolute inset-0 w-full h-full"
        aria-label="Paramecia Drift 3D Interactive Game"
      />

      {/* =================================================================== */}
      {/* TITLE SCREEN (Live-World Pan + Bespoke SVG Lockup + Primary CTA)    */}
      {/* =================================================================== */}
      {hud.phase === 'title' && (
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-6 md:p-9">
          {/* Minimal Perimeter Utility Row (Top-Right Only — No Website Navbar) */}
          <div className="flex items-start justify-between">
            <div className="text-[11px] font-mono tracking-wider uppercase text-[#1f4d3f] bg-[#F8F9FA]/90 border border-[#144338]/15 rounded px-3 py-1.5">
              felix.null · SG-11 Net-Zero · Everything Is Sentient
            </div>

            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                className="inline-flex items-center justify-center w-9 h-9 rounded border border-[#144338]/20 bg-[#F8F9FA]/92 text-[#144338] hover:border-[#144338] transition-colors cursor-pointer"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={onOpenAtlas}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded border border-[#145244]/25 bg-[#F8F9FA]/94 text-[#144338] hover:bg-[#145244] hover:text-[#F8F9FA] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Compass className="w-3.5 h-3.5 text-[#d4af37]" />
                <span>Open Aeiloria Atlas</span>
              </button>
            </div>
          </div>

          {/* Center-Top Bespoke Inline SVG Title Lockup Over Calm Negative Space */}
          <div className="flex flex-col items-center text-center -mt-12 md:-mt-16">
            <svg
              viewBox="0 0 640 168"
              className="w-[min(560px,88vw)] h-auto drop-shadow-[0_6px_18px_rgba(238,246,245,0.92)]"
              role="img"
              aria-label="Paramecia Drift"
            >
              {/* Harmonic Crest Ornament */}
              <g transform="translate(320 26)">
                <line x1="-130" y1="0" x2="-24" y2="0" stroke="#8a6c16" strokeWidth="1.2" opacity="0.65" />
                <line x1="24" y1="0" x2="130" y2="0" stroke="#8a6c16" strokeWidth="1.2" opacity="0.65" />
                <polygon
                  points="0,-13 11,0 0,13 -11,0"
                  fill="#d4af37"
                  stroke="#144338"
                  strokeWidth="1.4"
                />
                <circle cx="0" cy="0" r="3.4" fill="#F8F9FA" />
                <circle cx="-18" cy="0" r="2.2" fill="#00a8c6" />
                <circle cx="18" cy="0" r="2.2" fill="#e04098" />
              </g>

              {/* Main Engraved Serif Title */}
              <text
                x="320"
                y="94"
                textAnchor="middle"
                fill="#144338"
                fontFamily="Georgia, 'Times New Roman', serif"
                fontSize="56"
                fontWeight="700"
                letterSpacing="4"
              >
                PARAMECIA DRIFT
              </text>

              {/* Subtitle Hairline */}
              <text
                x="320"
                y="130"
                textAnchor="middle"
                fill="#204a3e"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                fontSize="13.5"
                letterSpacing="3.2"
              >
                AEILORIA BIO-VESSEL HARMONIC RUN · TRIQUEL ↔ WHISPERWOODS
              </text>

              {/* Twin Wave Flourish */}
              <path
                d="M170 150 Q245 142 320 150 T470 150"
                fill="none"
                stroke="#00a8c6"
                strokeWidth="2"
                strokeLinecap="round"
                opacity="0.8"
              />
            </svg>

            <div className="pointer-events-auto mt-4 flex flex-col items-center gap-3">
              <button
                type="button"
                onClick={handleStart}
                className="inline-flex items-center gap-2.5 px-8 py-3.5 rounded-md bg-[#145244] text-[#F8F9FA] text-sm font-semibold tracking-wide shadow-[0_12px_28px_rgba(20,82,68,0.28)] border border-[#d4af37]/75 hover:bg-[#1a6655] transition-transform active:scale-[0.98] cursor-pointer"
              >
                <Play className="w-4 h-4 text-[#d4af37] fill-[#d4af37]" />
                <span>Start Voyage</span>
              </button>

              {hud.bestScore > 0 && (
                <div className="text-xs font-mono tabular-nums text-[#204a3e] bg-[#F8F9FA]/88 px-3 py-1 rounded border border-[#144338]/15">
                  Best Resonance: {hud.bestScore.toLocaleString()}
                </div>
              )}
            </div>
          </div>

          {/* Single Flat Control-Hint Line */}
          <div className="flex justify-center">
            <div className="rounded bg-[#F8F9FA]/92 border border-[#144338]/18 px-4 py-2 text-xs font-mono text-[#1f4238] text-center">
              WASD / Arrows Steer · Space ConsentSignal Pulse · Shift Phase-Dash · Esc Pause · M Mute
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* PLAYING HUD (>88% Unobstructed Playfield, Zero backdrop-filter)     */}
      {/* =================================================================== */}
      {hud.phase === 'playing' && (
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-4 md:p-6">
          {/* Top Perimeter Status Clusters */}
          <div className="flex items-start justify-between gap-4">
            {/* Top-Left: Shields + Planetary Harmony Counter */}
            <div className="rounded-md border border-[#144338]/20 bg-[#F8F9FA]/94 px-3.5 py-2.5 shadow-[0_6px_18px_rgba(20,67,56,0.12)] space-y-1.5">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1" aria-label={`Shields: ${hud.shields} of ${hud.maxShields}`}>
                  {Array.from({ length: hud.maxShields }).map((_, idx) => (
                    <ShieldPetalIcon key={idx} filled={idx < hud.shields} />
                  ))}
                </div>
                <span className="text-[11px] font-mono tabular-nums text-[#8a6c16] font-semibold">
                  WAVE {hud.wave}
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className="text-[#4a695f]">Harmonized:</span>
                <span className="font-mono tabular-nums font-bold text-[#144338]">
                  {hud.planetsHarmonized}
                  {hud.endless ? '' : ` / ${hud.targetPlanets}`}
                </span>
              </div>
              <div className="text-[10px] font-mono text-[#38594f] max-w-[210px] truncate">
                {hud.currentPlanetLabel}
              </div>
            </div>

            {/* Center Wave Banner (Transient, Non-Blocking) */}
            {hud.bannerText && (
              <div className="hidden sm:block rounded-md border border-[#d4af37]/70 bg-[#145244]/95 text-[#F8F9FA] px-4 py-2 text-xs font-serif tracking-wide shadow-md">
                {hud.bannerText}
              </div>
            )}

            {/* Top-Right: Score, Combo, Mute & Pause */}
            <div className="flex items-start gap-2">
              <div className="rounded-md border border-[#144338]/20 bg-[#F8F9FA]/94 px-3.5 py-2 text-right shadow-[0_6px_18px_rgba(20,67,56,0.12)]">
                <div className="text-[10px] font-mono uppercase tracking-wider text-[#4a695f]">
                  Resonance
                </div>
                <div className="font-mono tabular-nums text-xl font-bold text-[#144338] leading-tight">
                  {hud.score.toLocaleString()}
                </div>
                <div className="text-[11px] font-mono tabular-nums text-[#8a6c16]">
                  {hud.combo > 1 ? `Chain ×${hud.combo}` : `Best ${hud.bestScore.toLocaleString()}`}
                </div>
              </div>

              <div className="pointer-events-auto flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={handlePause}
                  aria-label="Pause game"
                  className="inline-flex items-center justify-center w-9 h-9 rounded border border-[#145244]/25 bg-[#F8F9FA]/94 text-[#144338] hover:bg-[#145244] hover:text-[#F8F9FA] transition-colors cursor-pointer"
                >
                  <Pause className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                  className="inline-flex items-center justify-center w-9 h-9 rounded border border-[#145244]/25 bg-[#F8F9FA]/94 text-[#144338] hover:bg-[#145244] hover:text-[#F8F9FA] transition-colors cursor-pointer"
                >
                  {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          {/* Bottom-Center Slim Action Charge Bars */}
          <div className="flex items-end justify-center gap-3">
            <button
              type="button"
              onClick={() => controllerRef.current?.triggerPulse()}
              className="pointer-events-auto w-44 rounded border border-[#144338]/20 bg-[#F8F9FA]/92 px-3 py-2 text-left cursor-pointer hover:border-[#00a8c6] transition-colors"
            >
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="font-semibold text-[#144338]">ConsentSignal</span>
                <span className="text-[#4a695f]">Space</span>
              </div>
              <div className="mt-1.5 h-1.5 w-full rounded bg-[#144338]/12 overflow-hidden">
                <div
                  className="h-full bg-[#00a8c6]"
                  style={{ width: `${Math.round(hud.pulseReady * 100)}%` }}
                />
              </div>
            </button>

            <button
              type="button"
              onClick={() => controllerRef.current?.triggerDash()}
              className="pointer-events-auto w-44 rounded border border-[#144338]/20 bg-[#F8F9FA]/92 px-3 py-2 text-left cursor-pointer hover:border-[#d4af37] transition-colors"
            >
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="font-semibold text-[#144338]">Phase-Dash</span>
                <span className="text-[#4a695f]">Shift</span>
              </div>
              <div className="mt-1.5 h-1.5 w-full rounded bg-[#144338]/12 overflow-hidden">
                <div
                  className="h-full bg-[#d4af37]"
                  style={{ width: `${Math.round(hud.dashReady * 100)}%` }}
                />
              </div>
            </button>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* PAUSE / VICTORY / GAME OVER MODAL                                   */}
      {/* =================================================================== */}
      {(hud.phase === 'paused' || hud.phase === 'victory' || hud.phase === 'gameover') && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#174857]/45 p-6">
          <div className="w-full max-w-md rounded-md border border-[#d4af37]/60 bg-[#F8F9FA] text-[#144338] p-6 shadow-[0_20px_50px_rgba(20,67,56,0.35)] space-y-5">
            <div className="text-center space-y-1">
              <div className="text-[11px] font-mono uppercase tracking-widest text-[#8a6c16]">
                {hud.phase === 'paused'
                  ? 'Voyage Paused'
                  : hud.phase === 'victory'
                  ? '13th Virtue Resonance Achieved'
                  : 'ReEntryCheck Calibration Pause'}
              </div>
              <h2 className="font-serif text-3xl font-bold text-[#144338]">
                {hud.phase === 'paused'
                  ? 'Paramecia Drift'
                  : hud.phase === 'victory'
                  ? 'All 13 Worlds Harmonized'
                  : 'Harmonic Shield Depleted'}
              </h2>
              <p className="text-xs text-[#3d5950] leading-relaxed">
                {hud.phase === 'paused'
                  ? 'Paramecia holds the current steady until you resume.'
                  : hud.phase === 'victory'
                  ? 'Planets P01–P13 are phase-locked in SG-11 net-zero equilibrium across Triquel, Whisperwoods, and Andromeda M31*.'
                  : 'Your Living Bio-Vessel safely drifted back to Triquel Sanctuary under felix.null ReEntryCheck.'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-center">
              <div className="rounded border border-[#dce5e1] bg-[#FFFFFF] px-3 py-2.5">
                <div className="text-[10px] font-mono uppercase text-[#526e65]">Resonance</div>
                <div className="font-mono tabular-nums text-xl font-bold text-[#144338]">
                  {hud.score.toLocaleString()}
                </div>
              </div>
              <div className="rounded border border-[#dce5e1] bg-[#FFFFFF] px-3 py-2.5">
                <div className="text-[10px] font-mono uppercase text-[#526e65]">Best</div>
                <div className="font-mono tabular-nums text-xl font-bold text-[#8a6c16]">
                  {hud.bestScore.toLocaleString()}
                </div>
              </div>
              <div className="rounded border border-[#dce5e1] bg-[#FFFFFF] px-3 py-2.5">
                <div className="text-[10px] font-mono uppercase text-[#526e65]">Worlds Harmonized</div>
                <div className="font-mono tabular-nums text-lg font-semibold text-[#144338]">
                  {hud.planetsHarmonized}
                  {hud.endless ? '' : ` / ${hud.targetPlanets}`}
                </div>
              </div>
              <div className="rounded border border-[#dce5e1] bg-[#FFFFFF] px-3 py-2.5">
                <div className="text-[10px] font-mono uppercase text-[#526e65]">Peak Chain</div>
                <div className="font-mono tabular-nums text-lg font-semibold text-[#00869e]">
                  ×{Math.max(1, hud.maxCombo)}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              {hud.phase === 'paused' && (
                <button
                  type="button"
                  onClick={handleResume}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-[#145244] text-[#F8F9FA] text-sm font-medium hover:bg-[#1a6655] transition-colors cursor-pointer"
                >
                  <Play className="w-4 h-4 text-[#d4af37]" />
                  <span>Resume Voyage</span>
                </button>
              )}

              {hud.phase === 'victory' && (
                <button
                  type="button"
                  onClick={handleContinueEndless}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-[#145244] text-[#F8F9FA] text-sm font-medium hover:bg-[#1a6655] transition-colors cursor-pointer"
                >
                  <Play className="w-4 h-4 text-[#d4af37]" />
                  <span>Continue Endless Harmonics</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleStart}
                className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded text-sm font-medium transition-colors cursor-pointer ${
                  hud.phase === 'gameover'
                    ? 'bg-[#145244] text-[#F8F9FA] hover:bg-[#1a6655]'
                    : 'border border-[#145244]/25 bg-[#FFFFFF] text-[#144338] hover:bg-[#edf3f1]'
                }`}
              >
                <RotateCcw className="w-4 h-4 text-[#8a6c16]" />
                <span>{hud.phase === 'gameover' ? 'Retry Voyage (Enter)' : 'Restart Run'}</span>
              </button>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleReturnTitle}
                  className="px-3 py-2 rounded border border-[#dce5e1] bg-[#FFFFFF] text-xs font-medium text-[#244038] hover:border-[#144338] transition-colors cursor-pointer"
                >
                  Title Screen
                </button>
                <button
                  type="button"
                  onClick={onOpenAtlas}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded border border-[#dce5e1] bg-[#FFFFFF] text-xs font-medium text-[#244038] hover:border-[#144338] transition-colors cursor-pointer"
                >
                  <Compass className="w-3.5 h-3.5 text-[#8a6c16]" />
                  <span>Aeiloria Atlas</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
