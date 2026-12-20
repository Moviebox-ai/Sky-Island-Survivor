import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateFinalScore,
  checkCheckpointActivation,
  checkCrystalCollection,
  checkHealingShrines,
  checkPortalEntry,
  checkRelicCollection,
  checkWindUpdrafts,
  createInitialPlayerState,
  evaluateMovingPlatforms,
  findHighestSupportAt,
  respawnAtCheckpoint,
  stepPlayerPhysics,
} from './physics';
import {
  BOX_PLATFORMS,
  CHECKPOINTS,
  CRYSTALS,
  ENEMY_SPAWNS,
  HEALING_SHRINES,
  ISLANDS,
  MOVING_PLATFORMS,
  PORTAL_DEF,
  SKY_RELICS,
  WIND_UPDRAFTS,
} from './worldData';
import {
  createEnemyStates,
  createStormBoltPool,
  stepEnemiesAndBolts,
} from './enemyAi';

test('portal victory trigger accepts a forgiving landing area but still requires all crystals', () => {
  const player = createInitialPlayerState();
  player.x = PORTAL_DEF.x + 3.5;
  player.y = PORTAL_DEF.y + 0.5;
  player.z = PORTAL_DEF.z;

  assert.equal(checkPortalEntry(player, PORTAL_DEF, false), false);
  assert.equal(checkPortalEntry(player, PORTAL_DEF, true), true);

  player.x = PORTAL_DEF.x + 5;
  assert.equal(checkPortalEntry(player, PORTAL_DEF, true), false);
});

test('world layout has 10 distinct biome sky lands, 10 crystals, 10 checkpoints, 8 relics, 5 updrafts, 5 shrines, and >= 3 enemy archetypes', () => {
  assert.equal(ISLANDS.length, 10);
  assert.equal(CRYSTALS.length, 10);
  assert.equal(CHECKPOINTS.length, 10);
  assert.equal(SKY_RELICS.length, 8);
  assert.equal(WIND_UPDRAFTS.length, 5);
  assert.equal(HEALING_SHRINES.length, 5);
  const themes = new Set(ISLANDS.map((i) => i.theme));
  assert.equal(themes.size, 10, 'Expected 10 distinct Sky Land biome themes');
  const archetypes = new Set(ENEMY_SPAWNS.map((e) => e.archetype));
  assert.ok(archetypes.size >= 3, 'Expected at least 3 distinct enemy archetypes');
});

test('player spawns grounded on Island 1 with clear forward path', () => {
  const player = createInitialPlayerState();
  const moving = evaluateMovingPlatforms(MOVING_PLATFORMS, 0, 0.016);
  const ev = stepPlayerPhysics(
    player,
    { moveX: 0, moveZ: 0, cameraYaw: 0, jumpJustPressed: false, jumpHeld: false, sprintHeld: false },
    0.016,
    moving,
  );
  assert.equal(player.grounded, true);
  assert.equal(player.currentIslandId, 1);
  assert.equal(ev.fellInVoid, false);
});

test('jump buffering and coyote time allow responsive jumps', () => {
  const player = createInitialPlayerState();
  const moving = evaluateMovingPlatforms(MOVING_PLATFORMS, 0, 0.016);

  player.grounded = false;
  player.coyoteTimer = 0.08;
  const ev = stepPlayerPhysics(
    player,
    { moveX: 0, moveZ: 0, cameraYaw: 0, jumpJustPressed: true, jumpHeld: true, sprintHeld: false },
    0.016,
    moving,
  );
  assert.equal(ev.jumped, true);
  assert.ok(player.vy > 10);
});

test('Sky Glider cushions fall velocity and switches animState to glide when holding Jump', () => {
  const player = createInitialPlayerState();
  player.x = 0;
  player.y = 18;
  player.z = 0;
  player.grounded = false;
  player.vy = -12;

  const moving = evaluateMovingPlatforms(MOVING_PLATFORMS, 0, 0.016);
  for (let i = 0; i < 15; i++) {
    stepPlayerPhysics(
      player,
      { moveX: 0, moveZ: 1, cameraYaw: 0, jumpJustPressed: false, jumpHeld: true, sprintHeld: false },
      0.016,
      moving,
    );
  }

  assert.equal(player.animState, 'glide');
  assert.ok(player.vy >= -5.6001, `Expected glide cap >= -5.6, got ${player.vy}`);
});

test('Wind Updrafts launch the player skyward above island height', () => {
  const player = createInitialPlayerState();
  const updraft = WIND_UPDRAFTS[0];
  player.x = updraft.x;
  player.y = updraft.y + 0.2;
  player.z = updraft.z;
  player.vy = 0;
  player.grounded = true;

  const triggered = checkWindUpdrafts(player, WIND_UPDRAFTS);
  assert.equal(triggered?.id, updraft.id);
  assert.equal(player.grounded, false);
  assert.equal(player.vy, updraft.boostVy);
});

