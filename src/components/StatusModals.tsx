import React from 'react';
import { Home, Play, RotateCcw, Settings } from 'lucide-react';
import type { HudSnapshot, RunSummary } from '../game/types';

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
  onTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  hud,
  onResume,
  onRestart,
  onOpenSettings,
  onTitle,
}) => {
  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center p-3 sm:p-4 bg-slate-950/65"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
    >
      <div className="hud-panel rounded-xl w-full max-w-sm max-h-[94%] overflow-y-auto p-5 sm:p-6 text-center animate-modal-enter">
        <h2 id="pause-title" className="font-display text-2xl font-bold text-white mb-1">
          Journey Paused
        </h2>
        <p className="text-xs text-slate-300 mb-5">
          Island {hud.islandId} · {hud.islandName}
        </p>

        <div className="grid grid-cols-2 gap-3 mb-6 text-left bg-slate-900/75 rounded-lg p-3.5">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Crystals</div>
            <div className="font-mono-num text-lg font-bold text-sky-300">
              {hud.crystalCount} / {hud.totalCrystals}
            </div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Score</div>
            <div className="font-mono-num text-lg font-bold text-amber-300">{hud.score}</div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Resume</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 font-medium text-sm cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Restart Adventure</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 font-medium text-sm cursor-pointer"
          >
            <Settings className="w-4 h-4" />
            <span>Settings</span>
          </button>

          <button
            type="button"
            onClick={onTitle}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg border border-white/15 hover:bg-slate-800/70 text-slate-200 font-medium text-sm cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>Main Menu</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface OutcomeModalProps {
  summary: RunSummary;
  onPlayAgain: () => void;
  onTitle: () => void;
}

export const OutcomeModal: React.FC<OutcomeModalProps> = ({
  summary,
  onPlayAgain,
  onTitle,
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
          {isVictory ? 'Portal Escaped' : 'Lost Above the Clouds'}
        </div>

        <h2 id="outcome-title" className="font-display text-3xl font-bold text-white mb-2">
          {isVictory ? 'Sky World Escaped' : 'Fallen in the Storm'}
        </h2>

        <p className="text-sm text-slate-300 mb-5">
          {isVictory
            ? 'You harmonized all five sky crystals and crossed the ancient summit gate.'
            : `Reached Island ${summary.islandReached} (${summary.islandName}) with ${summary.crystalsCount} of ${summary.totalCrystals} crystals.`}
        </p>

        <div className="grid grid-cols-3 gap-2.5 mb-6 bg-slate-900/80 rounded-lg p-3.5 text-left">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Score</div>
            <div className="font-mono-num text-lg font-bold text-amber-300">{summary.score}</div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Best</div>
            <div className="font-mono-num text-lg font-bold text-white">{summary.bestScore}</div>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">
              {isVictory ? 'Time' : 'Crystals'}
            </div>
            <div className="font-mono-num text-lg font-bold text-sky-300">
              {isVictory
                ? formatClock(summary.elapsedSeconds)
                : `${summary.crystalsCount}/${summary.totalCrystals}`}
            </div>
          </div>
        </div>

        {summary.isNewBest && (
          <div className="mb-4 text-xs font-semibold text-amber-300">
            New Personal Best Score
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            data-start="true"
            onClick={onPlayAgain}
            className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{isVictory ? 'Play Again' : 'Try Again'}</span>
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
