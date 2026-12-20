import test from 'node:test';
import assert from 'node:assert/strict';
import { chooseWeather, hasWeatherImpact, sampleWeather } from './weather';

test('weather selection is deterministic and biome biased', () => {
  assert.deepEqual(chooseWeather('frost', 12), chooseWeather('frost', 12));
  const frostKinds = new Set(Array.from({ length: 80 }, (_, seed) => chooseWeather('frost', seed).kind));
  assert.ok(frostKinds.has('snow'));
});

test('storm and snow expose expected gameplay parameters', () => {
  const storm = sampleWeather('storm');
  const snow = sampleWeather('snow', 0.5);
  assert.ok(storm.windX > snow.windX);
  assert.ok(storm.lightningChancePerSecond > 0);
  assert.equal(snow.wetness, 0.06);
  assert.equal(hasWeatherImpact('storm'), true);
  assert.equal(hasWeatherImpact('cloudy'), false);
});
