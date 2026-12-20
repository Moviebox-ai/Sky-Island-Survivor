import type { ControlCustomization, GameSettings, SavedJourney } from './types';
import { createProgressionState, normalizeProgressionState, type ProgressionState } from './skills';
import { createMapExplorationState, normalizeMapExplorationState, type MapExplorationState } from './minimap';

const STORAGE_KEY_SETTINGS = 'sky_island_survivor_settings_v1';
const STORAGE_KEY_BEST_SCORE = 'sky_island_survivor_best_score_v1';
const STORAGE_KEY_BEST_TIME = 'sky_island_survivor_best_time_v1';
const STORAGE_KEY_SAVED_JOURNEY = 'sky_island_survivor_journey_v1';
const STORAGE_KEY_UNLOCKED_LANDS = 'sky_island_survivor_unlocked_lands_v1';
const STORAGE_KEY_PROGRESSION = 'sky_island_survivor_progression_v1';
const STORAGE_KEY_MAP_EXPLORATION = 'sky_island_survivor_map_exploration_v1';

export const DEFAULT_CONTROL_CUSTOMIZATION: ControlCustomization = {
  buttonScale: 1.15,
  joystickScale: 1.1,
  hudButtonScale: 1.05,
  buttonOpacity: 0.92,
  joyOffset: { x: 0, y: 0 },
  jumpOffset: { x: 0, y: 0 },
  sprintOffset: { x: 0, y: 0 },
  grappleOffset: { x: 0, y: 0 },
  dodgeOffset: { x: 0, y: 0 },
};

export const DEFAULT_SETTINGS: GameSettings = {
  masterVolume: 0.7,
  musicVolume: 0.45,
  sfxVolume: 0.85,
  muted: false,
  graphicsQuality: 'high',
  cameraSensitivity: 1.0,
  touchControls: 'auto',
  cycleSpeed: 1,
  fixedTimeOfDay: null,
  weatherEnabled: true,
  miniMapEnabled: true,
  hudStyle: 'standard',
  hudScale: 1,
  leftHandedMode: false,
  hapticsEnabled: true,
  floatingJoystick: false,
  miniMapSize: 'small',
  controls: {
    ...DEFAULT_CONTROL_CUSTOMIZATION,
    joyOffset: { ...DEFAULT_CONTROL_CUSTOMIZATION.joyOffset },
    jumpOffset: { ...DEFAULT_CONTROL_CUSTOMIZATION.jumpOffset },
    sprintOffset: { ...DEFAULT_CONTROL_CUSTOMIZATION.sprintOffset },
    grappleOffset: { ...DEFAULT_CONTROL_CUSTOMIZATION.grappleOffset },
    dodgeOffset: { ...DEFAULT_CONTROL_CUSTOMIZATION.dodgeOffset },
  },
};

