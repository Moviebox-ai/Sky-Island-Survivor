import test from 'node:test';
import assert from 'node:assert/strict';
import { createMapExplorationState, getMapBounds, isMapCellExplored, normalizeMapExplorationState, revealMapArea, worldToMapCell } from './minimap';

test('map bounds and world cells map deterministically', () => {
  const bounds = getMapBounds([{ id: 1, name: 'A', x: 0, z: 0, radius: 10 }, { id: 2, name: 'B', x: 30, z: -20, radius: 5 }]);
  assert.deepEqual(bounds, { minX: -10, maxX: 35, minZ: -25, maxZ: 10 });
  assert.equal(worldToMapCell(-10, -25, bounds).index, 0);
  assert.equal(worldToMapCell(35, 10, bounds).index, 1023);
});

test('fog-of-war reveals local cells and keeps separate realm exploration', () => {
  const bounds = { minX: 0, maxX: 32, minZ: 0, maxZ: 32 };
  const first = revealMapArea(createMapExplorationState(), 1, 16, 16, bounds);
  assert.equal(first.changed, true);
  assert.equal(first.state.levelOneCells.length, 9);
  assert.equal(first.state.levelTwoCells.length, 0);
  assert.equal(isMapCellExplored(first.state.levelOneCells, 16, 16, bounds), true);
  assert.equal(revealMapArea(first.state, 1, 16, 16, bounds).changed, false);
  const second = revealMapArea(first.state, 2, 16, 16, bounds);
  assert.equal(second.state.levelTwoCells.length, 9);
});

test('exploration save normalization filters invalid and duplicate cells', () => {
  const normalized = normalizeMapExplorationState({ levelOneCells: [1, 1, -2, 1024, 8.2, 4], levelTwoCells: 'bad' });
  assert.deepEqual(normalized.levelOneCells, [1, 4]);
  assert.deepEqual(normalized.levelTwoCells, []);
});
