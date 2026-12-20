import React,{useRef,useState} from 'react';
import {Swords,ArrowUp,RotateCcw,Anchor,Footprints} from 'lucide-react';
import {computeControlLayout} from '../game/controlLayout';
import type {ControlCustomization} from '../game/types';
interface TouchControlsProps{
 onTouchInput:(joyX:number,joyY:number,jumpHeld:boolean,sprintHeld:boolean)=>void;
 onCameraDrag:(dx:number,dy:number)=>void; onAttack:()=>void; onGrapple?:()=>void; onDodge?:()=>void;
 controls:ControlCustomization; rotatedLandscape?:boolean; stageWidth:number;stageHeight:number;compact?:boolean;
}
export const TouchControls:React.FC<TouchControlsProps>=({onTouchInput,onCameraDrag,onAttack,onGrapple=()=>undefined,onDodge=()=>undefined,controls,rotatedLandscape=false,stageWidth,stageHeight,compact=false})=>{
 const [knob,setKnob]=useState({x:0,y:0}); const [sprint,setSprint]=useState(false); const [pressed,setPressed]=useState('');
 const joyId=useRef<number|null>(null),jumpId=useRef<number|null>(null),camId=useRef<number|null>(null);
 const origin=useRef({x:0,y:0}),last=useRef({x:0,y:0}),vec=useRef({x:0,y:0}),jump=useRef(false),sprintRef=useRef(false);
 const layout=computeControlLayout(controls,stageWidth,stageHeight,compact);
 const emit=()=>onTouchInput(vec.current.x,vec.current.y,jump.current,sprintRef.current);
 const coords=(x:number,y:number)=>rotatedLandscape?{x:y,y:window.innerWidth-x}:{x,y};
 const haptic=()=>{if(typeof navigator!=='undefined'&&'vibrate'in navigator)navigator.vibrate?.(12);};
 const joyDown=(e:React.PointerEvent<HTMLDivElement>)=>{if(joyId.current!==null)return;e.stopPropagation();e.currentTarget.setPointerCapture(e.pointerId);joyId.current=e.pointerId;const r=e.currentTarget.getBoundingClientRect();origin.current=coords(r.left+r.width/2,r.top+r.height/2);joyMove(e);};
 const joyMove=(e:React.PointerEvent<HTMLDivElement>)=>{if(joyId.current!==e.pointerId)return;e.stopPropagation();const p=coords(e.clientX,e.clientY),dx=p.x-origin.current.x,dy=p.y-origin.current.y,d=Math.hypot(dx,dy),radius=layout.joyRadius,k=Math.min(radius,d),x=d>1?dx/d*k:0,y=d>1?dy/d*k:0;setKnob({x,y});vec.current={x:x/radius,y:-y/radius};emit();};
 const joyUp=(e:React.PointerEvent<HTMLDivElement>)=>{if(joyId.current!==e.pointerId)return;e.stopPropagation();joyId.current=null;vec.current={x:0,y:0};setKnob({x:0,y:0});emit();};
 const beginJump=(e:React.PointerEvent<HTMLButtonElement>)=>{e.stopPropagation();e.preventDefault();if(jumpId.current!==null)return;jumpId.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);jump.current=true;setPressed('jump');haptic();emit();};
 const endJump=(e:React.PointerEvent<HTMLButtonElement>)=>{if(jumpId.current!==e.pointerId)return;e.stopPropagation();jumpId.current=null;jump.current=false;setPressed('');emit();};
 const action=(name:string,fn:()=>void)=>(e:React.PointerEvent<HTMLButtonElement>)=>{e.stopPropagation();e.preventDefault();setPressed(name);haptic();fn();window.setTimeout(()=>setPressed(v=>v===name?'':v),110);};
 const actionButton=(name:string,label:string,Icon:React.ElementType,size:number,right:number,bottom:number,color:string,fn:()=>void,extraClass='')=><button key={name} type="button" aria-label={label} data-tutorial-action={name==='hook'?'grapple':name==='roll'?'dodge':name} onPointerDown={action(name,fn)} style={{right:`calc(${right}px + env(safe-area-inset-right))`,bottom:`calc(${bottom}px + env(safe-area-inset-bottom))`,width:size,height:size,opacity:layout.opacity}} className={`absolute z-30 pointer-events-auto touch-none select-none rounded-full border-2 border-white/80 shadow-lg flex flex-col items-center justify-center gap-0.5 font-bold text-white active:scale-95 transition-transform ${color} ${pressed===name?'ring-4 ring-white/60 scale-95':''} ${extraClass}`}><Icon size={Math.max(20,size*.36)}/><span className="text-[9px] leading-none">{label}</span></button>;
 return <div className="absolute inset-0 z-25 pointer-events-none select-none">
  <div data-tutorial-action="camera" className="absolute top-16 right-0 bottom-0 left-1/2 pointer-events-auto touch-none" onPointerDown={e=>{if(camId.current!==null)return;e.stopPropagation();e.currentTarget.setPointerCapture(e.pointerId);camId.current=e.pointerId;last.current={x:e.clientX,y:e.clientY};}} onPointerMove={e=>{if(camId.current!==e.pointerId)return;const dx=e.clientX-last.current.x,dy=e.clientY-last.current.y;last.current={x:e.clientX,y:e.clientY};onCameraDrag(rotatedLandscape?dy:dx,rotatedLandscape?-dx:dy);}} onPointerUp={e=>{if(camId.current===e.pointerId)camId.current=null;}} onPointerCancel={e=>{if(camId.current===e.pointerId)camId.current=null;}} onLostPointerCapture={e=>{if(camId.current===e.pointerId)camId.current=null;}}/>
  <div role="application" aria-label="Movement joystick" data-tutorial-action="move" onPointerDown={joyDown} onPointerMove={joyMove} onPointerUp={joyUp} onPointerCancel={joyUp} onLostPointerCapture={joyUp} style={{left:`calc(${layout.joyLeft}px + env(safe-area-inset-left))`,bottom:`calc(${layout.joyBottom}px + env(safe-area-inset-bottom))`,width:layout.joySize,height:layout.joySize,opacity:layout.opacity}} className="absolute z-30 pointer-events-auto flex items-center justify-center rounded-full border-2 border-white/35 bg-slate-950/45 touch-none">
   <div className="rounded-full bg-sky-400/90 border-2 border-white/85 shadow-md" style={{width:layout.joySize*.42,height:layout.joySize*.42,transform:`translate(${knob.x}px,${knob.y}px)`}}/>
  </div>
  <button type="button" aria-label="Toggle sprint" onClick={e=>{e.stopPropagation();sprintRef.current=!sprintRef.current;setSprint(sprintRef.current);haptic();emit();}} style={{right:`calc(${layout.sprintRight}px + env(safe-area-inset-right))`,bottom:`calc(${layout.sprintBottom}px + env(safe-area-inset-bottom))`,width:layout.sprintSize,height:layout.sprintSize}} className={`absolute z-30 pointer-events-auto rounded-full border-2 border-white/70 text-[9px] font-bold touch-none ${sprint?'bg-amber-300 text-slate-950':'bg-slate-950/70 text-white'}`}><Footprints size={18}/></button>
  {actionButton('attack','ATTACK',Swords,layout.attackSize,layout.attackRight,layout.attackBottom,'bg-rose-600/95',onAttack)}
  {actionButton('hook','HOOK',Anchor,layout.grappleSize,layout.grappleRight,layout.grappleBottom,'bg-amber-400 text-slate-950',onGrapple)}
  {actionButton('roll','ROLL',RotateCcw,layout.dodgeSize,layout.dodgeRight,layout.dodgeBottom,'bg-violet-600/95',onDodge)}
  <button type="button" aria-label="Jump" data-tutorial-action="jump" onPointerDown={beginJump} onPointerUp={endJump} onPointerCancel={endJump} onLostPointerCapture={endJump} style={{right:`calc(${layout.jumpRight}px + env(safe-area-inset-right))`,bottom:`calc(${layout.jumpBottom}px + env(safe-area-inset-bottom))`,width:layout.jumpSize,height:layout.jumpSize,opacity:layout.opacity}} className={`absolute z-30 pointer-events-auto touch-none rounded-full border-2 border-white/80 bg-sky-500/95 text-white font-extrabold shadow-lg flex flex-col items-center justify-center active:scale-95 ${pressed==='jump'?'ring-4 ring-white/60 scale-95':''}`}><ArrowUp size={24}/><span className="text-[9px]">JUMP</span></button>
 </div>;
};
