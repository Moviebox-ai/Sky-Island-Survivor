import React from 'react';
import { Move, X } from 'lucide-react';
import { DEFAULT_SETTINGS } from '../game/storage';
import type { GameSettings, GraphicsQuality, TouchControlMode } from '../game/types';

interface SettingsModalProps {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onClose: () => void;
  onOpenCustomizer?: () => void;
  onReplayTutorial?: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onChange,
  onClose,
  onOpenCustomizer,
  onReplayTutorial,
}) => {
  const update = <K extends keyof GameSettings>(key: K, value: GameSettings[K]) => {
    onChange({ ...settings, [key]: value });
  };

  const qualities: GraphicsQuality[] = ['low', 'medium', 'high'];
  const touchModes: { value: TouchControlMode; label: string }[] = [
    { value: 'auto', label: 'Auto' },
    { value: 'on', label: 'Always On' },
    { value: 'off', label: 'Off' },
  ];

  return (
    <div
      className="absolute inset-0 z-40 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
    >
      <div className="hud-panel rounded-xl w-full max-w-md max-h-[94%] overflow-y-auto p-5 sm:p-6 animate-modal-enter">
        <div className="flex items-center justify-between gap-4 mb-5">
          <h2 id="settings-title" className="font-display text-xl font-bold text-white">
            Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Settings"
            className="w-9 h-9 rounded-lg bg-slate-800/80 hover:bg-slate-700 flex items-center justify-center text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4 text-sm">
          {/* Audio Mute */}
          <div className="flex items-center justify-between">
            <label htmlFor="mute-toggle" className="text-slate-200 font-medium">
              Sound Output
            </label>
            <button
              id="mute-toggle"
              type="button"
              onClick={() => update('muted', !settings.muted)}
              className={`px-3.5 py-1.5 rounded-md font-medium text-xs cursor-pointer ${
                settings.muted
                  ? 'bg-rose-500/25 text-rose-200 border border-rose-400/40'
                  : 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40'
              }`}
            >
              {settings.muted ? 'Muted' : 'Active'}
            </button>
          </div>

          {/* Master Volume */}
          <div>
            <div className="flex justify-between text-slate-200 mb-1">
              <label htmlFor="vol-master">Master Volume</label>
              <span className="font-mono-num text-xs text-slate-300">
                {Math.round(settings.masterVolume * 100)}%
              </span>
            </div>
            <input
              id="vol-master"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.masterVolume}
              onChange={(e) => update('masterVolume', Number(e.target.value))}
              className="w-full accent-amber-400"
            />
          </div>

          {/* Music Volume */}
          <div>
            <div className="flex justify-between text-slate-200 mb-1">
              <label htmlFor="vol-music">Music Volume</label>
              <span className="font-mono-num text-xs text-slate-300">
                {Math.round(settings.musicVolume * 100)}%
              </span>
            </div>
            <input
              id="vol-music"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.musicVolume}
              onChange={(e) => update('musicVolume', Number(e.target.value))}
              className="w-full accent-amber-400"
            />
          </div>

          {/* SFX Volume */}
          <div>
            <div className="flex justify-between text-slate-200 mb-1">
              <label htmlFor="vol-sfx">Effects Volume</label>
              <span className="font-mono-num text-xs text-slate-300">
                {Math.round(settings.sfxVolume * 100)}%
              </span>
            </div>
            <input
              id="vol-sfx"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.sfxVolume}
              onChange={(e) => update('sfxVolume', Number(e.target.value))}
              className="w-full accent-amber-400"
            />
          </div>

          {/* Camera Sensitivity */}
          <div>
            <div className="flex justify-between text-slate-200 mb-1">
              <label htmlFor="cam-sens">Camera Sensitivity</label>
              <span className="font-mono-num text-xs text-slate-300">
                {settings.cameraSensitivity.toFixed(1)}x
              </span>
            </div>
            <input
              id="cam-sens"
              type="range"
              min={0.5}
              max={2.0}
              step={0.1}
              value={settings.cameraSensitivity}
              onChange={(e) => update('cameraSensitivity', Number(e.target.value))}
              className="w-full accent-sky-400"
            />
          </div>

          {/* Dynamic environment controls */}
          <div className="rounded-lg bg-slate-900/75 border border-white/10 p-3 space-y-3">
            <div className="text-slate-100 font-semibold">World Environment</div>
            <label className="flex items-center justify-between gap-3 text-sm text-slate-200">
              <span>Weather effects</span>
              <input type="checkbox" checked={settings.weatherEnabled} onChange={(e) => update('weatherEnabled', e.target.checked)} className="accent-sky-400 w-4 h-4" />
            </label>
            <label className="flex items-center justify-between gap-3 text-sm text-slate-200">
              <span>Mini-map and exploration fog</span>
              <input type="checkbox" checked={settings.miniMapEnabled} onChange={(e) => update('miniMapEnabled', e.target.checked)} className="accent-sky-400 w-4 h-4" />
            </label>
            <div>
              <div className="flex justify-between text-sm text-slate-200 mb-1">
                <label htmlFor="cycle-speed">Day-night cycle speed</label>
                <span className="font-mono-num">{settings.cycleSpeed.toFixed(2)}x</span>
              </div>
              <input id="cycle-speed" type="range" min={0.25} max={4} step={0.25} value={settings.cycleSpeed} onChange={(e) => update('cycleSpeed', Number(e.target.value))} className="w-full accent-sky-400" />
            </div>
            <div>
              <label htmlFor="fixed-time" className="block text-sm text-slate-200 mb-1">Time of day</label>
              <select id="fixed-time" value={settings.fixedTimeOfDay === null ? 'dynamic' : String(settings.fixedTimeOfDay)} onChange={(e) => update('fixedTimeOfDay', e.target.value === 'dynamic' ? null : Number(e.target.value))} className="w-full rounded-md bg-slate-800 text-white border border-white/10 px-3 py-2 text-sm">
                <option value="dynamic">Dynamic cycle</option>
                <option value="0.25">Dawn</option>
                <option value="0.5">Midday</option>
                <option value="0.75">Sunset</option>
                <option value="0">Midnight</option>
              </select>
            </div>
          </div>

          {/* Graphics Quality */}
          <div>
            <div className="text-slate-200 mb-1.5 font-medium">Graphics Quality</div>
            <div className="grid grid-cols-3 gap-1.5 bg-slate-900/90 p-1 rounded-lg">
              {qualities.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => update('graphicsQuality', q)}
                  className={`py-1.5 rounded-md text-xs font-semibold capitalize cursor-pointer transition-colors ${
                    settings.graphicsQuality === q
                      ? 'bg-sky-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* Touch Controls */}
          <div>
            <div className="text-slate-200 mb-1.5 font-medium">Touch Controls</div>
            <div className="grid grid-cols-3 gap-1.5 bg-slate-900/90 p-1 rounded-lg">
              {touchModes.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => update('touchControls', m.value)}
                  className={`py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                    settings.touchControls === m.value
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {onReplayTutorial && (
            <div className="flex items-center justify-between gap-3 rounded-lg border border-cyan-300/15 bg-cyan-950/20 p-3">
              <div>
                <div className="text-sm font-semibold text-cyan-100">Interactive Tutorial</div>
                <p className="text-[11px] text-slate-400">Replay the movement, combat and traversal walkthrough.</p>
              </div>
              <button type="button" onClick={onReplayTutorial} className="shrink-0 rounded-md bg-cyan-500/20 px-3 py-2 text-xs font-bold text-cyan-100 hover:bg-cyan-500/30">Replay</button>
            </div>
          )}

          {/* Compact HUD, accessibility and touch preferences */}
          <div className="rounded-lg border border-cyan-300/15 bg-cyan-950/20 p-3 space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-cyan-100">Mobile HUD</div>
            <div className="flex items-center justify-between gap-3"><label htmlFor="hud-style" className="text-slate-200">HUD Style</label><select id="hud-style" value={settings.hudStyle ?? 'minimal'} onChange={e => update('hudStyle', e.target.value as NonNullable<GameSettings['hudStyle']>)} className="rounded-md border border-white/10 bg-slate-900 px-2 py-1.5 text-xs text-white"><option value="minimal">Minimal</option><option value="standard">Standard</option><option value="full">Full</option></select></div>
            <div><div className="flex justify-between text-xs text-slate-200"><label htmlFor="hud-scale">HUD Scale</label><span className="font-mono-num">{Math.round((settings.hudScale ?? 1)*100)}%</span></div><input id="hud-scale" type="range" min=".7" max="1.3" step=".05" value={settings.hudScale ?? 1} onChange={e=>update('hudScale',Number(e.target.value))} className="w-full accent-cyan-400"/></div>
            <div className="flex items-center justify-between"><label htmlFor="left-handed" className="text-xs text-slate-200">Left-handed controls</label><input id="left-handed" type="checkbox" checked={settings.leftHandedMode ?? false} onChange={e=>update('leftHandedMode',e.target.checked)} className="h-4 w-4 accent-cyan-400"/></div>
            <div className="flex items-center justify-between"><label htmlFor="haptics" className="text-xs text-slate-200">Button vibration</label><input id="haptics" type="checkbox" checked={settings.hapticsEnabled ?? true} onChange={e=>update('hapticsEnabled',e.target.checked)} className="h-4 w-4 accent-cyan-400"/></div>
            <div className="flex items-center justify-between"><label htmlFor="floating-joystick" className="text-xs text-slate-200">Floating joystick</label><input id="floating-joystick" type="checkbox" checked={settings.floatingJoystick ?? false} onChange={e=>update('floatingJoystick',e.target.checked)} className="h-4 w-4 accent-cyan-400"/></div>
            <div className="flex items-center justify-between"><label htmlFor="minimap-size" className="text-xs text-slate-200">Mini-map size</label><select id="minimap-size" value={settings.miniMapSize ?? 'small'} onChange={e=>update('miniMapSize',e.target.value as NonNullable<GameSettings['miniMapSize']>)} className="rounded-md border border-white/10 bg-slate-900 px-2 py-1.5 text-xs text-white"><option value="small">S</option><option value="medium">M</option><option value="large">L</option></select></div>
            <button type="button" onClick={()=>onChange({...settings,hudStyle:window.matchMedia('(pointer: coarse)').matches?'minimal':'standard',hudScale:DEFAULT_SETTINGS.hudScale,leftHandedMode:DEFAULT_SETTINGS.leftHandedMode,hapticsEnabled:DEFAULT_SETTINGS.hapticsEnabled,floatingJoystick:DEFAULT_SETTINGS.floatingJoystick,miniMapSize:DEFAULT_SETTINGS.miniMapSize,controls:{...DEFAULT_SETTINGS.controls,joyOffset:{...DEFAULT_SETTINGS.controls.joyOffset},jumpOffset:{...DEFAULT_SETTINGS.controls.jumpOffset},sprintOffset:{...DEFAULT_SETTINGS.controls.sprintOffset},grappleOffset:{...DEFAULT_SETTINGS.controls.grappleOffset},dodgeOffset:{...DEFAULT_SETTINGS.controls.dodgeOffset}}})} className="w-full rounded-md bg-slate-700/80 px-3 py-2 text-xs font-semibold text-white">Reset HUD to default</button>
          </div>

          {/* Button Size & Layout Customization */}
          <div className="rounded-lg bg-slate-900/75 border border-white/10 p-3 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-100 font-semibold text-xs uppercase tracking-wider">
                Button Size & Layout
              </span>
              {onOpenCustomizer && (
                <button
                  type="button"
                  onClick={onOpenCustomizer}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs cursor-pointer"
                >
                  <Move className="w-3.5 h-3.5" />
                  <span>Customize Layout</span>
                </button>
              )}
            </div>

            <div>
              <div className="flex justify-between text-slate-200 mb-1 text-xs">
                <label htmlFor="set-btn-size">Action Button Size</label>
                <span className="font-mono-num text-amber-300 font-semibold">
                  {Math.round(settings.controls.buttonScale * 100)}%
                </span>
              </div>
              <input
                id="set-btn-size"
                type="range"
                min={0.85}
                max={1.65}
                step={0.05}
                value={settings.controls.buttonScale}
                onChange={(e) =>
                  update('controls', {
                    ...settings.controls,
                    buttonScale: Number(e.target.value),
                  })
                }
                className="w-full accent-amber-400"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-200 mb-1 text-xs">
                <label htmlFor="set-hud-size">Top HUD Buttons Size</label>
                <span className="font-mono-num text-emerald-300 font-semibold">
                  {Math.round(settings.controls.hudButtonScale * 100)}%
                </span>
              </div>
              <input
                id="set-hud-size"
                type="range"
                min={0.9}
                max={1.45}
                step={0.05}
                value={settings.controls.hudButtonScale}
                onChange={(e) =>
                  update('controls', {
                    ...settings.controls,
                    hudButtonScale: Number(e.target.value),
                  })
                }
                className="w-full accent-emerald-400"
              />
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
