import type { EnemySpawnDef, EnemyState, PlayerState, StormBolt } from './types';

export interface EnemyStepEvents {
  telegraphsStarted: string[];
  attacksFired: string[];
  playerHitDamage: number;
  knockbackX: number;
  knockbackZ: number;
}

export function createEnemyStates(spawns: EnemySpawnDef[]): EnemyState[] {
  return spawns.map((def, idx) => ({
    def,
    x: def.homeX,
    y: def.homeY,
    z: def.homeZ,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: 0,
    phase: 'patrol',
    phaseTimer: 0,
    patrolDir: 1,
    orbitAngle: idx * 1.3,
    targetX: def.homeX,
    targetY: def.homeY,
    targetZ: def.homeZ,
    hitFlashTimer: 0,
    hoverPhase: idx * 1.1,
    health: def.archetype === 'patrol_sentinel' ? 65
      : def.archetype === 'seeker_storm' ? 85
        : def.archetype === 'vine_stalker' ? 105
          : def.archetype === 'spore_shaman' ? 72
            : def.archetype === 'canopy_hunter' ? 92 : 55,
    maxHealth: def.archetype === 'patrol_sentinel' ? 65
      : def.archetype === 'seeker_storm' ? 85
        : def.archetype === 'vine_stalker' ? 105
          : def.archetype === 'spore_shaman' ? 72
            : def.archetype === 'canopy_hunter' ? 92 : 55,
    defeated: false,
  }));
}

export function createStormBoltPool(capacity = 16): StormBolt[] {
  const pool: StormBolt[] = [];
  for (let i = 0; i < capacity; i++) {
    pool.push({
      active: false,
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      life: 0,
      damage: 18,
    });
  }
  return pool;
}

function spawnBolt(
  pool: StormBolt[],
  x: number,
  y: number,
  z: number,
  vx: number,
  vy: number,
  vz: number,
  damage: number,
): void {
  for (let i = 0; i < pool.length; i++) {
    if (!pool[i].active) {
      const b = pool[i];
      b.active = true;
      b.x = x;
      b.y = y;
      b.z = z;
      b.vx = vx;
      b.vy = vy;
      b.vz = vz;
      b.life = 2.6;
      b.damage = damage;
      return;
    }
  }
}

