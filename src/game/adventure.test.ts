import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addMaterial, createInventory, createSkyWardenBoss, damageBoss, normalizeInventory,
  recordBossDefeat, resolveMeleeAttack, stepBoss, useHealingPotion, craftWeapon, WEAPONS,
} from './adventure';

test('inventory normalization rejects invalid save data and clamps resources', () => {
  const state = normalizeInventory({ equippedWeapon: 'hacked', unlockedWeapons: ['hacked'], healingPotions: -4, materials: { sky_shard: 5000 } });
  assert.equal(state.equippedWeapon, 'starter_blade');
  assert.equal(state.healingPotions, 0);
  assert.equal(state.materials.sky_shard, 999);
  assert.deepEqual(state.unlockedWeapons, ['starter_blade']);
});

test('melee attack hits only living targets inside weapon range and facing arc', () => {
  const inventory = createInventory();
  const targets = [
    { id: 'front', x: 0, z: 2, health: 30, maxHealth: 30, alive: true },
    { id: 'behind', x: 0, z: -2, health: 30, maxHealth: 30, alive: true },
    { id: 'far', x: 0, z: -8, health: 30, maxHealth: 30, alive: true },
  ];
  const hits = resolveMeleeAttack(inventory, { x: 0, z: 0, yaw: 0 }, targets);
  assert.equal(hits.length, 1);
  assert.equal(hits[0].targetId, 'front');
  assert.equal(targets[0].health, 6);
});

test('every crafted weapon has a usable combat profile', () => {
  for (const weapon of Object.values(WEAPONS)) {
    assert.ok(weapon.damage > 0);
    assert.ok(weapon.range >= 2.5);
    assert.ok(weapon.arcRadians > 0 && weapon.arcRadians <= Math.PI);
    assert.ok(weapon.cooldownSeconds > 0);
  }
  assert.ok(WEAPONS.frost_axe.damage > WEAPONS.starter_blade.damage);
  assert.ok(WEAPONS.storm_sabre.cooldownSeconds < WEAPONS.frost_axe.cooldownSeconds);
});

test('boss telegraphs before attacking and can be defeated', () => {
  const boss = createSkyWardenBoss();
  const player = { x: 12, y: 20, z: -180, invulnerable: false };
  assert.equal(stepBoss(boss, player, 0.016).telegraph, true);
  assert.equal(boss.phase, 'windup');
  assert.equal(stepBoss(boss, player, 1.2).attack, true);
  const hit = stepBoss(boss, player, 0.1);
  assert.equal(hit.playerDamage, 22);
  assert.equal(damageBoss(boss, 9999), 900);
  assert.equal(boss.phase, 'defeated');
  assert.equal(stepBoss(boss, player, 1).playerDamage, 0);
});

test('potions heal without exceeding max HP and consume only on valid use', () => {
  const inventory = createInventory();
  const full = useHealingPotion(inventory, 100, 100);
  assert.equal(full.used, false);
  const used = useHealingPotion(inventory, 70, 100);
  assert.equal(used.hp, 100);
  assert.equal(used.inventory.healingPotions, 1);
});

test('boss rewards are idempotent and crafting validates material costs', () => {
  let inventory = recordBossDefeat(createInventory(), 'sky_warden');
  inventory = recordBossDefeat(inventory, 'sky_warden');
  assert.equal(inventory.materials.sky_shard, 3);
  assert.equal(inventory.healingPotions, 4);
  assert.equal(craftWeapon(inventory, 'storm_sabre'), null);
  inventory = addMaterial(inventory, 'sky_shard', 2);
  inventory = addMaterial(inventory, 'ember_core', 2);
  const crafted = craftWeapon(inventory, 'storm_sabre');
  assert.ok(crafted);
  assert.ok(crafted.unlockedWeapons.includes('storm_sabre'));
});
