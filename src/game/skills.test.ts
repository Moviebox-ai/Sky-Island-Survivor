import test from 'node:test';
import assert from 'node:assert/strict';
import {
  awardExperience, claimDailyReward, createProgressionState, getDailyRewardStatus,
  getSkillBonuses, normalizeProgressionState, purchaseSkill, respecSkills, xpForNextLevel,
} from './skills';

test('experience awards level up to 30 and grant one skill point per level', () => {
  const result = awardExperience(createProgressionState(), xpForNextLevel(1) + xpForNextLevel(2) + 15);
  assert.equal(result.state.level, 3);
  assert.equal(result.state.skillPoints, 2);
  assert.equal(result.state.xp, 15);
  assert.equal(result.levelsGained, 2);
});

test('skill purchases enforce prerequisites and apply modest branch bonuses', () => {
  const state = { ...createProgressionState(), skillPoints: 3 };
  assert.equal(purchaseSkill(state, 'warrior_tempo').reason, 'prerequisite');
  const first = purchaseSkill(state, 'warrior_edge');
  const second = purchaseSkill(first.state, 'warrior_tempo');
  assert.equal(second.purchased, true);
  assert.equal(second.state.skillPoints, 1);
  assert.ok(getSkillBonuses(second.state).damageMultiplier > 1);
  assert.ok(getSkillBonuses(second.state).attackSpeedMultiplier < 1);
});

test('respec restores spent points and charges sky shards', () => {
  const state = { ...createProgressionState(), level: 4, skillPoints: 1, unlockedSkills: ['warrior_edge', 'warrior_tempo'] as ('warrior_edge' | 'warrior_tempo')[] };
  const failed = respecSkills(state, 4);
  assert.equal(failed.respeced, false);
  const reset = respecSkills(state, 10);
  assert.equal(reset.respeced, true);
  assert.equal(reset.remainingSkyShards, 0);
  assert.equal(reset.state.skillPoints, 3);
  assert.deepEqual(reset.state.unlockedSkills, []);
});

test('daily rewards use UTC day boundaries, reset missed streaks and cannot be claimed twice', () => {
  const dayOne = claimDailyReward(createProgressionState(), new Date('2026-12-20T23:55:00+08:00'));
  assert.equal(dayOne.reward?.day, 1);
  assert.equal(getDailyRewardStatus(dayOne.state, new Date('2026-12-20T23:59:00Z')), 'claimed');
  assert.equal(claimDailyReward(dayOne.state, new Date('2026-12-21T02:00:00Z')).reason, 'already_claimed');
  const dayTwo = claimDailyReward(dayOne.state, new Date('2026-12-21T23:59:00Z'));
  assert.equal(dayTwo.reward?.day, 2);
  const missed = claimDailyReward(dayTwo.state, new Date('2026-12-23T00:01:00Z'));
  assert.equal(missed.reward?.day, 1);
});

test('legacy or malformed progression saves normalize safely', () => {
  const legacy = normalizeProgressionState({ level: 3, xp: 25 });
  assert.equal(legacy.level, 3);
  assert.equal(legacy.skillPoints, 2);
  assert.deepEqual(legacy.unlockedSkills, []);
  const invalid = normalizeProgressionState({ level: 500, xp: -10, unlockedSkills: ['not-a-skill'], daily: { lastClaimUtcDate: 'bad' } });
  assert.equal(invalid.level, 30);
  assert.equal(invalid.xp, 0);
  assert.deepEqual(invalid.unlockedSkills, []);
  assert.equal(invalid.daily.lastClaimUtcDate, null);
});