export function loadSettings(): GameSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_SETTINGS);
    if (!raw) {
      const defaults = structuredClone ? structuredClone(DEFAULT_SETTINGS) : { ...DEFAULT_SETTINGS };
      return { ...defaults, hudStyle: typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches ? 'minimal' : 'standard' };
    }
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    const rawControls = parsed.controls;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      cycleSpeed: typeof parsed.cycleSpeed === 'number' ? Math.min(4, Math.max(0.25, parsed.cycleSpeed)) : DEFAULT_SETTINGS.cycleSpeed,
      fixedTimeOfDay: typeof parsed.fixedTimeOfDay === 'number' ? ((parsed.fixedTimeOfDay % 1) + 1) % 1 : null,
      weatherEnabled: typeof parsed.weatherEnabled === 'boolean' ? parsed.weatherEnabled : true,
      miniMapEnabled: typeof parsed.miniMapEnabled === 'boolean' ? parsed.miniMapEnabled : true,
      hudStyle: parsed.hudStyle === 'standard' || parsed.hudStyle === 'full' ? parsed.hudStyle : parsed.hudStyle === 'minimal' ? 'minimal' : (typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches ? 'minimal' : 'standard'),
      hudScale: typeof parsed.hudScale === 'number' ? Math.min(1.3, Math.max(.7, parsed.hudScale)) : 1,
      leftHandedMode: typeof parsed.leftHandedMode === 'boolean' ? parsed.leftHandedMode : false,
      hapticsEnabled: typeof parsed.hapticsEnabled === 'boolean' ? parsed.hapticsEnabled : true,
      floatingJoystick: typeof parsed.floatingJoystick === 'boolean' ? parsed.floatingJoystick : false,
      miniMapSize: parsed.miniMapSize === 'medium' || parsed.miniMapSize === 'large' ? parsed.miniMapSize : 'small',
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
        grappleOffset: {
          ...DEFAULT_CONTROL_CUSTOMIZATION.grappleOffset,
          ...(rawControls?.grappleOffset ?? {}),
        },
        dodgeOffset: {
          ...DEFAULT_CONTROL_CUSTOMIZATION.dodgeOffset,
          ...(rawControls?.dodgeOffset ?? {}),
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

export function loadSavedJourney(): SavedJourney | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_SAVED_JOURNEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedJourney>;
    if (
      typeof parsed.checkpointId !== 'number' ||
      typeof parsed.islandId !== 'number' ||
      !Array.isArray(parsed.crystalsCollected)
    ) {
      return null;
    }
    if ((parsed.level ?? 1) <= 1 && parsed.checkpointId <= 1 && !parsed.crystalsCollected.some(Boolean)) {
      return null;
    }
    return {
      level: parsed.level === 2 ? 2 : 1,
      checkpointId: Math.max(1, Math.floor(parsed.checkpointId)),
      islandId: Math.max(1, Math.floor(parsed.islandId)),
      islandName: typeof parsed.islandName === 'string' ? parsed.islandName : `Sky Land ${parsed.islandId}`,
      crystalsCollected: parsed.crystalsCollected.map(Boolean),
      relicsCollected: Array.isArray(parsed.relicsCollected)
        ? parsed.relicsCollected.map(Boolean)
        : [],
      elapsedSeconds:
        typeof parsed.elapsedSeconds === 'number' && Number.isFinite(parsed.elapsedSeconds)
          ? Math.max(0, parsed.elapsedSeconds)
          : 0,
      damageTaken:
        typeof parsed.damageTaken === 'number' && Number.isFinite(parsed.damageTaken)
          ? Math.max(0, parsed.damageTaken)
          : 0,
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
      timeOfDay: typeof parsed.timeOfDay === 'number' && Number.isFinite(parsed.timeOfDay) ? ((parsed.timeOfDay % 1) + 1) % 1 : 0.28,
    };
  } catch {
    return null;
  }
}

export function saveSavedJourney(journey: SavedJourney): void {
  try {
    if ((journey.level ?? 1) <= 1 && journey.checkpointId <= 1 && !journey.crystalsCollected.some(Boolean)) return;
    window.localStorage.setItem(STORAGE_KEY_SAVED_JOURNEY, JSON.stringify(journey));
  } catch {
    // Ignore storage errors
  }
}

export function clearSavedJourney(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY_SAVED_JOURNEY);
  } catch {
    // Ignore
  }
}

export function loadUnlockedLands(): number {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_UNLOCKED_LANDS);
    const val = raw ? Number(raw) : 1;
    return Number.isFinite(val) && val >= 1 ? Math.floor(val) : 1;
  } catch {
    return 1;
  }
}

export function saveUnlockedLand(islandId: number): number {
  const prev = loadUnlockedLands();
  const next = Math.max(prev, Math.floor(islandId));
  try {
    window.localStorage.setItem(STORAGE_KEY_UNLOCKED_LANDS, String(next));
  } catch {
    // Ignore
  }
  return next;
}



import { createInventory, normalizeInventory, type InventoryState } from './adventure';
const STORAGE_KEY_ADVENTURE = 'sky_island_survivor_adventure_v1';

export function loadAdventureInventory(): InventoryState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_ADVENTURE);
    return raw ? normalizeInventory(JSON.parse(raw)) : createInventory();
  } catch {
    return createInventory();
  }
}

export function saveAdventureInventory(inventory: InventoryState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY_ADVENTURE, JSON.stringify(normalizeInventory(inventory)));
  } catch {
    // Storage may be unavailable in embedded or private browsing contexts.
  }
}


/** New progression storage is separate from legacy journey/inventory records. */
export function loadProgressionState(): ProgressionState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_PROGRESSION);
    return raw ? normalizeProgressionState(JSON.parse(raw)) : createProgressionState();
  } catch {
    return createProgressionState();
  }
}

export function saveProgressionState(state: ProgressionState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY_PROGRESSION, JSON.stringify(normalizeProgressionState(state)));
  } catch {
    // Keep gameplay available if embedded storage is unavailable or full.
  }
}


export function loadMapExplorationState(): MapExplorationState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_MAP_EXPLORATION);
    return raw ? normalizeMapExplorationState(JSON.parse(raw)) : createMapExplorationState();
  } catch {
    return createMapExplorationState();
  }
}

export function saveMapExplorationState(state: MapExplorationState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY_MAP_EXPLORATION, JSON.stringify(normalizeMapExplorationState(state)));
  } catch {
    // Map fog is optional; never block gameplay if storage is unavailable.
  }
}
