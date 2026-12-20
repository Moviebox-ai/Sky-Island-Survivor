import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_ENVIRONMENT_CYCLE, normalizeTimeOfDay, sampleEnvironmentCycle } from './environmentCycle';

test('environment cycle advances through a full day at configured duration', () => {
  const start = sampleEnvironmentCycle(0);
  const half = sampleEnvironmentCycle(DEFAULT_ENVIRONMENT_CYCLE.cycleDurationSeconds / 2);
  assert.equal(start.timeOfDay, 0);
  assert.ok(half.timeOfDay > 0.49 && half.timeOfDay < 0.51);
  assert.notEqual(start.palette.zenith, half.palette.zenith);
});

test('fixed time freezes the clock and exposes night state', () => {
  const night = sampleEnvironmentCycle(500, { ...DEFAULT_ENVIRONMENT_CYCLE, fixedTime: 0.75 });
  assert.equal(night.timeOfDay, 0.75);
  assert.equal(night.isNight, true);
  assert.ok(night.starVisibility > 0);
});

test('time normalization safely wraps and rejects invalid data', () => {
  assert.equal(normalizeTimeOfDay(1.25), 0.25);
  assert.equal(normalizeTimeOfDay(-0.25), 0.75);
  assert.equal(normalizeTimeOfDay(Number.NaN), 0.28);
});
