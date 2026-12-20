import React, { useRef, useState } from 'react';
import { computeControlLayout } from '../game/controlLayout';
import type { ControlCustomization } from '../game/types';

interface TouchControlsProps {
  onTouchInput: (joyX: number, joyY: number, jumpHeld: boolean, sprintHeld: boolean) => void;
  onCameraDrag: (dx: number, dy: number) => void;
  onAttack: () => void;
  onGrapple?: () => void;
  onDodge?: () => void;
  controls: ControlCustomization;
  rotatedLandscape?: boolean;
  stageWidth: number;
  stageHeight: number;
  compact?: boolean;
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  onTouchInput,
  onCameraDrag,
  onAttack,
  onGrapple = () => undefined,
  onDodge = () => undefined,
  controls,
  rotatedLandscape = false,
  stageWidth,
  stageHeight,
  compact = false,
}) => {
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const joyPointerId = useRef<number | null>(null);
  const joyOrigin = useRef({ x: 0, y: 0 });
  const joyVec = useRef({ x: 0, y: 0 });
  const jumpRef = useRef(false);
  const sprintRef = useRef(false);
  const camPointerId = useRef<number | null>(null);
  const camLast = useRef({ x: 0, y: 0 });
  const [sprintActive, setSprintActive] = useState(false);

  const layout = computeControlLayout(controls, stageWidth, stageHeight, compact);
  const maxRadius = layout.joyRadius;

  const emit = () => {
    onTouchInput(joyVec.current.x, joyVec.current.y, jumpRef.current, sprintRef.current);
  };

  const toStageCoords = (clientX: number, clientY: number) => {
    const liveWidth = typeof window !== 'undefined' ? window.innerWidth : stageHeight;
    return rotatedLandscape
      ? { x: clientY, y: liveWidth - clientX }
      : { x: clientX, y: clientY };
  };

  const handleJoyDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    joyPointerId.current = e.pointerId;
    const rect = e.currentTarget.getBoundingClientRect();
    joyOrigin.current = toStageCoords(
      rect.left + rect.width / 2,
      rect.top + rect.height / 2,
    );
    updateJoyFromPoint(e.clientX, e.clientY);
  };

  const updateJoyFromPoint = (clientX: number, clientY: number) => {
    const pt = toStageCoords(clientX, clientY);
    const dx = pt.x - joyOrigin.current.x;
    const dy = pt.y - joyOrigin.current.y;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(maxRadius, dist);
    const angle = Math.atan2(dy, dx);
    const kx = dist > 1 ? Math.cos(angle) * clamped : 0;
    const ky = dist > 1 ? Math.sin(angle) * clamped : 0;
    setKnobOffset({ x: kx, y: ky });
    joyVec.current = {
      x: kx / maxRadius,
      y: -ky / maxRadius,
    };
    emit();
  };

  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== e.pointerId) return;
    e.stopPropagation();
    updateJoyFromPoint(e.clientX, e.clientY);
  };

  const handleJoyUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== e.pointerId) return;
    e.stopPropagation();
    joyPointerId.current = null;
    setKnobOffset({ x: 0, y: 0 });
    joyVec.current = { x: 0, y: 0 };
    emit();
  };

  const knobSize = Math.round(layout.joySize * 0.42);
  const sprintFont = Math.max(11, Math.round(layout.sprintSize * 0.2));
  const jumpFont = Math.max(13, Math.round(layout.jumpSize * 0.21));

  return (
    <div className="absolute inset-0 z-25 pointer-events-none select-none">
      {/* Right-half camera look pad */}
      <div
        data-tutorial-action="camera"
        className="absolute top-16 right-0 bottom-0 left-1/2 pointer-events-auto"
        onPointerDown={(e) => {
          e.stopPropagation();
          e.currentTarget.setPointerCapture(e.pointerId);
          camPointerId.current = e.pointerId;
          camLast.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerMove={(e) => {
          if (camPointerId.current !== e.pointerId) return;
          const rawDx = e.clientX - camLast.current.x;
          const rawDy = e.clientY - camLast.current.y;
          camLast.current = { x: e.clientX, y: e.clientY };
          const dx = rotatedLandscape ? rawDy : rawDx;
          const dy = rotatedLandscape ? -rawDx : rawDy;
          onCameraDrag(dx, dy);
        }}
        onPointerUp={(e) => {
          if (camPointerId.current === e.pointerId) camPointerId.current = null;
        }}
        onPointerCancel={(e) => {
          if (camPointerId.current === e.pointerId) camPointerId.current = null;
        }}
        onLostPointerCapture={(e) => {
          if (camPointerId.current === e.pointerId) camPointerId.current = null;
        }}
      />

      {/* Left Virtual Analog Joystick */}
      <div
        role="application"
        aria-label="Movement joystick"
        data-tutorial-action="move"
        onPointerDown={handleJoyDown}
        onPointerMove={handleJoyMove}
        onPointerUp={handleJoyUp}
        onPointerCancel={handleJoyUp}
        style={{
          left: `calc(${layout.joyLeft}px + env(safe-area-inset-left))`,
          bottom: `calc(${layout.joyBottom}px + env(safe-area-inset-bottom))`,
          width: `${layout.joySize}px`,
          height: `${layout.joySize}px`,
          opacity: layout.opacity,
        }}
        className="pointer-events-auto absolute flex items-center justify-center rounded-full border-2 border-white/30 bg-slate-950/60 touch-none"
      >
        <div
          className="rounded-full bg-sky-400/90 border-2 border-white/85 shadow-md"
          style={{
            width: `${knobSize}px`,
            height: `${knobSize}px`,
            transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
          }}
        />
      </div>

      {/* Sprint Button */}
      <button
        type="button"
        aria-label="Toggle Sprint"
        onClick={(e) => {
          e.stopPropagation();
          sprintRef.current = !sprintRef.current;
          setSprintActive(sprintRef.current);
          emit();
        }}
        style={{
          right: `calc(${layout.sprintRight}px + env(safe-area-inset-right))`,
          bottom: `calc(${layout.sprintBottom}px + env(safe-area-inset-bottom))`,
          width: `${layout.sprintSize}px`,
          height: `${layout.sprintSize}px`,
          fontSize: `${sprintFont}px`,
          opacity: layout.opacity,
        }}
        className={`pointer-events-auto absolute rounded-full border-2 font-bold tracking-wide transition-colors cursor-pointer touch-none ${
          sprintActive
            ? 'bg-amber-400 text-slate-950 border-amber-100 shadow-lg'
            : 'bg-slate-950/70 text-slate-100 border-white/35 shadow-md'
        }`}
      >
        Sprint
      </button>

      {/* Dedicated melee attack button for touch players */}
      <button
        type="button"
        aria-label="Attack"
        data-tutorial-action="attack"
        onPointerDown={(e) => {
          e.stopPropagation();
          e.preventDefault();
          onAttack();
        }}
        style={{
          right: `calc(${layout.jumpRight}px + ${layout.jumpSize + 14}px + env(safe-area-inset-right))`,
          bottom: `calc(${layout.jumpBottom}px + env(safe-area-inset-bottom))`,
          width: `${layout.jumpSize}px`,
          height: `${layout.jumpSize}px`,
          fontSize: `${jumpFont}px`,
          opacity: layout.opacity,
        }}
        className="pointer-events-auto absolute rounded-full bg-rose-500/90 active:bg-rose-400 text-white font-extrabold border-2 border-white/80 shadow-lg cursor-pointer touch-none"
      >
        Attack
      </button>

      {/* Grapple and dodge actions */}
      <button
        type="button"
        aria-label="Grapple"
        data-tutorial-action="grapple"
        onPointerDown={(e) => { e.stopPropagation(); e.preventDefault(); onGrapple(); }}
        style={{
          right: `calc(${layout.grappleRight}px + env(safe-area-inset-right))`,
          bottom: `calc(${layout.grappleBottom}px + env(safe-area-inset-bottom))`,
          width: `${layout.grappleSize}px`,
          height: `${layout.grappleSize}px`,
          fontSize: `${jumpFont * 0.72}px`,
          opacity: layout.opacity,
        }}
        className="pointer-events-auto absolute rounded-full bg-amber-400/90 active:bg-amber-300 text-slate-950 font-extrabold border-2 border-white/80 shadow-lg cursor-pointer touch-none"
      >
        Hook
      </button>
      <button
        type="button"
        aria-label="Dodge Roll"
        data-tutorial-action="dodge"
        onPointerDown={(e) => { e.stopPropagation(); e.preventDefault(); onDodge(); }}
        style={{
          right: `calc(${layout.dodgeRight}px + env(safe-area-inset-right))`,
          bottom: `calc(${layout.dodgeBottom}px + env(safe-area-inset-bottom))`,
          width: `${layout.dodgeSize}px`,
          height: `${layout.dodgeSize}px`,
          fontSize: `${jumpFont * 0.72}px`,
          opacity: layout.opacity,
        }}
        className="pointer-events-auto absolute rounded-full bg-violet-500/90 active:bg-violet-400 text-white font-extrabold border-2 border-white/80 shadow-lg cursor-pointer touch-none"
      >
        Roll
      </button>

      {/* Jump Button */}
      <button
        type="button"
        aria-label="Jump"
        data-tutorial-action="jump"
        onPointerDown={(e) => {
          e.stopPropagation();
          e.currentTarget.setPointerCapture(e.pointerId);
          jumpRef.current = true;
          emit();
        }}
        onPointerUp={(e) => {
          e.stopPropagation();
          jumpRef.current = false;
          emit();
        }}
        onPointerCancel={(e) => {
          e.stopPropagation();
          jumpRef.current = false;
          emit();
        }}
        onLostPointerCapture={() => {
          jumpRef.current = false;
          emit();
        }}
        style={{
          right: `calc(${layout.jumpRight}px + env(safe-area-inset-right))`,
          bottom: `calc(${layout.jumpBottom}px + env(safe-area-inset-bottom))`,
          width: `${layout.jumpSize}px`,
          height: `${layout.jumpSize}px`,
          fontSize: `${jumpFont}px`,
          opacity: layout.opacity,
        }}
        className="pointer-events-auto absolute rounded-full bg-sky-500/90 active:bg-sky-400 text-slate-950 font-extrabold border-2 border-white/80 shadow-lg cursor-pointer touch-none"
      >
        Jump
      </button>
    </div>
  );
};
