import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeLeaderboardEntries } from './playgama';

test('leaderboard adapter normalizes remote entries and ignores malformed rows', () => {
  const entries = normalizeLeaderboardEntries([
    { id: 'player-1', name: 'Aster', score: 420, rank: 1, photo: 'https://example.com/a.png' },
    { score: '95' },
    null,
    'bad-row',
  ]);
  assert.equal(entries.length, 2);
  assert.deepEqual(entries[0], {
    id: 'player-1', name: 'Aster', score: 420, rank: 1, photo: 'https://example.com/a.png',
  });
  assert.equal(entries[1].name, 'Wayfarer');
  assert.equal(entries[1].score, 95);
  assert.equal(entries[1].rank, 2);
});

test('leaderboard adapter returns an empty list for unavailable or malformed payloads', () => {
  assert.deepEqual(normalizeLeaderboardEntries(null), []);
  assert.deepEqual(normalizeLeaderboardEntries({ entries: [] }), []);
});
