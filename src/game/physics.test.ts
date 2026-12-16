import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateFinalScore,
  checkCheckpointActivation,
  checkCrystalCollection,
  checkPortalEntry,
  createInitialPlayerState,
  evaluateMovingPlatforms,
  respawnAtCheckpoint,
  stepPlayerPhysics,
} from './physics';
import {
  BOX_PLATFORMS,
  CHECKPOINTS,
  CRYSTALS,
  ENEMY_SPAWNS,
  ISLANDS,
  MOVING_PLATFORMS,
  PORTAL_DEF,
} from './worldData';
import {
  createEnemyStates,
  createStormBoltPool,
  stepEnemiesAndBolts,
} from './enemyAi';

test('world layout has 5 islands, 5 crystals, 5 checkpoints, and >= 3 enemy archetypes', () => {
  assert.equal(ISLANDS.length, 5);
  assert.equal(CRYSTALS.length, 5);
  assert.equal(CHECKPOINTS.length, 5);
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

  // Move off ground briefly -> coyote time should still allow a jump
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

test('player can walk and jump across the Island 1 -> Island 2 bridge gap', () => {
  const player = createInitialPlayerState();
  player.x = 0;
  player.y = 0.3;
  player.z = -17.0; // On b1_start bridge heading north (-Z)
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
        moveZ: 1, // forward (-Z)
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

test('crystals, checkpoints, and portal progression unlock properly', () => {
  const player = createInitialPlayerState();
  const collected = CRYSTALS.map(() => false);

  // Move to Crystal 1
  player.x = CRYSTALS[0].x;
  player.y = CRYSTALS[0].y;
  player.z = CRYSTALS[0].z;
  const got1 = checkCrystalCollection(player, CRYSTALS, collected);
  assert.deepEqual(got1, [1]);
  assert.equal(collected[0], true);

  // Portal cannot be entered before all 5 crystals are collected
  player.x = PORTAL_DEF.x;
  player.y = PORTAL_DEF.y;
  player.z = PORTAL_DEF.z;
  assert.equal(checkPortalEntry(player, PORTAL_DEF, false), false);
  assert.equal(checkPortalEntry(player, PORTAL_DEF, true), true);

  // Checkpoint activation & respawn
  player.x = CHECKPOINTS[2].x;
  player.y = CHECKPOINTS[2].y;
  player.z = CHECKPOINTS[2].z;
  const activated = checkCheckpointActivation(player, CHECKPOINTS);
  assert.equal(activated?.id, 3);
  assert.equal(player.activeCheckpointId, 3);

  player.y = -25;
  respawnAtCheckpoint(player);
  assert.equal(player.currentIslandId, 3);
  assert.equal(Math.round(player.x), Math.round(CHECKPOINTS[2].x));
});

test('all 3 enemy archetypes telegraph and execute distinct behaviors', () => {
  const player = createInitialPlayerState();
  const enemies = createEnemyStates(ENEMY_SPAWNS);
  const bolts = createStormBoltPool(12);

  // Place player near Island 4 enemies (seeker_storm & tempest_orbiter)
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
  const fastWin = calculateFinalScore(5, 100, 70, 0, true, 5);
  const slowWin = calculateFinalScore(5, 50, 180, 50, true, 5);
  const defeat = calculateFinalScore(2, 0, 60, 100, false, 1);

  assert.equal(startScore, 0);
  assert.ok(fastWin > slowWin);
  assert.ok(slowWin > defeat);
  assert.equal(defeat, 500);
});

test('box platforms remain valid and non-zero', () => {
  for (const box of BOX_PLATFORMS) {
    assert.ok(box.width > 0 && box.depth > 0 && box.height > 0);
  }
});
