import assert from 'node:assert/strict';
import test from 'node:test';
import { createEnemyStates } from './enemyAi';
import { ENEMY_SPAWNS, LEVEL_TWO_ENEMY_SPAWNS } from './worldData';

test('Level 1 and Level 2 use separate enemy rosters', () => {
  const levelOneTypes = new Set(ENEMY_SPAWNS.map((enemy) => enemy.archetype));
  const levelTwoTypes = new Set(LEVEL_TWO_ENEMY_SPAWNS.map((enemy) => enemy.archetype));

  assert.deepEqual([...levelOneTypes].sort(), [
    'patrol_sentinel',
    'seeker_storm',
    'tempest_orbiter',
  ]);
  assert.deepEqual([...levelTwoTypes].sort(), [
    'canopy_hunter',
    'spore_shaman',
    'vine_stalker',
  ]);
  assert.equal(LEVEL_TWO_ENEMY_SPAWNS.length, 10);
  assert.equal(new Set(LEVEL_TWO_ENEMY_SPAWNS.map((enemy) => enemy.id)).size, 10);
});

test('Ancient Jungle enemies have valid island positions and distinct health profiles', () => {
  const enemies = createEnemyStates(LEVEL_TWO_ENEMY_SPAWNS);

  assert.equal(enemies.length, LEVEL_TWO_ENEMY_SPAWNS.length);
  assert.ok(enemies.every((enemy) => enemy.def.islandId >= 2 && enemy.def.islandId <= 10));
  assert.ok(enemies.every((enemy) => enemy.health === enemy.maxHealth && enemy.health > 0));
  assert.ok(enemies.every((enemy) => Number.isFinite(enemy.x) && Number.isFinite(enemy.y) && Number.isFinite(enemy.z)));

  const healthByType = new Map(
    enemies.map((enemy) => [enemy.def.archetype, enemy.maxHealth]),
  );
  assert.equal(healthByType.get('vine_stalker'), 105);
  assert.equal(healthByType.get('spore_shaman'), 72);
  assert.equal(healthByType.get('canopy_hunter'), 92);
});
