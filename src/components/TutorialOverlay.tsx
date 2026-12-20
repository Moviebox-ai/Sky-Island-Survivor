import React from 'react';
import { Compass, X } from 'lucide-react';
import { TUTORIAL_STEPS } from '../game/tutorial';

interface TutorialOverlayProps {
  step: number;
  onSkip: () => void;
}

export const TutorialOverlay: React.FC<TutorialOverlayProps> = ({ step, onSkip }) => {
  const current = TUTORIAL_STEPS[step];
  if (!current) return null;
  return (
    <div className="absolute bottom-24 left-1/2 z-30 w-[min(92vw,420px)] -translate-x-1/2 pointer-events-none">
      <section className="hud-panel pointer-events-auto rounded-xl border border-cyan-200/25 bg-slate-950/90 p-3 shadow-2xl sm:p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <Compass size={18} className="shrink-0 text-cyan-300" />
            <div>
              <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-cyan-300">Wayfarer Tutorial · {step + 1}/{TUTORIAL_STEPS.length}</p>
              <h2 className="font-display text-base font-bold text-white">{current.title}</h2>
            </div>
          </div>
          <button type="button" onClick={onSkip} aria-label="Skip tutorial" title="Skip tutorial" className="rounded-md p-1 text-slate-400 hover:bg-white/10 hover:text-white"><X size={16} /></button>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-200">{current.description}</p>
        <p className="mt-2 rounded-md bg-cyan-950/55 px-2 py-1.5 text-[10px] font-semibold text-cyan-100">{current.hint}</p>
        <div className="mt-2 h-1 overflow-hidden rounded-full bg-slate-800">
          <div className="h-full bg-cyan-400 transition-all" style={{ width: `${((step + 1) / TUTORIAL_STEPS.length) * 100}%` }} />
        </div>
        <p className="mt-1 text-[9px] text-slate-500">Complete the highlighted action to continue · Skip anytime</p>
      </section>
    </div>
  );
};
