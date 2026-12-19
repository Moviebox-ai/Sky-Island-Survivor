import assert from 'node:assert/strict';
import test from 'node:test';
import { getPortalProgression } from './progression';

test('Level 1 portal advances into Level 2 instead of ending the game', () => {
  assert.equal(getPortalProgression(1), 'advance-to-level-two');
});

test('Level 2 portal completes the campaign', () => {
  assert.equal(getPortalProgression(2), 'complete-game');
});
