import type {
  BoxPlatformDef,
  CheckpointDef,
  CrystalDef,
  HealingShrineDef,
  IslandDef,
  MovingPlatformDef,
  PlayerState,
  PortalDef,
  SkyRelicDef,
  WindUpdraftDef,
} from './types';
import {
  BOX_PLATFORMS,
  CHECKPOINTS,
  INITIAL_PLAYER_SPAWN,
  ISLANDS,
  MOVING_PLATFORMS,
} from './worldData';
import { sampleIslandTerrainHeight } from '../engine/terrain/generator';

export const PLAYER_RADIUS = 0.48;
export const PLAYER_HEIGHT = 1.75;
export const WALK_SPEED = 8.6;
export const SPRINT_SPEED = 13.2;
export const JUMP_IMPULSE = 13.6;
export const GRAVITY = -30.0;
export const COYOTE_TIME = 0.12;
export const JUMP_BUFFER_TIME = 0.12;
export const VOID_FALL_Y = -18.0;
export const STEP_UP_HEIGHT = 0.62;

export interface InputSample {
  moveX: number; // Camera-relative right (-1..1) or world X if cameraYaw = 0
  moveZ: number; // Camera-relative forward (-1..1), positive = forward (-Z at yaw 0)
  cameraYaw: number;
  jumpJustPressed: boolean;
  jumpHeld: boolean;
  sprintHeld: boolean;
  weatherWindX?: number;
  weatherWindZ?: number;
  /** Skill modifier; values below 1 soften the terminal glide descent. */
  glideFallMultiplier?: number;
}

export interface MovingPlatformSnapshot {
  id: string;
  islandId: number;
  x: number;
  yTop: number;
  z: number;
  dx: number;
  dy: number;
  dz: number;
  width: number;
  depth: number;
  height: number;
}

export function createInitialPlayerState(): PlayerState {
  return {
    x: INITIAL_PLAYER_SPAWN.x,
    y: INITIAL_PLAYER_SPAWN.y,
    z: INITIAL_PLAYER_SPAWN.z,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: INITIAL_PLAYER_SPAWN.yaw,
    grounded: true,
    wasGrounded: true,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    landTimer: 0,
    invulnTimer: 0,
    hp: 100,
    maxHp: 100,
    animState: 'idle',
    gaitPhase: 0,
    squashX: 1,
    squashY: 1,
    currentIslandId: 1,
    activeCheckpointId: 1,
    standingMovingPlatformId: null,
  };
}

export function evaluateMovingPlatforms(
  defs: MovingPlatformDef[],
  time: number,
  dt: number,
): MovingPlatformSnapshot[] {
  const prevTime = Math.max(0, time - dt);
  return defs.map((def) => {
    const sNow = Math.sin(time * def.speed + def.phase);
    const sPrev = Math.sin(prevTime * def.speed + def.phase);
    const x = def.baseX + def.ampX * sNow;
    const yTop = def.baseYTop + def.ampY * sNow;
    const z = def.baseZ + def.ampZ * sNow;
    const px = def.baseX + def.ampX * sPrev;
    const py = def.baseYTop + def.ampY * sPrev;
    const pz = def.baseZ + def.ampZ * sPrev;
    return {
      id: def.id,
      islandId: def.islandId,
      x,
      yTop,
      z,
      dx: x - px,
      dy: yTop - py,
      dz: z - pz,
      width: def.width,
      depth: def.depth,
      height: def.height,
    };
  });
}

export interface SurfaceSupport {
  yTop: number;
  islandId: number;
  movingPlatformId: string | null;
}

