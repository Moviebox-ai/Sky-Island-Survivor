import assert from 'node:assert/strict';
import test from 'node:test';
import { ISLANDS, LEVEL_TWO_ISLANDS, TOTAL_ISLANDS } from './worldData';

test('Ancient Jungle Realm has ten named islands using the existing traversal layout', () => {
  assert.equal(LEVEL_TWO_ISLANDS.length, TOTAL_ISLANDS);
  assert.equal(new Set(LEVEL_TWO_ISLANDS.map((island) => island.name)).size, TOTAL_ISLANDS);
  for (let index = 0; index < TOTAL_ISLANDS; index++) {
    const skyIsland = ISLANDS[index];
    const jungleIsland = LEVEL_TWO_ISLANDS[index];
    assert.equal(jungleIsland.theme, 'ancient_jungle');
    assert.equal(jungleIsland.x, skyIsland.x);
    assert.equal(jungleIsland.yTop, skyIsland.yTop);
    assert.equal(jungleIsland.z, skyIsland.z);
  }
});
