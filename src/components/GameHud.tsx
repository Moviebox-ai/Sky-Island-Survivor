import React, { useEffect, useState } from 'react';
import { Pause, RotateCcw, Settings, Volume2, VolumeX } from 'lucide-react';
import type { HudSnapshot } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onRestart: () => void;
  onOpenSettings: () => void;
}

const CRYSTAL_COLORS = ['#38bdf8', '#34d399', '#60a5fa', '#fbbf24', '#a78bfa'];

function formatTime(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds));
  const m = Math.floor(whole / 60);
  const s = whole % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  muted,
  onToggleMute,
  onPause,
  onRestart,
  onOpenSettings,
}) => {
  const [ghostHp, setGhostHp] = useState(hud.hp);

  useEffect(() => {
    if (hud.hp >= ghostHp) {
      setGhostHp(hud.hp);
      return;
    }
    const timer = window.setTimeout(() => {
      setGhostHp(hud.hp);
    }, 340);
    return () => window.clearTimeout(timer);
  }, [hud.hp, ghostHp]);

  const hpPct = Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100));
  const ghostPct = Math.max(hpPct, Math.min(100, (ghostHp / hud.maxHp) * 100));
  const isCriticalHp = hud.hp > 0 && hud.hp <= 35;

  return (
    <div className="absolute inset-0 z-20 pointer-events-none">
      {/* Peripheral critical low-HP red edge vignette */}
      {isCriticalHp && (
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            boxShadow: 'inset 0 0 90px rgba(225, 29, 72, 0.45)',
          }}
        />
      )}

      {/* Top Perimeter Row */}
      <div className="flex items-start justify-between gap-2 sm:gap-3 p-2.5 sm:p-5">
        {/* Top-Left Cluster: Vitality + Island + Score */}
        <div className="hud-panel rounded-lg px-3 py-2 sm:px-3.5 sm:py-2.5 flex-1 max-w-[198px] sm:flex-none sm:min-w-[235px]">
          <div className="flex items-baseline justify-between gap-2 mb-1.5">
            <span className="text-[11px] font-semibold tracking-wider uppercase text-slate-300">
              Vitality
            </span>
            <span className="font-mono-num text-xs sm:text-sm font-bold text-white">
              {hud.hp} / {hud.maxHp}
            </span>
          </div>

          <div className="relative h-2.5 w-full rounded-full bg-slate-900/90 overflow-hidden border border-white/10">
            <div
              className="absolute inset-y-0 left-0 bg-rose-400/60 transition-all duration-300"
              style={{ width: `${ghostPct}%` }}
            />
            <div
              className={`absolute inset-y-0 left-0 transition-all duration-150 ${
                isCriticalHp ? 'bg-rose-500' : 'bg-emerald-400'
              }`}
              style={{ width: `${hpPct}%` }}
            />
          </div>

          <div className="mt-2 flex items-center justify-between gap-2 text-xs text-slate-300">
            <div className="truncate">
              <span className="text-slate-400">Island </span>
              <span className="font-mono-num font-semibold text-white">
                {hud.islandId}/{hud.totalIslands}
              </span>
              <span className="hidden sm:inline text-slate-300"> · {hud.islandName}</span>
            </div>
          </div>

          <div className="mt-1 flex items-center gap-2 sm:gap-3 text-[11px] sm:text-xs text-slate-300">
            <span>
              Score <strong className="font-mono-num text-amber-300">{hud.score}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Best <strong className="font-mono-num text-slate-100">{hud.bestScore}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num text-slate-200">{formatTime(hud.elapsedSeconds)}</span>
          </div>
        </div>

        {/* Top-Center Cluster: 5 Sky Crystal Sockets + Objective */}
        <div className="hidden sm:flex flex-col items-center gap-1.5 hud-panel rounded-lg px-4 py-2.5">
          <div className="flex items-center gap-2" aria-label={`Crystals collected ${hud.crystalCount} of ${hud.totalCrystals}`}>
            {hud.crystalsCollected.map((collected, idx) => {
              const color = CRYSTAL_COLORS[idx] ?? '#38bdf8';
              return (
                <svg
                  key={idx}
                  viewBox="0 0 24 24"
                  className="w-6 h-6"
                  aria-hidden="true"
                >
                  <path
                    d="M12 2 L19 10 L12 22 L5 10 Z"
                    fill={collected ? color : 'rgba(15, 23, 42, 0.85)'}
                    stroke={collected ? '#ffffff' : 'rgba(148, 163, 184, 0.55)'}
                    strokeWidth="1.6"
                  />
                  {collected && (
                    <path d="M12 2 L19 10 L12 13 Z" fill="#ffffff" opacity="0.45" />
                  )}
                </svg>
              );
            })}
            <span className="ml-1.5 font-mono-num text-sm font-bold text-white">
              {hud.crystalCount}/{hud.totalCrystals}
            </span>
          </div>
          <div className="text-[11px] font-medium text-sky-200 tracking-wide">
            {hud.portalUnlocked
              ? 'Portal Awakened · Reach the Summit Gate'
              : 'Gather 5 Sky Crystals to Open Portal'}
          </div>
        </div>

        {/* Top-Right Utility Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto shrink-0">
          <button
            type="button"
            tabIndex={-1}
            aria-label={muted ? 'Unmute audio (M)' : 'Mute audio (M)'}
            title={muted ? 'Unmute (M)' : 'Mute (M)'}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg hud-panel hover:bg-slate-800/95 flex items-center justify-center text-slate-100 transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Open Settings"
            title="Settings"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenSettings();
            }}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg hud-panel hover:bg-slate-800/95 flex items-center justify-center text-slate-100 transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Restart Run (R)"
            title="Restart (R)"
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg hud-panel hover:bg-slate-800/95 flex items-center justify-center text-slate-100 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Pause Game (Esc)"
            title="Pause (Esc)"
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg hud-panel hover:bg-slate-800/95 flex items-center justify-center text-slate-100 transition-colors cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Compact Mobile Crystal Row (only on narrow screens) */}
      <div className="flex sm:hidden justify-center px-3 -mt-1">
        <div className="hud-panel rounded-lg px-3 py-1.5 flex items-center gap-2">
          <span className="font-mono-num text-xs font-semibold text-sky-200">
            Crystals {hud.crystalCount}/{hud.totalCrystals}
          </span>
          <span aria-hidden="true" className="text-slate-400">·</span>
          <span className="text-xs text-slate-200">
            {hud.portalUnlocked ? 'Enter Portal!' : hud.islandName}
          </span>
        </div>
      </div>

      {/* Non-blocking Event Banner */}
      {hud.bannerText && (
        <div className="mt-3 flex justify-center px-4">
          <div className="hud-panel rounded-lg px-4 py-1.5 text-xs sm:text-sm font-semibold text-amber-200 tracking-wide">
            {hud.bannerText}
          </div>
        </div>
      )}
    </div>
  );
};