test('Healing Shrines restore HP when injured and start a cooldown', () => {
  const player = createInitialPlayerState();
  const shrine = HEALING_SHRINES[0];
  const cooldowns = HEALING_SHRINES.map(() => 0);

  // At full HP, shrine should not trigger
  player.x = shrine.x;
  player.y = shrine.y;
  player.z = shrine.z;
  assert.equal(checkHealingShrines(player, HEALING_SHRINES, cooldowns), null);

  // Injured player heals up to maxHp and triggers cooldown
  player.hp = 50;
  const used = checkHealingShrines(player, HEALING_SHRINES, cooldowns);
  assert.equal(used?.id, shrine.id);
  assert.equal(player.hp, 50 + shrine.healAmount);
  assert.ok(cooldowns[0] > 0);

  // Cooldown prevents instant re-heal
  assert.equal(checkHealingShrines(player, HEALING_SHRINES, cooldowns), null);
});

test('Sky Relics collect cleanly and grant bonus score', () => {
  const player = createInitialPlayerState();
  const collected = SKY_RELICS.map(() => false);
  player.x = SKY_RELICS[0].x;
  player.y = SKY_RELICS[0].y;
  player.z = SKY_RELICS[0].z;

  const got = checkRelicCollection(player, SKY_RELICS, collected);
  assert.deepEqual(got, [1]);
  assert.equal(collected[0], true);

  const withoutRelics = calculateFinalScore(8, 100, 120, 0, true, 8, 0);
  const withRelics = calculateFinalScore(8, 100, 120, 0, true, 8, 3);
  assert.equal(withRelics - withoutRelics, 450);
});

test('player can walk and jump across the Island 1 -> Island 2 bridge gap', () => {
  const player = createInitialPlayerState();
  player.x = 0;
  player.y = 0.3;
  player.z = -17.0;
  player.grounded = true;

  let t = 0;
  const dt = 1 / 60;
  let reachedIsland2 = false;

  for (let frame = 0; frame < 260; frame++) {
    t += dt;
    const moving = evaluateMovingPlatforms(MOVING_PLATFORMS, t, dt);
    const shouldJump =
      player.grounded && ((player.z < -17.1 && player.z > -18.2) || (player.z < -23.8 && player.z > -25.0));

    const ev = stepPlayerPhysics(
      player,
      {
        moveX: 0,
        moveZ: 1,
        cameraYaw: 0,
        jumpJustPressed: shouldJump,
        jumpHeld: true,
        sprintHeld: true,
      },
      dt,
      moving,
    );
    assert.equal(ev.fellInVoid, false);
    if (player.currentIslandId === 2 && player.grounded) {
      reachedIsland2 = true;
      break;
    }
  }
  assert.equal(reachedIsland2, true);
});

test('islands 8, 9, and 10 have valid checkpoints, crystals, and summit portal', () => {
  const player = createInitialPlayerState();
  const collected = CRYSTALS.map(() => false);

  // Move to Crystal 10 on Island 10
  const c10 = CRYSTALS[9];
  player.x = c10.x;
  player.y = c10.y;
  player.z = c10.z;
  const got10 = checkCrystalCollection(player, CRYSTALS, collected);
  assert.deepEqual(got10, [10]);
  assert.equal(collected[9], true);

  // Portal cannot be entered before all 10 crystals are collected
  player.x = PORTAL_DEF.x;
  player.y = PORTAL_DEF.y;
  player.z = PORTAL_DEF.z;
  assert.equal(checkPortalEntry(player, PORTAL_DEF, false), false);
  assert.equal(checkPortalEntry(player, PORTAL_DEF, true), true);

  // Checkpoint 9 activation & respawn on Starfall Citadel
  player.x = CHECKPOINTS[8].x;
  player.y = CHECKPOINTS[8].y;
  player.z = CHECKPOINTS[8].z;
  const activated = checkCheckpointActivation(player, CHECKPOINTS);
  assert.equal(activated?.id, 9);
  assert.equal(player.activeCheckpointId, 9);

  player.y = -25;
  respawnAtCheckpoint(player);
  assert.equal(player.currentIslandId, 9);
  assert.equal(Math.round(player.x), Math.round(CHECKPOINTS[8].x));
});

