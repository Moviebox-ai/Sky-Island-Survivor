import React,{useEffect,useRef} from 'react';
import type {MiniMapSnapshot} from '../game/types';
import {isMapCellExplored} from '../game/minimap';
interface MiniMapProps{snapshot:MiniMapSnapshot;expanded?:boolean;onOpen?:()=>void;size?:'small'|'medium'|'large'}
const COLORS:Record<string,string>={crystal:'#38bdf8',relic:'#facc15',checkpoint:'#34d399',shrine:'#c084fc',enemy:'#fb7185',boss:'#a78bfa'};
export const MiniMap:React.FC<MiniMapProps>=({snapshot,expanded=false,onOpen,size='small'})=>{
 const canvasRef=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{const canvas=canvasRef.current,ctx=canvas?.getContext('2d');if(!canvas||!ctx)return;const w=canvas.width,h=canvas.height,cx=w/2,cy=h/2,b=snapshot.bounds,grid=32;
 ctx.clearRect(0,0,w,h);ctx.fillStyle='#071426';ctx.fillRect(0,0,w,h);
 const scale=expanded?Math.min((w-56)/Math.max(1,b.maxX-b.minX),(h-56)/Math.max(1,b.maxZ-b.minZ)):Math.min(w,h)/105;
 const point=(x:number,z:number)=>{if(expanded)return{x:cx+(x-(b.minX+b.maxX)/2)*scale,y:cy+(z-(b.minZ+b.minZ)/2)*scale};const dx=x-snapshot.playerX,dz=z-snapshot.playerZ,a=-snapshot.cameraYaw;return{x:cx+(dx*Math.cos(a)-dz*Math.sin(a))*scale,y:cy+(dx*Math.sin(a)+dz*Math.cos(a))*scale};};
 const cw=(b.maxX-b.minX)/grid,ch=(b.maxZ-b.minZ)/grid;ctx.fillStyle='rgba(56,189,248,.12)';
 for(const i of snapshot.exploredCells){const x=i%grid,y=Math.floor(i/grid),p=point(b.minX+(x+.5)*cw,b.minZ+(y+.5)*ch);ctx.fillRect(p.x-2,p.y-2,4,4);}
 for(const island of snapshot.islands){const p=point(island.x,island.z),r=Math.max(2,island.radius*scale);const seen=expanded||island.id===snapshot.currentIslandId||snapshot.exploredCells.some(i=>{const x=i%grid,y=Math.floor(i/grid);return Math.hypot(b.minX+(x+.5)*cw-island.x,b.minZ+(y+.5)*ch-island.z)<=island.radius;});if(!seen)continue;ctx.beginPath();ctx.arc(p.x,p.y,r,0,Math.PI*2);ctx.fillStyle=island.id===snapshot.currentIslandId?'rgba(14,116,144,.58)':'rgba(71,85,105,.48)';ctx.fill();ctx.strokeStyle=island.id===snapshot.currentIslandId?'#67e8f9':'rgba(148,163,184,.55)';ctx.stroke();if(expanded){ctx.fillStyle='#e2e8f0';ctx.font='11px sans-serif';ctx.textAlign='center';ctx.fillText(island.name,p.x,p.y-r-6);}}
 for(const item of snapshot.points){if(item.collected||(!expanded&&!isMapCellExplored(snapshot.exploredCells,item.x,item.z,b))||(!expanded&&Math.hypot(item.x-snapshot.playerX,item.z-snapshot.playerZ)>48))continue;const p=point(item.x,item.z);if(p.x<0||p.x>w||p.y<0||p.y>h)continue;ctx.beginPath();ctx.arc(p.x,p.y,item.kind==='boss'?4:expanded?3:2.5,0,Math.PI*2);ctx.fillStyle=COLORS[item.kind]??'#fff';ctx.fill();}
 const player=expanded?point(snapshot.playerX,snapshot.playerZ):{x:cx,y:cy};ctx.save();ctx.translate(player.x,player.y);ctx.rotate(snapshot.playerYaw-(expanded?0:snapshot.cameraYaw));ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(5,6);ctx.lineTo(0,3);ctx.lineTo(-5,6);ctx.closePath();ctx.fillStyle='#fff';ctx.fill();ctx.restore();
 },[snapshot,expanded]);
 const canvas=<canvas ref={canvasRef} width={expanded?640:160} height={expanded?640:160} className="block h-full w-full"/>;
 if(expanded)return canvas;
 return <button type="button" onClick={onOpen} aria-label="Open world map" title="Open world map" className={`mini-map-button relative block bg-slate-950/80 pointer-events-auto ${size==='medium'?'!w-[104px] !h-[104px]':size==='large'?'!w-[120px] !h-[120px]':''}`}>{canvas}</button>;
};
