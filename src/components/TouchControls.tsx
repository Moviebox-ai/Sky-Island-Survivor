import React, { useRef, useState } from 'react';

interface TouchControlsProps {
  onTouchInput: (joyX: number, joyY: number, jumpHeld: boolean, sprintHeld: boolean) => void;
  onCameraDrag: (dx: number, dy: number) => void;
  rotatedLandscape?: boolean;
  viewportWidth?: number;
  compact?: boolean;
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  onTouchInput,
  onCameraDrag,
  rotatedLandscape = false,
  viewportWidth = 0,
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

  const emit = () => {
    onTouchInput(joyVec.current.x, joyVec.current.y, jumpRef.current, sprintRef.current);
  };

  const maxRadius = compact ? 36 : 42;

  const toStageCoords = (clientX: number, clientY: number) => {
    const liveWidth = typeof window !== 'undefined' ? window.innerWidth : viewportWidth;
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
      y: -ky / maxRadius, // stage up = forward (+moveZ)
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

  return (
    <div className="absolute inset-0 z-25 pointer-events-none select-none">
      {/* Right-half camera look pad */}
      <div
        className="absolute top-14 right-0 bottom-28 left-1/2 pointer-events-auto"
        onPointerDown={(e) => {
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
      />

      {/* Left Virtual Analog Joystick */}
      <div
        role="application"
        aria-label="Movement joystick"
        onPointerDown={handleJoyDown}
        onPointerMove={handleJoyMove}
        onPointerUp={handleJoyUp}
        onPointerCancel={handleJoyUp}
        className={`pointer-events-auto absolute flex items-center justify-center rounded-full border-2 border-white/25 bg-slate-950/55 touch-none ${
          compact ? 'bottom-4 left-5 w-24 h-24' : 'bottom-6 left-5 sm:bottom-8 sm:left-8 w-28 h-28'
        }`}
      >
        <div
          className={`${compact ? 'w-10 h-10' : 'w-12 h-12'} rounded-full bg-sky-400/85 border-2 border-white/80 shadow-md`}
          style={{
            transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
          }}
        />
      </div>

      {/* Right Action Buttons: Sprint + Jump */}
      <div
        className={`pointer-events-auto absolute flex items-end gap-3 ${
          compact ? 'bottom-4 right-5' : 'bottom-6 right-5 sm:bottom-8 sm:right-8'
        }`}
      >
        <button
          type="button"
          aria-label="Toggle Sprint"
          onPointerDown={(e) => {
            e.stopPropagation();
            sprintRef.current = !sprintRef.current;
            setSprintActive(sprintRef.current);
            emit();
          }}
          className={`${compact ? 'w-12 h-12 text-[11px]' : 'w-14 h-14 text-xs'} rounded-full border-2 font-semibold tracking-wide transition-colors cursor-pointer ${
            sprintActive
              ? 'bg-amber-400 text-slate-950 border-amber-100'
              : 'bg-slate-950/65 text-slate-100 border-white/25'
          }`}
        >
          Sprint
        </button>

        <button
          type="button"
          aria-label="Jump"
          onPointerDown={(e) => {
            e.stopPropagation();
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
          className={`${compact ? 'w-16 h-16 text-xs' : 'w-20 h-20 text-sm'} rounded-full bg-sky-500/85 active:bg-sky-400 text-slate-950 font-bold border-2 border-white/75 shadow-lg cursor-pointer`}
        >
          Jump
        </button>
      </div>
    </div>
  );
};
