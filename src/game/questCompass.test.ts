import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveQuestCompass } from './questCompass';

test('quest compass selects the nearest objective and calculates distance', () => {
  const reading = resolveQuestCompass({ x: 0, z: 0, cameraYaw: 0 }, [
    { id: 'far', label: 'Far Crystal', x: 0, z: -20, kind: 'crystal' },
    { id: 'near', label: 'Nearby Portal', x: 3, z: 0, kind: 'portal' },
  ]);
  assert.equal(reading.objective?.id, 'near');
  assert.equal(reading.distance, 3);
  assert.ok(reading.relativeBearing > 0);
});

test('quest compass safely handles an empty objective list', () => {
  assert.deepEqual(resolveQuestCompass({ x: 0, z: 0, cameraYaw: 0 }, []), {
    objective: null, distance: 0, relativeBearing: 0,
  });
});
