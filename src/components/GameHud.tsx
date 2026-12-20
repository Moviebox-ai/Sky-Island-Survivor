import React,{memo,useEffect,useRef,useState} from 'react';
import {Backpack,HeartPulse,Menu,Pause,RotateCcw,Settings,Sparkles,Volume2,VolumeX,Map as MapIcon,Navigation,ChevronDown} from 'lucide-react';
import type {HudSnapshot} from '../game/types';
import {MiniMap} from './MiniMap';
interface GameHudProps{
 hud:HudSnapshot;muted:boolean;onToggleMute:()=>void;onPause:()=>void;onRestart:()=>void;onOpenInventory:()=>void;onUsePotion:()=>void;onOpenSkills:()=>void;onOpenSettings:()=>void;onOpenMap:()=>void;miniMapEnabled:boolean;isWideStage?:boolean;compact?:boolean;hudButtonScale?:number; hudScale?:number; hudStyle?:'minimal'|'standard'|'full'; miniMapSize?:'small'|'medium'|'large';
}
function formatTime(seconds:number){const n=Math.max(0,Math.floor(seconds));return `${Math.floor(n/60)}:${String(n%60).padStart(2,'0')}`;}
const GameHudComponent:React.FC<GameHudProps>=({hud,muted,onToggleMute,onPause,onRestart,onOpenInventory,onUsePotion,onOpenSkills,onOpenSettings,onOpenMap,miniMapEnabled,compact=false,hudButtonScale=1,hudScale=1,hudStyle='minimal',miniMapSize='small'})=>{
 const [menuOpen,setMenuOpen]=useState(false),[statsOpen,setStatsOpen]=useState(false),[objectiveExpanded,setObjectiveExpanded]=useState(false),[objectiveFlash,setObjectiveFlash]=useState(false),[damageFlash,setDamageFlash]=useState(false);
 const menuRef=useRef<HTMLDivElement>(null),previousObjective=useRef(hud.objectiveLabel),previousHp=useRef(hud.hp);
 useEffect(()=>{if(previousObjective.current!==hud.objectiveLabel){previousObjective.current=hud.objectiveLabel;setObjectiveFlash(true);const id=window.setTimeout(()=>setObjectiveFlash(false),3000);return()=>window.clearTimeout(id);}},[hud.objectiveLabel]);
 useEffect(()=>{if(hud.hp<previousHp.current){setDamageFlash(true);const id=window.setTimeout(()=>setDamageFlash(false),520);previousHp.current=hud.hp;return()=>window.clearTimeout(id);}previousHp.current=hud.hp;},[hud.hp]);
 useEffect(()=>{if(!menuOpen)return;const close=(e:PointerEvent)=>{if(!menuRef.current?.contains(e.target as Node))setMenuOpen(false);};document.addEventListener('pointerdown',close);return()=>document.removeEventListener('pointerdown',close);},[menuOpen]);
 const hp=Math.max(0,Math.min(100,hud.hp/Math.max(1,hud.maxHp)*100)),stamina=Math.max(0,Math.min(100,hud.stamina)),xp=Math.max(0,Math.min(100,hud.experience/Math.max(1,hud.experienceToNextLevel)*100));
 const critical=hud.hp>0&&hud.hp<=35;
 const buttonSize=Math.max(38,Math.min(48,Math.round(42*Math.max(.7,Math.min(1.3,hudButtonScale)))));
 const menuAction=(fn:()=>void)=>()=>{setMenuOpen(false);fn();};
 const objective=hud.portalUnlocked?(hud.level===2?(hud.bossHp>0?'Defeat Sky Warden':'Enter Ancient Gate'):'Reach Summit Gate'):(hud.level===2?'Find Ancient Runes':'Find Sky Crystals');
 return <div data-hud-style={hudStyle} style={{fontSize:`${Math.max(.7,Math.min(1.3,hudScale))}em`}} className="absolute inset-0 z-20 pointer-events-none">
  {(critical||damageFlash)&&<div aria-hidden="true" className={`absolute inset-0 pointer-events-none ${damageFlash?'hud-damage-flash':''} ${critical?'hud-low-health':''}`} style={{boxShadow:`inset 0 0 72px rgba(225,29,72,${damageFlash?'.42':'.24'})`}}/>}
  <div className="absolute left-0 right-0 top-0 flex items-start justify-between hud-top pointer-events-none">
   <section className="hud-compact pointer-events-auto w-[min(32vw,220px)] px-2.5 py-2 sm:w-[235px]">
    <div className="flex items-center justify-between gap-2 leading-none"><div className="flex min-w-0 items-center gap-1.5"><span className="rounded-md bg-violet-500/25 px-1.5 py-1 text-[10px] font-extrabold text-violet-100">LV {hud.playerLevel}</span><span className="truncate text-[10px] font-semibold text-slate-300">Island {hud.islandId}/{hud.totalIslands}</span></div><span className="font-mono-num text-[11px] font-bold text-white">{hud.hp}<span className="text-slate-400">/{hud.maxHp}</span></span></div>
    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-950/90"><div className={`h-full rounded-full ${critical?'bg-rose-500':'bg-emerald-400'}`} style={{width:`${hp}%`}}/></div>
    <div className="mt-1 h-1 overflow-hidden rounded-full bg-slate-950/90"><div className="h-full bg-sky-400" style={{width:`${stamina}%`}}/></div>
    <div className="mt-1 h-[2px] overflow-hidden rounded-full bg-slate-950/80"><div className="h-full bg-violet-400" style={{width:`${xp}%`}}/></div>
    <div className={`hud-secondary mt-1 flex min-w-0 items-center gap-2 whitespace-nowrap text-[9px] leading-none text-slate-300 ${hudStyle==='full'?'!flex':''}`}><span className="truncate">{hud.environmentName}</span><span>Score <b className="font-mono-num text-amber-200">{hud.score}</b></span><span>Relics <b className="font-mono-num text-yellow-100">{hud.relicCount}/{hud.totalRelics}</b></span><span className="font-mono-num">{formatTime(hud.elapsedSeconds)}</span></div>
   </section>
   <div className="pointer-events-auto absolute left-1/2 top-[calc(7px+var(--safe-top))] max-w-[min(32vw,390px)] -translate-x-1/2">
    <button type="button" onClick={()=>setObjectiveExpanded(v=>!v)} title={hud.objectiveLabel} className={`hud-compact flex max-w-full items-center gap-1.5 whitespace-nowrap px-3 py-2 text-[11px] font-semibold text-cyan-100 shadow-md ${objectiveFlash?'ring-2 ring-cyan-300/70':''}`}>
     <span aria-hidden="true">💎</span><span className="font-mono-num">{hud.crystalCount}/{hud.totalCrystals}</span><span className="text-cyan-300">·</span><Navigation size={12} className="shrink-0" style={{transform:`rotate(${hud.objectiveBearing*180/Math.PI}deg)`}}/><span className="max-w-[130px] truncate">{objectiveExpanded?hud.objectiveLabel:objective}</span><span className="font-mono-num text-slate-300">{Math.round(hud.objectiveDistance)}m</span><ChevronDown size={12} className="shrink-0 opacity-60"/>
    </button>
    {objectiveExpanded&&<div className="hud-compact mt-1 max-w-[min(72vw,360px)] px-3 py-2 text-center text-[10px] text-slate-200">{hud.objectiveLabel} · {hud.crystalCount}/{hud.totalCrystals} collected</div>}
    {hud.bossActive&&<div className="hud-compact mt-1 px-2 py-1"><div className="flex justify-between gap-2 text-[9px] text-violet-100"><span className="truncate">{hud.bossName}</span><span className="font-mono-num">{Math.ceil(hud.bossHp)}/{hud.bossMaxHp}</span></div><div className="h-1 overflow-hidden rounded bg-slate-950"><div className="h-full bg-violet-400" style={{width:`${Math.max(0,hud.bossHp/Math.max(1,hud.bossMaxHp)*100)}%`}}/></div></div>}
   </div>
   <div ref={menuRef} className="relative z-50 flex shrink-0 items-center gap-1.5 pointer-events-auto">
    <button type="button" aria-label={`Use healing potion, ${hud.healingPotions} remaining`} title={`Heal · ${hud.healingPotions}`} disabled={hud.healingPotions<=0||(hud.hp>=hud.maxHp&&hud.tutorialStep!==4)} onClick={onUsePotion} style={{width:buttonSize,height:buttonSize}} className="relative flex items-center justify-center rounded-xl border border-emerald-300/25 bg-emerald-950/75 text-emerald-200 shadow-md disabled:opacity-35"><HeartPulse size={19}/><span className="absolute -right-1 -top-1 min-w-4 rounded-full bg-emerald-400 px-1 text-[9px] font-bold text-slate-950">{hud.healingPotions}</span></button>
    <button type="button" aria-label="Pause game" title="Pause" onClick={onPause} style={{width:buttonSize,height:buttonSize}} className="flex items-center justify-center rounded-xl border border-white/15 bg-slate-950/70 text-white shadow-md"><Pause size={19}/></button>
    <button type="button" aria-label="Open game menu" aria-expanded={menuOpen} title="Menu" onClick={()=>setMenuOpen(v=>!v)} style={{width:buttonSize,height:buttonSize}} className="flex items-center justify-center rounded-xl border border-white/15 bg-slate-950/70 text-white shadow-md"><Menu size={20}/></button>
    {menuOpen&&<div className="hud-action-menu pointer-events-auto">
      <button onClick={menuAction(onOpenInventory)} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-xs text-slate-100 hover:bg-white/10"><Backpack size={16}/>Inventory</button>
      <button onClick={menuAction(onOpenSkills)} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-xs text-slate-100 hover:bg-white/10"><Sparkles size={16}/>Skills <span className="ml-auto text-violet-200">{hud.skillPoints} SP</span></button>
      <button onClick={menuAction(onOpenSettings)} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-xs text-slate-100 hover:bg-white/10"><Settings size={16}/>Settings</button>
      <button onClick={()=>{onToggleMute();}} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-xs text-slate-100 hover:bg-white/10">{muted?<VolumeX size={16}/>:<Volume2 size={16}/>}Sound</button>
      <button onClick={menuAction(onRestart)} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-xs text-slate-100 hover:bg-white/10"><RotateCcw size={16}/>Restart</button>
      <button onClick={menuAction(onPause)} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-xs text-slate-100 hover:bg-white/10"><Pause size={16}/>Pause</button>
      {hud.mapData&&<button onClick={menuAction(onOpenMap)} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-xs text-slate-100 hover:bg-white/10"><MapIcon size={16}/>World map</button>}
      <button onClick={()=>setStatsOpen(v=>!v)} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-xs text-slate-100 hover:bg-white/10">Stats <span className="ml-auto">{statsOpen?'−':'+'}</span></button>
      {statsOpen&&<div className="border-t border-white/10 px-3 py-2 text-[10px] leading-5 text-slate-300">XP {hud.experience}/{hud.experienceToNextLevel} · {hud.skillPoints} SP<br/>Score {hud.score} · Relics {hud.relicCount}/{hud.totalRelics}<br/>Time {formatTime(hud.elapsedSeconds)} · Weapon {hud.weaponName}</div>}
    </div>}
   </div>
  </div>
  {miniMapEnabled&&hud.mapData&&<div className="pointer-events-auto absolute right-[calc(8px+var(--safe-right))] top-[calc(58px+var(--safe-top))] z-20"><MiniMap snapshot={hud.mapData} onOpen={onOpenMap} size={miniMapSize}/></div>}
  {hud.bannerText&&<div className="pointer-events-none absolute left-1/2 top-[calc(112px+var(--safe-top))] -translate-x-1/2"><div className="hud-compact whitespace-nowrap px-3 py-1.5 text-[11px] font-semibold text-amber-200">{hud.bannerText}</div></div>}
 </div>;
};
export const GameHud=memo(GameHudComponent);
