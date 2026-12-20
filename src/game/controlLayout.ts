import type { ControlCustomization } from './types';

export interface ComputedControlLayout {
  joySize:number; joyRadius:number; joyLeft:number; joyBottom:number;
  jumpSize:number; jumpRight:number; jumpBottom:number;
  sprintSize:number; sprintRight:number; sprintBottom:number;
  grappleSize:number; grappleRight:number; grappleBottom:number;
  dodgeSize:number; dodgeRight:number; dodgeBottom:number;
  attackSize:number; attackRight:number; attackBottom:number;
  hudButtonSize:number; opacity:number;
}
type Rect={x:number;y:number;size:number};
const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
const overlaps=(a:Rect,b:Rect,gap=10)=>a.x < b.x+b.size+gap && a.x+a.size+gap>b.x && a.y<b.y+b.size+gap && a.y+a.size+gap>b.y;
export function hasControlOverlap(rects:Rect[],gap=10):boolean {
  return rects.some((a,i)=>rects.slice(i+1).some(b=>overlaps(a,b,gap)));
}
export function resolveControlOverlaps<T extends Rect>(items:T[],width:number,height:number,gap=10):T[] {
  const out:T[]=[]; const pad=8; const step=8;
  for(const item of items){
    const base={...item};
    const valid=(x:number,y:number)=>x>=pad&&y>=pad&&x+base.size<=width-pad&&y+base.size<=height-pad&&!out.some(other=>overlaps({x,y,size:base.size},other,gap));
    if(valid(base.x,base.y)){out.push(base);continue;}
    let placed=false;
    for(let radius=step;radius<=Math.max(width,height)&&!placed;radius+=step){
      for(let dx=-radius;dx<=radius&&!placed;dx+=step){
        for(const dy of [-radius,radius]){const x=clamp(base.x+dx,pad,width-base.size-pad),y=clamp(base.y+dy,pad,height-base.size-pad);if(valid(x,y)){base.x=x;base.y=y;placed=true;break;}}
      }
      for(let dy=-radius+step;dy<radius&&!placed;dy+=step){
        for(const dx of [-radius,radius]){const x=clamp(base.x+dx,pad,width-base.size-pad),y=clamp(base.y+dy,pad,height-base.size-pad);if(valid(x,y)){base.x=x;base.y=y;placed=true;break;}}
      }
    }
    out.push(base);
  }
  return out;
}
export function mirrorControlOffset(offset:{x:number;y:number},width:number):{x:number;y:number}{
  return {x:width-offset.x,y:offset.y};
}
export function computeControlLayout(controls:ControlCustomization,stageWidth:number,stageHeight:number,compact:boolean):ComputedControlLayout {
  const w=Math.max(320,stageWidth),h=Math.max(280,stageHeight);
  const bs=clamp(controls.buttonScale,.8,1.65),js=clamp(controls.joystickScale,.8,1.55);
  const hs=clamp(controls.hudButtonScale,.7,1.45),opacity=clamp(controls.buttonOpacity,.45,1);
  const joySize=Math.max(96,Math.round(Math.min(w*.19,h*.34)*(compact?1.02:1)*js));
  const attackSize=Math.min(80,Math.max(72,Math.round(Math.min(78,h*.13)*bs)));
  const jumpSize=Math.max(64,Math.round(Math.min(68,h*.12)*bs));
  const grappleSize=56,dodgeSize=56,sprintSize=52;
  const margin=Math.max(12,Math.min(24,w*.025));
  const bottom=Math.max(12,Math.min(22,h*.045));
  const joyLeft=clamp(margin+controls.joyOffset.x,8,w-joySize-8);
  const joyBottom=clamp(bottom+controls.joyOffset.y,8,h-joySize-8);
  const raw=[
    {key:'attack',size:attackSize,x:w-margin-attackSize+(controls.jumpOffset.x),y:h-bottom-attackSize-controls.jumpOffset.y},
    {key:'jump',size:jumpSize,x:w-margin-attackSize-jumpSize-12+(controls.sprintOffset.x),y:h-bottom-jumpSize-controls.sprintOffset.y},
    {key:'grapple',size:grappleSize,x:w-margin-attackSize-grappleSize-12+(controls.grappleOffset.x),y:h-bottom-attackSize-grappleSize-14-controls.grappleOffset.y},
    {key:'dodge',size:dodgeSize,x:w-margin-attackSize-grappleSize-dodgeSize-24+(controls.dodgeOffset.x),y:h-bottom-attackSize-grappleSize-14-controls.dodgeOffset.y},
    {key:'sprint',size:sprintSize,x:w-margin-sprintSize+(controls.sprintOffset.x),y:h-bottom-attackSize-sprintSize-20-controls.sprintOffset.y},
  ];
  const fixed=resolveControlOverlaps(raw,w,h,10);
  const get=(key:string)=>fixed.find(v=>v.key===key)!;
  const a=get('attack'),j=get('jump'),g=get('grapple'),d=get('dodge'),s=get('sprint');
  return {
    joySize,joyRadius:Math.round(joySize*.36),joyLeft,joyBottom,
    attackSize:a.size,attackRight:w-a.x-a.size,attackBottom:h-a.y-a.size,
    jumpSize:j.size,jumpRight:w-j.x-j.size,jumpBottom:h-j.y-j.size,
    sprintSize:s.size,sprintRight:w-s.x-s.size,sprintBottom:h-s.y-s.size,
    grappleSize:g.size,grappleRight:w-g.x-g.size,grappleBottom:h-g.y-g.size,
    dodgeSize:d.size,dodgeRight:w-d.x-d.size,dodgeBottom:h-d.y-d.size,
    hudButtonSize:Math.round(40*hs),opacity,
  };
}
