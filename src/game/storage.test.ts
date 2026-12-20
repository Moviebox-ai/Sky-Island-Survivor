import test from 'node:test';
import assert from 'node:assert/strict';
import { loadMapExplorationState, loadProgressionState, loadSavedJourney, loadSettings } from './storage';

test('legacy local saves migrate missing controls and progression fields safely', () => {
  const values = new Map<string, string>();
  values.set('sky_island_survivor_settings_v1', JSON.stringify({
    touchControls: 'auto',
    controls: { buttonScale: 1.2, joyOffset: { x: 12, y: -4 } },
  }));
  values.set('sky_island_survivor_journey_v1', JSON.stringify({
    checkpointId: 2, islandId: 2, islandName: 'Crags', crystalsCollected: [true],
  }));
  values.set('sky_island_survivor_progression_v1', JSON.stringify({
    level: 4, xp: 25, unlockedSkills: ['warrior_edge'],
  }));
  values.set('sky_island_survivor_map_exploration_v1', JSON.stringify({ levelOneCells: [1, 1, -2, 9], levelTwoCells: [4] }));
  const previousWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const fakeWindow = {
    localStorage: {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, value); },
      removeItem: (key: string) => { values.delete(key); },
    },
  };
  Object.defineProperty(globalThis, 'window', { configurable: true, value: fakeWindow });
  try {
    const settings = loadSettings();
    assert.deepEqual(settings.controls.grappleOffset, { x: 0, y: 0 });
    assert.deepEqual(settings.controls.dodgeOffset, { x: 0, y: 0 });
    assert.deepEqual(settings.controls.joyOffset, { x: 12, y: -4 });

    const journey = loadSavedJourney();
    assert.equal(journey?.timeOfDay, 0.28);

    const progression = loadProgressionState();
    assert.equal(progression.level, 4);
    assert.equal(progression.skillPoints, 2);
    assert.deepEqual(progression.unlockedSkills, ['warrior_edge']);
    assert.equal(progression.tutorialCompleted, false);
    assert.equal(progression.tutorialStep, 0);

    const exploration = loadMapExplorationState();
    assert.deepEqual(exploration.levelOneCells, [1, 9]);
    assert.deepEqual(exploration.levelTwoCells, [4]);
  } finally {
    if (previousWindow) Object.defineProperty(globalThis, 'window', previousWindow);
    else Reflect.deleteProperty(globalThis, 'window');
  }
});
