import type {
  BoxPlatformDef,
  CheckpointDef,
  CrystalDef,
  EnemySpawnDef,
  IslandDef,
  MovingPlatformDef,
  PortalDef,
} from './types';

export const TOTAL_ISLANDS = 5;
export const TOTAL_CRYSTALS = 5;

export const ISLANDS: IslandDef[] = [
  {
    id: 1,
    name: 'Dawn Meadow Haven',
    subtitle: 'Tranquil emerald plateau above the sunlit clouds',
    x: 0,
    yTop: 0,
    z: 0,
    radius: 13,
    depth: 16,
    theme: 'meadow',
  },
  {
    id: 2,
    name: 'Whispering Crags',
    subtitle: 'Granite sky-terraces patrolled by ancient sentinels',
    x: 0,
    yTop: 1.5,
    z: -42,
    radius: 11.5,
    depth: 15,
    theme: 'crags',
  },
  {
    id: 3,
    name: 'Azure Spire Terrace',
    subtitle: 'Shattered sky-temple overlooking the eastern drift',
    x: 41.5,
    yTop: 3.2,
    z: -50,
    radius: 11.5,
    depth: 16,
    theme: 'azure',
  },
  {
    id: 4,
    name: 'Tempest Ridge',
    subtitle: 'Storm-charged slate cliff where lightning wakes',
    x: 41.5,
    yTop: 5.0,
    z: -93.5,
    radius: 12.0,
    depth: 17,
    theme: 'tempest',
  },
  {
    id: 5,
    name: 'Sanctum of the Sky Gate',
    subtitle: 'Summit citadel housing the Ancient Portal',
    x: -5.5,
    yTop: 7.0,
    z: -93.5,
    radius: 14.0,
    depth: 19,
    theme: 'sanctum',
  },
];

export const BOX_PLATFORMS: BoxPlatformDef[] = [
  // Island 1 dais & bridge to Island 2
  { id: 'i1_step', islandId: 1, x: 0, yTop: 0.55, z: -1.0, width: 4.4, depth: 2.2, height: 0.6, kind: 'stone' },
  { id: 'i1_dais', islandId: 1, x: 0, yTop: 1.1, z: -4.2, width: 4.6, depth: 4.6, height: 1.1, kind: 'altar' },
  { id: 'b1_start', islandId: 1, x: 0, yTop: 0.3, z: -15.2, width: 4.0, depth: 4.8, height: 0.9, kind: 'wood' },
  { id: 'b1_mid', islandId: 1, x: 0, yTop: 0.85, z: -22.2, width: 4.4, depth: 4.4, height: 1.6, kind: 'stone' },
  { id: 'b1_end', islandId: 2, x: 0, yTop: 1.35, z: -29.2, width: 4.0, depth: 5.0, height: 1.0, kind: 'wood' },

  // Island 2 terrace & bridge to Island 3
  { id: 'i2_step', islandId: 2, x: 4.2, yTop: 2.0, z: -42.0, width: 3.0, depth: 3.6, height: 0.6, kind: 'stone' },
  { id: 'i2_dais', islandId: 2, x: 7.2, yTop: 2.55, z: -42.0, width: 4.2, depth: 4.4, height: 1.1, kind: 'altar' },
  { id: 'b2_start', islandId: 2, x: 13.2, yTop: 1.85, z: -45.5, width: 5.2, depth: 3.8, height: 0.9, kind: 'wood' },
  { id: 'b2_mid', islandId: 2, x: 20.0, yTop: 2.45, z: -47.0, width: 4.4, depth: 4.4, height: 1.6, kind: 'stone' },
  { id: 'b2_end', islandId: 3, x: 26.6, yTop: 2.95, z: -48.5, width: 4.2, depth: 4.4, height: 1.6, kind: 'stone' },

  // Island 3 terrace & bridge to Island 4
  { id: 'i3_step', islandId: 3, x: 43.0, yTop: 3.65, z: -52.5, width: 3.2, depth: 3.2, height: 0.6, kind: 'ruin' },
  { id: 'i3_dais', islandId: 3, x: 45.5, yTop: 4.1, z: -55.0, width: 4.2, depth: 4.2, height: 1.0, kind: 'altar' },
  { id: 'b3_start', islandId: 3, x: 41.5, yTop: 3.5, z: -63.0, width: 3.8, depth: 5.0, height: 0.9, kind: 'wood' },
  { id: 'b3_end', islandId: 4, x: 41.5, yTop: 4.7, z: -77.5, width: 4.4, depth: 4.4, height: 1.8, kind: 'stone' },

  // Island 4 storm altar & bridge to Island 5
  { id: 'i4_step', islandId: 4, x: 38.0, yTop: 5.6, z: -94.0, width: 3.2, depth: 3.2, height: 0.7, kind: 'ruin' },
  { id: 'i4_dais', islandId: 4, x: 35.5, yTop: 6.2, z: -96.5, width: 4.2, depth: 4.2, height: 1.3, kind: 'altar' },
  { id: 'b4_start', islandId: 4, x: 28.0, yTop: 5.4, z: -93.5, width: 5.0, depth: 3.8, height: 0.9, kind: 'wood' },
  { id: 'b4_end', islandId: 5, x: 13.0, yTop: 6.6, z: -93.5, width: 4.4, depth: 4.4, height: 1.8, kind: 'stone' },

  // Island 5 crystal shrine & portal dais
  { id: 'i5_cstep', islandId: 5, x: -2.0, yTop: 7.3, z: -89.5, width: 3.2, depth: 2.6, height: 0.5, kind: 'ruin' },
  { id: 'i5_cdais', islandId: 5, x: -2.0, yTop: 7.6, z: -86.5, width: 4.0, depth: 4.0, height: 0.7, kind: 'altar' },
  { id: 'i5_pstep', islandId: 5, x: -5.2, yTop: 7.4, z: -93.5, width: 2.8, depth: 6.0, height: 0.6, kind: 'ruin' },
  { id: 'i5_pdais', islandId: 5, x: -9.8, yTop: 7.8, z: -93.5, width: 7.4, depth: 7.4, height: 1.0, kind: 'altar' },
];

