import type { ControlCustomization, GameSettings } from './types';

const STORAGE_KEY_SETTINGS = 'sky_island_survivor_settings_v1';
const STORAGE_KEY_BEST_SCORE = 'sky_island_survivor_best_score_v1';
const STORAGE_KEY_BEST_TIME = 'sky_island_survivor_best_time_v1';

export const DEFAULT_CONTROL_CUSTOMIZATION: ControlCustomization = {
  buttonScale: 1.15,
  joystickScale: 1.1,
  hudButtonScale: 1.05,
  buttonOpacity: 0.92,
  joyOffset: { x: 0, y: 0 },
  jumpOffset: { x: 0, y: 0 },
  sprintOffset: { x: 0, y: 0 },
};

export const DEFAULT_SETTINGS: GameSettings = {
  masterVolume: 0.7,
  musicVolume: 0.45,
  sfxVolume: 0.85,
  muted: false,
  graphicsQuality: 'high',
  cameraSensitivity: 1.0,
  touchControls: 'auto',
  controls: {
    ...DEFAULT_CONTROL_CUSTOMIZATION,
    joyOffset: { ...DEFAULT_CONTROL_CUSTOMIZATION.joyOffset },
    jumpOffset: { ...DEFAULT_CONTROL_CUSTOMIZATION.jumpOffset },
    sprintOffset: { ...DEFAULT_CONTROL_CUSTOMIZATION.sprintOffset },
  },
};

export function loadSettings(): GameSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_SETTINGS);
    if (!raw) return structuredClone ? structuredClone(DEFAULT_SETTINGS) : { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    const rawControls = parsed.controls;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      controls: {
        ...DEFAULT_CONTROL_CUSTOMIZATION,
        ...(rawControls ?? {}),
        joyOffset: {
          ...DEFAULT_CONTROL_CUSTOMIZATION.joyOffset,
          ...(rawControls?.joyOffset ?? {}),
        },
        jumpOffset: {
          ...DEFAULT_CONTROL_CUSTOMIZATION.jumpOffset,
          ...(rawControls?.jumpOffset ?? {}),
        },
        sprintOffset: {
          ...DEFAULT_CONTROL_CUSTOMIZATION.sprintOffset,
          ...(rawControls?.sprintOffset ?? {}),
        },
      },
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    window.localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors in sandboxed iframes
  }
}

export function loadBestScore(): number {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_BEST_SCORE);
    const val = raw ? Number(raw) : 0;
    return Number.isFinite(val) && val > 0 ? Math.floor(val) : 0;
  } catch {
    return 0;
  }
}

export function saveBestScore(score: number): number {
  const prev = loadBestScore();
  const next = Math.max(prev, Math.floor(score));
  try {
    window.localStorage.setItem(STORAGE_KEY_BEST_SCORE, String(next));
  } catch {
    // Ignore
  }
  return next;
}

export function loadBestTime(): number | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_BEST_TIME);
    if (!raw) return null;
    const val = Number(raw);
    return Number.isFinite(val) && val > 0 ? val : null;
  } catch {
    return null;
  }
}

export function saveBestTime(seconds: number): number {
  const prev = loadBestTime();
  const next = prev === null ? seconds : Math.min(prev, seconds);
  try {
    window.localStorage.setItem(STORAGE_KEY_BEST_TIME, next.toFixed(2));
  } catch {
    // Ignore
  }
  return next;
}
