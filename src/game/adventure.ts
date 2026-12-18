export type WeaponId = 'starter_blade' | 'storm_sabre' | 'frost_axe';
export type MaterialId = 'sky_shard' | 'ember_core' | 'frost_ore';

export interface WeaponDefinition {
  id: WeaponId;
  name: string;
  damage: number;
  range: number;
  arcRadians: number;
  cooldownSeconds: number;
}

export const WEAPONS: Record<WeaponId, WeaponDefinition> = {
  starter_blade: { id: 'starter_blade', name: 'Wayfarer Blade', damage: 24, range: 3.2, arcRadians: 1.35, cooldownSeconds: 0.48 },
  storm_sabre: { id: 'storm_sabre', name: 'Storm Sabre', damage: 38, range: 3.7, arcRadians: 1.55, cooldownSeconds: 0.42 },
  frost_axe: { id: 'frost_axe', name: 'Frostbreaker Axe', damage: 56, range: 3.1, arcRadians: 1.15, cooldownSeconds: 0.72 },
};

export interface InventoryState {
  version: 1;
  equippedWeapon: WeaponId;
  unlockedWeapons: WeaponId[];
  materials: Record<MaterialId, number>;
  healingPotions: number;
  defeatedBossIds: string[];
}

export const createInventory = (): InventoryState => ({
  version: 1,
  equippedWeapon: 'starter_blade',
  unlockedWeapons: ['starter_blade'],
  materials: { sky_shard: 0, ember_core: 0, frost_ore: 0 },
  healingPotions: 2,
  defeatedBossIds: [],
});

export function normalizeInventory(value: unknown): InventoryState {
  const fallback = createInventory();
  if (!value || typeof value !== 'object') return fallback;
  const raw = value as Partial<InventoryState>;
  const validWeapon = (id: unknown): id is WeaponId =>
    typeof id === 'string' && Object.prototype.hasOwnProperty.call(WEAPONS, id);
  const unlocked = Array.isArray(raw.unlockedWeapons)
    ? [...new Set(raw.unlockedWeapons.filter(validWeapon))]
    : fallback.unlockedWeapons;
  const equipped = validWeapon(raw.equippedWeapon) && unlocked.includes(raw.equippedWeapon)
    ? raw.equippedWeapon
    : 'starter_blade';
  const materials = raw.materials && typeof raw.materials === 'object' ? raw.materials : {};
  const count = (n: unknown) => typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.min(999, Math.floor(n))) : 0;
  return {
    version: 1,
    equippedWeapon: equipped,
    unlockedWeapons: unlocked.includes('starter_blade') ? unlocked : ['starter_blade', ...unlocked],
    materials: {
      sky_shard: count((materials as Record<string, unknown>).sky_shard),
      ember_core: count((materials as Record<string, unknown>).ember_core),
      frost_ore: count((materials as Record<string, unknown>).frost_ore),
    },
    healingPotions: count(raw.healingPotions),
    defeatedBossIds: Array.isArray(raw.defeatedBossIds)
      ? [...new Set(raw.defeatedBossIds.filter((id): id is string => typeof id === 'string' && id.length <= 80))]
      : [],
  };
}

export function addMaterial(inventory: InventoryState, material: MaterialId, amount = 1): InventoryState {
  const safeAmount = Number.isFinite(amount) ? Math.max(0, Math.floor(amount)) : 0;
  return { ...inventory, materials: { ...inventory.materials, [material]: Math.min(999, inventory.materials[material] + safeAmount) } };
}

export function useHealingPotion(inventory: InventoryState, hp: number, maxHp: number, healAmount = 40) {
  if (inventory.healingPotions <= 0 || hp >= maxHp) return { inventory, hp, used: false };
  return {
    inventory: { ...inventory, healingPotions: inventory.healingPotions - 1 },
    hp: Math.min(maxHp, hp + Math.max(0, healAmount)),
    used: true,
  };
}

export interface CombatTarget {
  id: string;
  x: number;
  z: number;
  health: number;
  maxHealth: number;
  alive: boolean;
}

export interface AttackResult {
  targetId: string;
  damage: number;
  defeated: boolean;
}

export function resolveMeleeAttack(
  inventory: InventoryState,
  origin: { x: number; z: number; yaw: number },
  targets: CombatTarget[],
): AttackResult[] {
  const weapon = WEAPONS[inventory.equippedWeapon];
  const hits: AttackResult[] = [];
  const halfArc = weapon.arcRadians / 2;
  for (const target of targets) {
    if (!target.alive || target.health <= 0) continue;
    const dx = target.x - origin.x;
    const dz = target.z - origin.z;
    const distance = Math.hypot(dx, dz);
    if (distance > weapon.range || distance < 0.001) continue;
    const targetYaw = Math.atan2(dx, dz);
    const delta = Math.atan2(Math.sin(targetYaw - origin.yaw), Math.cos(targetYaw - origin.yaw));
    if (Math.abs(delta) > halfArc) continue;
    const damage = Math.min(target.health, weapon.damage);
    target.health = Math.max(0, target.health - damage);
    target.alive = target.health > 0;
    hits.push({ targetId: target.id, damage, defeated: !target.alive });
  }
  return hits;
}

