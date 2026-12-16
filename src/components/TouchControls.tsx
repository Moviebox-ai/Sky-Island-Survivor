import React, { useRef, useState } from 'react';

interface TouchControlsProps {
  onTouchInput: (joyX: number, joyY: number, jumpHeld: boolean, sprintHeld: boolean) => void;
  onCameraDrag: (dx: number, dy: number) => void;
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  onTouchInput,
  onCameraDrag,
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

  const maxRadius = 42;

  const handleJoyDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    joyPointerId.current = e.pointerId;
    const rect = e.currentTarget.getBoundingClientRect();
    joyOrigin.current = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
    updateJoyFromPoint(e.clientX, e.clientY);
  };

  const updateJoyFromPoint = (clientX: number, clientY: number) => {
    const dx = clientX - joyOrigin.current.x;
    const dy = clientY - joyOrigin.current.y;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(maxRadius, dist);
    const angle = Math.atan2(dy, dx);
    const kx = dist > 1 ? Math.cos(angle) * clamped : 0;
    const ky = dist > 1 ? Math.sin(angle) * clamped : 0;
    setKnobOffset({ x: kx, y: ky });
    joyVec.current = {
      x: kx / maxRadius,
      y: -ky / maxRadius, // screen up = forward (+moveZ)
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
    <div className="fixed inset-0 z-25 pointer-events-none select-none">
      {/* Right-half camera look pad */}
      <div
        className="absolute top-16 right-0 bottom-36 left-1/2 pointer-events-auto"
        onPointerDown={(e) => {
          camPointerId.current = e.pointerId;
          camLast.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerMove={(e) => {
          if (camPointerId.current !== e.pointerId) return;
          const dx = e.clientX - camLast.current.x;
          const dy = e.clientY - camLast.current.y;
          camLast.current = { x: e.clientX, y: e.clientY };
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
        className="pointer-events-auto absolute bottom-6 left-5 sm:bottom-8 sm:left-8 w-28 h-28 rounded-full border-2 border-white/25 bg-slate-950/55 flex items-center justify-center touch-none"
      >
        <div
          className="w-12 h-12 rounded-full bg-sky-400/85 border-2 border-white/80 shadow-md"
          style={{
            transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
          }}
        />
      </div>

      {/* Right Action Buttons: Sprint + Jump */}
      <div className="pointer-events-auto absolute bottom-6 right-5 sm:bottom-8 sm:right-8 flex items-end gap-3.5">
        <button
          type="button"
          aria-label="Toggle Sprint"
          onPointerDown={(e) => {
            e.stopPropagation();
            sprintRef.current = !sprintRef.current;
            setSprintActive(sprintRef.current);
            emit();
          }}
          className={`w-14 h-14 rounded-full border-2 font-semibold text-xs tracking-wide transition-colors cursor-pointer ${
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
          className="w-20 h-20 rounded-full bg-sky-500/85 active:bg-sky-400 text-slate-950 font-bold text-sm border-2 border-white/75 shadow-lg cursor-pointer"
        >
          Jump
        </button>
      </div>
    </div>
  );
};
