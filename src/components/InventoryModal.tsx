import React from 'react';
import { Backpack, Hammer, ShieldCheck, X } from 'lucide-react';
import type { HudSnapshot } from '../game/types';

interface InventoryModalProps {
  hud: HudSnapshot;
  onCraft: (weapon: 'storm_sabre' | 'frost_axe') => void;
  onEquip: (weapon: 'starter_blade' | 'storm_sabre' | 'frost_axe') => void;
  onClose: () => void;
}

export const InventoryModal: React.FC<InventoryModalProps> = ({ hud, onCraft, onEquip, onClose }) => {
  const owns = (id: string) => hud.unlockedWeapons.includes(id);
  const recipes = [
    { id: 'storm_sabre' as const, name: 'Storm Sabre', damage: 38, cost: '5 Sky Shards + 2 Ember Cores', canCraft: hud.skyShards >= 5 && hud.emberCores >= 2 },
    { id: 'frost_axe' as const, name: 'Frostbreaker Axe', damage: 56, cost: '8 Sky Shards + 4 Frost Ore', canCraft: hud.skyShards >= 8 && hud.frostOre >= 4 },
  ];
  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
      <section role="dialog" aria-modal="true" aria-labelledby="inventory-title" className="hud-panel w-full max-w-xl rounded-2xl border border-white/15 p-5 sm:p-6 text-slate-100 shadow-2xl">
        <header className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <Backpack className="text-amber-300" size={25} />
            <div>
              <h2 id="inventory-title" className="font-display text-2xl font-bold">Adventurer Inventory</h2>
              <p className="text-xs text-slate-300">Materials, weapons and field supplies</p>
            </div>
          </div>
          <button type="button" aria-label="Close inventory" onClick={onClose} className="rounded-lg p-2 hover:bg-white/10"><X size={20} /></button>
        </header>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-5">
          <div className="rounded-lg bg-slate-950/60 p-3"><p className="text-[10px] uppercase text-slate-400">Sky Shards</p><strong className="text-xl text-sky-300">{hud.skyShards}</strong></div>
          <div className="rounded-lg bg-slate-950/60 p-3"><p className="text-[10px] uppercase text-slate-400">Ember Cores</p><strong className="text-xl text-orange-300">{hud.emberCores}</strong></div>
          <div className="rounded-lg bg-slate-950/60 p-3"><p className="text-[10px] uppercase text-slate-400">Frost Ore</p><strong className="text-xl text-cyan-200">{hud.frostOre}</strong></div>
          <div className="rounded-lg bg-slate-950/60 p-3"><p className="text-[10px] uppercase text-slate-400">Potions</p><strong className="text-xl text-emerald-300">{hud.healingPotions}</strong></div>
        </div>

        <h3 className="text-sm font-bold tracking-wide uppercase text-slate-300 mb-2">Weapons</h3>
        <div className="space-y-2 mb-5">
          <div className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-slate-900/60 p-3">
            <div><strong>Wayfarer Blade</strong><p className="text-xs text-slate-400">24 damage · Starter weapon</p></div>
            <button type="button" onClick={() => onEquip('starter_blade')} className="rounded-md px-3 py-2 text-xs font-bold bg-sky-600 hover:bg-sky-500">Equip</button>
          </div>
          {recipes.map((recipe) => (
            <div key={recipe.id} className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-slate-900/60 p-3">
              <div><strong>{recipe.name}</strong><p className="text-xs text-slate-400">{recipe.damage} damage · {recipe.cost}</p></div>
              {owns(recipe.id) ? (
                <button type="button" onClick={() => onEquip(recipe.id)} className="rounded-md px-3 py-2 text-xs font-bold bg-emerald-700 hover:bg-emerald-600"><ShieldCheck size={13} className="inline mr-1"/>Equip</button>
              ) : (
                <button type="button" disabled={!recipe.canCraft} onClick={() => onCraft(recipe.id)} className="rounded-md px-3 py-2 text-xs font-bold bg-amber-500 text-slate-950 hover:bg-amber-400 disabled:opacity-35 disabled:cursor-not-allowed"><Hammer size={13} className="inline mr-1"/>Craft</button>
              )}
            </div>
          ))}
        </div>
        <p className="text-[11px] text-slate-400">Defeat storm enemies to collect Sky Shards. The Sky Warden drops bonus materials and healing potions. <span className="keyboard-only-hint">Keyboard: F attack, H heal.</span></p>
      </section>
    </div>
  );
};
