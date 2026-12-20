import test from 'node:test';
import assert from 'node:assert/strict';
import { isEnemySpawnActive } from './enemySchedule';

test('ordinary enemies stay active while nocturnal encounters only activate at night', () => {
  assert.equal(isEnemySpawnActive({}, false), true);
  assert.equal(isEnemySpawnActive({ nightOnly: true }, false), false);
  assert.equal(isEnemySpawnActive({ nightOnly: true }, true), true);
});