export const MOVING_PLATFORMS: MovingPlatformDef[] = [
  {
    id: 'm3_raft',
    islandId: 3,
    baseX: 41.5,
    baseYTop: 4.1,
    baseZ: -70.5,
    width: 4.4,
    depth: 4.4,
    height: 1.2,
    ampX: 2.0,
    ampY: 0.25,
    ampZ: 0,
    speed: 0.95,
    phase: 0,
  },
  {
    id: 'm4_raft',
    islandId: 4,
    baseX: 20.5,
    baseYTop: 6.0,
    baseZ: -93.5,
    width: 4.4,
    depth: 4.4,
    height: 1.2,
    ampX: 0,
    ampY: 0.28,
    ampZ: 2.1,
    speed: 1.05,
    phase: 1.2,
  },
];

export const CRYSTALS: CrystalDef[] = [
  { id: 1, islandId: 1, name: 'Dawnlight Prism', x: 0, y: 1.1, z: -4.2, colorHex: 0x38bdf8 },
  { id: 2, islandId: 2, name: 'Zephyr Shard', x: 7.2, y: 2.55, z: -42.0, colorHex: 0x34d399 },
  { id: 3, islandId: 3, name: 'Aether Spire', x: 45.5, y: 4.1, z: -55.0, colorHex: 0x60a5fa },
  { id: 4, islandId: 4, name: 'Stormheart Core', x: 35.5, y: 6.2, z: -96.5, colorHex: 0xfbbf24 },
  { id: 5, islandId: 5, name: 'Celestial Crown', x: -2.0, y: 7.6, z: -86.5, colorHex: 0xa78bfa },
];

export const CHECKPOINTS: CheckpointDef[] = [
  { id: 1, islandId: 1, x: 0, y: 0, z: 6.5 },
  { id: 2, islandId: 2, x: 0, y: 1.5, z: -33.5 },
  { id: 3, islandId: 3, x: 33.0, y: 3.2, z: -49.5 },
  { id: 4, islandId: 4, x: 41.5, y: 5.0, z: -84.5 },
  { id: 5, islandId: 5, x: 4.5, y: 7.0, z: -93.5 },
];

export const ENEMY_SPAWNS: EnemySpawnDef[] = [
  {
    id: 'e2_patrol',
    islandId: 2,
    archetype: 'patrol_sentinel',
    homeX: -3.5,
    homeY: 3.1,
    homeZ: -41.5,
    patrolEndX: 4.0,
    patrolEndZ: -46.5,
    orbitRadius: 3.5,
    detectRange: 8.5,
    speed: 4.0,
    damage: 18,
  },
  {
    id: 'e3_patrol',
    islandId: 3,
    archetype: 'patrol_sentinel',
    homeX: 37.5,
    homeY: 4.8,
    homeZ: -54.0,
    patrolEndX: 46.5,
    patrolEndZ: -46.0,
    orbitRadius: 4.0,
    detectRange: 9.0,
    speed: 4.4,
    damage: 20,
  },
  {
    id: 'e3_seeker',
    islandId: 3,
    archetype: 'seeker_storm',
    homeX: 44.0,
    homeY: 5.2,
    homeZ: -52.0,
    patrolEndX: 44.0,
    patrolEndZ: -52.0,
    orbitRadius: 4.2,
    detectRange: 10.5,
    speed: 5.2,
    damage: 22,
  },
  {
    id: 'e4_seeker',
    islandId: 4,
    archetype: 'seeker_storm',
    homeX: 43.0,
    homeY: 6.9,
    homeZ: -92.5,
    patrolEndX: 43.0,
    patrolEndZ: -92.5,
    orbitRadius: 4.8,
    detectRange: 11.5,
    speed: 5.6,
    damage: 24,
  },
  {
    id: 'e4_orbiter',
    islandId: 4,
    archetype: 'tempest_orbiter',
    homeX: 37.5,
    homeY: 8.4,
    homeZ: -94.0,
    patrolEndX: 37.5,
    patrolEndZ: -94.0,
    orbitRadius: 5.0,
    detectRange: 14.0,
    speed: 3.8,
    damage: 20,
  },
  {
    id: 'e5_patrol',
    islandId: 5,
    archetype: 'patrol_sentinel',
    homeX: -3.0,
    homeY: 8.7,
    homeZ: -98.0,
    patrolEndX: 2.0,
    patrolEndZ: -88.5,
    orbitRadius: 4.5,
    detectRange: 10.0,
    speed: 4.8,
    damage: 22,
  },
  {
    id: 'e5_orbiter',
    islandId: 5,
    archetype: 'tempest_orbiter',
    homeX: -7.5,
    homeY: 10.6,
    homeZ: -93.5,
    patrolEndX: -7.5,
    patrolEndZ: -93.5,
    orbitRadius: 6.2,
    detectRange: 15.0,
    speed: 4.0,
    damage: 22,
  },
];

export const PORTAL_DEF: PortalDef = {
  x: -11.0,
  y: 7.8,
  z: -93.5,
  radius: 2.3,
  facingYaw: Math.PI * 0.5,
};

export const INITIAL_PLAYER_SPAWN = {
  x: 0,
  y: 0,
  z: 8.2,
  yaw: 0, // facing -Z toward Crystal 1 and Island 2
};
