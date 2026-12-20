import React, { useRef, useState } from 'react';
import { Check, Move, Pause, RotateCcw, Settings, Volume2 } from 'lucide-react';
import { computeControlLayout, hasControlOverlap } from '../game/controlLayout';
import { DEFAULT_CONTROL_CUSTOMIZATION } from '../game/storage';
import type { ControlCustomization, GameSettings } from '../game/types';

interface ControlCustomizerModalProps {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onClose: () => void;
  rotatedLandscape?: boolean;
  stageWidth: number;
  stageHeight: number;
  compact?: boolean;
}

type DragTarget = 'joy' | 'jump' | 'sprint' | 'grapple' | 'dodge';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export const ControlCustomizerModal: React.FC<ControlCustomizerModalProps> = ({
  settings,
  onChange,
  onClose,
  rotatedLandscape = false,
  stageWidth,
  stageHeight,
  compact = false,
}) => {
  const [selected, setSelected] = useState<DragTarget | null>(null);
  const dragRef = useRef<{
    target: DragTarget;
    pointerId: number;
    lastX: number;
    lastY: number;
  } | null>(null);

  const controls = settings.controls;
  const layout = computeControlLayout(controls, stageWidth, stageHeight, compact);
  const previewRects = [
    { x: stageWidth-layout.attackRight-layout.attackSize, y: stageHeight-layout.attackBottom-layout.attackSize, size: layout.attackSize },
    { x: stageWidth-layout.jumpRight-layout.jumpSize, y: stageHeight-layout.jumpBottom-layout.jumpSize, size: layout.jumpSize },
    { x: stageWidth-layout.grappleRight-layout.grappleSize, y: stageHeight-layout.grappleBottom-layout.grappleSize, size: layout.grappleSize },
    { x: stageWidth-layout.dodgeRight-layout.dodgeSize, y: stageHeight-layout.dodgeBottom-layout.dodgeSize, size: layout.dodgeSize },
    { x: stageWidth-layout.sprintRight-layout.sprintSize, y: stageHeight-layout.sprintBottom-layout.sprintSize, size: layout.sprintSize },
  ];
  const hasOverlap = hasControlOverlap(previewRects, 10);

  const updateControls = (patch: Partial<ControlCustomization>) => {
    onChange({
      ...settings,
      controls: {
        ...controls,
        ...patch,
      },
    });
  };

  const resetDefaults = () => {
    onChange({
      ...settings,
      controls: {
        ...DEFAULT_CONTROL_CUSTOMIZATION,
        joyOffset: { ...DEFAULT_CONTROL_CUSTOMIZATION.joyOffset },
        jumpOffset: { ...DEFAULT_CONTROL_CUSTOMIZATION.jumpOffset },
        sprintOffset: { ...DEFAULT_CONTROL_CUSTOMIZATION.sprintOffset },
        grappleOffset: { ...DEFAULT_CONTROL_CUSTOMIZATION.grappleOffset },
        dodgeOffset: { ...DEFAULT_CONTROL_CUSTOMIZATION.dodgeOffset },
      },
    });
  };

  const startDrag = (target: DragTarget, e: React.PointerEvent<HTMLElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setSelected(target);
    dragRef.current = {
      target,
      pointerId: e.pointerId,
      lastX: e.clientX,
      lastY: e.clientY,
    };
  };

  const moveDrag = (e: React.PointerEvent<HTMLElement>) => {
    const active = dragRef.current;
    if (!active || active.pointerId !== e.pointerId) return;
    e.stopPropagation();

    const rawDx = e.clientX - active.lastX;
    const rawDy = e.clientY - active.lastY;
    active.lastX = e.clientX;
    active.lastY = e.clientY;

    const stageDx = rotatedLandscape ? rawDy : rawDx;
    const stageDy = rotatedLandscape ? -rawDx : rawDy;

    const marginX = compact ? 20 : 28;
    const marginY = compact ? 16 : 26;

    if (active.target === 'joy') {
      const maxX = Math.max(8, stageWidth - layout.joySize - 8) - marginX;
      const minX = 8 - marginX;
      const maxY = Math.max(8, stageHeight - layout.joySize - 8) - marginY;
      const minY = 8 - marginY;
      updateControls({
        joyOffset: {
          x: clamp(controls.joyOffset.x + stageDx, minX, maxX),
          y: clamp(controls.joyOffset.y - stageDy, minY, maxY),
        },
      });
    } else if (active.target === 'jump') {
      const maxX = Math.max(8, stageWidth - layout.jumpSize - 8) - marginX;
      const minX = 8 - marginX;
      const maxY = Math.max(8, stageHeight - layout.jumpSize - 8) - marginY;
      const minY = 8 - marginY;
      updateControls({
        jumpOffset: {
          x: clamp(controls.jumpOffset.x - stageDx, minX, maxX),
          y: clamp(controls.jumpOffset.y - stageDy, minY, maxY),
        },
      });
    } else if (active.target === 'sprint') {
      const sprintGap = Math.round(14 * controls.buttonScale);
      const baseRight = marginX + layout.jumpSize + sprintGap;
      const baseBottom = marginY + Math.round(4 * controls.buttonScale);
      const maxX = Math.max(8, stageWidth - layout.sprintSize - 8) - baseRight;
      const minX = 8 - baseRight;
      const maxY = Math.max(8, stageHeight - layout.sprintSize - 8) - baseBottom;
      const minY = 8 - baseBottom;
      updateControls({
        sprintOffset: {
          x: clamp(controls.sprintOffset.x - stageDx, minX, maxX),
          y: clamp(controls.sprintOffset.y - stageDy, minY, maxY),
        },
      });
    } else if (active.target === 'grapple') {
      const baseRight = marginX + layout.jumpSize + 18;
      const baseBottom = marginY + layout.jumpSize + 12;
      const maxX = Math.max(8, stageWidth - layout.grappleSize - 8) - baseRight;
      const minX = 8 - baseRight;
      const maxY = Math.max(8, stageHeight - layout.grappleSize - 8) - baseBottom;
      const minY = 8 - baseBottom;
      updateControls({
        grappleOffset: {
          x: clamp(controls.grappleOffset.x - stageDx, minX, maxX),
          y: clamp(controls.grappleOffset.y - stageDy, minY, maxY),
        },
      });
    } else {
      const baseRight = marginX + layout.jumpSize + 18;
      const baseBottom = marginY;
      const maxX = Math.max(8, stageWidth - layout.dodgeSize - 8) - baseRight;
      const minX = 8 - baseRight;
      const maxY = Math.max(8, stageHeight - layout.dodgeSize - 8) - baseBottom;
      const minY = 8 - baseBottom;
      updateControls({
        dodgeOffset: {
          x: clamp(controls.dodgeOffset.x - stageDx, minX, maxX),
          y: clamp(controls.dodgeOffset.y - stageDy, minY, maxY),
        },
      });
    }
  };

  const endDrag = (e: React.PointerEvent<HTMLElement>) => {
    if (dragRef.current?.pointerId === e.pointerId) {
      dragRef.current = null;
    }
  };

  const knobSize = Math.round(layout.joySize * 0.42);
  const sprintFont = Math.max(11, Math.round(layout.sprintSize * 0.2));
  const jumpFont = Math.max(13, Math.round(layout.jumpSize * 0.21));
  const actionFont = Math.max(10, Math.round(layout.grappleSize * 0.17));
  const hudIconSize = Math.max(16, Math.round(layout.hudButtonSize * 0.42));

  return (
    <div
      className="absolute inset-0 z-50 bg-slate-950/55 select-none overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="customizer-title"
    >
      {/* Live Top-Right HUD Buttons Size Preview */}
      <div
        className={`absolute top-0 right-0 flex items-center gap-2 pointer-events-none ${
          compact ? 'p-2.5' : 'p-2.5 sm:p-5'
        }`}
      >
        {[Volume2, Settings, RotateCcw, Pause].map((Icon, idx) => (
          <div
            key={idx}
            style={{
              width: `${layout.hudButtonSize}px`,
              height: `${layout.hudButtonSize}px`,
            }}
            className="rounded-lg hud-panel border border-sky-400/50 flex items-center justify-center text-slate-100"
          >
            <Icon style={{ width: `${hudIconSize}px`, height: `${hudIconSize}px` }} />
          </div>
        ))}
      </div>

      {/* Center Control Customization Panel */}
      <div
        className={`absolute inset-x-0 flex justify-center px-3 pointer-events-none ${
          compact ? 'top-14' : 'top-3 sm:top-6'
        }`}
      >
        <div
          className={`hud-panel rounded-xl pointer-events-auto border border-white/15 shadow-2xl ${
            compact ? 'w-full max-w-md p-3' : 'w-full max-w-lg p-5'
          }`}
        >
          <div className="flex items-center justify-between gap-3 mb-2.5">
            <div className="flex items-center gap-2">
              <Move className="w-4 h-4 text-sky-300 shrink-0" />
              <h2 id="customizer-title" className="font-display text-base sm:text-lg font-bold text-white">
                Customize Buttons
              </h2>
            </div>
            <div className="flex items-center gap-2"><span className={`text-[10px] ${hasOverlap ? 'text-rose-300' : 'text-emerald-300'}`}>{hasOverlap ? 'Overlap detected — adjust positions' : 'Auto-spacing prevents overlap'}</span><button type="button" onClick={resetDefaults} className="rounded-md bg-slate-700 px-2 py-1 text-[10px] font-semibold text-white">Reset to default</button></div>
          </div>

          <div className={`grid grid-cols-2 ${compact ? 'gap-x-4 gap-y-2' : 'gap-x-5 gap-y-3'} text-xs`}>
            <div>
              <div className="flex justify-between text-slate-200 mb-1">
                <label htmlFor="cust-btn-size">Jump & Sprint Size</label>
                <span className="font-mono-num text-amber-300 font-semibold">
                  {Math.round(controls.buttonScale * 100)}%
                </span>
              </div>
              <input
                id="cust-btn-size"
                type="range"
                min={0.85}
                max={1.65}
                step={0.05}
                value={controls.buttonScale}
                onChange={(e) => updateControls({ buttonScale: Number(e.target.value) })}
                className="w-full accent-amber-400"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-200 mb-1">
                <label htmlFor="cust-joy-size">Joystick Size</label>
                <span className="font-mono-num text-sky-300 font-semibold">
                  {Math.round(controls.joystickScale * 100)}%
                </span>
              </div>
              <input
                id="cust-joy-size"
                type="range"
                min={0.85}
                max={1.55}
                step={0.05}
                value={controls.joystickScale}
                onChange={(e) => updateControls({ joystickScale: Number(e.target.value) })}
                className="w-full accent-sky-400"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-200 mb-1">
                <label htmlFor="cust-hud-size">Top HUD Buttons</label>
                <span className="font-mono-num text-emerald-300 font-semibold">
                  {Math.round(controls.hudButtonScale * 100)}%
                </span>
              </div>
              <input
                id="cust-hud-size"
                type="range"
                min={0.9}
                max={1.45}
                step={0.05}
                value={controls.hudButtonScale}
                onChange={(e) => updateControls({ hudButtonScale: Number(e.target.value) })}
                className="w-full accent-emerald-400"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-200 mb-1">
                <label htmlFor="cust-opacity">Button Opacity</label>
                <span className="font-mono-num text-slate-200 font-semibold">
                  {Math.round(controls.buttonOpacity * 100)}%
                </span>
              </div>
              <input
                id="cust-opacity"
                type="range"
                min={0.45}
                max={1.0}
                step={0.05}
                value={controls.buttonOpacity}
                onChange={(e) => updateControls({ buttonOpacity: Number(e.target.value) })}
                className="w-full accent-slate-300"
              />
            </div>
          </div>

          <div className={`flex flex-wrap items-center justify-between gap-2 ${compact ? 'mt-2.5' : 'mt-4'}`}>
            <button
              type="button"
              onClick={resetDefaults}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Layout</span>
            </button>

            <div className="flex items-center gap-2">
              {settings.touchControls !== 'on' && (
                <button
                  type="button"
                  onClick={() => onChange({ ...settings, touchControls: 'on' })}
                  className="px-3 py-1.5 rounded-lg border border-sky-400/40 bg-sky-500/15 hover:bg-sky-500/25 text-sky-200 text-xs font-medium cursor-pointer"
                >
                  Show on Desktop Too
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs sm:text-sm font-bold cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Save & Done</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Draggable Joystick Preview */}
      <div
        role="button"
        tabIndex={0}
        aria-label="Drag to reposition Movement Joystick"
        onPointerDown={(e) => startDrag('joy', e)}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        style={{
          left: `${layout.joyLeft}px`,
          bottom: `${layout.joyBottom}px`,
          width: `${layout.joySize}px`,
          height: `${layout.joySize}px`,
          opacity: layout.opacity,
        }}
        className={`absolute flex items-center justify-center rounded-full border-2 bg-slate-950/65 touch-none cursor-grab active:cursor-grabbing ${
          selected === 'joy' ? 'border-amber-300 ring-2 ring-amber-400/60' : 'border-dashed border-sky-300/80'
        }`}
      >
        <div
          className="rounded-full bg-sky-400/90 border-2 border-white/85 flex items-center justify-center text-[10px] font-bold text-slate-950"
          style={{ width: `${knobSize}px`, height: `${knobSize}px` }}
        >
          Move
        </div>
      </div>

      {/* Draggable Sprint Preview */}
      <div
        role="button"
        tabIndex={0}
        aria-label="Drag to reposition Sprint Button"
        onPointerDown={(e) => startDrag('sprint', e)}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        style={{
          right: `${layout.sprintRight}px`,
          bottom: `${layout.sprintBottom}px`,
          width: `${layout.sprintSize}px`,
          height: `${layout.sprintSize}px`,
          fontSize: `${sprintFont}px`,
          opacity: layout.opacity,
        }}
        className={`absolute flex items-center justify-center rounded-full border-2 bg-slate-950/75 text-slate-100 font-bold touch-none cursor-grab active:cursor-grabbing ${
          selected === 'sprint' ? 'border-amber-300 ring-2 ring-amber-400/60' : 'border-dashed border-sky-300/80'
        }`}
      >
        Sprint
      </div>

      {/* Draggable Hook Preview */}
      <div
        role="button"
        tabIndex={0}
        aria-label="Drag to reposition Grapple Hook Button"
        onPointerDown={(e) => startDrag('grapple', e)}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        style={{
          right: `${layout.grappleRight}px`,
          bottom: `${layout.grappleBottom}px`,
          width: `${layout.grappleSize}px`,
          height: `${layout.grappleSize}px`,
          fontSize: `${actionFont}px`,
          opacity: layout.opacity,
        }}
        className={`absolute flex items-center justify-center rounded-full border-2 bg-amber-400/90 text-slate-950 font-extrabold touch-none cursor-grab active:cursor-grabbing ${
          selected === 'grapple' ? 'border-amber-100 ring-2 ring-amber-400/60' : 'border-dashed border-white'
        }`}
      >
        Hook
      </div>

      {/* Draggable Roll Preview */}
      <div
        role="button"
        tabIndex={0}
        aria-label="Drag to reposition Dodge Roll Button"
        onPointerDown={(e) => startDrag('dodge', e)}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        style={{
          right: `${layout.dodgeRight}px`,
          bottom: `${layout.dodgeBottom}px`,
          width: `${layout.dodgeSize}px`,
          height: `${layout.dodgeSize}px`,
          fontSize: `${actionFont}px`,
          opacity: layout.opacity,
        }}
        className={`absolute flex items-center justify-center rounded-full border-2 bg-violet-500/90 text-white font-extrabold touch-none cursor-grab active:cursor-grabbing ${
          selected === 'dodge' ? 'border-amber-100 ring-2 ring-amber-400/60' : 'border-dashed border-white'
        }`}
      >
        Roll
      </div>

      {/* Draggable Jump Preview */}
      <div
        role="button"
        tabIndex={0}
        aria-label="Drag to reposition Jump Button"
        onPointerDown={(e) => startDrag('jump', e)}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        style={{
          right: `${layout.jumpRight}px`,
          bottom: `${layout.jumpBottom}px`,
          width: `${layout.jumpSize}px`,
          height: `${layout.jumpSize}px`,
          fontSize: `${jumpFont}px`,
          opacity: layout.opacity,
        }}
        className={`absolute flex items-center justify-center rounded-full border-2 bg-sky-500/90 text-slate-950 font-extrabold touch-none cursor-grab active:cursor-grabbing ${
          selected === 'jump' ? 'border-amber-300 ring-2 ring-amber-400/60' : 'border-dashed border-white'
        }`}
      >
        Jump
      </div>
    </div>
  );
};