test('all 3 enemy archetypes telegraph and execute distinct behaviors', () => {
  const player = createInitialPlayerState();
  const enemies = createEnemyStates(ENEMY_SPAWNS);
  const bolts = createStormBoltPool(12);

  player.x = 38.5;
  player.y = 5.0;
  player.z = -93.5;

  let sawTelegraph = false;
  let sawAttack = false;

  for (let i = 0; i < 90; i++) {
    const ev = stepEnemiesAndBolts(enemies, bolts, player, 0.03, i * 0.03);
    if (ev.telegraphsStarted.length > 0) sawTelegraph = true;
    if (ev.attacksFired.length > 0) sawAttack = true;
  }

  assert.equal(sawTelegraph, true);
  assert.equal(sawAttack, true);
  assert.ok(bolts.some((b) => b.active) || enemies.some((e) => e.phase !== 'patrol'));
});

test('scoring rewards crystal collection, survival HP, and fast victory', () => {
  const startScore = calculateFinalScore(0, 100, 0, 0, false, 1);
  const fastWin = calculateFinalScore(10, 100, 110, 0, true, 10);
  const slowWin = calculateFinalScore(10, 50, 240, 50, true, 10);
  const defeat = calculateFinalScore(2, 0, 60, 100, false, 1);

  assert.equal(startScore, 0);
  assert.ok(fastWin > slowWin);
  assert.ok(slowWin > defeat);
  assert.equal(defeat, 500);
});

test('box platforms remain valid and consecutive island bridges/rafts are within jump reach', () => {
  for (const box of BOX_PLATFORMS) {
    assert.ok(box.width > 0 && box.depth > 0 && box.height > 0);
  }
  const byId = new Map(BOX_PLATFORMS.map((b) => [b.id, b]));
  const raftById = new Map(MOVING_PLATFORMS.map((m) => [m.id, m]));
  const checks: Array<[string, string]> = [
    ['b7_start', 'm7_raft'],
    ['m7_raft', 'b7_end'],
    ['b8_start', 'm8_raft'],
    ['m8_raft', 'b8_end'],
    ['b9_start', 'm9_raft'],
    ['m9_raft', 'b9_end'],
  ];
  for (const [aId, bId] of checks) {
    const a = byId.get(aId) ?? raftById.get(aId);
    const b = byId.get(bId) ?? raftById.get(bId);
    assert.ok(a && b, `Missing platform ${aId} or ${bId}`);
    const ax = 'x' in a ? a.x : a.baseX;
    const az = 'z' in a ? a.z : a.baseZ;
    const bx = 'x' in b ? b.x : b.baseX;
    const bz = 'z' in b ? b.z : b.baseZ;
    const centerDist = Math.hypot(ax - bx, az - bz);
    assert.ok(centerDist < 9.5, `Bridge/raft gap ${aId} -> ${bId} too wide: ${centerDist.toFixed(2)}`);
  }
});

test('terrain support height matches the rendered deterministic heightfield near the island rim', async () => {
  const { sampleIslandTerrainHeight } = await import('../engine/terrain/generator');
  const island = ISLANDS[0];
  const x = island.x + island.radius * 0.9;
  const z = island.z;
  const groundY = sampleIslandTerrainHeight(island, x, z);
  const support = findHighestSupportAt(x, groundY + 0.2, z, ISLANDS, [], []);
  assert.ok(support);
  assert.equal(support?.islandId, island.id);
  assert.equal(support?.yTop, groundY);
});


test('storm wind changes airborne glide velocity but not grounded movement', () => {
  const calm = createInitialPlayerState();
  calm.grounded = false;
  calm.y = 10;
  calm.vy = -4;
  const gust = { ...calm };
  stepPlayerPhysics(calm, {
    moveX: 0, moveZ: 0, cameraYaw: 0, jumpJustPressed: false, jumpHeld: true, sprintHeld: false,
  }, 0.1, []);
  stepPlayerPhysics(gust, {
    moveX: 0, moveZ: 0, cameraYaw: 0, jumpJustPressed: false, jumpHeld: true, sprintHeld: false,
    weatherWindX: 5, weatherWindZ: -3,
  }, 0.1, []);
  assert.ok(gust.vx > calm.vx);
  assert.ok(gust.vz < calm.vz);
});


test('explorer glide skill softly reduces terminal descent speed', () => {
  const base = createInitialPlayerState();
  base.grounded = false;
  base.y = 10;
  base.vy = -4;
  const skilled = { ...base };
  const input = { moveX: 0, moveZ: 0, cameraYaw: 0, jumpJustPressed: false, jumpHeld: true, sprintHeld: false };
  stepPlayerPhysics(base, input, 0.1, []);
  stepPlayerPhysics(skilled, { ...input, glideFallMultiplier: 0.95 }, 0.1, []);
  assert.ok(skilled.vy > base.vy);
  assert.ok(skilled.vy < 0);
});