export function stepEnemiesAndBolts(
  enemies: EnemyState[],
  bolts: StormBolt[],
  player: PlayerState,
  dt: number,
  elapsed: number,
): EnemyStepEvents {
  const events: EnemyStepEvents = {
    telegraphsStarted: [],
    attacksFired: [],
    playerHitDamage: 0,
    knockbackX: 0,
    knockbackZ: 0,
  };

  // Crowd attack token pool: max 2 simultaneous enemies in windup/attack
  let activeAttackers = 0;
  for (let i = 0; i < enemies.length; i++) {
    if (enemies[i].defeated) continue;
    if (enemies[i].phase === 'windup' || enemies[i].phase === 'attack') {
      activeAttackers++;
    }
  }

  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i];
    if (e.defeated) continue;
    e.hoverPhase += dt * 3.1;
    if (e.hitFlashTimer > 0) e.hitFlashTimer = Math.max(0, e.hitFlashTimer - dt);

    const dxP = player.x - e.x;
    const dyP = player.y + 0.9 - e.y;
    const dzP = player.z - e.z;
    const distSqP = dxP * dxP + dyP * dyP + dzP * dzP;
    const distP = Math.sqrt(distSqP);
    const sameZone = distP <= e.def.detectRange;

    if (e.def.archetype === 'patrol_sentinel') {
      // Archetype 1: Line patrol sentinel that telegraphs and lunges across its corridor
      if (e.phase === 'patrol') {
        const destX = e.patrolDir === 1 ? e.def.patrolEndX : e.def.homeX;
        const destZ = e.patrolDir === 1 ? e.def.patrolEndZ : e.def.homeZ;
        const dx = destX - e.x;
        const dz = destZ - e.z;
        const d = Math.hypot(dx, dz);
        if (d < 0.35) {
          e.patrolDir = e.patrolDir === 1 ? -1 : 1;
        } else {
          const step = Math.min(d, e.def.speed * 0.72 * dt);
          e.x += (dx / d) * step;
          e.z += (dz / d) * step;
          e.yaw = Math.atan2(dx, dz);
        }
        e.y = e.def.homeY + Math.sin(e.hoverPhase) * 0.28;

        if (sameZone && activeAttackers < 2 && Math.abs(player.y - (e.def.homeY - 1.6)) < 3.5) {
          e.phase = 'windup';
          e.phaseTimer = 0.52;
          e.targetX = player.x;
          e.targetZ = player.z;
          e.yaw = Math.atan2(dxP, dzP);
          activeAttackers++;
          events.telegraphsStarted.push(e.def.id);
        }
      } else if (e.phase === 'windup') {
        e.phaseTimer -= dt;
        e.yaw = Math.atan2(player.x - e.x, player.z - e.z);
        e.targetX = player.x;
        e.targetZ = player.z;
        e.y = e.def.homeY + Math.sin(elapsed * 22) * 0.08;
        if (e.phaseTimer <= 0) {
          e.phase = 'attack';
          e.phaseTimer = 0.55;
          const dirX = e.targetX - e.x;
          const dirZ = e.targetZ - e.z;
          const len = Math.max(0.01, Math.hypot(dirX, dirZ));
          e.vx = (dirX / len) * (e.def.speed * 2.15);
          e.vz = (dirZ / len) * (e.def.speed * 2.15);
          events.attacksFired.push(e.def.id);
        }
      } else if (e.phase === 'attack') {
        e.phaseTimer -= dt;
        e.x += e.vx * dt;
        e.z += e.vz * dt;
        if (e.phaseTimer <= 0) {
          e.phase = 'recover';
          e.phaseTimer = 0.9;
        }
      } else {
        e.phaseTimer -= dt;
        const hx = e.def.homeX - e.x;
        const hz = e.def.homeZ - e.z;
        const hd = Math.hypot(hx, hz);
        if (hd > 0.2) {
          e.x += (hx / hd) * e.def.speed * 0.85 * dt;
          e.z += (hz / hd) * e.def.speed * 0.85 * dt;
        }
        if (e.phaseTimer <= 0) {
          e.phase = 'patrol';
        }
      }
    } else if (e.def.archetype === 'seeker_storm') {
      // Archetype 2: Hovering storm chaser that steers around its island and charges with shockwave dash
      if (e.phase === 'patrol') {
        e.orbitAngle += dt * 1.1;
        const goalX = sameZone ? player.x : e.def.homeX + Math.cos(e.orbitAngle) * e.def.orbitRadius;
        const goalZ = sameZone ? player.z : e.def.homeZ + Math.sin(e.orbitAngle) * e.def.orbitRadius;
        const dx = goalX - e.x;
        const dz = goalZ - e.z;
        const d = Math.max(0.01, Math.hypot(dx, dz));
        const spd = sameZone ? e.def.speed * 0.88 : e.def.speed * 0.65;
        e.x += (dx / d) * Math.min(d, spd * dt);
        e.z += (dz / d) * Math.min(d, spd * dt);
        e.y = e.def.homeY + Math.sin(e.hoverPhase * 1.2) * 0.35;
        e.yaw = Math.atan2(dx, dz);

        if (sameZone && distP < 5.6 && activeAttackers < 2) {
          e.phase = 'windup';
          e.phaseTimer = 0.48;
          e.targetX = player.x;
          e.targetZ = player.z;
          activeAttackers++;
          events.telegraphsStarted.push(e.def.id);
        }
      } else if (e.phase === 'windup') {
        e.phaseTimer -= dt;
        e.yaw = Math.atan2(player.x - e.x, player.z - e.z);
        e.targetX = player.x;
        e.targetZ = player.z;
        if (e.phaseTimer <= 0) {
          e.phase = 'attack';
          e.phaseTimer = 0.42;
          const dx = e.targetX - e.x;
          const dz = e.targetZ - e.z;
          const d = Math.max(0.01, Math.hypot(dx, dz));
          e.vx = (dx / d) * (e.def.speed * 2.35);
          e.vz = (dz / d) * (e.def.speed * 2.35);
          events.attacksFired.push(e.def.id);
        }
      } else if (e.phase === 'attack') {
        e.phaseTimer -= dt;
        e.x += e.vx * dt;
        e.z += e.vz * dt;
        if (e.phaseTimer <= 0) {
          e.phase = 'recover';
          e.phaseTimer = 1.05;
        }
      } else {
        e.phaseTimer -= dt;
        // Pull back toward home anchor if strayed too far
        const hx = e.def.homeX - e.x;
        const hz = e.def.homeZ - e.z;
        const hd = Math.hypot(hx, hz);
        if (hd > e.def.orbitRadius * 1.4) {
          e.x += (hx / hd) * e.def.speed * dt;
          e.z += (hz / hd) * e.def.speed * dt;
        }
        if (e.phaseTimer <= 0) e.phase = 'patrol';
      }
    } else if (e.def.archetype === 'vine_stalker') {
      // Jungle archetype 1: a ground hunter that tracks the player, then performs a fast pounce.
      if (e.phase === 'patrol') {
        const goalX = sameZone ? player.x : e.def.homeX + Math.cos(e.orbitAngle) * e.def.orbitRadius;
        const goalZ = sameZone ? player.z : e.def.homeZ + Math.sin(e.orbitAngle) * e.def.orbitRadius;
        e.orbitAngle += dt * 0.7;
        const dx = goalX - e.x;
        const dz = goalZ - e.z;
        const d = Math.max(0.01, Math.hypot(dx, dz));
        e.x += (dx / d) * Math.min(d, e.def.speed * (sameZone ? 0.92 : 0.48) * dt);
        e.z += (dz / d) * Math.min(d, e.def.speed * (sameZone ? 0.92 : 0.48) * dt);
        e.y = e.def.homeY + Math.sin(e.hoverPhase * 0.7) * 0.08;
        e.yaw = Math.atan2(dx, dz);
        if (sameZone && distP < 5.2 && activeAttackers < 2) {
          e.phase = 'windup';
          e.phaseTimer = 0.38;
          e.targetX = player.x;
          e.targetZ = player.z;
          activeAttackers++;
          events.telegraphsStarted.push(e.def.id);
        }
      } else if (e.phase === 'windup') {
        e.phaseTimer -= dt;
        e.targetX = player.x;
        e.targetZ = player.z;
        e.yaw = Math.atan2(e.targetX - e.x, e.targetZ - e.z);
        if (e.phaseTimer <= 0) {
          e.phase = 'attack';
          e.phaseTimer = 0.34;
          const dx = e.targetX - e.x;
          const dz = e.targetZ - e.z;
          const d = Math.max(0.01, Math.hypot(dx, dz));
          e.vx = (dx / d) * (e.def.speed * 2.55);
          e.vz = (dz / d) * (e.def.speed * 2.55);
          events.attacksFired.push(e.def.id);
        }
      } else if (e.phase === 'attack') {
        e.phaseTimer -= dt;
        e.x += e.vx * dt;
        e.z += e.vz * dt;
        if (e.phaseTimer <= 0) {
          e.phase = 'recover';
          e.phaseTimer = 0.95;
        }
      } else {
        e.phaseTimer -= dt;
        const dx = e.def.homeX - e.x;
        const dz = e.def.homeZ - e.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.2) {
          e.x += (dx / d) * e.def.speed * 0.7 * dt;
          e.z += (dz / d) * e.def.speed * 0.7 * dt;
        }
        if (e.phaseTimer <= 0) e.phase = 'patrol';
      }
    } else if (e.def.archetype === 'canopy_hunter') {
      // Jungle archetype 2: an elevated ambusher that dives toward the player's last position.
      e.orbitAngle += dt * 0.72;
      const orbitX = e.def.homeX + Math.cos(e.orbitAngle) * e.def.orbitRadius;
      const orbitZ = e.def.homeZ + Math.sin(e.orbitAngle) * e.def.orbitRadius;
      if (e.phase === 'patrol') {
        e.x += (orbitX - e.x) * (1 - Math.exp(-2.6 * dt));
        e.z += (orbitZ - e.z) * (1 - Math.exp(-2.6 * dt));
        e.y = e.def.homeY + Math.sin(e.hoverPhase * 0.8) * 0.32;
        e.yaw = Math.atan2(dxP, dzP);
        if (sameZone && distP < 8.0 && activeAttackers < 2) {
          e.phase = 'windup';
          e.phaseTimer = 0.72;
          e.targetX = player.x;
          e.targetY = player.y + 0.8;
          e.targetZ = player.z;
          activeAttackers++;
          events.telegraphsStarted.push(e.def.id);
        }
      } else if (e.phase === 'windup') {
        e.phaseTimer -= dt;
        e.targetX = player.x;
        e.targetY = player.y + 0.8;
        e.targetZ = player.z;
        e.y = e.def.homeY + 0.45 + Math.sin(elapsed * 18) * 0.12;
        e.yaw = Math.atan2(e.targetX - e.x, e.targetZ - e.z);
        if (e.phaseTimer <= 0) {
          e.phase = 'attack';
          e.phaseTimer = 0.52;
          const dx = e.targetX - e.x;
          const dz = e.targetZ - e.z;
          const d = Math.max(0.01, Math.hypot(dx, dz));
          e.vx = (dx / d) * (e.def.speed * 2.1);
          e.vz = (dz / d) * (e.def.speed * 2.1);
          e.vy = -3.2;
          events.attacksFired.push(e.def.id);
        }
      } else if (e.phase === 'attack') {
        e.phaseTimer -= dt;
        e.x += e.vx * dt;
        e.z += e.vz * dt;
        e.y += e.vy * dt;
        e.vy -= 8.5 * dt;
        if (e.phaseTimer <= 0) {
          e.phase = 'recover';
          e.phaseTimer = 1.15;
          e.vy = 0;
          e.y = e.def.homeY;
        }
      } else {
        e.phaseTimer -= dt;
        e.x += (orbitX - e.x) * (1 - Math.exp(-2.0 * dt));
        e.z += (orbitZ - e.z) * (1 - Math.exp(-2.0 * dt));
        e.y += (e.def.homeY - e.y) * (1 - Math.exp(-2.5 * dt));
        if (e.phaseTimer <= 0) e.phase = 'patrol';
      }
    } else {
      // Storm Orbiter / Jungle Spore Shaman: ranged caster with a distinct slow poison-spore volley.
      const isSporeShaman = e.def.archetype === 'spore_shaman';
      e.orbitAngle += dt * (isSporeShaman ? 0.42 : 0.95);
      const radius = e.def.orbitRadius * (isSporeShaman ? 0.48 : 1);
      const targetOrbX = e.def.homeX + Math.cos(e.orbitAngle) * radius;
      const targetOrbZ = e.def.homeZ + Math.sin(e.orbitAngle) * radius;
      e.x += (targetOrbX - e.x) * (1 - Math.exp(-3.5 * dt));
      e.z += (targetOrbZ - e.z) * (1 - Math.exp(-3.5 * dt));
      e.y = e.def.homeY + Math.sin(e.hoverPhase) * (isSporeShaman ? 0.16 : 0.4);
      e.yaw = Math.atan2(dxP, dzP);

      if (e.phase === 'patrol') {
        if (sameZone && activeAttackers < 2) {
          e.phase = 'windup';
          e.phaseTimer = isSporeShaman ? 0.92 : 0.65;
          e.targetX = player.x;
          e.targetY = player.y + 0.9;
          e.targetZ = player.z;
          activeAttackers++;
          events.telegraphsStarted.push(e.def.id);
        }
      } else if (e.phase === 'windup') {
        e.phaseTimer -= dt;
        e.targetX = player.x;
        e.targetY = player.y + 0.9;
        e.targetZ = player.z;
        if (e.phaseTimer <= 0) {
          e.phase = 'attack';
          e.phaseTimer = 0.25;
          const bx = e.targetX - e.x;
          const by = e.targetY - e.y;
          const bz = e.targetZ - e.z;
          const bLen = Math.max(0.01, Math.hypot(bx, by, bz));
          const boltSpeed = isSporeShaman ? 9.5 : 14.5;
          spawnBolt(
            bolts,
            e.x,
            e.y,
            e.z,
            (bx / bLen) * boltSpeed,
            (by / bLen) * boltSpeed,
            (bz / bLen) * boltSpeed,
            e.def.damage,
          );
          events.attacksFired.push(e.def.id);
        }
      } else if (e.phase === 'attack') {
        e.phaseTimer -= dt;
        if (e.phaseTimer <= 0) {
          e.phase = 'recover';
          e.phaseTimer = 1.65;
        }
      } else {
        e.phaseTimer -= dt;
        if (e.phaseTimer <= 0) e.phase = 'patrol';
      }
    }

    // Contact collision with player (radius 1.15m)
    const hitDx = player.x - e.x;
    const hitDy = player.y + 0.85 - e.y;
    const hitDz = player.z - e.z;
    if (
      player.invulnTimer <= 0 &&
      hitDx * hitDx + hitDy * hitDy + hitDz * hitDz <= 1.25 * 1.25
    ) {
      const len = Math.max(0.01, Math.hypot(hitDx, hitDz));
      events.playerHitDamage = Math.max(events.playerHitDamage, e.def.damage);
      events.knockbackX = (hitDx / len) * 9.5;
      events.knockbackZ = (hitDz / len) * 9.5;
      e.hitFlashTimer = 0.14;
    }
  }

  // Step active storm bolts
  for (let i = 0; i < bolts.length; i++) {
    const b = bolts[i];
    if (!b.active) continue;
    b.life -= dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.z += b.vz * dt;
    if (b.life <= 0) {
      b.active = false;
      continue;
    }

    const dx = player.x - b.x;
    const dy = player.y + 0.9 - b.y;
    const dz = player.z - b.z;
    if (player.invulnTimer <= 0 && dx * dx + dy * dy + dz * dz <= 0.95 * 0.95) {
      b.active = false;
      const len = Math.max(0.01, Math.hypot(b.vx, b.vz));
      events.playerHitDamage = Math.max(events.playerHitDamage, b.damage);
      events.knockbackX = (b.vx / len) * 8.0;
      events.knockbackZ = (b.vz / len) * 8.0;
    }
  }

  return events;
}
