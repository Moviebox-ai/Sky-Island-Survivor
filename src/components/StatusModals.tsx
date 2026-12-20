import React from 'react';
import { Award, Gift, Home, Move, Play, RotateCcw, Settings } from 'lucide-react';
import type { HudSnapshot, RunSummary } from '../game/types';
import { TOTAL_ISLANDS } from '../game/worldData';

function formatClock(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds));
  const m = Math.floor(whole / 60);
  const s = whole % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

interface PauseModalProps {
  hud: HudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onOpenSettings: () => void;
  onOpenCustomizer?: () => void;
  onTitle: () => void;
  compact?: boolean;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  hud,
  onResume,
  onRestart,
  onOpenSettings,
  onOpenCustomizer,
  onTitle,
  compact = false,
}) => {
  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center p-3 sm:p-4 bg-slate-950/65"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
    >
      <div
        className={`hud-panel rounded-xl w-full max-h-[94%] overflow-y-auto text-center animate-modal-enter ${
          compact ? 'max-w-md p-4' : 'max-w-sm p-5 sm:p-6'
        }`}
      >
        <h2
          id="pause-title"
          className={`font-display font-bold text-white ${
            compact ? 'text-xl mb-0.5' : 'text-2xl mb-1'
          }`}
        >
          Journey Paused
        </h2>
        <p className={`text-xs text-slate-300 ${compact ? 'mb-3' : 'mb-5'}`}>
          Island {hud.islandId} · {hud.islandName}
        </p>

        <div
          className={`grid grid-cols-3 gap-2.5 text-left bg-slate-900/75 rounded-lg ${
            compact ? 'mb-3 p-2.5' : 'mb-6 p-3.5'
          }`}
        >
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Crystals</div>
            <div className="font-mono-num text-sm sm:text-base font-bold text-sky-300">
              {hud.crystalCount}/{hud.totalCrystals}
            </div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Relics</div>
            <div className="font-mono-num text-sm sm:text-base font-bold text-yellow-300">
              {hud.relicCount}/{hud.totalRelics}
            </div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Score</div>
            <div className="font-mono-num text-sm sm:text-base font-bold text-amber-300">
              {hud.score}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className={`w-full inline-flex items-center justify-center gap-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm cursor-pointer ${
              compact ? 'py-2.5' : 'py-3'
            }`}
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Resume</span>
          </button>

          <div className={compact ? 'grid grid-cols-2 gap-2' : 'flex flex-col gap-2.5'}>
            <button
              type="button"
              onClick={onRestart}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 font-medium text-xs sm:text-sm cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
              <span>Restart</span>
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 font-medium text-xs sm:text-sm cursor-pointer"
            >
              <Settings className="w-4 h-4 shrink-0" />
              <span>Settings</span>
            </button>

            {onOpenCustomizer && (
              <button
                type="button"
                onClick={onOpenCustomizer}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/35 text-sky-200 font-medium text-xs sm:text-sm cursor-pointer"
              >
                <Move className="w-4 h-4 shrink-0" />
                <span>Customize Buttons</span>
              </button>
            )}

            <button
              type="button"
              onClick={onTitle}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg border border-white/15 hover:bg-slate-800/70 text-slate-200 font-medium text-xs sm:text-sm cursor-pointer"
            >
              <Home className="w-4 h-4 shrink-0" />
              <span>Main Menu</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface OutcomeModalProps {
  summary: RunSummary;
  onPlayAgain: () => void;
  onContinueCheckpoint?: () => void;
  onTitle: () => void;
  canReviveWithAd?: boolean;
  onReviveWithAd?: () => void;
  canDoubleRewardWithAd?: boolean;
  onDoubleRewardWithAd?: () => void;
  onOpenLeaderboards?: () => void;
}

export const OutcomeModal: React.FC<OutcomeModalProps> = ({
  summary,
  onPlayAgain,
  onContinueCheckpoint,
  onTitle,
  canReviveWithAd = false,
  onReviveWithAd,
  canDoubleRewardWithAd = false,
  onDoubleRewardWithAd,
  onOpenLeaderboards,
}) => {
  const isVictory = summary.outcome === 'victory';

  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70"
      role="dialog"
      aria-modal="true"
      aria-labelledby="outcome-title"
    >
      <div className="hud-panel rounded-xl w-full max-w-md max-h-[94%] overflow-y-auto p-5 sm:p-7 text-center animate-modal-enter">
        <div
          className={`text-xs font-semibold uppercase tracking-widest mb-1.5 ${
            isVictory ? 'text-emerald-300' : 'text-rose-300'
          }`}
        >
          {isVictory ? (summary.level === 2 ? 'Ancient Gate Restored' : 'Portal Escaped') : 'Journey Interrupted'}
        </div>

        <h2 id="outcome-title" className="font-display text-3xl font-bold text-white mb-2">
          {isVictory ? (summary.level === 2 ? 'Ancient Realm Restored' : 'Sky World Escaped') : 'Journey Interrupted'}
        </h2>

        <p className="text-sm text-slate-300 mb-5">
          {isVictory
            ? (summary.level === 2
                ? `You gathered all ${summary.totalCrystals} Ancient Runes and restored the Ancient Jungle Realm.`
                : `You harmonized all ${summary.totalCrystals} sky crystals across every sky land and crossed the summit gate.`)
            : `Level ${summary.level} · ${summary.environmentName} — Island ${summary.islandReached}/${TOTAL_ISLANDS} (${summary.islandName}), ${summary.crystalsCount} of ${summary.totalCrystals} collectibles.`}
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-6 bg-slate-900/80 rounded-lg p-3.5 text-left">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Score</div>
            <div className="font-mono-num text-lg font-bold text-amber-300">{summary.score}</div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Best</div>
            <div className="font-mono-num text-lg font-bold text-white">{summary.bestScore}</div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Relics</div>
            <div className="font-mono-num text-lg font-bold text-yellow-300">
              {summary.relicsCount}/{summary.totalRelics}
            </div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">
              {isVictory ? 'Time' : 'Sky Land'}
            </div>
            <div className="font-mono-num text-lg font-bold text-sky-300">
              {isVictory
                ? formatClock(summary.elapsedSeconds)
                : `${summary.islandReached}/${TOTAL_ISLANDS}`}
            </div>
          </div>
        </div>

        {summary.isNewBest && (
          <div className="mb-4 text-xs font-semibold text-amber-300">
            New Personal Best Score
          </div>
        )}

        {(canReviveWithAd && onReviveWithAd) && (
          <button type="button" onClick={onReviveWithAd} className="mb-2 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-emerald-300/30 bg-emerald-500/15 px-4 py-2.5 text-sm font-bold text-emerald-100 hover:bg-emerald-500/25">
            <Gift size={16} /> Watch ad · Revive once this run
          </button>
        )}
        {(canDoubleRewardWithAd && onDoubleRewardWithAd) && (
          <button type="button" onClick={onDoubleRewardWithAd} className="mb-2 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-amber-300/30 bg-amber-500/15 px-4 py-2.5 text-sm font-bold text-amber-100 hover:bg-amber-500/25">
            <Gift size={16} /> Watch ad · Double +5 Sky Shards
          </button>
        )}
        {onOpenLeaderboards && (
          <button type="button" onClick={onOpenLeaderboards} className="mb-3 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-sky-300/20 bg-sky-500/10 px-4 py-2 text-xs font-semibold text-sky-100 hover:bg-sky-500/20">
            <Award size={15} /> Records & Achievements
          </button>
        )}

        <div className="flex flex-col sm:flex-row gap-2.5">
          {!isVictory && onContinueCheckpoint && (
            <button
              type="button"
              data-start="true"
              onClick={onContinueCheckpoint}
              className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Continue · Land {summary.islandReached}</span>
            </button>
          )}

          <button
            type="button"
            data-start={isVictory || !onContinueCheckpoint ? 'true' : undefined}
            onClick={onPlayAgain}
            className={`flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg font-semibold text-sm cursor-pointer ${
              isVictory || !onContinueCheckpoint
                ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-100 font-medium'
            }`}
          >
            <RotateCcw className="w-4 h-4" />
            <span>{isVictory ? 'Play Again' : 'New Run'}</span>
          </button>

          <button
            type="button"
            onClick={onTitle}
            className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 font-medium text-sm cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>Main Menu</span>
          </button>
        </div>
      </div>
    </div>
  );
};