export type BossPhase = 'dormant' | 'windup' | 'charge' | 'recover' | 'defeated';
export interface BossState {
  id: string;
  name: string;
  x: number;
  y: number;
  z: number;
  health: number;
  maxHealth: number;
  phase: BossPhase;
  phaseTimer: number;
  attackCooldown: number;
  defeated: boolean;
}
export interface BossStepResult {
  telegraph: boolean;
  attack: boolean;
  playerDamage: number;
  knockbackX: number;
  knockbackZ: number;
}

export function createSkyWardenBoss(): BossState {
  return { id: 'sky_warden', name: 'The Sky Warden', x: 12, y: 20, z: -182, health: 900, maxHealth: 900, phase: 'dormant', phaseTimer: 0, attackCooldown: 2, defeated: false };
}

export function damageBoss(boss: BossState, damage: number): number {
  if (boss.defeated || !Number.isFinite(damage) || damage <= 0) return 0;
  const applied = Math.min(boss.health, Math.floor(damage));
  boss.health = Math.max(0, boss.health - applied);
  if (boss.health === 0) {
    boss.defeated = true;
    boss.phase = 'defeated';
    boss.phaseTimer = 0;
  }
  return applied;
}

export function stepBoss(
  boss: BossState,
  player: { x: number; y: number; z: number; invulnerable: boolean },
  dt: number,
): BossStepResult {
  const result: BossStepResult = { telegraph: false, attack: false, playerDamage: 0, knockbackX: 0, knockbackZ: 0 };
  if (boss.defeated || !Number.isFinite(dt) || dt <= 0) return result;
  const distance = Math.hypot(player.x - boss.x, player.z - boss.z);
  if (boss.phase === 'dormant') {
    if (distance < 22) {
      boss.phase = 'windup';
      boss.phaseTimer = 1.1;
      result.telegraph = true;
    }
    return result;
  }
  boss.attackCooldown = Math.max(0, boss.attackCooldown - dt);
  if (boss.phase === 'windup') {
    boss.phaseTimer -= dt;
    if (boss.phaseTimer <= 0) {
      boss.phase = 'charge';
      boss.phaseTimer = 0.42;
      result.attack = true;
    }
  } else if (boss.phase === 'charge') {
    boss.phaseTimer -= dt;
    if (boss.phaseTimer <= 0) {
      boss.phase = 'recover';
      boss.phaseTimer = 1.25;
      boss.attackCooldown = 1.8;
    }
    if (!player.invulnerable && distance < 3.4) {
      const dx = player.x - boss.x;
      const dz = player.z - boss.z;
      const len = Math.max(0.001, Math.hypot(dx, dz));
      result.playerDamage = 22;
      result.knockbackX = dx / len * 8;
      result.knockbackZ = dz / len * 8;
    }
  } else if (boss.phase === 'recover') {
    boss.phaseTimer -= dt;
    if (boss.phaseTimer <= 0 && boss.attackCooldown <= 0 && distance < 25) {
      boss.phase = 'windup';
      boss.phaseTimer = 0.95;
      result.telegraph = true;
    } else if (distance >= 25) {
      boss.phase = 'dormant';
    }
  }
  return result;
}

export function recordBossDefeat(inventory: InventoryState, bossId: string): InventoryState {
  if (inventory.defeatedBossIds.includes(bossId)) return inventory;
  return {
    ...inventory,
    defeatedBossIds: [...inventory.defeatedBossIds, bossId],
    materials: { ...inventory.materials, sky_shard: Math.min(999, inventory.materials.sky_shard + 3) },
    healingPotions: Math.min(99, inventory.healingPotions + 2),
  };
}

export function craftWeapon(inventory: InventoryState, weaponId: Exclude<WeaponId, 'starter_blade'>): InventoryState | null {
  if (inventory.unlockedWeapons.includes(weaponId)) return inventory;
  const recipe: Record<Exclude<WeaponId, 'starter_blade'>, Partial<Record<MaterialId, number>>> = {
    storm_sabre: { sky_shard: 5, ember_core: 2 },
    frost_axe: { sky_shard: 8, frost_ore: 4 },
  };
  const cost = recipe[weaponId];
  if (Object.entries(cost).some(([key, amount]) => inventory.materials[key as MaterialId] < (amount ?? 0))) return null;
  const materials = { ...inventory.materials };
  for (const [key, amount] of Object.entries(cost)) materials[key as MaterialId] -= amount ?? 0;
  return { ...inventory, materials, unlockedWeapons: [...inventory.unlockedWeapons, weaponId] };
}
