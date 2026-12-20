import test from 'node:test';
import assert from 'node:assert/strict';
import { DODGE_STAMINA_COST, EMPTY_DODGE_STATE, isDodgeInvulnerable, startDodge, stepDodge } from './dodge';

test('dodge spends stamina and grants a short invulnerability window', () => {
  const result = startDodge(EMPTY_DODGE_STATE, 80, 1, 0, 0, 0);
  assert.equal(result.started, true);
  assert.equal(result.stamina, 80 - DODGE_STAMINA_COST);
  assert.equal(isDodgeInvulnerable(result.state), true);
  const afterThreeFrames = stepDodge(stepDodge(stepDodge(result.state, 0.1), 0.1), 0.1);
  assert.equal(isDodgeInvulnerable(afterThreeFrames), false);
});

test('dodge rejects insufficient stamina and active cooldown', () => {
  assert.equal(startDodge(EMPTY_DODGE_STATE, 10, 0, 1, 0, 0).started, false);
  const started = startDodge(EMPTY_DODGE_STATE, 100, 0, 1, 0, 0);
  assert.equal(startDodge(started.state, 100, 0, 1, 0, 0).started, false);
});
