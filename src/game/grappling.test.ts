import test from 'node:test';
import assert from 'node:assert/strict';
import { beginGrapple, clampGrappleVelocity, computeGrappleAcceleration, EMPTY_GRAPPLE_STATE, GRAPPLE_STAMINA_COST } from './grappling';

const anchor = { id: 'ring-01', x: 0, y: 12, z: -8, radius: 1, kind: 'ring' as const, enabled: true };

test('grapple validates range and spends stamina on a valid anchor', () => {
  const result = beginGrapple({ x: 0, y: 0, z: 0 }, anchor, EMPTY_GRAPPLE_STATE, 80);
  assert.equal(result.started, true);
  assert.equal(result.stamina, 80 - GRAPPLE_STAMINA_COST);
  assert.equal(result.state.anchorId, 'ring-01');
  assert.equal(beginGrapple({ x: 0, y: 0, z: 0 }, { ...anchor, enabled: false }, EMPTY_GRAPPLE_STATE, 80).reason, 'invalid_anchor');
});

test('grapple pull points toward the anchor and velocity is bounded', () => {
  const force = computeGrappleAcceleration({ x: 0, y: 0, z: 0 }, anchor);
  assert.ok(force.y > 0 && force.z < 0);
  const velocity = clampGrappleVelocity({ x: 50, y: 0, z: 0 });
  assert.ok(Math.hypot(velocity.x, velocity.y, velocity.z) <= 20.0001);
});
