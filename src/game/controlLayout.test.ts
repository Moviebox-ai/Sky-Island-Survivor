import test from 'node:test';
import assert from 'node:assert/strict';
import {computeControlLayout,hasControlOverlap,resolveControlOverlaps} from './controlLayout';
import {DEFAULT_CONTROL_CUSTOMIZATION} from './storage';
test('default touch controls keep action targets separated at common landscape sizes',()=>{
 for(const [w,h] of [[640,360],[740,360],[844,390],[932,430],[2412,1084],[1180,820],[1920,1080]]){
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

import {mirrorControlOffset} from './controlLayout';
import {loadSettings} from './storage';
test('overlap detector identifies intersecting touch targets',()=>{
 assert.equal(hasControlOverlap([{x:0,y:0,size:50},{x:45,y:0,size:50}],0),true);
 assert.equal(hasControlOverlap([{x:0,y:0,size:48},{x:60,y:0,size:48}],10),false);
});
test('left-handed mirroring and scaling limits are deterministic',()=>{
 assert.deepEqual(mirrorControlOffset({x:24,y:12},400),{x:376,y:12});
 const tiny=computeControlLayout({...DEFAULT_CONTROL_CUSTOMIZATION,buttonScale:9,joystickScale:0},640,360,true);
 assert.ok(tiny.attackSize>=72); assert.ok(tiny.joySize>=96);
});
test('legacy saved settings migrate to safe HUD defaults without losing controls',()=>{
 const original=globalThis.window;
 Object.defineProperty(globalThis,'window',{configurable:true,value:{matchMedia:()=>({matches:true}),localStorage:{getItem:()=>JSON.stringify({controls:{buttonScale:1.2,jumpOffset:{x:7,y:9}}})}}});
 try { const migrated=loadSettings(); assert.equal(migrated.hudStyle,'minimal'); assert.equal(migrated.hudScale,1); assert.equal(migrated.leftHandedMode,false); assert.equal(migrated.controls.buttonScale,1.2); assert.deepEqual(migrated.controls.jumpOffset,{x:7,y:9}); const repaired=computeControlLayout(migrated.controls,640,360,true); const boxes=[{x:640-repaired.attackRight-repaired.attackSize,y:360-repaired.attackBottom-repaired.attackSize,size:repaired.attackSize},{x:640-repaired.jumpRight-repaired.jumpSize,y:360-repaired.jumpBottom-repaired.jumpSize,size:repaired.jumpSize},{x:640-repaired.grappleRight-repaired.grappleSize,y:360-repaired.grappleBottom-repaired.grappleSize,size:repaired.grappleSize},{x:640-repaired.dodgeRight-repaired.dodgeSize,y:360-repaired.dodgeBottom-repaired.dodgeSize,size:repaired.dodgeSize},{x:640-repaired.sprintRight-repaired.sprintSize,y:360-repaired.sprintBottom-repaired.sprintSize,size:repaired.sprintSize}]; assert.equal(hasControlOverlap(boxes,10),false); }
 finally { if(original)Object.defineProperty(globalThis,'window',{configurable:true,value:original}); else delete (globalThis as {window?:Window}).window; }
});

test('fresh settings select Minimal HUD on touch devices and Standard on desktop',()=>{
 const original=globalThis.window;
 try {
  Object.defineProperty(globalThis,'window',{configurable:true,value:{matchMedia:()=>({matches:true}),localStorage:{getItem:()=>null}}});
  assert.equal(loadSettings().hudStyle,'minimal');
  Object.defineProperty(globalThis,'window',{configurable:true,value:{matchMedia:()=>({matches:false}),localStorage:{getItem:()=>null}}});
  assert.equal(loadSettings().hudStyle,'standard');
 } finally { if(original)Object.defineProperty(globalThis,'window',{configurable:true,value:original}); else delete (globalThis as {window?:Window}).window; }
});
