import React, { useEffect, useState } from 'react';
import { Award, Crown, Medal, Trophy, X } from 'lucide-react';
import { playgama, type AchievementInfo, type LeaderboardEntry, type LeaderboardId, type LeaderboardMode } from '../sdk/playgama';

interface LeaderboardModalProps { onClose: () => void; }

const BOARDS: Array<{ id: LeaderboardId; label: string; detail: string }> = [
  { id: 'total_score', label: 'Total Score', detail: 'Highest final score' },
  { id: 'fastest_completion', label: 'Fastest Time', detail: 'Lowest completion time' },
  { id: 'crystals_collected', label: 'Crystals', detail: 'Most crystals collected' },
];

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({ onClose }) => {
  const [tab, setTab] = useState<'boards' | 'achievements'>('boards');
  const [board, setBoard] = useState<LeaderboardId>('total_score');
  const [mode, setMode] = useState<LeaderboardMode>('not_available');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [achievements, setAchievements] = useState<AchievementInfo[]>([]);
  const [status, setStatus] = useState<'loading' | 'loaded' | 'unavailable' | 'offline' | 'local'>('loading');
  const [nativeLoading, setNativeLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setMode(playgama.getLeaderboardType());
    const currentMode = playgama.getLeaderboardType();
    if (currentMode === 'native' || currentMode === 'native_popup') {
      setEntries([]);
      setStatus('unavailable');
    } else {
      setStatus('loading');
      void playgama.getLeaderboardEntries(board).then((result) => {
        if (cancelled) return;
        setEntries(result.entries);
        setStatus(result.status);
      });
    }
    return () => { cancelled = true; };
  }, [board]);

  useEffect(() => {
    let cancelled = false;
    void playgama.getAchievements().then((items) => { if (!cancelled) setAchievements(items); });
    return () => { cancelled = true; };
  }, []);

  const openNativeBoard = async () => {
    setNativeLoading(true);
    await playgama.showNativeLeaderboard(board);
    setNativeLoading(false);
  };

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/90 backdrop-blur-md p-3 sm:p-6">
      <section role="dialog" aria-modal="true" aria-labelledby="leaderboard-title" className="hud-panel flex max-h-full w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-amber-300/20">
        <header className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Trophy className="text-amber-300" size={24} />
            <div>
              <h2 id="leaderboard-title" className="font-display text-xl font-bold text-white">Records & Achievements</h2>
              <p className="text-[11px] text-slate-400">Sky Island Survivor · Playgama Bridge</p>
            </div>
          </div>
          <button type="button" aria-label="Close leaderboards" onClick={onClose} className="rounded-lg p-2 hover:bg-white/10"><X size={20} /></button>
        </header>

        <div className="flex gap-2 border-b border-white/10 px-4 py-2 sm:px-6">
          <button type="button" onClick={() => setTab('boards')} className={`rounded-lg px-3 py-2 text-xs font-bold ${tab === 'boards' ? 'bg-amber-500 text-slate-950' : 'bg-white/5 text-slate-300'}`}>Leaderboards</button>
          <button type="button" onClick={() => setTab('achievements')} className={`rounded-lg px-3 py-2 text-xs font-bold ${tab === 'achievements' ? 'bg-amber-500 text-slate-950' : 'bg-white/5 text-slate-300'}`}>Achievements</button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
          {tab === 'boards' ? (
            <>
              <div className="grid grid-cols-3 gap-2">
                {BOARDS.map((item) => (
                  <button key={item.id} type="button" onClick={() => setBoard(item.id)} className={`rounded-lg border p-2 text-left ${board === item.id ? 'border-amber-300/50 bg-amber-500/10' : 'border-white/10 bg-slate-950/50'}`}>
                    <span className="block text-xs font-bold text-white">{item.label}</span>
                    <span className="mt-0.5 block text-[9px] text-slate-400">{item.detail}</span>
                  </button>
                ))}
              </div>
              {mode === 'native_popup' ? (
                <div className="mt-5 rounded-xl border border-sky-300/20 bg-sky-950/20 p-5 text-center">
                  <Trophy className="mx-auto mb-2 text-sky-300" size={28} />
                  <p className="text-sm text-slate-200">This platform provides its own leaderboard screen.</p>
                  <button type="button" disabled={nativeLoading} onClick={() => void openNativeBoard()} className="mt-3 rounded-lg bg-sky-500 px-4 py-2 text-xs font-bold text-slate-950 disabled:opacity-50">{nativeLoading ? 'Opening…' : 'Open platform leaderboard'}</button>
                </div>
              ) : mode === 'native' ? (
                <p className="mt-5 rounded-xl bg-slate-950/60 p-5 text-center text-sm text-slate-300">Scores are submitted to the platform-native leaderboard. The platform controls its display.</p>
              ) : status === 'loading' ? (
                <p className="mt-5 rounded-xl bg-slate-950/60 p-6 text-center text-sm text-slate-300">Loading leaderboard…</p>
              ) : status === 'unavailable' ? (
                <div className="mt-5 rounded-xl border border-amber-300/20 bg-amber-950/15 p-5 text-center">
                  <Trophy className="mx-auto mb-2 text-amber-300" size={28} />
                  <p className="text-sm font-semibold text-slate-100">Leaderboard unavailable</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">This platform has not enabled an in-game leaderboard. Configure the Playgama Bridge SaaS public token and leaderboard platform in the project config to activate online rankings.</p>
                </div>
              ) : status === 'local' ? (
                <div className="mt-5 rounded-xl border border-sky-300/20 bg-sky-950/20 p-4">
                  <p className="mb-3 text-center text-xs text-slate-300">Online leaderboard is not enabled here. These are genuine personal bests saved on this device.</p>
                  {entries.map((entry) => (
                    <div key={entry.id} className="flex items-center gap-3 rounded-lg bg-slate-950/60 px-3 py-2.5">
                      <span className="w-7 text-center text-sm font-bold text-amber-300">1</span>
                      <span className="min-w-0 flex-1 truncate text-sm text-slate-100">{entry.name}</span>
                      <strong className="font-mono-num text-sm text-cyan-200">{entry.score}</strong>
                    </div>
                  ))}
                </div>
              ) : status === 'offline' ? (
                <div className="mt-5 rounded-xl border border-rose-300/20 bg-rose-950/15 p-5 text-center text-sm text-rose-200"><p>Could not load online scores. Check your connection and try again later.</p>{entries.length > 0 && <p className="mt-2 text-xs text-slate-300">Your personal best on this device: {entries[0].score}</p>}</div>
              ) : entries.length === 0 ? (
                <p className="mt-5 rounded-xl bg-slate-950/60 p-6 text-center text-sm text-slate-300">No scores have been submitted yet.</p>
              ) : (
                <div className="mt-4 overflow-hidden rounded-xl border border-white/10">
                  {entries.map((entry, index) => (
                    <div key={entry.id} className="flex items-center gap-3 border-b border-white/5 px-3 py-2.5 last:border-0">
                      <span className="w-7 text-center text-sm font-bold text-amber-300">{entry.rank || index + 1}</span>
                      {entry.rank === 1 ? <Crown size={16} className="text-amber-300" /> : <Medal size={16} className="text-slate-500" />}
                      <span className="min-w-0 flex-1 truncate text-sm text-slate-100">{entry.name}</span>
                      <strong className="font-mono-num text-sm text-cyan-200">{entry.score}</strong>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {achievements.map((item) => (
                <article key={item.id} className={`flex items-start gap-3 rounded-xl border p-3 ${item.unlocked ? 'border-amber-300/30 bg-amber-500/10' : 'border-white/10 bg-slate-950/45 opacity-75'}`}>
                  <div className={`rounded-lg p-2 ${item.unlocked ? 'bg-amber-400/15 text-amber-200' : 'bg-slate-800 text-slate-500'}`}><Award size={19} /></div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-slate-100">{item.name}</h3>
                    <p className="mt-0.5 text-[11px] text-slate-400">{item.description}</p>
                    <span className={`mt-1 inline-block text-[9px] font-bold uppercase tracking-wider ${item.unlocked ? 'text-amber-300' : 'text-slate-500'}`}>{item.unlocked ? 'Unlocked' : 'Locked'}</span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
        <footer className="border-t border-white/10 px-4 py-3 text-[10px] text-slate-500 sm:px-6">Online leaderboards require a supported Playgama platform or configured Bridge SaaS service. Offline achievements remain saved locally.</footer>
      </section>
    </div>
  );
};
