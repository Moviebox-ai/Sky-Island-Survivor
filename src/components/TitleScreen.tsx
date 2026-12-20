import React, { useEffect } from 'react';
import { Play, RotateCcw, Settings, Trophy } from 'lucide-react';
import type { SavedJourney } from '../game/types';
import { TOTAL_ISLANDS } from '../game/worldData';
import { DAILY_REWARDS, getDailyRewardStatus, type ProgressionState } from '../game/skills';

interface TitleScreenProps {
  bestScore: number;
  savedJourney?: SavedJourney | null;
  unlockedLands?: number;
  onStart: () => void;
  onContinue?: () => void;
  onOpenSettings: () => void;
  progression: ProgressionState;
  onClaimDailyReward: () => void;
  onOpenLeaderboards: () => void;
  rewardedAvailable: boolean;
  onWatchPotionAd: () => void;
  compact?: boolean;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  bestScore,
  savedJourney = null,
  unlockedLands = 1,
  onStart,
  onContinue,
  onOpenSettings,
  progression,
  onClaimDailyReward,
  onOpenLeaderboards,
  rewardedAvailable,
  onWatchPotionAd,
  compact = false,
}) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        if (savedJourney && onContinue) {
          onContinue();
        } else {
          onStart();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onStart, onContinue, savedJourney]);

  return (
    <div
      className={`absolute inset-0 z-20 pointer-events-none flex flex-col justify-between ${
        compact ? 'px-6 py-4' : 'p-6 sm:p-10 md:p-14'
      }`}
    >
      {/* Subtle atmospheric top-left scrim for crisp legibility over bright sky */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 22% 35%, rgba(8, 16, 32, 0.62) 0%, rgba(8, 16, 32, 0.22) 48%, rgba(8, 16, 32, 0.1) 100%)',
        }}
      />

      {/* Top/Left Asymmetric Title Lockup */}
      <div className="relative z-10 max-w-xl my-auto pointer-events-auto">
        <div className={`flex items-center gap-3 ${compact ? 'mb-2' : 'mb-4'}`}>
          <svg
            viewBox="0 0 64 64"
            className={`${compact ? 'w-9 h-9' : 'w-12 h-12 sm:w-14 sm:h-14'} shrink-0 drop-shadow`}
            aria-hidden="true"
          >
            <path
              d="M32 6 L44 26 L32 58 L20 26 Z"
              fill="#38bdf8"
              stroke="#082f49"
              strokeWidth="2.5"
            />
            <path d="M32 6 L44 26 L32 34 Z" fill="#bae6fd" opacity="0.7" />
            <path
              d="M6 28 Q16 20 23 27 Q16 32 8 34 Z"
              fill="#fbbf24"
              stroke="#451a03"
              strokeWidth="1.8"
            />
            <path
              d="M58 28 Q48 20 41 27 Q48 32 56 34 Z"
              fill="#fbbf24"
              stroke="#451a03"
              strokeWidth="1.8"
            />
          </svg>
          <div className="text-xs font-medium tracking-widest uppercase text-amber-200/95 hud-stroke">
            Floating World Survival Adventure
          </div>
        </div>

        <h1
          className={`font-display font-bold tracking-tight text-white hud-stroke leading-[1.08] ${
            compact ? 'text-3xl mb-2' : 'text-4xl sm:text-5xl md:text-6xl mb-4'
          }`}
        >
          Sky Island Survivor
        </h1>

        <p
          className={`text-slate-100/90 max-w-md leading-relaxed hud-stroke ${
            compact ? 'text-xs mb-3.5' : 'text-sm sm:text-base mb-7'
          }`}
        >
          Explore ten varied sky lands—from Sakura Blossom Isles &amp; Golden Dune Oases to
          Frostpeak Glaciers &amp; Emberforge Calderas—with your Sky Glider to unlock the Summit Portal.
        </p>

        <div className="flex flex-wrap items-center gap-3">
          {savedJourney && onContinue ? (
            <>
              <button
                type="button"
                data-start="true"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onContinue();
                }}
                className={`inline-flex items-center gap-2 rounded-lg bg-amber-500 hover:bg-amber-400 active:translate-y-px text-slate-950 font-semibold transition-colors shadow-lg cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 ${
                  compact ? 'px-5 py-2.5 text-sm' : 'px-6 py-3.5 text-base'
                }`}
              >
                <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                <span>Continue · Level {savedJourney.level ?? 1} · {savedJourney.level === 2 ? 'Ancient Jungle' : 'Sky Islands'} · Island {savedJourney.islandId}</span>
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onStart();
                }}
                className={`inline-flex items-center gap-2 rounded-lg hud-panel hover:bg-slate-800/90 text-slate-100 font-medium text-sm transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 ${
                  compact ? 'px-4 py-2.5' : 'px-5 py-3.5'
                }`}
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>New Adventure</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              data-start="true"
              onClick={(e) => {
                e.currentTarget.blur();
                onStart();
              }}
              className={`inline-flex items-center gap-2 rounded-lg bg-amber-500 hover:bg-amber-400 active:translate-y-px text-slate-950 font-semibold transition-colors shadow-lg cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300 ${
                compact ? 'px-5 py-2.5 text-sm' : 'px-7 py-3.5 text-base'
              }`}
            >
              <Play className="w-4 h-4 fill-current" aria-hidden="true" />
              <span>Play Adventure</span>
            </button>
          )}

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenSettings();
            }}
            className={`inline-flex items-center gap-2 rounded-lg hud-panel hover:bg-slate-800/90 text-slate-100 font-medium text-sm transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 ${
              compact ? 'px-4 py-2.5' : 'px-5 py-3.5'
            }`}
          >
            <Settings className="w-4 h-4" aria-hidden="true" />
            <span>Settings</span>
          </button>
        </div>

        <section className={`mt-4 max-w-lg rounded-xl hud-panel border border-amber-300/20 pointer-events-auto ${compact ? 'p-2.5' : 'p-3'}`} aria-label="Daily login rewards">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div>
              <h2 className="text-sm font-bold text-amber-200">Daily Skybound Rewards</h2>
              <p className="text-[10px] text-slate-400">UTC streak · Day {progression.daily.streakDay}/7</p>
            </div>
            <button type="button" disabled={getDailyRewardStatus(progression) === 'claimed'} onClick={onClaimDailyReward} className="rounded-lg bg-amber-500 px-3 py-2 text-[11px] font-bold text-slate-950 disabled:bg-emerald-700 disabled:text-emerald-100">
              {getDailyRewardStatus(progression) === 'claimed' ? 'Claimed today' : 'Claim reward'}
            </button>
          </div>
          <div className="grid grid-cols-7 gap-1">
            {DAILY_REWARDS.map((reward) => (
              <div key={reward.day} className={`rounded-md border px-1 py-1.5 text-center ${progression.daily.streakDay === reward.day ? 'border-amber-300/60 bg-amber-400/10' : 'border-white/10 bg-slate-950/50'}`}>
                <span className="block text-[9px] text-slate-400">Day {reward.day}</span>
                <strong className="block text-[10px] text-sky-200">{reward.skyShards} shard{reward.skyShards === 1 ? '' : 's'}</strong>
                <span className="block text-[9px] text-slate-400">{reward.potions > 0 ? `+${reward.potions} potion` : reward.xpBoosts > 0 ? 'XP boost' : `+${reward.xp} XP`}</span>
              </div>
            ))}
          </div>
        </section>

        <div className="mt-2 flex flex-wrap items-center gap-2 pointer-events-auto">
          <button type="button" onClick={onOpenLeaderboards} className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300/25 bg-amber-500/10 px-3 py-2 text-[11px] font-bold text-amber-100 hover:bg-amber-500/20">
            <Trophy size={14} /> Records & Achievements
          </button>
          {rewardedAvailable && (
            <button type="button" onClick={onWatchPotionAd} className="rounded-lg border border-emerald-300/25 bg-emerald-500/10 px-3 py-2 text-[11px] font-bold text-emerald-100 hover:bg-emerald-500/20">
              Watch ad · Free Potion
            </button>
          )}
        </div>

        <div className={`${compact ? 'mt-2.5 text-xs' : 'mt-5 text-sm'} text-sky-100/90 hud-stroke flex flex-wrap items-center gap-2`}>
          <span>Sky Lands Explored</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-num font-semibold text-sky-300">
            {Math.min(TOTAL_ISLANDS, unlockedLands)}/{TOTAL_ISLANDS}
          </span>
          {bestScore > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span>Personal Best</span>
              <span className="font-mono-num font-semibold text-amber-300">{bestScore}</span>
            </>
          )}
        </div>
      </div>

      {/* Bottom Safe-Margin Control Hint Line */}
      <div className="relative z-10 text-xs sm:text-sm text-slate-200/85 hud-stroke tracking-wide">
        <span>WASD / Arrows Move</span>
        <span className="mx-2" aria-hidden="true">·</span>
        <span>Space Jump / Hold Glide</span>
        <span className="mx-2" aria-hidden="true">·</span>
        <span>Shift Sprint</span>
        <span className="mx-2" aria-hidden="true">·</span>
        <span>Drag Camera</span>
        <span className="mx-2" aria-hidden="true">·</span>
        <span>Esc Pause</span>
      </div>
    </div>
  );
};
