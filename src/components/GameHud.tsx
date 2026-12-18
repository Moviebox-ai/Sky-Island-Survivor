import React, { useEffect, useState } from 'react';
import { Backpack, FlaskConical, Pause, RotateCcw, Settings, Swords, Volume2, VolumeX } from 'lucide-react';
import type { HudSnapshot } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onRestart: () => void;
  onAttack: () => void;
  onPotion: () => void;
  onOpenInventory: () => void;
  onOpenSettings: () => void;
  isWideStage?: boolean;
  compact?: boolean;
  hudButtonScale?: number;
}

const CRYSTAL_COLORS = [
  '#38bdf8',
  '#34d399',
  '#f472b6',
  '#60a5fa',
  '#fbbf24',
  '#22d3ee',
  '#f43f5e',
  '#facc15',
  '#818cf8',
  '#a78bfa',
];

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
  onAttack,
  onPotion,
  onOpenInventory,
  onOpenSettings,
  isWideStage = true,
  compact = false,
  hudButtonScale = 1.05,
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
  const clampedHudScale = Math.max(0.85, Math.min(1.45, hudButtonScale));
  const hudBtnPx = Math.round((compact ? 42 : 44) * clampedHudScale);
  const hudIconPx = Math.max(16, Math.round(hudBtnPx * 0.42));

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
      <div
        className={`flex items-start justify-between ${
          compact ? 'gap-2 p-2.5' : 'gap-2 sm:gap-3 p-2.5 sm:p-5'
        }`}
      >
        {/* Top-Left Cluster: Vitality + Island + Score */}
        <div
          className={`hud-panel rounded-lg ${
            compact
              ? 'px-3 py-1.5 min-w-[205px] max-w-[245px]'
              : isWideStage
                ? 'px-3.5 py-2.5 min-w-[235px]'
                : 'px-3 py-2 flex-1 max-w-[198px]'
          }`}
        >
          <div className="flex items-baseline justify-between gap-2 mb-1">
            <span className="text-[11px] font-semibold tracking-wider uppercase text-slate-300">
              Vitality
            </span>
            <span className="font-mono-num text-xs sm:text-sm font-bold text-white">
              {hud.hp} / {hud.maxHp}
            </span>
          </div>

          <div className="relative h-2 w-full rounded-full bg-slate-900/90 overflow-hidden border border-white/10">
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

          <div className="mt-1.5 flex items-center justify-between gap-2 text-xs text-slate-300">
            <div className="truncate">
              <span className="text-slate-400">Island </span>
              <span className="font-mono-num font-semibold text-white">
                {hud.islandId}/{hud.totalIslands}
              </span>
              {isWideStage && (
                <span className="text-slate-300"> · {hud.islandName}</span>
              )}
            </div>
          </div>

          <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-300">
            <span>
              Score <strong className="font-mono-num text-amber-300">{hud.score}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Relics{' '}
              <strong className="font-mono-num text-yellow-200">
                {hud.relicCount}/{hud.totalRelics}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-num text-slate-200">{formatTime(hud.elapsedSeconds)}</span>
          </div>

          {hud.isGliding && (
            <div className="mt-1 text-[10px] font-semibold tracking-wider uppercase text-sky-300">
              Sky Glider Active
            </div>
          )}
        </div>

        {/* Top-Center Cluster: 5 Sky Crystal Sockets + Objective */}
        {isWideStage && (
          <div
            className={`flex flex-col items-center hud-panel rounded-lg ${
              compact ? 'gap-1 px-3 py-1.5' : 'gap-1.5 px-4 py-2.5'
            }`}
          >
            <div
              className="flex items-center gap-1"
              aria-label={`Crystals collected ${hud.crystalCount} of ${hud.totalCrystals}`}
            >
              {hud.crystalsCollected.map((collected, idx) => {
                const color = CRYSTAL_COLORS[idx] ?? '#38bdf8';
                return (
                  <svg
                    key={idx}
                    viewBox="0 0 24 24"
                    className={compact ? 'w-3.5 h-3.5' : 'w-4 h-4 sm:w-[18px] sm:h-[18px]'}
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
              <span className="ml-1.5 font-mono-num text-xs sm:text-sm font-bold text-white">
                {hud.crystalCount}/{hud.totalCrystals}
              </span>
            </div>
            <div className="text-[11px] font-medium text-sky-200 tracking-wide">
              {hud.portalUnlocked
                ? hud.bossDefeated ? 'Portal Awakened · Reach the Summit Gate' : 'Crystals gathered · Defeat the Sky Warden'
                : `Gather ${hud.totalCrystals} Sky Crystals to Open Portal`}
            </div>
          </div>
        )}

        {/* Combat status */}
        <div className="hidden sm:flex flex-col gap-1 hud-panel rounded-lg px-3 py-2 text-[11px] text-slate-200">
          <span>Weapon <strong className="text-amber-200">{hud.weaponName}</strong></span>
          <span>Potions <strong className="text-emerald-300">{hud.healingPotions}</strong> · F Attack · H Heal</span>
        </div>

        {/* Top-Right Utility Controls */}
        <div className="flex items-center gap-2 pointer-events-auto shrink-0">
          <button
            type="button"
            tabIndex={-1}
            aria-label="Open inventory"
            title="Inventory"
            onClick={(e) => { e.currentTarget.blur(); onOpenInventory(); }}
            style={{ width: `${hudBtnPx}px`, height: `${hudBtnPx}px` }}
            className="rounded-lg hud-panel hover:bg-amber-900/80 flex items-center justify-center text-amber-200 transition-colors cursor-pointer"
          >
            <Backpack style={{ width: `${hudIconPx}px`, height: `${hudIconPx}px` }} />
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Attack (F)"
            title="Attack (F)"
            onClick={(e) => { e.currentTarget.blur(); onAttack(); }}
            style={{ width: `${hudBtnPx}px`, height: `${hudBtnPx}px` }}
            className="rounded-lg hud-panel hover:bg-rose-900/80 flex items-center justify-center text-rose-200 transition-colors cursor-pointer"
          >
            <Swords style={{ width: `${hudIconPx}px`, height: `${hudIconPx}px` }} />
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label={`Use healing potion (${hud.healingPotions} left)`}
            title="Heal (H)"
            onClick={(e) => { e.currentTarget.blur(); onPotion(); }}
            style={{ width: `${hudBtnPx}px`, height: `${hudBtnPx}px` }}
            className="rounded-lg hud-panel hover:bg-emerald-900/80 flex items-center justify-center text-emerald-200 transition-colors cursor-pointer"
          >
            <FlaskConical style={{ width: `${hudIconPx}px`, height: `${hudIconPx}px` }} />
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label={muted ? 'Unmute audio (M)' : 'Mute audio (M)'}
            title={muted ? 'Unmute (M)' : 'Mute (M)'}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            style={{ width: `${hudBtnPx}px`, height: `${hudBtnPx}px` }}
            className="rounded-lg hud-panel hover:bg-slate-800/95 flex items-center justify-center text-slate-100 transition-colors cursor-pointer"
          >
            {muted ? (
              <VolumeX style={{ width: `${hudIconPx}px`, height: `${hudIconPx}px` }} className="text-rose-400" />
            ) : (
              <Volume2 style={{ width: `${hudIconPx}px`, height: `${hudIconPx}px` }} />
            )}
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
            style={{ width: `${hudBtnPx}px`, height: `${hudBtnPx}px` }}
            className="rounded-lg hud-panel hover:bg-slate-800/95 flex items-center justify-center text-slate-100 transition-colors cursor-pointer"
          >
            <Settings style={{ width: `${hudIconPx}px`, height: `${hudIconPx}px` }} />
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
            style={{ width: `${hudBtnPx}px`, height: `${hudBtnPx}px` }}
            className="rounded-lg hud-panel hover:bg-slate-800/95 flex items-center justify-center text-slate-100 transition-colors cursor-pointer"
          >
            <RotateCcw style={{ width: `${hudIconPx}px`, height: `${hudIconPx}px` }} />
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
            style={{ width: `${hudBtnPx}px`, height: `${hudBtnPx}px` }}
            className="rounded-lg hud-panel hover:bg-slate-800/95 flex items-center justify-center text-slate-100 transition-colors cursor-pointer"
          >
            <Pause style={{ width: `${hudIconPx}px`, height: `${hudIconPx}px` }} />
          </button>
        </div>
      </div>

      {/* Compact Mobile Crystal Row (only when stage width is narrow) */}
      {!isWideStage && (
        <div className="flex justify-center px-3 -mt-1">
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
      )}

      {/* Final boss health display */}
      {hud.bossActive && (
        <div className="absolute top-24 left-1/2 -translate-x-1/2 w-[min(420px,72vw)] hud-panel rounded-lg px-4 py-2">
          <div className="flex items-center justify-between text-[11px] font-bold tracking-wider text-violet-100 mb-1">
            <span>{hud.bossName}</span>
            <span className="font-mono-num">{Math.ceil(hud.bossHealth)} / {hud.bossMaxHealth}</span>
          </div>
          <div className="h-2 rounded-full bg-slate-950/90 overflow-hidden border border-white/15">
            <div className="h-full bg-gradient-to-r from-violet-600 to-fuchsia-400 transition-all duration-150" style={{ width: `${Math.max(0, hud.bossHealth / hud.bossMaxHealth * 100)}%` }} />
          </div>
        </div>
      )}

      {/* Non-blocking Event Banner */}
      {hud.bannerText && (
        <div className={`${compact ? 'mt-1.5' : 'mt-3'} flex justify-center px-4`}>
          <div className="hud-panel rounded-lg px-4 py-1.5 text-xs sm:text-sm font-semibold text-amber-200 tracking-wide">
            {hud.bannerText}
          </div>
        </div>
      )}
    </div>
  );
};
