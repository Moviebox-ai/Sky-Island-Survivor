import React from 'react';
import { Check, Lock, RotateCcw, Sparkles, X } from 'lucide-react';
import { getSkillBonuses, SKILL_RESPEC_COST, SKILL_TREE, type ProgressionState, type SkillBranch, type SkillId } from '../game/skills';

interface SkillTreeModalProps {
  progression: ProgressionState;
  skyShards: number;
  onUnlock: (id: SkillId) => void;
  onRespec: () => void;
  onClose: () => void;
}

const BRANCHES: Array<{ id: SkillBranch; title: string; subtitle: string; accent: string }> = [
  { id: 'warrior', title: 'Warrior', subtitle: 'Weapon mastery and combat rhythm', accent: 'rose' },
  { id: 'explorer', title: 'Explorer', subtitle: 'Stamina, gliding and grappling', accent: 'sky' },
  { id: 'survivor', title: 'Survivor', subtitle: 'Health, healing and defense', accent: 'emerald' },
];

export const SkillTreeModal: React.FC<SkillTreeModalProps> = ({
  progression,
  skyShards,
  onUnlock,
  onRespec,
  onClose,
}) => {
  const bonuses = getSkillBonuses(progression);
  const unlocked = new Set(progression.unlockedSkills);
  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-2 sm:p-5">
      <section role="dialog" aria-modal="true" aria-labelledby="skill-tree-title" className="hud-panel w-full max-w-6xl max-h-full overflow-hidden rounded-2xl border border-violet-300/25 text-slate-100 shadow-2xl flex flex-col">
        <header className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <Sparkles className="text-violet-300 shrink-0" size={25} />
            <div className="min-w-0">
              <h2 id="skill-tree-title" className="font-display text-xl sm:text-2xl font-bold">Wayfarer Skill Tree</h2>
              <p className="text-xs text-slate-300">Level {progression.level}/30 · {progression.skillPoints} unspent skill point(s) · {progression.xp} XP</p>
            </div>
          </div>
          <button type="button" aria-label="Close skill tree" onClick={onClose} className="rounded-lg p-2 hover:bg-white/10"><X size={20} /></button>
        </header>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 px-4 py-3 sm:px-6 border-b border-white/10 text-xs">
          <div className="rounded-lg bg-slate-950/60 p-2"><span className="block text-slate-400">Damage</span><strong className="text-rose-200">{Math.round((bonuses.damageMultiplier - 1) * 100)}% bonus</strong></div>
          <div className="rounded-lg bg-slate-950/60 p-2"><span className="block text-slate-400">Max HP</span><strong className="text-emerald-200">+{bonuses.maxHpBonus}</strong></div>
          <div className="rounded-lg bg-slate-950/60 p-2"><span className="block text-slate-400">Max Stamina</span><strong className="text-sky-200">+{bonuses.staminaMaxBonus}</strong></div>
          <div className="rounded-lg bg-slate-950/60 p-2"><span className="block text-slate-400">Grapple Range</span><strong className="text-sky-200">+{Math.round((bonuses.grappleRangeMultiplier - 1) * 100)}%</strong></div>
          <div className="rounded-lg bg-slate-950/60 p-2"><span className="block text-slate-400">Damage Reduction</span><strong className="text-emerald-200">{Math.round(bonuses.damageReduction * 100)}%</strong></div>
        </div>

        <div className="overflow-y-auto p-3 sm:p-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {BRANCHES.map((branch) => (
              <div key={branch.id} className="rounded-xl border border-white/10 bg-slate-950/45 p-3">
                <div className="mb-3">
                  <h3 className="font-display text-lg font-bold">{branch.title}</h3>
                  <p className="text-[11px] text-slate-400">{branch.subtitle}</p>
                </div>
                <div className="space-y-2">
                  {SKILL_TREE.filter((skill) => skill.branch === branch.id).map((skill) => {
                    const owned = unlocked.has(skill.id);
                    const ready = skill.prerequisites.every((id) => unlocked.has(id));
                    const canUnlock = !owned && ready && progression.skillPoints > 0;
                    return (
                      <article key={skill.id} className={`rounded-lg border p-2.5 ${owned ? 'border-emerald-400/40 bg-emerald-950/25' : ready ? 'border-white/15 bg-slate-900/70' : 'border-white/5 bg-slate-900/35 opacity-75'}`}>
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h4 className="text-sm font-semibold text-white">{skill.name}</h4>
                            <p className="mt-0.5 text-[11px] leading-relaxed text-slate-300">{skill.description}</p>
                          </div>
                          {owned ? <Check className="text-emerald-300 shrink-0" size={17} /> : ready ? <Sparkles className="text-violet-300 shrink-0" size={16} /> : <Lock className="text-slate-500 shrink-0" size={15} />}
                        </div>
                        {skill.prerequisites.length > 0 && (
                          <p className="mt-1 text-[10px] text-slate-500">Requires: {skill.prerequisites.map((id) => SKILL_TREE.find((entry) => entry.id === id)?.name ?? id).join(' + ')}</p>
                        )}
                        <button type="button" disabled={!canUnlock} onClick={() => onUnlock(skill.id as SkillId)} className="mt-2 w-full rounded-md px-2 py-1.5 text-[11px] font-bold disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500 bg-violet-500/90 hover:bg-violet-400 text-white">
                          {owned ? 'Unlocked' : ready ? 'Unlock · 1 point' : 'Prerequisite locked'}
                        </button>
                      </article>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-4 py-3 sm:px-6">
          <p className="text-[11px] text-slate-400">Respec resets unlocked skills. Sky Shards spent on respec are not refunded.</p>
          <div className="flex items-center gap-2">
            <button type="button" disabled={progression.unlockedSkills.length === 0 || skyShards < SKILL_RESPEC_COST} onClick={onRespec} className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300/30 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-200 disabled:opacity-40 disabled:cursor-not-allowed">
              <RotateCcw size={14} /> Respec · {SKILL_RESPEC_COST} Shards
            </button>
            <button type="button" onClick={onClose} className="rounded-lg bg-violet-500 px-4 py-2 text-xs font-bold text-white hover:bg-violet-400">Done</button>
          </div>
        </footer>
      </section>
    </div>
  );
};
