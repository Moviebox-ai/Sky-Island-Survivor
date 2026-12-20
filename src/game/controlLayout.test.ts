import test from 'node:test';
import assert from 'node:assert/strict';
import {computeControlLayout,hasControlOverlap,resolveControlOverlaps} from './controlLayout';
import {DEFAULT_CONTROL_CUSTOMIZATION} from './storage';
test('default touch controls keep action targets separated at common landscape sizes',()=>{
 for(const [w,h] of [[640,360],[740,360],[844,390],[932,430],[2412,1084],[1180,820]]){
  const l=computeControlLayout(DEFAULT_CONTROL_CUSTOMIZATION,w,h,true);
  const rects=[['attack',l.attackRight,l.attackBottom,l.attackSize],['jump',l.jumpRight,l.jumpBottom,l.jumpSize],['hook',l.grappleRight,l.grappleBottom,l.grappleSize],['roll',l.dodgeRight,l.dodgeBottom,l.dodgeSize],['sprint',l.sprintRight,l.sprintBottom,l.sprintSize]].map(([key,r,b,size])=>({key,x:w-Number(r)-Number(size),y:h-Number(b)-Number(size),size:Number(size)}));
  assert.equal(hasControlOverlap(rects,10),false,JSON.stringify({w,h,rects}));
 }
});
test('overlap resolver separates colliding controls and clamps to viewport',()=>{
 const fixed=resolveControlOverlaps([{x:20,y:20,size:80},{x:30,y:30,size:70}],360,300);
 assert.equal(hasControlOverlap(fixed),false); for(const r of fixed){assert.ok(r.x>=8&&r.y>=8&&r.x+r.size<=352&&r.y+r.size<=292);}
});
test('button dimensions retain ergonomic minimums',()=>{
 const l=computeControlLayout(DEFAULT_CONTROL_CUSTOMIZATION,640,360,true);
 assert.ok(l.attackSize>=72); assert.ok(l.jumpSize>=64); assert.ok(l.grappleSize>=52); assert.ok(l.dodgeSize>=52);
});
