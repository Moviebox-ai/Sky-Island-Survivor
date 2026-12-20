import assert from 'node:assert/strict';
import test from 'node:test';
import { GRAPPLE_ANCHORS, ISLANDS, LEVEL_TWO_ISLANDS, TOTAL_ISLANDS } from './worldData';
import { sampleIslandTerrainHeight } from '../engine/terrain/generator';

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

test('procedural island terrain is deterministic, island-seeded, and preserves the central gameplay plateau', () => {
  for (const island of ISLANDS) {
    const first = sampleIslandTerrainHeight(island, island.x + island.radius * 0.9, island.z);
    const second = sampleIslandTerrainHeight(island, island.x + island.radius * 0.9, island.z);
    assert.equal(first, second, `Island ${island.id} terrain must be deterministic`);
    assert.ok(Number.isFinite(first));
    assert.ok(Math.abs(sampleIslandTerrainHeight(island, island.x, island.z) - island.yTop) < 0.1);
  }
  const edgeHeights = ISLANDS.map((island) =>
    sampleIslandTerrainHeight(island, island.x + island.radius * 0.9, island.z),
  );
  assert.ok(new Set(edgeHeights).size > 5, 'Island-specific seeds should create visibly distinct silhouettes');
});


test('twenty grapple anchors are distributed across all ten islands', () => {
  assert.equal(GRAPPLE_ANCHORS.length, 20);
  assert.equal(new Set(GRAPPLE_ANCHORS.map((anchor) => anchor.id)).size, 20);
  for (const island of ISLANDS) {
    assert.equal(GRAPPLE_ANCHORS.filter((anchor) => anchor.islandId === island.id).length, 2);
  }
});