export function findHighestSupportAt(
  x: number,
  yFeet: number,
  z: number,
  islands: IslandDef[],
  boxes: BoxPlatformDef[],
  moving: MovingPlatformSnapshot[],
): SurfaceSupport | null {
  let best: SurfaceSupport | null = null;
  const maxSupportY = yFeet + STEP_UP_HEIGHT;

  for (let i = 0; i < islands.length; i++) {
    const isl = islands[i];
    const dx = x - isl.x;
    const dz = z - isl.z;
    const r = isl.radius + PLAYER_RADIUS * 0.45;
    if (dx * dx + dz * dz <= r * r) {
      // Sample just inside the rim when the player's capsule overhangs the island edge.
      const distance = Math.hypot(dx, dz);
      const sampleScale = distance > isl.radius - 0.05 ? Math.max(0, (isl.radius - 0.05) / Math.max(distance, 0.001)) : 1;
      const groundY = sampleIslandTerrainHeight(isl, isl.x + dx * sampleScale, isl.z + dz * sampleScale);
      if (groundY <= maxSupportY && yFeet >= groundY - isl.depth - 0.5) {
        if (!best || groundY > best.yTop) {
          best = { yTop: groundY, islandId: isl.id, movingPlatformId: null };
        }
      }
    }
  }

  for (let i = 0; i < boxes.length; i++) {
    const box = boxes[i];
    const halfW = box.width * 0.5 + PLAYER_RADIUS * 0.45;
    const halfD = box.depth * 0.5 + PLAYER_RADIUS * 0.45;
    if (Math.abs(x - box.x) <= halfW && Math.abs(z - box.z) <= halfD && box.yTop <= maxSupportY) {
      if (yFeet >= box.yTop - box.height - 0.5) {
        if (!best || box.yTop > best.yTop) {
          best = { yTop: box.yTop, islandId: box.islandId, movingPlatformId: null };
        }
      }
    }
  }

  for (let i = 0; i < moving.length; i++) {
    const mp = moving[i];
    const halfW = mp.width * 0.5 + PLAYER_RADIUS * 0.45;
    const halfD = mp.depth * 0.5 + PLAYER_RADIUS * 0.45;
    if (Math.abs(x - mp.x) <= halfW && Math.abs(z - mp.z) <= halfD && mp.yTop <= maxSupportY) {
      if (yFeet >= mp.yTop - mp.height - 0.5) {
        if (!best || mp.yTop > best.yTop) {
          best = { yTop: mp.yTop, islandId: mp.islandId, movingPlatformId: mp.id };
        }
      }
    }
  }

  return best;
}

export function resolveSolidSideCollisions(
  player: PlayerState,
  boxes: BoxPlatformDef[],
): void {
  for (let i = 0; i < boxes.length; i++) {
    const box = boxes[i];
    const boxBottom = box.yTop - box.height;
    // Only collide horizontally if player torso overlaps the vertical slab and it's higher than step-up
    if (player.y + 0.15 < box.yTop - STEP_UP_HEIGHT && player.y + PLAYER_HEIGHT > boxBottom) {
      const halfW = box.width * 0.5 + PLAYER_RADIUS;
      const halfD = box.depth * 0.5 + PLAYER_RADIUS;
      const dx = player.x - box.x;
      const dz = player.z - box.z;
      if (Math.abs(dx) < halfW && Math.abs(dz) < halfD) {
        const overlapX = halfW - Math.abs(dx);
        const overlapZ = halfD - Math.abs(dz);
        if (overlapX < overlapZ) {
          player.x += dx >= 0 ? overlapX : -overlapX;
          player.vx = 0;
        } else {
          player.z += dz >= 0 ? overlapZ : -overlapZ;
          player.vz = 0;
        }
      }
    }
  }
}

export interface PhysicsStepEvents {
  jumped: boolean;
  landed: boolean;
  landImpactSpeed: number;
  fellInVoid: boolean;
  steppedDistance: number;
}

