import test from 'node:test';
import assert from 'node:assert/strict';
import { computeControlLayout } from './controlLayout';
import { DEFAULT_CONTROL_CUSTOMIZATION } from './storage';

test('grapple and dodge buttons have independent configurable positions', () => {
  const base = computeControlLayout(DEFAULT_CONTROL_CUSTOMIZATION, 900, 500, false);
  const moved = computeControlLayout({
    ...DEFAULT_CONTROL_CUSTOMIZATION,
    grappleOffset: { x: 34, y: -18 },
    dodgeOffset: { x: -26, y: 22 },
  }, 900, 500, false);
  assert.equal(moved.grappleRight, base.grappleRight + 34);
  assert.equal(moved.grappleBottom, base.grappleBottom - 18);
  assert.equal(moved.dodgeRight, base.dodgeRight - 26);
  assert.equal(moved.dodgeBottom, base.dodgeBottom + 22);
  assert.equal(moved.jumpRight, base.jumpRight);
  assert.equal(moved.jumpBottom, base.jumpBottom);
});

test('custom action buttons remain within safe stage bounds', () => {
  const layout = computeControlLayout({
    ...DEFAULT_CONTROL_CUSTOMIZATION,
    grappleOffset: { x: 5000, y: 5000 },
    dodgeOffset: { x: -5000, y: -5000 },
  }, 360, 300, true);
  assert.ok(layout.grappleRight >= 8);
  assert.ok(layout.grappleBottom >= 8);
  assert.ok(layout.grappleRight + layout.grappleSize <= 352);
  assert.ok(layout.grappleBottom + layout.grappleSize <= 292);
  assert.ok(layout.dodgeRight >= 8);
  assert.ok(layout.dodgeBottom >= 8);
  assert.ok(layout.dodgeRight + layout.dodgeSize <= 352);
  assert.ok(layout.dodgeBottom + layout.dodgeSize <= 292);
});
