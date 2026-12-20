export type GamePhase = 'title' | 'playing' | 'paused' | 'victory' | 'defeat';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type TouchControlMode = 'auto' | 'on' | 'off';

export interface ControlOffset {
  x: number;
  y: number;
}

export interface ControlCustomization {
  buttonScale: number;
  joystickScale: number;
  hudButtonScale: number;
  buttonOpacity: number;
  joyOffset: ControlOffset;
  jumpOffset: ControlOffset;
  sprintOffset: ControlOffset;
  grappleOffset: ControlOffset;
  dodgeOffset: ControlOffset;
}

export interface GameSettings {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
  graphicsQuality: GraphicsQuality;
  cameraSensitivity: number;
  touchControls: TouchControlMode;
  cycleSpeed: number;
  fixedTimeOfDay: number | null;
  weatherEnabled: boolean;
  miniMapEnabled: boolean;
  hudStyle?: 'minimal' | 'standard' | 'full';
  hudScale?: number;
  leftHandedMode?: boolean;
  hapticsEnabled?: boolean;
  floatingJoystick?: boolean;
  miniMapSize?: 'small' | 'medium' | 'large';
  controls: ControlCustomization;
}

export interface IslandDef {
  id: number;
  name: string;
  subtitle: string;
  x: number;
  yTop: number;
  z: number;
  radius: number;
  depth: number;
  theme:
    | 'meadow'
    | 'crags'
    | 'blossom'
    | 'azure'
    | 'desert'
    | 'frost'
    | 'obsidian'
    | 'tempest'
    | 'starfall'
    | 'sanctum'
    | 'ancient_jungle';
}

export interface BoxPlatformDef {
  id: string;
  islandId: number;
  x: number;
  yTop: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  kind: 'stone' | 'wood' | 'ruin' | 'altar';
}

export interface MovingPlatformDef {
  id: string;
  islandId: number;
  baseX: number;
  baseYTop: number;
  baseZ: number;
  width: number;
  depth: number;
  height: number;
  ampX: number;
  ampY: number;
  ampZ: number;
  speed: number;
  phase: number;
}

export interface CrystalDef {
  id: number;
  islandId: number;
  name: string;
  x: number;
  y: number;
  z: number;
  colorHex: number;
}

export interface CheckpointDef {
  id: number;
  islandId: number;
  x: number;
  y: number;
  z: number;
}

export type EnemyArchetype =
  | 'patrol_sentinel'
  | 'seeker_storm'
  | 'tempest_orbiter'
  | 'vine_stalker'
  | 'spore_shaman'
  | 'canopy_hunter';

export interface EnemySpawnDef {
  id: string;
  islandId: number;
  archetype: EnemyArchetype;
  homeX: number;
  homeY: number;
  homeZ: number;
  patrolEndX: number;
  patrolEndZ: number;
  orbitRadius: number;
  detectRange: number;
  speed: number;
  damage: number;
  /** Optional ambush that is dormant during daylight. */
  nightOnly?: boolean;
}

export interface PortalDef {
  x: number;
  y: number;
  z: number;
  radius: number;
  facingYaw: number;
}

export interface SkyRelicDef {
  id: number;
  islandId: number;
  name: string;
  x: number;
  y: number;
  z: number;
}

export interface GrappleAnchorDef {
  id: string;
  islandId: number;
  x: number;
  y: number;
  z: number;
  radius: number;
  kind: 'pillar' | 'tree' | 'floating_rock' | 'ring';
}

export interface WindUpdraftDef {
  id: string;
  islandId: number;
  x: number;
  y: number;
  z: number;
  radius: number;
  height: number;
  boostVy: number;
}

export interface HealingShrineDef {
  id: string;
  islandId: number;
  x: number;
  y: number;
  z: number;
  healAmount: number;
}

export type PlayerAnimState = 'idle' | 'walk' | 'run' | 'jump' | 'fall' | 'land' | 'glide';

export interface PlayerState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  grounded: boolean;
  wasGrounded: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  landTimer: number;
  invulnTimer: number;
  hp: number;
  maxHp: number;
  animState: PlayerAnimState;
  gaitPhase: number;
  squashX: number;
  squashY: number;
  currentIslandId: number;
  activeCheckpointId: number;
  standingMovingPlatformId: string | null;
}

export type EnemyStatePhase = 'patrol' | 'windup' | 'attack' | 'recover';

export interface EnemyState {
  def: EnemySpawnDef;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  phase: EnemyStatePhase;
  phaseTimer: number;
  patrolDir: 1 | -1;
  orbitAngle: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  hitFlashTimer: number;
  hoverPhase: number;
  health: number;
  maxHealth: number;
  defeated: boolean;
}

export interface StormBolt {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  damage: number;
}

export interface MiniMapBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}
export interface MiniMapIsland {
  id: number;
  name: string;
  x: number;
  z: number;
  radius: number;
}
export interface MiniMapPoint {
  id: string;
  x: number;
  z: number;
  kind: 'crystal' | 'relic' | 'checkpoint' | 'shrine' | 'enemy' | 'boss';
  collected?: boolean;
}
export interface MiniMapSnapshot {
  level: number;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  cameraYaw: number;
  currentIslandId: number;
  bounds: MiniMapBounds;
  islands: MiniMapIsland[];
  points: MiniMapPoint[];
  exploredCells: number[];
}

export interface HudSnapshot {
  phase: GamePhase;
  hp: number;
  maxHp: number;
  stamina: number;
  playerLevel: number;
  experience: number;
  experienceToNextLevel: number;
  skillPoints: number;
  comboCount: number;
  bossName: string;
  bossHp: number;
  bossMaxHp: number;
  bossActive: boolean;
  tutorialStep: number;
  tutorialCompleted: boolean;
  objectiveLabel: string;
  objectiveDistance: number;
  objectiveBearing: number;
  mapData?: MiniMapSnapshot;
  crystalsCollected: boolean[];
  crystalCount: number;
  totalCrystals: number;
  relicCount: number;
  totalRelics: number;
  isGliding: boolean;
  score: number;
  bestScore: number;
  islandId: number;
  islandName: string;
  totalIslands: number;
  level: number;
  environmentName: string;
  portalUnlocked: boolean;
  elapsedSeconds: number;
  checkpointId: number;
  damageTaken: number;
  bannerText: string | null;
  healingPotions: number;
  weaponName: string;
  skyShards: number;
  emberCores: number;
  frostOre: number;
  unlockedWeapons: string[];
  grappleAvailable?: boolean;
  grappleCooldown?: number;
  dodgeCooldown?: number;
}

export interface RunSummary {
  outcome: 'victory' | 'defeat';
  level: number;
  environmentName: string;
  score: number;
  bestScore: number;
  crystalsCount: number;
  totalCrystals: number;
  relicsCount: number;
  totalRelics: number;
  islandReached: number;
  islandName: string;
  elapsedSeconds: number;
  damageTaken: number;
  isNewBest: boolean;
}

export interface SavedJourney {
  level?: number;
  checkpointId: number;
  islandId: number;
  islandName: string;
  crystalsCollected: boolean[];
  relicsCollected: boolean[];
  elapsedSeconds: number;
  damageTaken: number;
  updatedAt: number;
  timeOfDay?: number;
}