function normalizeAngleDiff(target: number, current: number): number {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

export function stepPlayerPhysics(
  player: PlayerState,
  input: InputSample,
  dt: number,
  movingPlatforms: MovingPlatformSnapshot[],
  islands: IslandDef[] = ISLANDS,
  boxes: BoxPlatformDef[] = BOX_PLATFORMS,
): PhysicsStepEvents {
  const events: PhysicsStepEvents = {
    jumped: false,
    landed: false,
    landImpactSpeed: 0,
    fellInVoid: false,
    steppedDistance: 0,
  };

  player.wasGrounded = player.grounded;

  // Ride moving platform delta when grounded on it
  if (player.grounded && player.standingMovingPlatformId) {
    const mp = movingPlatforms.find((m) => m.id === player.standingMovingPlatformId);
    if (mp) {
      player.x += mp.dx;
      player.y += mp.dy;
      player.z += mp.dz;
    }
  }

  // Update timers
  if (player.invulnTimer > 0) player.invulnTimer = Math.max(0, player.invulnTimer - dt);
  if (player.landTimer > 0) player.landTimer = Math.max(0, player.landTimer - dt);

  if (input.jumpJustPressed) {
    player.jumpBufferTimer = JUMP_BUFFER_TIME;
  } else {
    player.jumpBufferTimer = Math.max(0, player.jumpBufferTimer - dt);
  }

  if (player.grounded) {
    player.coyoteTimer = COYOTE_TIME;
  } else {
    player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
  }

  // Compute desired horizontal movement vector in world space from cameraYaw
  // At cameraYaw = 0: forward = (0, -1), right = (1, 0)
  let wishX = 0;
  let wishZ = 0;
  const inputLen = Math.hypot(input.moveX, input.moveZ);
  if (inputLen > 0.01) {
    const normX = input.moveX / Math.max(1, inputLen);
    const normZ = input.moveZ / Math.max(1, inputLen);
    const sinY = Math.sin(input.cameraYaw);
    const cosY = Math.cos(input.cameraYaw);
    // Forward direction at cameraYaw is (-sinY, -cosY), right direction is (cosY, -sinY)
    wishX = normX * cosY - normZ * sinY;
    wishZ = -normX * sinY - normZ * cosY;
  }

  const targetSpeed = input.sprintHeld ? SPRINT_SPEED : WALK_SPEED;
  const targetVx = wishX * targetSpeed;
  const targetVz = wishZ * targetSpeed;

  const accel = player.grounded ? 16.0 : 9.0;
  const blend = 1 - Math.exp(-accel * dt);
  player.vx += (targetVx - player.vx) * blend;
  player.vz += (targetVz - player.vz) * blend;

  // Smooth facing yaw toward movement direction
  const horizSpeed = Math.hypot(player.vx, player.vz);
  if (inputLen > 0.05 && horizSpeed > 0.4) {
    // Character model faces -Z when yaw = 0
    const targetYaw = Math.atan2(-player.vx, -player.vz);
    const diff = normalizeAngleDiff(targetYaw, player.yaw);
    player.yaw += diff * (1 - Math.exp(-14 * dt));
  }

  // Jump execution (coyote + buffered)
  if (player.jumpBufferTimer > 0 && player.coyoteTimer > 0) {
    player.vy = JUMP_IMPULSE;
    player.grounded = false;
    player.coyoteTimer = 0;
    player.jumpBufferTimer = 0;
    player.standingMovingPlatformId = null;
    player.squashX = 0.84;
    player.squashY = 1.2;
    events.jumped = true;
  }

  // Variable jump height cut if jump released early while ascending
  if (!input.jumpHeld && player.vy > 3.5) {
    player.vy *= Math.pow(0.45, dt * 12);
  }

  // Apply gravity (or gentle Sky Glider cushion when Jump is held while descending)
  const isGliding = !player.grounded && input.jumpHeld && player.vy < -1.8;
  if (isGliding) {
    // Storm gusts nudge glide steering without overriding player input or ground movement.
    player.vx += Math.max(-6, Math.min(6, input.weatherWindX ?? 0)) * 0.22 * dt;
    player.vz += Math.max(-6, Math.min(6, input.weatherWindZ ?? 0)) * 0.22 * dt;
  }
  player.vy += GRAVITY * dt;
  const glideFallMultiplier = Math.max(0.85, Math.min(1.05, input.glideFallMultiplier ?? 1));
  const maxFall = isGliding ? -5.6 * glideFallMultiplier : -32;
  if (player.vy < maxFall) player.vy = maxFall;

  const prevX = player.x;
  const prevZ = player.z;
  const prevVy = player.vy;

  // Integrate position
  player.x += player.vx * dt;
  player.z += player.vz * dt;
  player.y += player.vy * dt;

  // Side wall resolution against raised blocks
  resolveSolidSideCollisions(player, boxes);

  // Support collision check
  const support = findHighestSupportAt(player.x, player.y, player.z, islands, boxes, movingPlatforms);

  if (support && player.vy <= 0 && player.y <= support.yTop + 0.08) {
    player.y = support.yTop;
    player.vy = 0;
    player.grounded = true;
    player.currentIslandId = support.islandId;
    player.standingMovingPlatformId = support.movingPlatformId;

    if (!player.wasGrounded && prevVy < -3.0) {
      events.landed = true;
      events.landImpactSpeed = Math.abs(prevVy);
      player.landTimer = 0.16;
      const squashAmp = Math.min(0.24, Math.abs(prevVy) * 0.015);
      player.squashX = 1 + squashAmp;
      player.squashY = 1 - squashAmp;
    }
  } else {
    player.grounded = false;
    player.standingMovingPlatformId = null;
  }

  // Exponentially recover squash-and-stretch
  const squashRecover = 1 - Math.exp(-14 * dt);
  player.squashX += (1 - player.squashX) * squashRecover;
  player.squashY += (1 - player.squashY) * squashRecover;

  // Gait phase synced to distance traveled (never skates!)
  const distMoved = Math.hypot(player.x - prevX, player.z - prevZ);
  if (player.grounded) {
    events.steppedDistance = distMoved;
    player.gaitPhase += distMoved * 1.45;
  }

  // Animation state selection
  if (!player.grounded) {
    if (player.vy <= -1.8 && input.jumpHeld) {
      player.animState = 'glide';
    } else {
      player.animState = player.vy > 0.8 ? 'jump' : 'fall';
    }
  } else if (player.landTimer > 0 && horizSpeed < 1.5) {
    player.animState = 'land';
  } else if (horizSpeed > WALK_SPEED + 1.8) {
    player.animState = 'run';
  } else if (horizSpeed > 0.75) {
    player.animState = 'walk';
  } else {
    player.animState = 'idle';
  }

  // Void fall check
  if (player.y < VOID_FALL_Y) {
    events.fellInVoid = true;
  }

  return events;
}

export function respawnAtCheckpoint(
  player: PlayerState,
  checkpoints: CheckpointDef[] = CHECKPOINTS,
): void {
  const cp = checkpoints.find((c) => c.id === player.activeCheckpointId) ?? checkpoints[0];
  player.x = cp.x;
  player.y = cp.y + 0.4;
  player.z = cp.z;
  player.vx = 0;
  player.vy = 0;
  player.vz = 0;
  player.grounded = false;
  player.standingMovingPlatformId = null;
  player.invulnTimer = 1.5;
  player.currentIslandId = cp.islandId;
}

export function checkCrystalCollection(
  player: PlayerState,
  crystals: CrystalDef[],
  collected: boolean[],
  pickupRadius = 1.65,
): number[] {
  const newlyCollected: number[] = [];
  for (let i = 0; i < crystals.length; i++) {
    if (collected[i]) continue;
    const c = crystals[i];
    const dx = player.x - c.x;
    const dy = player.y + 0.9 - (c.y + 1.15);
    const dz = player.z - c.z;
    if (dx * dx + dy * dy + dz * dz <= pickupRadius * pickupRadius) {
      collected[i] = true;
      newlyCollected.push(c.id);
    }
  }
  return newlyCollected;
}

export function checkCheckpointActivation(
  player: PlayerState,
  checkpoints: CheckpointDef[],
  activateRadius = 2.4,
): CheckpointDef | null {
  for (let i = 0; i < checkpoints.length; i++) {
    const cp = checkpoints[i];
    if (cp.id <= player.activeCheckpointId) continue;
    const dx = player.x - cp.x;
    const dy = player.y - cp.y;
    const dz = player.z - cp.z;
    if (dx * dx + dy * dy + dz * dz <= activateRadius * activateRadius) {
      player.activeCheckpointId = cp.id;
      return cp;
    }
  }
  return null;
}

export function checkPortalEntry(
  player: PlayerState,
  portal: PortalDef,
  allCrystalsCollected: boolean,
): boolean {
  if (!allCrystalsCollected) return false;
  const dx = player.x - portal.x;
  const dy = player.y + 0.9 - (portal.y + 1.4);
  const dz = player.z - portal.z;

  // The visual portal is narrow, but the gameplay trigger should be forgiving
  // on touch devices and when the player lands slightly above/below the dais.
  const horizontalRadius = Math.max(portal.radius, 4.25);
  const verticalTolerance = 3.25;
  return dx * dx + dz * dz <= horizontalRadius * horizontalRadius &&
    Math.abs(dy) <= verticalTolerance;
}

export function checkRelicCollection(
  player: PlayerState,
  relics: SkyRelicDef[],
  collected: boolean[],
  pickupRadius = 1.55,
): number[] {
  const newlyCollected: number[] = [];
  for (let i = 0; i < relics.length; i++) {
    if (collected[i]) continue;
    const r = relics[i];
    const dx = player.x - r.x;
    const dy = player.y + 0.9 - (r.y + 1.0);
    const dz = player.z - r.z;
    if (dx * dx + dy * dy + dz * dz <= pickupRadius * pickupRadius) {
      collected[i] = true;
      newlyCollected.push(r.id);
    }
  }
  return newlyCollected;
}

export function checkWindUpdrafts(
  player: PlayerState,
  updrafts: WindUpdraftDef[],
): WindUpdraftDef | null {
  for (let i = 0; i < updrafts.length; i++) {
    const u = updrafts[i];
    const dx = player.x - u.x;
    const dz = player.z - u.z;
    if (
      dx * dx + dz * dz <= u.radius * u.radius &&
      player.y >= u.y - 0.5 &&
      player.y <= u.y + u.height &&
      player.vy < u.boostVy * 0.75
    ) {
      player.vy = u.boostVy;
      player.grounded = false;
      player.standingMovingPlatformId = null;
      return u;
    }
  }
  return null;
}

export function checkHealingShrines(
  player: PlayerState,
  shrines: HealingShrineDef[],
  cooldowns: number[],
  triggerRadius = 1.85,
): HealingShrineDef | null {
  if (player.hp >= player.maxHp) return null;
  for (let i = 0; i < shrines.length; i++) {
    if (cooldowns[i] > 0) continue;
    const s = shrines[i];
    const dx = player.x - s.x;
    const dy = player.y - s.y;
    const dz = player.z - s.z;
    if (dx * dx + dy * dy + dz * dz <= triggerRadius * triggerRadius) {
      cooldowns[i] = 24.0;
      player.hp = Math.min(player.maxHp, player.hp + s.healAmount);
      return s;
    }
  }
  return null;
}

export function calculateFinalScore(
  crystalCount: number,
  hpRemaining: number,
  elapsedSeconds: number,
  damageTaken: number,
  victory: boolean,
  checkpointsReached = 1,
  relicCount = 0,
): number {
  const crystalPoints = crystalCount * 250;
  const relicPoints = relicCount * 150;
  const checkpointPoints = Math.max(0, checkpointsReached - 1) * 50;
  const survivalBonus = victory ? 600 + Math.round(hpRemaining * 5) : 0;
  const timeBonus = victory ? Math.max(0, Math.round(600 - elapsedSeconds * 2.0)) : 0;
  const cleanBonus = victory ? Math.max(0, 200 - damageTaken * 2) : 0;
  return Math.max(0, crystalPoints + relicPoints + checkpointPoints + survivalBonus + timeBonus + cleanBonus);
}
