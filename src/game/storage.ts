import type { GameSettings } from './types';

const STORAGE_KEY_SETTINGS = 'sky_island_survivor_settings_v1';
const STORAGE_KEY_BEST_SCORE = 'sky_island_survivor_best_score_v1';
const STORAGE_KEY_BEST_TIME = 'sky_island_survivor_best_time_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  masterVolume: 0.7,
  musicVolume: 0.45,
  sfxVolume: 0.85,
  muted: false,
  graphicsQuality: 'high',
  cameraSensitivity: 1.0,
  touchControls: 'auto',
};

export function loadSettings(): GameSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_SETTINGS);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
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
