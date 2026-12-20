import React from 'react';
import { X } from 'lucide-react';
import type { MiniMapSnapshot } from '../game/types';
import { MiniMap } from './MiniMap';

interface WorldMapModalProps {
  snapshot: MiniMapSnapshot;
  onClose: () => void;
}

export const WorldMapModal: React.FC<WorldMapModalProps> = ({ snapshot, onClose }) => (
  <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/90 backdrop-blur-md p-3 sm:p-6">
    <section role="dialog" aria-modal="true" aria-labelledby="world-map-title" className="hud-panel flex max-h-full w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-cyan-200/20">
      <header className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
        <div>
          <h2 id="world-map-title" className="font-display text-xl font-bold text-cyan-100">Sky Archipelago Map</h2>
          <p className="text-xs text-slate-400">Level {snapshot.level} · Explored areas are revealed as you travel</p>
        </div>
        <button type="button" aria-label="Close world map" onClick={onClose} className="rounded-lg p-2 hover:bg-white/10"><X size={20} /></button>
      </header>
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 overflow-y-auto p-3 sm:grid-cols-[minmax(0,1fr)_220px] sm:p-5">
        <div className="mx-auto aspect-square w-full max-w-[620px] overflow-hidden rounded-xl border border-cyan-200/15 bg-slate-950/80">
          <MiniMap snapshot={snapshot} expanded />
        </div>
        <aside className="rounded-xl border border-white/10 bg-slate-950/50 p-3">
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-300">10 islands</h3>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-1">
            {snapshot.islands.map((island) => (
              <div key={island.id} className={`rounded-md px-2 py-1.5 text-[11px] ${island.id === snapshot.currentIslandId ? 'bg-cyan-500/15 text-cyan-100' : 'bg-white/5 text-slate-300'}`}>
                <strong>{island.id.toString().padStart(2, '0')}</strong> · {island.name}
              </div>
            ))}
          </div>
          <div className="mt-4 space-y-1 text-[10px] text-slate-400">
            <p><span className="text-sky-300">●</span> Sky Crystal</p>
            <p><span className="text-amber-300">●</span> Relic</p>
            <p><span className="text-emerald-300">●</span> Checkpoint</p>
            <p><span className="text-violet-300">●</span> Shrine / Sky Warden</p>
            <p><span className="text-rose-300">●</span> Enemy</p>
          </div>
        </aside>
      </div>
    </section>
  </div>
);
