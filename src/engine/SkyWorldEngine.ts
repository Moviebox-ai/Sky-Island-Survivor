import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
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
  respawnAtCheckpoint,
  stepPlayerPhysics,
} from '../game/physics';
import {
  createEnemyStates,
  createStormBoltPool,
  stepEnemiesAndBolts,
} from '../game/enemyAi';
import {
  BOX_PLATFORMS,
  CHECKPOINTS,
  CRYSTALS,
  ENEMY_SPAWNS,
  LEVEL_TWO_ENEMY_SPAWNS,
  HEALING_SHRINES,
  ISLANDS,
  LEVEL_TWO_ISLANDS,
  MOVING_PLATFORMS,
  PORTAL_DEF,
  SKY_RELICS,
  TOTAL_CRYSTALS,
  TOTAL_ISLANDS,
  TOTAL_RELICS,
  WIND_UPDRAFTS,
  GRAPPLE_ANCHORS,
} from '../game/worldData';
import type {
  EnemyState,
  GrappleAnchorDef,
  GamePhase,
  GameSettings,
  HudSnapshot,
  PlayerState,
  RunSummary,
  SavedJourney,
  StormBolt,
} from '../game/types';
import {
  clearSavedJourney,
  loadBestScore,
  saveBestScore,
  saveBestTime,
  saveSavedJourney,
  saveUnlockedLand,
  loadAdventureInventory,
  saveAdventureInventory,
  loadProgressionState,
  saveProgressionState,
  loadMapExplorationState,
  saveMapExplorationState,
} from '../game/storage';
import { AudioManager } from './audio';
import {
  addMaterial, craftWeapon as craftWeaponFromInventory,
  createSkyWardenBoss, damageBoss, recordBossDefeat, stepBoss,
  resolveMeleeAttack, useHealingPotion, WEAPONS,
  type BossState,
} from '../game/adventure';
import {
  buildIslandGroup,
  createBoxPlatformMesh,
  createCheckpointVisual,
  createCrystalVisual,
  createHealingShrineVisual,
  createPlayerRig,
  createPortalVisual,
  createSentinelVisual,
  createSkyRelicVisual,
  createWindUpdraftVisual,
  type CheckpointVisual,
  type CrystalVisual,
  type HealingShrineVisual,
  type PlayerRig,
  type PortalVisual,
  type SentinelVisual,
  type SkyRelicVisual,
  type WindUpdraftVisual,
} from './models';
import { createProceduralTextures, type ProceduralTextureSet } from './textures';
import { getPortalProgression } from '../game/progression';
import { isEnemySpawnActive } from '../game/enemySchedule';
import { sampleEnvironmentCycle, type EnvironmentCycleState } from './environmentCycle';
import { chooseWeather, sampleWeather, type WeatherState } from './weather';
import { WeatherParticleField } from './weatherParticles';
import { beginGrapple, clampGrappleVelocity, computeGrappleAcceleration, distance3D, EMPTY_GRAPPLE_STATE, GRAPPLE_MAX_RANGE, GRAPPLE_MIN_RANGE, GRAPPLE_STAMINA_COST, stepGrappleState, type GrappleState } from '../game/grappling';
import { DODGE_DURATION, DODGE_SPEED, EMPTY_DODGE_STATE, startDodge, stepDodge, type DodgeState } from '../game/dodge';
import { awardExperience as awardExperienceState, claimDailyReward as claimDailyRewardState, getSkillBonuses, purchaseSkill as purchaseProgressionSkill, respecSkills as respecProgressionSkills, xpForNextLevel, XP_REWARDS, SKILL_RESPEC_COST, type ProgressionState, type SkillId } from '../game/skills';
import { getMapBounds, revealMapArea } from '../game/minimap';
import { resolveQuestCompass, type QuestObjective } from '../game/questCompass';
import { advanceTutorial, readTutorialProgress, replayTutorial as replayTutorialProgress, saveTutorialProgress, skipTutorial as skipTutorialProgress, type TutorialAction } from '../game/tutorial';

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onRunComplete: (summary: RunSummary) => void;
  onPhaseChange: (phase: GamePhase) => void;
  onContextLost: (lost: boolean) => void;
  onReady: () => void;
  onProgressUpdated?: () => void;
  onLevelComplete?: (level: number) => void;
  onAchievementUnlocked?: (id: string) => void;
}

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
  color: THREE.Color;
}

interface CloudInstanceData {
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
  speed: number;
  phase: number;
  isOrbit: boolean;
  orbitRadius: number;
  orbitAngle: number;
  lobeOffsetX: number;
  lobeOffsetZ: number;
}

interface WindSwayTarget {
  object: THREE.Object3D;
  baseRotationZ: number;
  phase: number;
  amplitude: number;
  speed: number;
}

interface MoteInstanceData {
  baseX: number;
  baseY: number;
  baseZ: number;
  radius: number;
  speed: number;
  phase: number;
  scale: number;
}

// Pre-allocated scratch math helpers (zero GC inside render loop)
const _vec3 = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _scaleVec = new THREE.Vector3();
const _rayDir = new THREE.Vector3();

const PARTICLE_POOL_SIZE = 140;
const BOLT_POOL_SIZE = 16;

export class SkyWorldEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private audio: AudioManager;
  private settings: GameSettings;

  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private sunLight: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private environmentState: EnvironmentCycleState = sampleEnvironmentCycle(151.2);
  private weatherState: WeatherState = chooseWeather('meadow', 0);
  private weatherParticles!: WeatherParticleField;
  private wettableMaterials: Array<{ material: THREE.MeshStandardMaterial; roughness: number }> = [];
  private lastWetWeatherKind = '';
  private moonMesh!: THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>;
  private starField!: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>;
  private lightningFlashTimer = 0;
  private lightningBucket = -1;
  private dodgeState: DodgeState = { ...EMPTY_DODGE_STATE };
  private grappleState: GrappleState = { ...EMPTY_GRAPPLE_STATE };
  private stamina = 100;
  private grappleAnchorMeshes: Array<{ def: GrappleAnchorDef; mesh: THREE.Mesh }> = [];
  private grappleRope!: THREE.Line;
  private rimLight: THREE.DirectionalLight;
  private skyMat: THREE.ShaderMaterial;
  private textures: ProceduralTextureSet;
  private envRenderTarget: THREE.WebGLRenderTarget;

  private playerRig: PlayerRig;
  private wingDeploy = 0;
  private crystalVisuals: CrystalVisual[] = [];
  private relicVisuals: SkyRelicVisual[] = [];
  private updraftVisuals: WindUpdraftVisual[] = [];
  private shrineVisuals: HealingShrineVisual[] = [];
  private checkpointVisuals: CheckpointVisual[] = [];
  private sentinelVisuals: Map<string, SentinelVisual> = new Map();
  private portalVisual: PortalVisual;
  private levelOneIslandGroups: THREE.Group[] = [];
  private levelTwoWorldGroup = new THREE.Group();
  private currentLevel = 1;
  private movingPlatformMeshes: Map<string, THREE.Group> = new Map();
  private collidableMeshes: THREE.Object3D[] = [];
  private windSwayTargets: WindSwayTarget[] = [];

  private cloudMesh!: THREE.InstancedMesh;
  private cloudData: CloudInstanceData[] = [];
  private moteMesh!: THREE.InstancedMesh;
  private moteData: MoteInstanceData[] = [];
  private particleMesh!: THREE.InstancedMesh;
  private particlePool: ParticleSlot[] = [];
  private particleCursor = 0;
  private boltMesh!: THREE.InstancedMesh;

  private player: PlayerState = createInitialPlayerState();
  private enemies: EnemyState[] = createEnemyStates(this.currentLevel === 2 ? LEVEL_TWO_ENEMY_SPAWNS : ENEMY_SPAWNS);
  private inventory = loadAdventureInventory();
  private boss: BossState = createSkyWardenBoss();
  private bossVisual!: SentinelVisual;
  private progression: ProgressionState = loadProgressionState();
  private exploration = loadMapExplorationState();
  private rewardedReviveUsed = false;
  private pendingDoubleRewardShards = 0;
  private doubleRewardClaimed = false;
  private adPausedFromPlaying = false;
  private platformAudioEnabled = true;
  private adAudioMuted = false;
  private hostPauseOwned = false;
  private platformPaused = false;
  private attackCooldown = 0;
  private attackAnimTimer = 0;
  private comboCount = 0;
  private comboWindowTimer = 0;
  private bolts: StormBolt[] = createStormBoltPool(BOLT_POOL_SIZE);
  private crystalsCollected: boolean[] = CRYSTALS.map(() => false);
  private relicsCollected: boolean[] = SKY_RELICS.map(() => false);
  private shrineCooldowns: number[] = HEALING_SHRINES.map(() => 0);
  private portalUnlocked = false;
  private windBoostCooldown = 0;
  private glideParticleAccum = 0;

  private phase: GamePhase = 'title';
  private elapsedRunSeconds = 0;
  private worldTime = 0;
  private damageTaken = 0;
  private bestScore: number;
  private bannerText: string | null = null;
  private bannerTimer = 0;
  private stepDistAccum = 0;
  private hitstopTimer = 0;
  private cameraTrauma = 0;
  private hudEmitAccum = 0;

  // Input state
  private keysDown = new Set<string>();
  private jumpJustPressed = false;
  private joyX = 0;
  private joyY = 0;
  private touchJumpHeld = false;
  private touchSprintHeld = false;
  private cameraYaw = 0;
  private cameraPitch = 0.34;
  private pointerDragging = false;
  private manualCameraCooldown = 0;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private rotatedLandscape = false;
  private visualPlayerY = 0;
  private currentCamDist = 7.8;

  private raycaster = new THREE.Raycaster();
  private resizeObserver: ResizeObserver | null = null;
  private frameId = 0;
  private lastFrameMs = 0;
  private adaptiveDprScale = 1;
  private slowFrameSeconds = 0;
  private fastFrameSeconds = 0;
  private disposed = false;

  constructor(
    container: HTMLElement,
    settings: GameSettings,
    audio: AudioManager,
    callbacks: EngineCallbacks,
  ) {
    this.container = container;
    this.settings = { ...settings };
    this.audio = audio;
    this.callbacks = callbacks;
    this.bestScore = loadBestScore();
    this.applyProgressionBonuses(true);

    // Detect Software WebGL (SwiftShader / llvmpipe / WARP) from GPU renderer string
    this.isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && settings.graphicsQuality !== 'low',
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = settings.graphicsQuality === 'high' ? 1.07 : settings.graphicsQuality === 'medium' ? 1.0 : 0.96;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && settings.graphicsQuality !== 'low';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    const aspect = width / height;
    this.renderer.setSize(width, height);
    this.applyQualitySettings();

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x5ea9f0);
    this.scene.fog = new THREE.FogExp2(0x9bd1fa, 0.0006);
    this.weatherParticles = new WeatherParticleField(this.scene, settings.graphicsQuality, this.isSoftwareGl);

    this.camera = new THREE.PerspectiveCamera(aspect < 0.8 ? 68 : 58, aspect, 0.25, 560);

    // Studio PBR environment reflection via RoomEnvironment (mandatory on all devices)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRenderTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRenderTarget.texture;
    this.scene.environmentIntensity = settings.graphicsQuality === 'high' ? 1.18 : settings.graphicsQuality === 'medium' ? 1.08 : 0.96;
    pmrem.dispose();

    // Atmospheric Gradient Sky Dome with Sun Corona & Drifting FBM Cirrus Clouds
    const sunDir = new THREE.Vector3().setFromSphericalCoords(
      1,
      THREE.MathUtils.degToRad(52),
      THREE.MathUtils.degToRad(26),
    );
    const skyGeo = new THREE.SphereGeometry(460, 40, 24);
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uTime: { value: 0 },
        uSunDir: { value: sunDir },
        uZenith: { value: new THREE.Color(0x134fb5) },
        uMidSky: { value: new THREE.Color(0x479df0) },
        uHorizon: { value: new THREE.Color(0xd2ecff) },
        uSunGlow: { value: new THREE.Color(0xfff1c9) },
      },
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uSunDir;
        uniform vec3 uZenith;
        uniform vec3 uMidSky;
        uniform vec3 uHorizon;
        uniform vec3 uSunGlow;
        varying vec3 vWorldDir;

        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        float noise2(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
            mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }

        float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
          for (int i = 0; i < 5; i++) {
            v += a * noise2(p);
            p = rot * p * 2.08 + vec2(17.1, 31.7);
            a *= 0.48;
          }
          return v;
        }

        void main() {
          vec3 dir = normalize(vWorldDir);
          float h = clamp(dir.y, 0.0, 1.0);
          vec3 skyCol = mix(uHorizon, uMidSky, pow(h, 0.44));
          skyCol = mix(skyCol, uZenith, smoothstep(0.16, 0.86, h));

          float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
          skyCol += uSunGlow * (pow(sunDot, 22.0) * 0.08 + pow(sunDot, 280.0) * 0.42);

          // Crisp high-altitude drifting clouds with sharp edges and subtle shading
          if (dir.y > 0.05) {
            vec2 cloudUv = dir.xz / (dir.y + 0.18) * 1.65 + vec2(uTime * 0.009, uTime * 0.003);
            float baseShape = fbm(cloudUv * 1.35);
            float detail = fbm(cloudUv * 3.8 + vec2(4.2, -1.7));
            float density = baseShape * 0.72 + detail * 0.28;
            float mask = smoothstep(0.51, 0.61, density) * smoothstep(0.05, 0.18, dir.y) * (1.0 - smoothstep(0.72, 0.98, dir.y));
            float shade = smoothstep(0.52, 0.74, density + 0.06 * pow(sunDot, 2.0));
            vec3 shadowCol = vec3(0.72, 0.82, 0.95);
            vec3 litCol = mix(vec3(0.95, 0.97, 1.0), vec3(1.0, 0.96, 0.9), pow(sunDot, 4.0));
            vec3 cloudCol = mix(shadowCol, litCol, shade);
            skyCol = mix(skyCol, cloudCol, mask * 0.72);
          }

          gl_FragColor = vec4(skyCol, 1.0);
        }
      `,
    });
    this.scene.add(new THREE.Mesh(skyGeo, this.skyMat));

    this.moonMesh = new THREE.Mesh(
      new THREE.SphereGeometry(4.2, 18, 12),
      new THREE.MeshBasicMaterial({ color: 0xe7efff, fog: false }),
    );
    this.moonMesh.visible = false;
    this.scene.add(this.moonMesh);

    const starGeometry = new THREE.BufferGeometry();
    const starPositions = new Float32Array(900 * 3);
    for (let i = 0; i < 900; i++) {
      const seed = i + 1;
      const y = Math.sin(seed * 91.7) * 0.92;
      const angle = seed * 2.399963;
      const ring = Math.sqrt(Math.max(0, 1 - y * y));
      starPositions[i * 3] = Math.cos(angle) * ring * 430;
      starPositions[i * 3 + 1] = y * 430;
      starPositions[i * 3 + 2] = Math.sin(angle) * ring * 430;
    }
    starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    this.starField = new THREE.Points(starGeometry, new THREE.PointsMaterial({
      color: 0xe4f2ff,
      size: 1.15,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      fog: false,
    }));
    this.starField.frustumCulled = false;
    this.scene.add(this.starField);

    // Warm/Cool Three-Point Sky Lighting Contrast (<= 1 shadow caster)
    const hemi = new THREE.HemisphereLight(0xc8ecff, 0x3f4e3d, settings.graphicsQuality === 'high' ? 1.16 : 1.04);
    this.hemiLight = hemi;
    this.scene.add(hemi);

    this.sunLight = new THREE.DirectionalLight(0xfff1d6, 2.6);
    this.sunLight.position.set(45, 72, 35);
    this.sunLight.castShadow = !this.isSoftwareGl && settings.graphicsQuality !== 'low';
    this.sunLight.shadow.mapSize.set(
      settings.graphicsQuality === 'high' ? 3072 : 1536,
      settings.graphicsQuality === 'high' ? 3072 : 1536,
    );
    const d = 28;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 160;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.025;
    this.sunLight.shadow.radius = 2.6;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.72);
    this.rimLight.position.set(-42, 24, -36);
    this.rimLight.castShadow = false;
    this.scene.add(this.rimLight);
    this.scene.add(this.rimLight.target);

    for (const def of GRAPPLE_ANCHORS) {
      const isRing = def.kind === 'ring';
      const geometry = isRing ? new THREE.TorusGeometry(def.radius, 0.16, 8, 18) : new THREE.IcosahedronGeometry(def.radius, 0);
      const material = new THREE.MeshStandardMaterial({
        color: isRing ? 0xfbbf24 : 0x38bdf8,
        emissive: isRing ? 0x8a4b08 : 0x075985,
        emissiveIntensity: 1.2,
        metalness: 0.35,
        roughness: 0.32,
      });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(def.x, def.y, def.z);
      mesh.userData.grappleAnchorId = def.id;
      this.scene.add(mesh);
      this.grappleAnchorMeshes.push({ def, mesh });
    }
    const ropePositions = new Float32Array(12 * 3);
    const ropeGeometry = new THREE.BufferGeometry();
    ropeGeometry.setAttribute('position', new THREE.BufferAttribute(ropePositions, 3).setUsage(THREE.DynamicDrawUsage));
    this.grappleRope = new THREE.Line(ropeGeometry, new THREE.LineBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.9 }));
    this.grappleRope.visible = false;
    this.scene.add(this.grappleRope);

    // Procedural textures
    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());

    // Level 1: the original floating sky archipelago.
    for (const isl of ISLANDS) {
      const grp = buildIslandGroup(isl, this.textures, this.isSoftwareGl, this.settings.graphicsQuality);
      this.scene.add(grp);
      this.levelOneIslandGroups.push(grp);
      grp.traverse((child) => {
        if (child.userData.camCollider) this.collidableMeshes.push(child);
        const sway = child.userData.windSway as { phase?: number; amplitude?: number; speed?: number } | undefined;
        if (sway) this.windSwayTargets.push({
          object: child,
          baseRotationZ: child.rotation.z,
          phase: sway.phase ?? 0,
          amplitude: sway.amplitude ?? 0.02,
          speed: sway.speed ?? 1,
        });
      });
    }

    // Level 2: a separate lush jungle biome using the same proven traversal/collision layout.
    this.levelTwoWorldGroup.visible = false;
    for (const isl of LEVEL_TWO_ISLANDS) {
      const grp = buildIslandGroup(isl, this.textures, this.isSoftwareGl, this.settings.graphicsQuality);
      grp.traverse((child) => {
        const sway = child.userData.windSway as { phase?: number; amplitude?: number; speed?: number } | undefined;
        if (sway) this.windSwayTargets.push({
          object: child,
          baseRotationZ: child.rotation.z,
          phase: sway.phase ?? 0,
          amplitude: sway.amplitude ?? 0.02,
          speed: sway.speed ?? 1,
        });
      });
      this.levelTwoWorldGroup.add(grp);
    }
    this.scene.add(this.levelTwoWorldGroup);

    // Build Bridges & Stone Platforms
    for (const box of BOX_PLATFORMS) {
      const mesh = createBoxPlatformMesh(box, this.textures, this.isSoftwareGl);
      this.scene.add(mesh);
      mesh.traverse((child) => {
        if (child.userData.camCollider) this.collidableMeshes.push(child);
      });
    }

    // Build Moving Floating Rafts
    for (const mp of MOVING_PLATFORMS) {
      const mesh = createBoxPlatformMesh(
        {
          id: mp.id,
          islandId: mp.islandId,
          x: mp.baseX,
          yTop: mp.baseYTop,
          z: mp.baseZ,
          width: mp.width,
          depth: mp.depth,
          height: mp.height,
          kind: 'altar',
        },
        this.textures,
        this.isSoftwareGl,
      );
      this.scene.add(mesh);
      this.movingPlatformMeshes.set(mp.id, mesh);
    }

    // Build Crystals (point lights on first 4 to stay within budget)
    CRYSTALS.forEach((c, idx) => {
      const vis = createCrystalVisual(c, this.isSoftwareGl, idx < 4);
      this.scene.add(vis.group);
      this.crystalVisuals.push(vis);
    });

    // Build Golden Sky Relics, Wind Updrafts, and Healing Shrines
    for (const r of SKY_RELICS) {
      const vis = createSkyRelicVisual(r);
      this.scene.add(vis.group);
      this.relicVisuals.push(vis);
    }
    for (const u of WIND_UPDRAFTS) {
      const vis = createWindUpdraftVisual(u);
      this.scene.add(vis.group);
      this.updraftVisuals.push(vis);
    }
    for (const s of HEALING_SHRINES) {
      const vis = createHealingShrineVisual(s);
      this.scene.add(vis.group);
      this.shrineVisuals.push(vis);
    }

    // Build Checkpoints
    for (const cp of CHECKPOINTS) {
      const vis = createCheckpointVisual(cp);
      this.scene.add(vis.group);
      this.checkpointVisuals.push(vis);
    }

    // Build both level-specific enemy rosters; only the active level's creatures are visible.
    for (const sp of [...ENEMY_SPAWNS, ...LEVEL_TWO_ENEMY_SPAWNS]) {
      const vis = createSentinelVisual(sp);
      vis.group.visible = false;
      this.scene.add(vis.group);
      this.sentinelVisuals.set(sp.id, vis);
    }

    // A dormant guardian watches the Ancient Gate; it becomes combat-active when approached.
    const bossSpawn: import('../game/types').EnemySpawnDef = {
      id: 'sky_warden', islandId: 10, archetype: 'tempest_orbiter',
      homeX: 12, homeY: 20, homeZ: -182,
      patrolEndX: 12, patrolEndZ: -182, orbitRadius: 0,
      detectRange: 22, speed: 0, damage: 28,
    };
    this.bossVisual = createSentinelVisual(bossSpawn);
    this.bossVisual.group.scale.setScalar(2.35);
    this.bossVisual.coreMat.color.setHex(0xa78bfa);
    this.bossVisual.coreMat.emissive.setHex(0x7c3aed);
    this.bossVisual.coreMat.emissiveIntensity = 1.1;
    this.bossVisual.healthFillMat.color.setHex(0xa78bfa);
    this.bossVisual.healthBar.position.y = 1.9;
    this.bossVisual.group.visible = false;
    this.scene.add(this.bossVisual.group);

    // Build Ancient Sky Portal
    this.portalVisual = createPortalVisual(PORTAL_DEF, this.textures);
    this.scene.add(this.portalVisual.group);

    // Build Hero Explorer
    this.playerRig = createPlayerRig(this.textures);
    this.scene.add(this.playerRig.root);

    // Build Drifting Cloud Sea, Sky Motes & Pooled Particles / Storm Bolts
    this.initCloudSea();
    this.initSkyMotes();
    this.initParticlePool();
    this.initBoltPoolMesh();

    // Pre-warm shaders & configure quality on hardware GPU (direct MSAA rendering without bloom glow)
    if (!this.isSoftwareGl) {
      this.applyQualitySettings();
      this.renderer.compile(this.scene, this.camera);
    }

    this.collectWeatherMaterials();

    // Bind events
    this.bindEvents();
    this.syncVisualsFromState(0.016);
    this.updateParticlesAndClouds(0.016);
    this.updateCamera(0.016);
    this.renderFrame();
    this.emitHudSnapshot();
    this.callbacks.onReady();

    this.lastFrameMs = performance.now();
    this.scheduleNextTick();
  }

  private renderFrame(): void {
    this.renderer.render(this.scene, this.camera);
  }

  private initCloudSea(): void {
    const clusters = this.settings.graphicsQuality === 'high' ? 96 : this.settings.graphicsQuality === 'medium' ? 72 : 48;
    const count = clusters * 3;
    const puffGeo = new THREE.IcosahedronGeometry(1, 2);
    const puffMat = new THREE.MeshStandardMaterial({
      color: 0xeaf2fb,
      roughness: 0.94,
      metalness: 0.0,
      envMapIntensity: 0.15,
    });
    this.cloudMesh = new THREE.InstancedMesh(puffGeo, puffMat, count);
    this.cloudMesh.frustumCulled = false;

    const worldCenterX = -1;
    const worldCenterZ = -92;

    for (let c = 0; c < clusters; c++) {
      const isHorizon = c % 3 === 2;
      const clusterAngle = (c / clusters) * Math.PI * 2 + (c % 5) * 0.16;
      const phase = c * 0.65;

      // Horizon clouds orbit well outside all 10 islands & camera paths (archipelago outer radius ~108m).
      // Under-world clouds drift strictly below y = -11.5 so they never cover any island, bridge, player, or camera.
      const orbitRadius = isHorizon ? 144 + (c % 5) * 14 : 18 + (c % 7) * 16;
      const baseScale = isHorizon ? 6.8 + (c % 4) * 1.8 : 4.0 + (c % 5) * 1.3;
      const yBase = isHorizon ? -6 + (c % 4) * 3.4 : -26 + (c % 4) * 2.8;
      const cx = Math.cos(clusterAngle) * orbitRadius + worldCenterX;
      const cz = Math.sin(clusterAngle) * orbitRadius + worldCenterZ;
      const speed = isHorizon ? 0.007 + (c % 4) * 0.003 : 0.48 + (c % 4) * 0.2;

      const lobes: Array<[number, number, number, number, number, number, number]> = [
        [0, baseScale * 0.16, 0, baseScale * 1.25, baseScale * 0.56, baseScale * 1.1, 0],
        [-baseScale * 0.85, -baseScale * 0.08, baseScale * 0.18, baseScale * 0.92, baseScale * 0.44, baseScale * 0.88, 0.3],
        [baseScale * 0.9, -baseScale * 0.1, -baseScale * 0.22, baseScale * 0.96, baseScale * 0.44, baseScale * 0.86, 0.6],
      ];

      for (const [ox, oy, oz, sx, sy, sz, pOff] of lobes) {
        const safeY = isHorizon ? yBase + oy : Math.min(yBase + oy, -11.5 - sy);
        this.cloudData.push({
          x: cx + ox,
          y: safeY,
          z: cz + oz,
          sx,
          sy,
          sz,
          speed,
          phase: phase + pOff,
          isOrbit: isHorizon,
          orbitRadius,
          orbitAngle: clusterAngle,
          lobeOffsetX: ox,
          lobeOffsetZ: oz,
        });
      }
    }
    this.scene.add(this.cloudMesh);
  }

  private initSkyMotes(): void {
    const count = this.settings.graphicsQuality === 'high' ? 180 : this.settings.graphicsQuality === 'medium' ? 130 : 80;
    const geo = new THREE.OctahedronGeometry(0.11, 0);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    });
    this.moteMesh = new THREE.InstancedMesh(geo, mat, count);
    this.moteMesh.frustumCulled = false;

    const color = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const t = i / count;
      this.moteData.push({
        baseX: -54 + ((i * 37) % 108),
        baseY: -1 + ((i * 19) % 26),
        baseZ: -196 + t * 210,
        radius: 1.1 + (i % 4) * 0.65,
        speed: 0.55 + (i % 5) * 0.22,
        phase: i * 0.85,
        scale: 0.75 + (i % 3) * 0.35,
      });
      color.setHex(i % 2 === 0 ? 0xfde68a : 0x7dd3fc);
      this.moteMesh.setColorAt(i, color);
    }
    if (this.moteMesh.instanceColor) this.moteMesh.instanceColor.needsUpdate = true;
    this.scene.add(this.moteMesh);
  }

  private initParticlePool(): void {
    const geo = new THREE.OctahedronGeometry(0.14, 0);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.particleMesh = new THREE.InstancedMesh(geo, mat, PARTICLE_POOL_SIZE);
    this.particleMesh.frustumCulled = false;

    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particlePool.push({
        active: false,
        x: 0,
        y: -999,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        scale: 0,
        color: new THREE.Color(0xffffff),
      });
      _mat4.makeScale(0, 0, 0);
      this.particleMesh.setMatrixAt(i, _mat4);
      this.particleMesh.setColorAt(i, this.particlePool[i].color);
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;
    this.scene.add(this.particleMesh);
  }

  private initBoltPoolMesh(): void {
    const geo = new THREE.OctahedronGeometry(0.32, 0);
    const mat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
    this.boltMesh = new THREE.InstancedMesh(geo, mat, BOLT_POOL_SIZE);
    this.boltMesh.frustumCulled = false;
    for (let i = 0; i < BOLT_POOL_SIZE; i++) {
      _mat4.makeScale(0, 0, 0);
      this.boltMesh.setMatrixAt(i, _mat4);
    }
    this.boltMesh.instanceMatrix.needsUpdate = true;
    this.scene.add(this.boltMesh);
  }

  private spawnBurst(
    x: number,
    y: number,
    z: number,
    count: number,
    colorHex: number,
    speed = 4.2,
    scale = 1.0,
  ): void {
    for (let i = 0; i < count; i++) {
      const slot = this.particlePool[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % PARTICLE_POOL_SIZE;
      const a = Math.random() * Math.PI * 2;
      const up = 0.35 + Math.random() * 0.95;
      slot.active = true;
      slot.x = x;
      slot.y = y;
      slot.z = z;
      slot.vx = Math.cos(a) * speed * (0.4 + Math.random() * 0.7);
      slot.vy = up * speed;
      slot.vz = Math.sin(a) * speed * (0.4 + Math.random() * 0.7);
      slot.maxLife = 0.35 + Math.random() * 0.35;
      slot.life = slot.maxLife;
      slot.scale = scale * (0.7 + Math.random() * 0.7);
      slot.color.setHex(colorHex);
    }
  }

  public updateSettings(next: GameSettings): void {
    this.settings = { ...next };
    this.applyQualitySettings();
    this.audio.updateSettings(next);
  }

  private applyQualitySettings(): void {
    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      return;
    }
    const isTouchDevice = window.matchMedia('(pointer: coarse)').matches;
    const dprCap = isTouchDevice
      ? this.settings.graphicsQuality === 'high'
        ? 1.65
        : this.settings.graphicsQuality === 'medium'
          ? 1.25
          : 1
      : this.settings.graphicsQuality === 'high'
        ? 2.25
        : this.settings.graphicsQuality === 'medium'
          ? 1.6
          : 1;
    const maxDpr = this.settings.graphicsQuality === 'low'
      ? 1
      : Math.min(window.devicePixelRatio, dprCap);
    const pixelRatio = maxDpr * this.adaptiveDprScale;
    this.renderer.setPixelRatio(pixelRatio);
    const shadowsOn = this.settings.graphicsQuality !== 'low';
    this.renderer.shadowMap.enabled = shadowsOn;
    if (this.sunLight) {
      this.sunLight.castShadow = shadowsOn;
      const shadowMapSize = this.settings.graphicsQuality === 'high' ? 3072 : 1536;
      if (this.sunLight.shadow.mapSize.x !== shadowMapSize) {
        this.sunLight.shadow.mapSize.set(shadowMapSize, shadowMapSize);
        this.sunLight.shadow.needsUpdate = true;
      }
    }
  }

  private updateAdaptiveResolution(rawDt: number, dt: number): void {
    if (this.isSoftwareGl || !window.matchMedia('(pointer: coarse)').matches || this.phase !== 'playing') {
      this.slowFrameSeconds = 0;
      this.fastFrameSeconds = 0;
      return;
    }

    if (rawDt > 0.024) {
      this.slowFrameSeconds += dt;
      this.fastFrameSeconds = 0;
    } else if (rawDt < 0.018) {
      this.fastFrameSeconds += dt;
      this.slowFrameSeconds = 0;
    } else {
      this.slowFrameSeconds = 0;
      this.fastFrameSeconds = 0;
    }

    if (this.slowFrameSeconds >= 1.5 && this.adaptiveDprScale > 0.7) {
      this.adaptiveDprScale = Math.max(0.7, this.adaptiveDprScale - 0.1);
      this.slowFrameSeconds = 0;
      this.applyQualitySettings();
    } else if (this.fastFrameSeconds >= 5 && this.adaptiveDprScale < 1) {
      this.adaptiveDprScale = Math.min(1, this.adaptiveDprScale + 0.05);
      this.fastFrameSeconds = 0;
      this.applyQualitySettings();
    }
  }

  public startNewGame(fromUserGesture = true): void {
    if (fromUserGesture) {
      this.audio.unlock();
    }
    this.audio.setPaused(false);
    this.currentLevel = 1;
    this.rewardedReviveUsed = false;
    this.pendingDoubleRewardShards = 0;
    this.doubleRewardClaimed = false;
    this.applyLevelEnvironment(1);
    this.player = createInitialPlayerState();
    this.applyProgressionBonuses(true);
    this.stamina = this.maxStamina;
    this.resetBossEncounter();
    this.dodgeState = { ...EMPTY_DODGE_STATE };
    this.grappleState = { ...EMPTY_GRAPPLE_STATE };
    if (this.grappleRope) this.grappleRope.visible = false;
    this.enemies = createEnemyStates(this.currentLevel === 2 ? LEVEL_TWO_ENEMY_SPAWNS : ENEMY_SPAWNS);
    this.attackCooldown = 0;
    this.bolts = createStormBoltPool(BOLT_POOL_SIZE);
    this.crystalsCollected = CRYSTALS.map(() => false);
    this.relicsCollected = SKY_RELICS.map(() => false);
    this.shrineCooldowns = HEALING_SHRINES.map(() => 0);
    this.portalUnlocked = false;
    this.windBoostCooldown = 0;
    this.glideParticleAccum = 0;
    this.elapsedRunSeconds = 0;
    this.damageTaken = 0;
    this.hitstopTimer = 0;
    this.cameraTrauma = 0;
    this.cameraYaw = 0;
    this.cameraPitch = 0.34;
    this.manualCameraCooldown = 0;
    this.keysDown.clear();
    this.jumpJustPressed = false;
    this.showBanner('LEVEL 1 · SKY ISLANDS — Gather 10 Sky Crystals and reach the portal!');
    this.setPhase('playing');
    if (this.platformPaused) this.setPlatformPaused(true);
    this.snapCameraBehindPlayer();
    this.emitHudSnapshot();
  }

  public startFromSavedJourney(journey: SavedJourney, fromUserGesture = true): void {
    if (fromUserGesture) {
      this.audio.unlock();
    }
    this.audio.setPaused(false);
    this.currentLevel = journey.level === 2 ? 2 : 1;
    this.applyLevelEnvironment(this.currentLevel);
    const cycleSpeed = Math.max(0.05, this.settings.cycleSpeed);
    const cycleDuration = 540 / cycleSpeed;
    const restoredElapsed = (((((journey.timeOfDay ?? 0.28) * 540 - 151.2) / cycleSpeed) % cycleDuration) + cycleDuration) % cycleDuration;
    this.worldTime = restoredElapsed;
    this.player = createInitialPlayerState();
    this.applyProgressionBonuses(true);
    this.stamina = this.maxStamina;
    this.resetBossEncounter();
    this.player.activeCheckpointId = Math.max(1, Math.min(TOTAL_ISLANDS, journey.checkpointId));
    respawnAtCheckpoint(this.player, CHECKPOINTS);
    this.player.hp = this.player.maxHp;
    this.player.invulnTimer = 2.0;

    this.enemies = createEnemyStates(this.currentLevel === 2 ? LEVEL_TWO_ENEMY_SPAWNS : ENEMY_SPAWNS);
    this.bolts = createStormBoltPool(BOLT_POOL_SIZE);
    this.crystalsCollected = CRYSTALS.map((_, idx) => Boolean(journey.crystalsCollected[idx]));
    this.relicsCollected = SKY_RELICS.map((_, idx) => Boolean(journey.relicsCollected[idx]));
    this.shrineCooldowns = HEALING_SHRINES.map(() => 0);
    this.portalUnlocked = this.crystalsCollected.every(Boolean);
    this.windBoostCooldown = 0;
    this.glideParticleAccum = 0;
    this.elapsedRunSeconds = journey.elapsedSeconds;
    this.damageTaken = journey.damageTaken;
    this.hitstopTimer = 0;
    this.cameraTrauma = 0;
    this.cameraYaw = 0;
    this.cameraPitch = 0.34;
    this.manualCameraCooldown = 0;
    this.keysDown.clear();
    this.jumpJustPressed = false;

    const activeIslands = this.getActiveIslands();
    const isl = activeIslands.find((i) => i.id === this.player.currentIslandId) ?? activeIslands[0];
    this.orientCameraTowardIsland(isl);
    this.showBanner(`Resumed Level ${this.currentLevel} · ${isl.name}`);
    this.setPhase('playing');
    if (this.platformPaused) this.setPlatformPaused(true);
    this.snapCameraBehindPlayer();
    this.emitHudSnapshot();
  }

  public continueFromCheckpoint(): void {
    this.audio.unlock();
    this.audio.setPaused(false);
    respawnAtCheckpoint(this.player, CHECKPOINTS);
    this.player.hp = this.player.maxHp;
    this.stamina = this.maxStamina;
    this.player.invulnTimer = 2.2;
    this.damageTaken += 50;
    this.bolts = createStormBoltPool(BOLT_POOL_SIZE);
    this.keysDown.clear();
    this.jumpJustPressed = false;

    const activeIslands = this.getActiveIslands();
    const isl = activeIslands.find((i) => i.id === this.player.currentIslandId) ?? activeIslands[0];
    this.orientCameraTowardIsland(isl);
    this.showBanner(`Continued in Level ${this.currentLevel} · ${isl.name}`);
    this.setPhase('playing');
    if (this.platformPaused) this.setPlatformPaused(true);
    this.persistProgress();
    this.snapCameraBehindPlayer();
    this.emitHudSnapshot();
  }

  private getActiveIslands() {
    return this.currentLevel === 2 ? LEVEL_TWO_ISLANDS : ISLANDS;
  }

  private applyLevelEnvironment(level: number): void {
    this.currentLevel = level === 2 ? 2 : 1;
    const jungle = this.currentLevel === 2;
    this.sentinelVisuals.forEach((visual) => { visual.group.visible = false; });
    this.levelOneIslandGroups.forEach((group) => { group.visible = !jungle; });
    this.levelTwoWorldGroup.visible = jungle;
    if (this.bossVisual) this.bossVisual.group.visible = jungle && !this.boss.defeated;
    if (this.cloudMesh) this.cloudMesh.visible = !jungle;

    (this.scene.background as THREE.Color).setHex(jungle ? 0x173b2d : 0x5ea9f0);
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.setHex(jungle ? 0x477b55 : 0x9bd1fa);
      this.scene.fog.density = jungle ? 0.009 : 0.0006;
    }
    this.skyMat.uniforms.uZenith.value.setHex(jungle ? 0x102d25 : 0x134fb5);
    this.skyMat.uniforms.uMidSky.value.setHex(jungle ? 0x2d7550 : 0x479df0);
    this.skyMat.uniforms.uHorizon.value.setHex(jungle ? 0x9bc78b : 0xd2ecff);
    this.skyMat.uniforms.uSunGlow.value.setHex(jungle ? 0xffd58a : 0xfff1c9);
    this.sunLight.color.setHex(jungle ? 0xffe0a3 : 0xfff1d6);
    this.rimLight.color.setHex(jungle ? 0x55d68a : 0x7dd3fc);

    const runeColors = [0x65e6a4, 0x9ae66e, 0x40c98b, 0xb2e86d, 0x54d6c8,
      0x8bcf55, 0x5de0a1, 0xc1e879, 0x38c98d, 0xf6c85f];
    this.crystalVisuals.forEach((visual, index) => {
      const color = jungle ? runeColors[index % runeColors.length] : CRYSTALS[index].colorHex;
      const gemMat = visual.gem.material as THREE.MeshStandardMaterial;
      gemMat.color.setHex(color);
      gemMat.emissive.setHex(color);
      const ringMat = visual.ring.material as THREE.MeshStandardMaterial;
      ringMat.emissive.setHex(color);
      const beamMat = visual.beam.material as THREE.MeshBasicMaterial;
      beamMat.color.setHex(color);
      if (visual.light) visual.light.color.setHex(color);
    });

    this.portalVisual.ringMat.color.setHex(jungle ? 0x86efac : 0x38bdf8);
    this.portalVisual.ringMat.emissive.setHex(jungle ? 0x22c55e : 0x0ea5e9);
    this.portalVisual.light.color.setHex(jungle ? 0x4ade80 : 0x38bdf8);
  }

  private advanceToLevelTwo(): void {
    this.applyLevelEnvironment(2);
    this.player = createInitialPlayerState();
    this.applyProgressionBonuses(true);
    this.stamina = this.maxStamina;
    this.resetBossEncounter();
    this.enemies = createEnemyStates(this.currentLevel === 2 ? LEVEL_TWO_ENEMY_SPAWNS : ENEMY_SPAWNS);
    this.bolts = createStormBoltPool(BOLT_POOL_SIZE);
    this.crystalsCollected = CRYSTALS.map(() => false);
    this.relicsCollected = SKY_RELICS.map(() => false);
    this.shrineCooldowns = HEALING_SHRINES.map(() => 0);
    this.portalUnlocked = false;
    this.windBoostCooldown = 0;
    this.glideParticleAccum = 0;
    this.hitstopTimer = 0;
    this.cameraTrauma = 0.45;
    this.cameraYaw = 0;
    this.cameraPitch = 0.34;
    this.manualCameraCooldown = 0;
    this.keysDown.clear();
    this.jumpJustPressed = false;
    this.showBanner('LEVEL 2 UNLOCKED · ANCIENT JUNGLE REALM — Find 10 Ancient Runes!');
    this.setPhase('playing');
    if (this.platformPaused) this.setPlatformPaused(true);
    this.callbacks.onLevelComplete?.(1);
    if (this.platformPaused) this.setPlatformPaused(true);
    this.persistProgress();
    this.snapCameraBehindPlayer();
    this.emitHudSnapshot();
  }

  private orientCameraTowardIsland(isl: (typeof ISLANDS)[number]): void {
    const dx = this.player.x - isl.x;
    const dz = this.player.z - isl.z;
    if (Math.hypot(dx, dz) > 2.0) {
      const yaw = Math.atan2(dx, dz);
      this.cameraYaw = yaw;
      this.player.yaw = yaw;
    } else {
      this.cameraYaw = 0;
    }
  }

  private snapCameraBehindPlayer(): void {
    const dist = this.camera.aspect < 0.8 ? 10.2 : 7.8;
    const horizDist = Math.cos(this.cameraPitch) * dist;
    const vertOffset = Math.sin(this.cameraPitch) * dist + 1.8;
    this.visualPlayerY = this.player.y;
    this.currentCamDist = dist;
    this.camera.fov = this.camera.aspect < 0.8 ? 68 : 58;
    this.camera.updateProjectionMatrix();
    this.camera.position.set(
      this.player.x + Math.sin(this.cameraYaw) * horizDist,
      this.player.y + 1.45 + vertOffset,
      this.player.z + Math.cos(this.cameraYaw) * horizDist,
    );
    this.camera.lookAt(this.player.x, this.player.y + 1.45, this.player.z);
  }

  private persistProgress(): void {
    const activeIslands = this.getActiveIslands();
    const isl = activeIslands.find((i) => i.id === this.player.currentIslandId) ?? activeIslands[0];
    saveUnlockedLand(isl.id);
    saveSavedJourney({
      level: this.currentLevel,
      checkpointId: this.player.activeCheckpointId,
      islandId: isl.id,
      islandName: isl.name,
      crystalsCollected: [...this.crystalsCollected],
      relicsCollected: [...this.relicsCollected],
      elapsedSeconds: this.elapsedRunSeconds,
      damageTaken: this.damageTaken,
      updatedAt: Date.now(),
      timeOfDay: this.environmentState.timeOfDay,
    });
    this.callbacks.onProgressUpdated?.();
  }

  public pauseGame(): void {
    if (this.phase !== 'playing') return;
    this.keysDown.clear();
    this.jumpJustPressed = false;
    this.touchJumpHeld = false;
    this.touchSprintHeld = false;
    this.joyX = 0;
    this.joyY = 0;
    this.pointerDragging = false;
    this.audio.setPaused(true);
    this.setPhase('paused');
    this.emitHudSnapshot();
  }

  public resumeGame(): void {
    if (this.phase !== 'paused' || this.platformPaused) return;
    this.audio.unlock();
    this.audio.setPaused(false);
    this.keysDown.clear();
    this.setPhase('playing');
    this.emitHudSnapshot();
  }

  public returnToTitle(): void {
    this.keysDown.clear();
    this.audio.setPaused(false);
    this.currentLevel = 1;
    this.applyLevelEnvironment(1);
    this.player = createInitialPlayerState();
    this.applyProgressionBonuses(true);
    this.stamina = this.maxStamina;
    this.enemies = createEnemyStates(this.currentLevel === 2 ? LEVEL_TWO_ENEMY_SPAWNS : ENEMY_SPAWNS);
    this.crystalsCollected = CRYSTALS.map(() => false);
    this.relicsCollected = SKY_RELICS.map(() => false);
    this.shrineCooldowns = HEALING_SHRINES.map(() => 0);
    this.portalUnlocked = false;
    this.setPhase('title');
    this.emitHudSnapshot();
  }

  public dodge(): void {
    if (this.phase !== 'playing') return;
    const moveX = this.joyX + (this.keysDown.has('KeyD') ? 1 : 0) - (this.keysDown.has('KeyA') ? 1 : 0);
    const moveZ = this.joyY + (this.keysDown.has('KeyW') ? 1 : 0) - (this.keysDown.has('KeyS') ? 1 : 0);
    const result = startDodge(this.dodgeState, this.stamina, moveX, moveZ, this.cameraYaw, this.player.yaw);
    if (!result.started) return;
    this.dodgeState = result.state;
    this.stamina = result.stamina;
    this.recordTutorialAction('dodge');
    this.player.vx = this.dodgeState.directionX * DODGE_SPEED;
    this.player.vz = this.dodgeState.directionZ * DODGE_SPEED;
    this.player.invulnTimer = Math.max(this.player.invulnTimer, this.dodgeState.iframeTimer);
    this.player.squashX = 1.22;
    this.player.squashY = 0.78;
    this.spawnBurst(this.player.x, this.player.y + 0.15, this.player.z, 10, 0xcbd5e1, 2.6, 0.38);
  }

  public grapple(): void {
    if (this.phase !== 'playing') return;
    if (this.grappleState.active) { this.grappleState.active = false; this.grappleRope.visible = false; return; }
    this.raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
    const hits = this.raycaster.intersectObjects(this.grappleAnchorMeshes.map((entry) => entry.mesh), false);
    const hitId = hits[0]?.object.userData.grappleAnchorId as string | undefined;
    const anchorDef = this.grappleAnchorMeshes.find((entry) => entry.def.id === hitId)?.def ?? null;
    // Authored world anchors are enabled by default; the pure grapple rule also supports disabled runtime anchors.
    const anchor = anchorDef ? { ...anchorDef, enabled: true } : null;
    const bonuses = getSkillBonuses(this.progression);
    const result = beginGrapple(this.player, anchor, this.grappleState, this.stamina, GRAPPLE_MAX_RANGE * bonuses.grappleRangeMultiplier, 2.4 * bonuses.grappleCooldownMultiplier);
    if (!result.started) return;
    this.grappleState = result.state;
    this.stamina = result.stamina;
    this.recordTutorialAction('grapple');
    this.grappleRope.visible = true;
  }

  private updateGrappleRope(): void {
    if (!this.grappleState.active || !this.grappleState.anchorId) {
      this.grappleRope.visible = false;
      return;
    }
    const anchor = this.grappleAnchorMeshes.find((entry) => entry.def.id === this.grappleState.anchorId)?.def;
    if (!anchor) { this.grappleRope.visible = false; return; }
    const attribute = this.grappleRope.geometry.getAttribute('position') as THREE.BufferAttribute;
    const count = attribute.count;
    const currentDistance = distance3D(this.player, anchor);
    const tension = THREE.MathUtils.clamp((this.grappleState.ropeLength - currentDistance) / Math.max(1, this.grappleState.ropeLength * 0.72), 0, 1);
    const ropeMaterial = this.grappleRope.material as THREE.LineBasicMaterial;
    ropeMaterial.opacity = 0.68 + 0.26 * (0.5 + 0.5 * Math.sin(this.worldTime * 11 + tension * 4));
    ropeMaterial.color.setHSL(0.12 - tension * 0.075, 0.95, 0.62);
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const sag = Math.sin(t * Math.PI) * Math.min(1.8, this.grappleState.ropeLength * 0.055) * (1 - tension * 0.82);
      attribute.setXYZ(i,
        THREE.MathUtils.lerp(this.player.x, anchor.x, t),
        THREE.MathUtils.lerp(this.player.y + 1.1, anchor.y, t) - sag,
        THREE.MathUtils.lerp(this.player.z, anchor.z, t),
      );
    }
    attribute.needsUpdate = true;
    this.grappleRope.visible = true;
  }

  public attack(): void {
    if (this.phase !== 'playing' || this.attackCooldown > 0) return;
    const weapon = WEAPONS[this.inventory.equippedWeapon];
    const skillBonuses = getSkillBonuses(this.progression);
    this.comboCount = this.comboWindowTimer > 0 ? Math.min(3, this.comboCount + 1) : 1;
    this.comboWindowTimer = 0.78 + skillBonuses.comboWindowBonus;
    this.attackCooldown = weapon.cooldownSeconds * skillBonuses.attackSpeedMultiplier;
    this.recordTutorialAction('attack');
    this.attackAnimTimer = 0.38;
    const targets = this.enemies.filter((enemy) => !enemy.defeated && isEnemySpawnActive(enemy.def, this.environmentState.isNight)).map((enemy) => ({
      id: enemy.def.id,
      x: enemy.x,
      z: enemy.z,
      health: enemy.health,
      maxHealth: enemy.maxHealth,
      alive: !enemy.defeated,
    }));
    if (this.currentLevel === 2 && !this.boss.defeated) {
      targets.push({ id: this.boss.id, x: this.boss.x, z: this.boss.z, health: this.boss.health, maxHealth: this.boss.maxHealth, alive: true });
    }
    const hits = resolveMeleeAttack(this.inventory, {
      x: this.player.x, z: this.player.z, yaw: this.player.yaw,
    }, targets);
    for (const hit of hits) {
      {
        if (hit.targetId === this.boss.id) {
          const airborneMultiplier = this.player.grounded ? 1 : skillBonuses.airborneDamageMultiplier;
          const comboMultiplier = 1 + Math.max(0, this.comboCount - 1) * 0.035;
          const bossDamage = Math.max(1, Math.round(hit.damage * skillBonuses.damageMultiplier * airborneMultiplier * comboMultiplier));
          damageBoss(this.boss, bossDamage);
          this.bossVisual.healthBar.visible = true;
          if (this.boss.defeated) {
            this.inventory = recordBossDefeat(this.inventory, this.boss.id);
            saveAdventureInventory(this.inventory);
            this.unlockAchievement('first_boss');
            this.bossVisual.group.visible = false;
            this.spawnBurst(this.boss.x, this.boss.y, this.boss.z, 48, 0xa78bfa, 8.0, 1.8);
            this.awardExperience(XP_REWARDS.boss);
            this.showBanner('SKY WARDEN DEFEATED · Ancient Gate unlocked!');
          } else {
            this.showBanner(`Sky Warden · ${this.boss.health} / ${this.boss.maxHealth} HP`);
          }
          continue;
        }
        const enemy = this.enemies.find((entry) => entry.def.id === hit.targetId);
        if (!enemy) continue;
        const airborneMultiplier = this.player.grounded ? 1 : skillBonuses.airborneDamageMultiplier;
        const comboMultiplier = 1 + Math.max(0, this.comboCount - 1) * 0.035;
        const damage = Math.min(enemy.health, Math.max(1, Math.round(hit.damage * skillBonuses.damageMultiplier * airborneMultiplier * comboMultiplier)));
        enemy.health = Math.max(0, enemy.health - damage);
        if (enemy.health <= 0) {
          this.awardExperience(XP_REWARDS.enemy);
          enemy.defeated = true;
          enemy.phase = 'recover';
          this.spawnBurst(enemy.x, enemy.y, enemy.z, 14, 0xfbbf24, 4.4, 0.9);
          const drop = enemy.def.archetype === 'seeker_storm' || enemy.def.archetype === 'vine_stalker'
            ? 'ember_core'
            : enemy.def.archetype === 'tempest_orbiter' || enemy.def.archetype === 'spore_shaman'
              ? 'frost_ore'
              : enemy.def.archetype === 'canopy_hunter' ? 'sky_shard' : 'sky_shard';
          this.inventory = addMaterial(this.inventory, drop, 1);
          saveAdventureInventory(this.inventory);
          this.showBanner(this.currentLevel === 2 ? 'Jungle creature defeated · material collected!' : 'Storm enemy defeated · material collected!');
        } else {
          this.showBanner(`Hit ${enemy.def.id} for ${damage}`);
        }
      }
    }
    if (hits.length === 0) {
      this.comboCount = 0;
      this.comboWindowTimer = 0;
      this.spawnBurst(this.player.x + Math.sin(this.player.yaw) * 1.5, this.player.y + 1, this.player.z + Math.cos(this.player.yaw) * 1.5, 4, 0x93c5fd, 2.4, 0.45);
    }
    this.emitHudSnapshot();
  }

  public craftWeaponUpgrade(weaponId: 'storm_sabre' | 'frost_axe'): boolean {
    const next = craftWeaponFromInventory(this.inventory, weaponId);
    if (!next) {
      this.showBanner('Not enough crafting materials');
      this.emitHudSnapshot();
      return false;
    }
    this.inventory = next;
    saveAdventureInventory(this.inventory);
    this.showBanner(`${WEAPONS[weaponId].name} crafted! Equip it from Inventory.`);
    this.emitHudSnapshot();
    return true;
  }

  public equipWeapon(weaponId: 'starter_blade' | 'storm_sabre' | 'frost_axe'): boolean {
    if (!this.inventory.unlockedWeapons.includes(weaponId)) return false;
    this.inventory = { ...this.inventory, equippedWeapon: weaponId };
    saveAdventureInventory(this.inventory);
    this.showBanner(`${WEAPONS[weaponId].name} equipped`);
    this.emitHudSnapshot();
    return true;
  }

  public usePotion(): void {
    if (this.phase !== 'playing') return;
    const healAmount = 40 * getSkillBonuses(this.progression).potionHealMultiplier;
    const previousHp = this.player.hp;
    const result = useHealingPotion(this.inventory, this.player.hp, this.player.maxHp, healAmount);
    if (!result.used) {
      if (this.inventory.healingPotions > 0 && this.player.hp >= this.player.maxHp) this.recordTutorialAction('heal');
      this.showBanner(this.inventory.healingPotions <= 0 ? 'No healing potions remaining' : 'Health is already full');
      return;
    }
    this.inventory = result.inventory;
    this.player.hp = result.hp;
    this.recordTutorialAction('heal');
    saveAdventureInventory(this.inventory);
    this.spawnBurst(this.player.x, this.player.y + 1, this.player.z, 16, 0x34d399, 3.8, 0.9);
    this.showBanner(`Healing potion used · +${Math.round(result.hp - previousHp)} HP`);
    this.emitHudSnapshot();
  }

  public setTouchInput(joyX: number, joyY: number, jumpHeld: boolean, sprintHeld: boolean): void {
    if (jumpHeld && !this.touchJumpHeld) {
      this.jumpJustPressed = true;
    }
    this.joyX = joyX;
    this.joyY = joyY;
    this.touchJumpHeld = jumpHeld;
    this.touchSprintHeld = sprintHeld;
  }

  public setRotatedLandscape(rotated: boolean): void {
    if (this.rotatedLandscape === rotated) return;
    this.rotatedLandscape = rotated;
    this.handleResize();
  }

  public rotateCameraByDelta(dx: number, dy: number): void {
    const sens = 0.0045 * this.settings.cameraSensitivity;
    this.cameraYaw -= dx * sens;
    if (Math.abs(dx) + Math.abs(dy) > 3) this.recordTutorialAction('camera');
    this.cameraPitch = THREE.MathUtils.clamp(this.cameraPitch + dy * sens, 0.12, 0.88);
    this.manualCameraCooldown = 1.1;
  }

  private setPhase(next: GamePhase): void {
    this.phase = next;
    document.body.dataset.state =
      next === 'victory' || next === 'defeat' ? 'gameover' : next;
    this.callbacks.onPhaseChange(next);
  }

  private showBanner(text: string): void {
    this.bannerText = text;
    this.bannerTimer = 2.8;
  }

  private handleKeyDown = (e: KeyboardEvent) => {
    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (this.phase === 'playing') {
        e.preventDefault();
        this.pauseGame();
      } else if (this.phase === 'paused') {
        e.preventDefault();
        this.resumeGame();
      }
      return;
    }

    if (e.code === 'KeyR' && (this.phase === 'playing' || this.phase === 'paused')) {
      e.preventDefault();
      this.startNewGame();
      return;
    }

    if (e.code === 'KeyG' && this.phase === 'playing') { e.preventDefault(); this.grapple(); return; }
    if ((e.code === 'ControlLeft' || e.code === 'ControlRight' || e.code === 'AltLeft' || e.code === 'AltRight') && this.phase === 'playing') { e.preventDefault(); this.dodge(); return; }

    if (e.code === 'KeyF' && this.phase === 'playing') {
      e.preventDefault();
      this.attack();
      return;
    }
    if (e.code === 'KeyH' && this.phase === 'playing') {
      e.preventDefault();
      this.usePotion();
      return;
    }

    if (e.code === 'Space' && this.phase === 'playing') {
      e.preventDefault();
      if (!this.keysDown.has('Space')) {
        this.jumpJustPressed = true;
      }
    }

    this.keysDown.add(e.code);
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keysDown.delete(e.code);
  };

  private handleBlur = () => {
    this.keysDown.clear();
    this.jumpJustPressed = false;
    this.touchJumpHeld = false;
    this.touchSprintHeld = false;
    this.joyX = 0;
    this.joyY = 0;
    this.pointerDragging = false;
    this.grappleState.active = false;
    if (this.grappleRope) this.grappleRope.visible = false;
  };

  private handlePointerDown = (e: PointerEvent) => {
    if (e.target !== this.renderer.domElement) return;
    this.audio.unlock();
    if (e.button === 2) { e.preventDefault(); this.grapple(); return; }
    this.pointerDragging = true;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (!this.pointerDragging || this.phase !== 'playing') return;
    const rawDx = e.clientX - this.lastPointerX;
    const rawDy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    const dx = this.rotatedLandscape ? rawDy : rawDx;
    const dy = this.rotatedLandscape ? -rawDx : rawDy;
    this.rotateCameraByDelta(dx, dy);
  };

  private handleContextMenu = (e: Event) => { e.preventDefault(); };

  private handlePointerUp = () => {
    this.pointerDragging = false;
  };

  private handleResize = () => {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (w < 2 || h < 2) return;
    const aspect = w / h;
    this.camera.aspect = aspect;
    this.camera.fov = aspect < 0.8 ? 68 : 58;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderFrame();
  };

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onContextLost(true);
  };

  private handleContextRestored = () => {
    this.callbacks.onContextLost(false);
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    window.addEventListener('resize', this.handleResize);
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.addEventListener('contextmenu', this.handleContextMenu);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.container);
    }
  }

  private scheduleNextTick(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => {
        if (!this.disposed) this.tick();
      });
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick(): void {
    if (this.disposed) return;
    const nowMs = performance.now();
    const rawDt = (nowMs - this.lastFrameMs) / 1000;
    this.lastFrameMs = nowMs;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    this.updateAdaptiveResolution(rawDt, dt);

    this.worldTime += dt;
    this.updateEnvironmentCycle(dt);

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.bannerText = null;
    }

    if (this.phase === 'playing') {
      this.stepGameplay(dt);
    }

    this.syncVisualsFromState(dt);
    this.updateParticlesAndClouds(dt);
    this.weatherParticles.update(dt, this.player, this.weatherState);
    this.updateCamera(dt);

    // Move sun shadow frustum and cool rim light around player/camera focus
    const focusX = this.phase === 'title' ? 12 : this.player.x;
    const focusY = this.phase === 'title' ? 2 : this.player.y;
    const focusZ = this.phase === 'title' ? -35 : this.player.z;
    this.sunLight.target.position.set(focusX, focusY, focusZ);
    const sunElevation = this.environmentState.sunElevation;
    const sunAzimuth = this.environmentState.sunAzimuth;
    const sunHorizontal = Math.cos(Math.asin(THREE.MathUtils.clamp(sunElevation, -1, 1)));
    this.sunLight.position.set(
      focusX + Math.cos(sunAzimuth) * sunHorizontal * 90,
      focusY + sunElevation * 90,
      focusZ + Math.sin(sunAzimuth) * sunHorizontal * 90,
    );
    this.rimLight.target.position.set(focusX, focusY, focusZ);
    this.rimLight.position.set(focusX - 38, focusY + 22, focusZ - 32);

    this.renderFrame();

    if (this.phase === 'playing') {
      this.hudEmitAccum += dt;
      const hudInterval = this.settings.graphicsQuality === 'low' ? 0.2 : 0.1;
      if (this.hudEmitAccum >= hudInterval) {
        this.hudEmitAccum = 0;
        this.emitHudSnapshot();
      }
    }

    this.scheduleNextTick();
  }

  private stepGameplay(dt: number): void {
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.comboWindowTimer = Math.max(0, this.comboWindowTimer - dt);
    if (this.comboWindowTimer <= 0) this.comboCount = 0;
    this.dodgeState = stepDodge(this.dodgeState, dt);
    this.grappleState = stepGrappleState(this.grappleState, dt);
    const skillBonuses = getSkillBonuses(this.progression);
    this.stamina = Math.min(this.maxStamina, this.stamina + 13 * skillBonuses.staminaRegenMultiplier * dt);
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      return;
    }

    this.elapsedRunSeconds += dt;

    // Keyboard + touch movement input
    let moveX = this.joyX;
    let moveZ = this.joyY;
    if (this.keysDown.has('KeyA') || this.keysDown.has('ArrowLeft')) moveX -= 1;
    if (this.keysDown.has('KeyD') || this.keysDown.has('ArrowRight')) moveX += 1;
    if (this.keysDown.has('KeyW') || this.keysDown.has('ArrowUp')) moveZ += 1;
    if (this.keysDown.has('KeyS') || this.keysDown.has('ArrowDown')) moveZ -= 1;

    // Optional Q / E camera yaw rotate
    if (this.keysDown.has('KeyQ')) this.cameraYaw += 1.9 * dt;
    if (this.keysDown.has('KeyE')) this.cameraYaw -= 1.9 * dt;

    const jumpHeld = this.keysDown.has('Space') || this.touchJumpHeld;
    if (Math.hypot(moveX, moveZ) > 0.15) this.recordTutorialAction('move');
    const sprintHeld =
      this.keysDown.has('ShiftLeft') ||
      this.keysDown.has('ShiftRight') ||
      this.touchSprintHeld;

    const movingSnaps = evaluateMovingPlatforms(MOVING_PLATFORMS, this.worldTime, dt);
    for (const snap of movingSnaps) {
      const m = this.movingPlatformMeshes.get(snap.id);
      if (m) m.position.set(snap.x, snap.yTop - snap.height * 0.5, snap.z);
    }

    if (this.dodgeState.timer > 0) {
      this.player.vx = this.dodgeState.directionX * DODGE_SPEED;
      this.player.vz = this.dodgeState.directionZ * DODGE_SPEED;
      this.player.invulnTimer = Math.max(this.player.invulnTimer, this.dodgeState.iframeTimer);
    }
    if (this.grappleState.active && this.grappleState.anchorId) {
      const anchor = this.grappleAnchorMeshes.find((entry) => entry.def.id === this.grappleState.anchorId)?.def;
      if (anchor) {
        const distance = distance3D(this.player, anchor);
        if (distance > GRAPPLE_MAX_RANGE + 3 || distance < 2.2) {
          this.grappleState.active = false;
        } else {
          const acceleration = computeGrappleAcceleration(this.player, anchor);
          this.player.vx += acceleration.x * dt;
          this.player.vy += acceleration.y * dt;
          this.player.vz += acceleration.z * dt;
          const velocity = clampGrappleVelocity({ x: this.player.vx, y: this.player.vy, z: this.player.vz });
          this.player.vx = velocity.x; this.player.vy = velocity.y; this.player.vz = velocity.z;
        }
      } else this.grappleState.active = false;
    }

    const prevIsland = this.player.currentIslandId;
    const physEvents = stepPlayerPhysics(
      this.player,
      {
        moveX: THREE.MathUtils.clamp(moveX, -1, 1),
        moveZ: THREE.MathUtils.clamp(moveZ, -1, 1),
        cameraYaw: this.cameraYaw,
        jumpJustPressed: this.jumpJustPressed,
        jumpHeld,
        sprintHeld,
        weatherWindX: this.weatherState.windX,
        weatherWindZ: this.weatherState.windZ,
        glideFallMultiplier: skillBonuses.glideFallMultiplier,
      },
      dt,
      movingSnaps,
    );
    this.jumpJustPressed = false;
    if (physEvents.jumped) this.recordTutorialAction('jump');
    this.updateGrappleRope();

    // Smoothly rotate third-person camera behind player direction unless manually orbiting or stepping back
    if (this.manualCameraCooldown > 0) {
      this.manualCameraCooldown = Math.max(0, this.manualCameraCooldown - dt);
    }
    if (this.keysDown.has('KeyQ') || this.keysDown.has('KeyE') || this.pointerDragging) {
      this.manualCameraCooldown = 1.1;
    }
    const horizSpeed = Math.hypot(this.player.vx, this.player.vz);
    const backingStraightUp = moveZ < -0.35 && Math.abs(moveX) < 0.35;
    if (
      !this.pointerDragging &&
      !this.keysDown.has('KeyQ') &&
      !this.keysDown.has('KeyE') &&
      this.manualCameraCooldown <= 0 &&
      horizSpeed > 0.7 &&
      !backingStraightUp
    ) {
      let diff = this.player.yaw - this.cameraYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const followLambda = 2.6 * Math.min(1, horizSpeed / 5.5);
      this.cameraYaw += diff * (1 - Math.exp(-followLambda * dt));
      while (this.cameraYaw > Math.PI) this.cameraYaw -= Math.PI * 2;
      while (this.cameraYaw < -Math.PI) this.cameraYaw += Math.PI * 2;
    }

    if (physEvents.jumped) {
      this.audio.playJump();
      this.spawnBurst(this.player.x, this.player.y + 0.1, this.player.z, 7, 0xe2e8f0, 2.8, 0.85);
    }
    if (physEvents.landed) {
      this.audio.playLand(physEvents.landImpactSpeed);
      this.spawnBurst(this.player.x, this.player.y + 0.1, this.player.z, 6, 0xcbd5e1, 2.4, 0.7);
    }

    this.stepDistAccum += physEvents.steppedDistance;
    if (this.stepDistAccum >= 2.1) {
      this.stepDistAccum = 0;
      this.audio.playFootstep();
    }

    for (let i = 0; i < this.shrineCooldowns.length; i++) {
      if (this.shrineCooldowns[i] > 0) {
        this.shrineCooldowns[i] = Math.max(0, this.shrineCooldowns[i] - dt);
      }
    }
    if (this.windBoostCooldown > 0) {
      this.windBoostCooldown = Math.max(0, this.windBoostCooldown - dt);
    }

    if (this.player.currentIslandId !== prevIsland) {
      const activeIslands = this.getActiveIslands();
      const isl = activeIslands.find((i) => i.id === this.player.currentIslandId);
      if (isl) {
        this.showBanner(`Level ${this.currentLevel} · ${isl.name} — ${isl.subtitle}`);
        this.persistProgress();
      }
    }

    // Wind trail sparkles when gliding
    if (this.player.animState === 'glide') {
      this.glideParticleAccum += dt;
      if (this.glideParticleAccum >= 0.08) {
        this.glideParticleAccum = 0;
        this.spawnBurst(this.player.x, this.player.y + 0.9, this.player.z, 2, 0xbae6fd, 1.4, 0.55);
      }
    }

    // Wind Updraft launch
    const updraft = checkWindUpdrafts(this.player, WIND_UPDRAFTS);
    if (updraft && this.windBoostCooldown <= 0) {
      this.windBoostCooldown = 0.45;
      this.audio.playWindBoost();
      this.spawnBurst(updraft.x, updraft.y + 0.6, updraft.z, 16, 0x7dd3fc, 5.4, 1.0);
      this.showBanner('Sky Updraft! Hold Jump to Glide');
    }

    // Healing Shrines
    const healedShrine = checkHealingShrines(this.player, HEALING_SHRINES, this.shrineCooldowns);
    if (healedShrine) {
      this.audio.playHeal();
      this.spawnBurst(healedShrine.x, healedShrine.y + 0.9, healedShrine.z, 18, 0x34d399, 4.6, 1.0);
      this.showBanner(`Spirit Shrine Restored (+${healedShrine.healAmount} HP)`);
      this.emitHudSnapshot();
    }

    // Checkpoints
    const cp = checkCheckpointActivation(this.player, CHECKPOINTS);
    if (cp) {
      this.audio.playCheckpoint();
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 15);
      this.spawnBurst(cp.x, cp.y + 0.9, cp.z, 14, 0x38bdf8, 4.4, 1.0);
      this.showBanner(`Checkpoint ${cp.id} Saved (+15 HP)`);
      this.awardExperience(XP_REWARDS.quest);
      this.persistProgress();
      this.emitHudSnapshot();
    }

    // Golden Sky Relics
    const newRelics = checkRelicCollection(this.player, SKY_RELICS, this.relicsCollected);
    if (newRelics.length > 0) {
      this.audio.playRelicCollect();
      for (const id of newRelics) {
        const rel = SKY_RELICS.find((r) => r.id === id);
        if (rel) {
          this.spawnBurst(rel.x, rel.y + 1.0, rel.z, 18, 0xfde047, 5.0, 1.05);
        }
      }
      const rCount = this.relicsCollected.filter(Boolean).length;
      this.awardExperience(XP_REWARDS.relic * newRelics.length);
      if (rCount === TOTAL_RELICS) this.unlockAchievement('relic_collector');
      this.showBanner(`Golden Sky Relic ${rCount}/${TOTAL_RELICS} (+150)`);
      this.persistProgress();
      this.emitHudSnapshot();
    }

    // Crystal collection
    const newlyCollected = checkCrystalCollection(this.player, CRYSTALS, this.crystalsCollected);
    if (newlyCollected.length > 0) {
      this.audio.playCrystalCollect();
      this.hitstopTimer = 0.04;
      for (const id of newlyCollected) {
        const c = CRYSTALS.find((cr) => cr.id === id);
        if (c) {
          this.spawnBurst(c.x, c.y + 1.2, c.z, 22, c.colorHex, 5.8, 1.2);
        }
      }
      const count = this.crystalsCollected.filter(Boolean).length;
      this.awardExperience(XP_REWARDS.crystal * newlyCollected.length);
      if (count > 0 && count === newlyCollected.length) this.unlockAchievement('first_crystal');
      if (count === TOTAL_CRYSTALS) this.unlockAchievement('all_crystals');
      if (count === TOTAL_CRYSTALS && !this.portalUnlocked) {
        this.awardExperience(XP_REWARDS.quest);
        this.portalUnlocked = true;
        this.audio.playPortalActivate();
        this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.35);
        this.showBanner(this.currentLevel === 2
          ? `All ${TOTAL_CRYSTALS} Ancient Runes Gathered! Enter the Jungle Gate!`
          : `All ${TOTAL_CRYSTALS} Sky Crystals Gathered! Enter the Summit Portal!`);
      } else {
        this.showBanner(`Sky Crystal ${count} / ${TOTAL_CRYSTALS} Collected`);
      }
      this.persistProgress();
      this.emitHudSnapshot();
    }

    // Void fall handling
    if (physEvents.fellInVoid) {
      this.applyPlayerDamage(30, 0, 0, true);
      if (this.phase === 'playing') {
        respawnAtCheckpoint(this.player, CHECKPOINTS);
        const activeIslands = this.getActiveIslands();
        const isl = activeIslands.find((i) => i.id === this.player.currentIslandId) ?? activeIslands[0];
        this.orientCameraTowardIsland(isl);
        this.snapCameraBehindPlayer();
        this.showBanner('Returned to Checkpoint');
      }
    }

    // The Sky Warden guards the Level 2 gate. Its windup is telegraphed and dodge i-frames are respected.
    if (this.currentLevel === 2 && !this.boss.defeated) {
      const bossEvents = stepBoss(this.boss, {
        x: this.player.x, y: this.player.y, z: this.player.z,
        invulnerable: this.player.invulnTimer > 0,
      }, dt);
      if (bossEvents.telegraph) this.showBanner('SKY WARDEN · Incoming charge! Dodge the marked attack!');
      if (bossEvents.attack) {
        this.audio.playEnemyWarning();
        this.spawnBurst(this.boss.x, this.boss.y + 0.4, this.boss.z, 10, 0xa78bfa, 3.2, 0.55);
      }
      if (bossEvents.playerDamage > 0) {
        this.applyPlayerDamage(bossEvents.playerDamage, bossEvents.knockbackX, bossEvents.knockbackZ, false);
      }
    }

    // Enemy AI & Storm Bolts
    const activeEnemies = this.enemies.filter((enemy) => isEnemySpawnActive(enemy.def, this.environmentState.isNight));
    const aiEvents = stepEnemiesAndBolts(activeEnemies, this.bolts, this.player, dt, this.worldTime);
    if (aiEvents.telegraphsStarted.length > 0) {
      this.audio.playEnemyWarning();
    }
    if (aiEvents.playerHitDamage > 0) {
      this.applyPlayerDamage(
        aiEvents.playerHitDamage,
        aiEvents.knockbackX,
        aiEvents.knockbackZ,
        false,
      );
    }

    // Portal Victory Check
    if (this.phase === 'playing' && checkPortalEntry(this.player, PORTAL_DEF, this.portalUnlocked)) {
      if (this.currentLevel === 2 && !this.boss.defeated) {
        this.showBanner('The Sky Warden still guards the Ancient Gate!');
      } else if (getPortalProgression(this.currentLevel) === 'advance-to-level-two') {
        this.advanceToLevelTwo();
      } else {
        this.finishRun('victory');
      }
    }
  }

  private applyPlayerDamage(
    damage: number,
    kbX: number,
    kbZ: number,
    fromVoid: boolean,
  ): void {
    if (this.phase !== 'playing') return;
    if (!fromVoid && this.player.invulnTimer > 0) return;

    const appliedDamage = Math.max(1, Math.round(damage * (1 - getSkillBonuses(this.progression).damageReduction)));
    this.player.hp = Math.max(0, this.player.hp - appliedDamage);
    this.damageTaken += appliedDamage;
    this.player.invulnTimer = 1.25;
    this.hitstopTimer = 0.05;
    this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.55);
    this.audio.playDamageHit();
    this.spawnBurst(this.player.x, this.player.y + 0.9, this.player.z, 16, 0xf43f5e, 5.0, 1.0);

    if (!fromVoid) {
      this.player.vx = kbX;
      this.player.vz = kbZ;
      this.player.vy = 5.4;
      this.player.grounded = false;
    }

    this.emitHudSnapshot();

    if (this.player.hp <= 0) {
      this.finishRun('defeat');
    }
  }

  private finishRun(outcome: 'victory' | 'defeat'): void {
    const count = this.crystalsCollected.filter(Boolean).length;
    const relicCount = this.relicsCollected.filter(Boolean).length;
    const finalScore = calculateFinalScore(
      count,
      this.player.hp,
      this.elapsedRunSeconds,
      this.damageTaken,
      outcome === 'victory',
      this.player.activeCheckpointId,
      relicCount,
    );
    const prevBest = this.bestScore;
    this.bestScore = saveBestScore(finalScore);
    if (outcome === 'victory') {
      this.inventory = addMaterial(this.inventory, 'sky_shard', 5);
      saveAdventureInventory(this.inventory);
      this.pendingDoubleRewardShards = 5;
      this.doubleRewardClaimed = false;
      this.awardExperience(XP_REWARDS.levelComplete);
      saveBestTime(this.elapsedRunSeconds);
      saveUnlockedLand(TOTAL_ISLANDS);
      clearSavedJourney();
      this.audio.playVictory();
    } else {
      this.persistProgress();
      this.audio.playDefeat();
    }
    this.callbacks.onProgressUpdated?.();
    this.keysDown.clear();
    this.setPhase(outcome);
    this.emitHudSnapshot();
    if (outcome === 'victory') this.callbacks.onLevelComplete?.(this.currentLevel);

    const activeIslands = this.getActiveIslands();
    const isl = activeIslands.find((i) => i.id === this.player.currentIslandId) ?? activeIslands[0];
    this.callbacks.onRunComplete({
      outcome,
      level: this.currentLevel,
      environmentName: this.currentLevel === 2 ? 'Ancient Jungle Realm' : 'Sky Islands',
      score: finalScore,
      bestScore: this.bestScore,
      crystalsCount: count,
      totalCrystals: TOTAL_CRYSTALS,
      relicsCount: relicCount,
      totalRelics: TOTAL_RELICS,
      islandReached: isl.id,
      islandName: isl.name,
      elapsedSeconds: this.elapsedRunSeconds,
      damageTaken: this.damageTaken,
      isNewBest: finalScore > prevBest,
    });
  }

  private collectWeatherMaterials(): void {
    const seen = new Set<THREE.MeshStandardMaterial>();
    this.scene.traverse((object) => {
      if (!(object as THREE.Mesh).isMesh) return;
      const mesh = object as THREE.Mesh;
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const material of materials) {
        if (!(material instanceof THREE.MeshStandardMaterial) || seen.has(material)) continue;
        seen.add(material);
        this.wettableMaterials.push({ material, roughness: material.roughness });
      }
    });
  }

  private applyWeatherSurfaceState(kind: WeatherState['kind']): void {
    if (kind === this.lastWetWeatherKind) return;
    this.lastWetWeatherKind = kind;
    const wet = kind === 'rain' || kind === 'storm';
    const wetFactor = kind === 'storm' ? 0.42 : 0.3;
    for (const entry of this.wettableMaterials) {
      entry.material.roughness = wet
        ? Math.max(0.08, entry.roughness * (1 - wetFactor))
        : entry.roughness;
    }
  }

  private updateEnvironmentCycle(dt: number): void {
    // A 0.28 phase offset starts a new adventure in daylight while preserving a full 9-minute cycle.
    this.environmentState = sampleEnvironmentCycle(151.2 / Math.max(0.05, this.settings.cycleSpeed) + this.worldTime, { cycleDurationSeconds: 540, speed: this.settings.cycleSpeed, fixedTime: this.settings.fixedTimeOfDay });
    const state = this.environmentState;
    const palette = state.palette;
    this.skyMat.uniforms.uZenith.value.setHex(palette.zenith);
    this.skyMat.uniforms.uMidSky.value.setHex(palette.midSky);
    this.skyMat.uniforms.uHorizon.value.setHex(palette.horizon);
    this.skyMat.uniforms.uSunGlow.value.setHex(palette.sunGlow);
    const sun = new THREE.Vector3(
      Math.cos(state.sunAzimuth) * Math.cos(Math.asin(state.sunElevation)),
      state.sunElevation,
      Math.sin(state.sunAzimuth) * Math.cos(Math.asin(state.sunElevation)),
    ).normalize();
    (this.skyMat.uniforms.uSunDir.value as THREE.Vector3).copy(sun);
    this.moonMesh.position.copy(this.playerRig.root.position).addScaledVector(sun, -250);
    this.moonMesh.visible = state.moonVisibility > 0.05;
    this.starField.position.copy(this.playerRig.root.position);
    this.starField.visible = state.starVisibility > 0.02;
    this.starField.material.opacity = state.starVisibility * 0.9;
    this.sunLight.position.copy(sun).multiplyScalar(90).add(this.playerRig.root.position);
    this.sunLight.intensity = palette.sunIntensity;
    this.sunLight.color.setHex(palette.sunGlow);
    this.hemiLight.color.setHex(palette.zenith);
    this.hemiLight.intensity = palette.hemisphereIntensity + (this.lightningFlashTimer > 0 ? 2.8 * (this.lightningFlashTimer / 0.18) : 0);
    this.renderer.toneMappingExposure = palette.exposure;
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.setHex(palette.fog);
      this.scene.fog.density = palette.fogDensity;
    }
    const islands = this.getActiveIslands();
    const island = islands.find((entry) => entry.id === this.player.currentIslandId) ?? islands[0];
    this.weatherState = this.settings.weatherEnabled
      ? chooseWeather(island.theme, island.id + Math.floor(this.worldTime / 180))
      : sampleWeather('clear');
    this.audio.updateWeather(this.weatherState.kind, this.weatherState.intensity);
    this.audio.setNightAmbience(state.isNight);
    this.applyWeatherSurfaceState(this.weatherState.kind);
    const nightGlow = 1 + state.starVisibility * 1.7;
    for (const crystal of this.crystalVisuals) {
      (crystal.gem.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.45 * nightGlow;
      (crystal.ring.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.25 * nightGlow;
      (crystal.beam.material as THREE.MeshBasicMaterial).opacity = 0.11 * nightGlow;
      if (crystal.light) crystal.light.intensity = 1.2 * nightGlow;
    }
    const lightningBucket = Math.floor(this.worldTime);
    if (this.weatherState.kind === 'storm' && lightningBucket !== this.lightningBucket) {
      this.lightningBucket = lightningBucket;
      const strikeRoll = Math.abs(Math.sin(lightningBucket * 78.233 + island.id * 12.9898));
      if (strikeRoll < this.weatherState.lightningChancePerSecond) {
        this.lightningFlashTimer = 0.18;
        this.audio.playThunder();
      }
    }
    this.lightningFlashTimer = Math.max(0, this.lightningFlashTimer - dt);
    // Weather influences atmospheric visibility and sunlight without adding per-frame allocations.
    if (this.scene.fog instanceof THREE.FogExp2 && this.weatherState.intensity > 0) {
      this.scene.fog.density = palette.fogDensity + (1 - this.weatherState.visibility) * 0.0022;
    }
    if (this.weatherState.kind === 'storm') this.sunLight.intensity *= 0.72;
    if (this.weatherState.kind === 'dust') this.sunLight.intensity *= 0.86;
  }

  private syncVisualsFromState(dt: number): void {
    this.skyMat.uniforms.uTime.value = this.worldTime;
    this.updateBossVisual(dt);

    // Gentle low-poly canopy motion gives each island a living, hand-crafted feel.
    for (const target of this.windSwayTargets) {
      target.object.rotation.z = target.baseRotationZ
        + Math.sin(this.worldTime * target.speed + target.phase) * target.amplitude;
    }

    // Smooth small grounded stair step-ups while keeping jumps/falls/respawns crisp
    if (this.player.grounded && Math.abs(this.player.y - this.visualPlayerY) < 0.72) {
      this.visualPlayerY += (this.player.y - this.visualPlayerY) * (1 - Math.exp(-26 * dt));
    } else {
      this.visualPlayerY = this.player.y;
    }

    // Update Player Rig position, rotation, squash-and-stretch, and procedural gait
    this.playerRig.root.position.set(this.player.x, this.visualPlayerY, this.player.z);
    this.playerRig.bodyPivot.rotation.y = this.player.yaw;
    const dodgeProgress = this.dodgeState.timer > 0 ? 1 - this.dodgeState.timer / DODGE_DURATION : 0;
    this.playerRig.bodyPivot.rotation.x = this.dodgeState.timer > 0 ? Math.sin(dodgeProgress * Math.PI) * Math.PI * 2 : 0;
    this.playerRig.bodyPivot.scale.set(
      this.player.squashX,
      this.player.squashY,
      this.player.squashX,
    );

    const flashHidden =
      this.player.invulnTimer > 0 && Math.floor(this.player.invulnTimer * 18) % 2 === 1;
    this.playerRig.bodyPivot.visible = !flashHidden;

    // Contact shadow scale shrinks as player jumps higher
    this.playerRig.contactShadow.visible = this.player.grounded;

    const p = this.player.gaitPhase;
    const anim = this.player.animState;
    const targetWing = anim === 'glide' ? 1 : 0;
    this.wingDeploy += (targetWing - this.wingDeploy) * (1 - Math.exp(-14 * dt));
    const wingScale = 0.08 + this.wingDeploy * 0.92;
    const wingFlap = anim === 'glide' ? Math.sin(this.worldTime * 11) * 0.09 : 0;
    this.playerRig.leftWing.visible = this.wingDeploy > 0.04;
    this.playerRig.rightWing.visible = this.wingDeploy > 0.04;
    this.playerRig.leftWing.scale.set(wingScale, wingScale, 1);
    this.playerRig.rightWing.scale.set(wingScale, wingScale, 1);
    this.playerRig.leftWing.rotation.y = 0.25 + this.wingDeploy * 0.14 + wingFlap;
    this.playerRig.rightWing.rotation.y = -0.25 - this.wingDeploy * 0.14 - wingFlap;

    if (anim === 'glide') {
      this.playerRig.leftLeg.rotation.x = 0.25;
      this.playerRig.rightLeg.rotation.x = -0.18;
      this.playerRig.leftArm.rotation.x = -0.35;
      this.playerRig.rightArm.rotation.x = -0.35;
      this.playerRig.leftArm.rotation.z = -1.15;
      this.playerRig.rightArm.rotation.z = 1.15;
      this.playerRig.torso.rotation.x = -0.22;
      this.playerRig.cape.rotation.x = 1.08 + Math.sin(this.worldTime * 16) * 0.14;
    } else if (anim === 'walk' || anim === 'run') {
      const amp = anim === 'run' ? 0.85 : 0.55;
      this.playerRig.leftLeg.rotation.x = Math.sin(p) * amp;
      this.playerRig.rightLeg.rotation.x = -Math.sin(p) * amp;
      this.playerRig.leftArm.rotation.x = -Math.sin(p) * amp * 0.85;
      this.playerRig.rightArm.rotation.x = Math.sin(p) * amp * 0.85;
      this.playerRig.leftArm.rotation.z *= 1 - Math.exp(-12 * dt);
      this.playerRig.rightArm.rotation.z *= 1 - Math.exp(-12 * dt);
      this.playerRig.torso.position.y = 0.72 + Math.abs(Math.cos(p)) * 0.06;
      this.playerRig.torso.rotation.x = anim === 'run' ? -0.16 : -0.07;
      this.playerRig.cape.rotation.x = 0.32 + Math.sin(this.worldTime * 11) * 0.12;
    } else if (anim === 'jump' || anim === 'fall') {
      const tuck = anim === 'jump' ? 0.55 : -0.25;
      this.playerRig.leftLeg.rotation.x = tuck;
      this.playerRig.rightLeg.rotation.x = -tuck * 0.6;
      this.playerRig.leftArm.rotation.x = -0.95;
      this.playerRig.rightArm.rotation.x = -0.95;
      this.playerRig.leftArm.rotation.z *= 1 - Math.exp(-12 * dt);
      this.playerRig.rightArm.rotation.z *= 1 - Math.exp(-12 * dt);
      this.playerRig.torso.rotation.x = anim === 'jump' ? -0.1 : 0.1;
      this.playerRig.cape.rotation.x = 0.55 + Math.sin(this.worldTime * 14) * 0.16;
    } else {
      // Idle breathing
      const breath = Math.sin(this.worldTime * 2.4);
      this.playerRig.leftLeg.rotation.x *= 1 - Math.exp(-12 * dt);
      this.playerRig.rightLeg.rotation.x *= 1 - Math.exp(-12 * dt);
      this.playerRig.leftArm.rotation.x = breath * 0.05;
      this.playerRig.rightArm.rotation.x = -breath * 0.05;
      this.playerRig.leftArm.rotation.z *= 1 - Math.exp(-12 * dt);
      this.playerRig.rightArm.rotation.z *= 1 - Math.exp(-12 * dt);
      this.playerRig.torso.position.y = 0.72 + breath * 0.02;
      this.playerRig.torso.rotation.x *= 1 - Math.exp(-10 * dt);
      this.playerRig.cape.rotation.x = 0.16 + Math.sin(this.worldTime * 3.1) * 0.04;
    }

    // Short, eased weapon swing layered over the locomotion pose.
    this.attackAnimTimer = Math.max(0, this.attackAnimTimer - dt);
    const attackProgress = 1 - this.attackAnimTimer / 0.38;
    const swing = this.attackAnimTimer > 0 ? Math.sin(attackProgress * Math.PI) : 0;
    if (swing > 0) {
      this.playerRig.rightArm.rotation.x = -0.2 - swing * 1.72;
      this.playerRig.rightArm.rotation.z = -0.08 + swing * 0.58;
    }

    const weaponPalette = this.inventory.equippedWeapon === 'storm_sabre'
      ? { blade: 0x67e8f9, glow: 0x22d3ee, emissive: 0x0891b2 }
      : this.inventory.equippedWeapon === 'frost_axe'
        ? { blade: 0xc4b5fd, glow: 0xa78bfa, emissive: 0x7c3aed }
        : { blade: 0x93c5fd, glow: 0x7dd3fc, emissive: 0x1d4ed8 };
    const bladeMat = this.playerRig.weaponBlade.material as THREE.MeshPhysicalMaterial;
    bladeMat.color.setHex(weaponPalette.blade);
    bladeMat.emissive.setHex(weaponPalette.emissive);
    const glowMat = this.playerRig.weaponGlow.material as THREE.MeshBasicMaterial;
    glowMat.color.setHex(weaponPalette.glow);

    // Crystals rotation & visibility
    for (let i = 0; i < this.crystalVisuals.length; i++) {
      const cv = this.crystalVisuals[i];
      const collected = this.crystalsCollected[i];
      cv.gem.visible = !collected;
      cv.ring.visible = !collected;
      cv.beam.visible = !collected;
      if (cv.light) cv.light.intensity = collected ? 0 : 2.5;
      if (!collected) {
        cv.gem.rotation.y += dt * 1.4;
        cv.gem.position.y = 1.25 + Math.sin(this.worldTime * 2.4 + i) * 0.18;
        cv.ring.rotation.z += dt * 1.8;
        cv.ring.position.y = cv.gem.position.y;
      }
    }

    // Golden Sky Relics rotation & visibility
    for (let i = 0; i < this.relicVisuals.length; i++) {
      const rv = this.relicVisuals[i];
      const got = this.relicsCollected[i];
      rv.star.visible = !got;
      rv.halo.visible = !got;
      if (!got) {
        rv.star.rotation.y += dt * 2.1;
        rv.star.position.y = 1.05 + Math.sin(this.worldTime * 3.0 + i) * 0.16;
        rv.halo.rotation.y -= dt * 1.4;
        rv.halo.position.y = rv.star.position.y;
      }
    }

    // Wind Updraft rising vortex rings
    for (let i = 0; i < this.updraftVisuals.length; i++) {
      const uv = this.updraftVisuals[i];
      const def = WIND_UPDRAFTS[i];
      for (let r = 0; r < uv.rings.length; r++) {
        const ring = uv.rings[r];
        const cycle = ((this.worldTime * 0.85 + r / uv.rings.length) % 1);
        ring.position.y = 0.25 + cycle * Math.min(5.2, def.height);
        const s = 0.72 + cycle * 0.45;
        ring.scale.set(s, s, 1);
      }
    }

    // Healing Shrines glow/cooldown
    for (let i = 0; i < this.shrineVisuals.length; i++) {
      const sv = this.shrineVisuals[i];
      const ready = this.shrineCooldowns[i] <= 0;
      sv.crystal.rotation.y += dt * (ready ? 1.8 : 0.4);
      sv.crystal.position.y = 0.95 + Math.sin(this.worldTime * 2.8 + i) * 0.12;
      sv.crystalMat.emissiveIntensity = ready ? 0.5 : 0.05;
      sv.ringMat.opacity = ready ? 0.42 : 0.14;
    }

    // Checkpoints
    for (let i = 0; i < this.checkpointVisuals.length; i++) {
      const cp = CHECKPOINTS[i];
      const vis = this.checkpointVisuals[i];
      const active = cp.id <= this.player.activeCheckpointId;
      vis.ringMat.emissiveIntensity = active ? 0.45 : 0.05;
      (vis.flame.material as THREE.MeshBasicMaterial).color.setHex(
        active ? 0x38bdf8 : 0x64748b,
      );
      vis.flame.rotation.y += dt * (active ? 2.2 : 0.6);
      vis.flame.position.y = 1.78 + Math.sin(this.worldTime * 3 + i) * 0.09;
    }

    // Storm Sentinels + telegraph warning rings
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      const vis = this.sentinelVisuals.get(e.def.id);
      if (!vis) continue;
      const activeAtThisTime = isEnemySpawnActive(e.def, this.environmentState.isNight);
      vis.group.visible = !e.defeated && activeAtThisTime;
      if (e.defeated || !activeAtThisTime) continue;
      vis.group.position.set(e.x, e.y, e.z);
      vis.group.rotation.y = e.yaw;
      const healthRatio = THREE.MathUtils.clamp(e.health / Math.max(1, e.maxHealth), 0, 1);
      vis.healthBar.visible = healthRatio < 1;
      vis.healthBar.rotation.y = this.camera.rotation.y - e.yaw;
      vis.healthFill.scale.x = healthRatio;
      vis.healthFill.position.x = -0.5 * (1 - healthRatio);
      vis.healthFillMat.color.setHex(healthRatio < 0.3 ? 0xf87171 : healthRatio < 0.62 ? 0xfacc15 : 0x4ade80);
      vis.wings.rotation.y += dt * (e.phase === 'windup' || e.phase === 'attack' ? 7.5 : 2.6);
      vis.outerRing.rotation.z += dt * 2.2;

      if (e.phase === 'windup') {
        const pulse = 0.5 + 0.5 * Math.sin(this.worldTime * 24);
        vis.coreMat.emissive.setHex(0xffb703);
        vis.coreMat.emissiveIntensity = 0.85;
        vis.telegraphMat.opacity = 0.45 + pulse * 0.4;
        vis.telegraphRing.scale.setScalar(1.0 + pulse * 0.25);
      } else if (e.phase === 'attack') {
        vis.coreMat.emissive.setHex(0xff2a55);
        vis.coreMat.emissiveIntensity = 0.95;
        vis.telegraphMat.opacity = 0.65;
      } else {
        const baseHex =
          e.def.archetype === 'patrol_sentinel' ? 0x6366f1
            : e.def.archetype === 'seeker_storm' ? 0xe11d48
              : e.def.archetype === 'vine_stalker' ? 0x65a30d
                : e.def.archetype === 'spore_shaman' ? 0x86efac
                  : e.def.archetype === 'canopy_hunter' ? 0xfacc15 : 0xf59e0b;
        vis.coreMat.emissive.setHex(baseHex);
        vis.coreMat.emissiveIntensity = 0.4;
        vis.telegraphMat.opacity = 0;
      }
    }

    // Storm bolts instanced mesh
    for (let i = 0; i < BOLT_POOL_SIZE; i++) {
      const b = this.bolts[i];
      if (b.active) {
        _vec3.set(b.x, b.y, b.z);
        _euler.set(this.worldTime * 7, this.worldTime * 9, 0);
        _quat.setFromEuler(_euler);
        _scaleVec.setScalar(1.1);
        _mat4.compose(_vec3, _quat, _scaleVec);
      } else {
        _vec3.set(0, -999, 0);
        _quat.identity();
        _scaleVec.setScalar(0);
        _mat4.compose(_vec3, _quat, _scaleVec);
      }
      this.boltMesh.setMatrixAt(i, _mat4);
    }
    this.boltMesh.instanceMatrix.needsUpdate = true;

    // Ancient Sky Portal animation
    this.portalVisual.outerRing.rotation.z += dt * (this.portalUnlocked ? 1.4 : 0.25);
    this.portalVisual.innerRing.rotation.z -= dt * (this.portalUnlocked ? 2.1 : 0.4);
    this.portalVisual.vortexMat.uniforms.uTime.value = this.worldTime;
    this.portalVisual.vortexMat.uniforms.uUnlocked.value = this.portalUnlocked ? 1 : 0;
    if (this.portalUnlocked) {
      this.portalVisual.ringMat.emissiveIntensity = 0.65;
      this.portalVisual.light.intensity = 1.4;
    } else {
      this.portalVisual.ringMat.emissiveIntensity = 0.1;
      this.portalVisual.light.intensity = 0;
    }
  }

  private updateParticlesAndClouds(dt: number): void {
    // Drift under-world cloud sea below islands & slowly orbit distant horizon ring outside archipelago
    for (let i = 0; i < this.cloudData.length; i++) {
      const c = this.cloudData[i];
      if (c.isOrbit) {
        c.orbitAngle += c.speed * dt;
        c.x = -1 + Math.cos(c.orbitAngle) * c.orbitRadius + c.lobeOffsetX;
        c.z = -92 + Math.sin(c.orbitAngle) * c.orbitRadius + c.lobeOffsetZ;
      } else {
        c.x += c.speed * dt;
        if (c.x > 175) c.x -= 330;
      }
      _vec3.set(c.x, c.y + Math.sin(this.worldTime * 0.4 + c.phase) * 0.45, c.z);
      _quat.identity();
      _scaleVec.set(c.sx, c.sy, c.sz);
      _mat4.compose(_vec3, _quat, _scaleVec);
      this.cloudMesh.setMatrixAt(i, _mat4);
    }
    this.cloudMesh.instanceMatrix.needsUpdate = true;

    // Gentle floating golden & cyan ambient sky motes
    for (let i = 0; i < this.moteData.length; i++) {
      const m = this.moteData[i];
      const t = this.worldTime * m.speed + m.phase;
      _vec3.set(
        m.baseX + Math.cos(t * 0.7) * m.radius,
        m.baseY + Math.sin(t) * 0.85,
        m.baseZ + Math.sin(t * 0.6) * m.radius,
      );
      _euler.set(t, t * 1.3, 0);
      _quat.setFromEuler(_euler);
      const pulseScale = m.scale * (0.75 + 0.35 * Math.sin(t * 1.9));
      _scaleVec.setScalar(pulseScale);
      _mat4.compose(_vec3, _quat, _scaleVec);
      this.moteMesh.setMatrixAt(i, _mat4);
    }
    this.moteMesh.instanceMatrix.needsUpdate = true;

    // Step particle ring buffer
    let dirty = false;
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const p = this.particlePool[i];
      if (!p.active) continue;
      dirty = true;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        _mat4.makeScale(0, 0, 0);
        this.particleMesh.setMatrixAt(i, _mat4);
        continue;
      }
      p.vy -= 9.5 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const frac = p.life / p.maxLife;
      _vec3.set(p.x, p.y, p.z);
      _euler.set(p.life * 6, p.life * 4, 0);
      _quat.setFromEuler(_euler);
      _scaleVec.setScalar(p.scale * frac);
      _mat4.compose(_vec3, _quat, _scaleVec);
      this.particleMesh.setMatrixAt(i, _mat4);
      this.particleMesh.setColorAt(i, p.color);
    }
    if (dirty) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
      if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;
    }
  }

  private updateCamera(dt: number): void {
    if (this.phase === 'title') {
      // Live world flyover showcasing multiple varied Sky Lands (Meadow, Crags, Sakura, Desert, Frost, Sanctum)
      const t = this.worldTime * 0.14;
      const camX = Math.sin(t) * 24 + 8;
      const camY = 14.5 + Math.sin(t * 1.4) * 2.2;
      const camZ = 18 + Math.cos(t) * 10;
      this.camera.position.set(camX, camY, camZ);
      this.camera.lookAt(4, 4.5, -52);
      return;
    }

    // Third-person smooth damped follow rig (adapts distance for portrait viewports)
    const baseDist = this.camera.aspect < 0.8 ? 10.2 : 7.8;
    const horizDist = Math.cos(this.cameraPitch) * baseDist;
    const vertOffset = Math.sin(this.cameraPitch) * baseDist + 1.8;

    _camTarget.set(this.player.x, this.visualPlayerY + 1.45, this.player.z);
    _camDesired.set(
      _camTarget.x + Math.sin(this.cameraYaw) * horizDist,
      _camTarget.y + vertOffset,
      _camTarget.z + Math.cos(this.cameraYaw) * horizDist,
    );

    // Raycast camera pull-in ONLY against solid terrain/platform slabs with smooth damping
    _rayDir.subVectors(_camDesired, _camTarget);
    const fullDist = _rayDir.length();
    let targetDist = fullDist;
    if (fullDist > 0.5) {
      _rayDir.divideScalar(fullDist);
      this.raycaster.set(_camTarget, _rayDir);
      this.raycaster.far = fullDist;
      const hits = this.raycaster.intersectObjects(this.collidableMeshes, false);
      if (hits.length > 0 && hits[0].distance < fullDist - 0.45) {
        targetDist = Math.max(2.6, hits[0].distance - 0.45);
      }
      if (targetDist < this.currentCamDist) {
        this.currentCamDist += (targetDist - this.currentCamDist) * (1 - Math.exp(-16 * dt));
      } else {
        this.currentCamDist += (targetDist - this.currentCamDist) * (1 - Math.exp(-7 * dt));
      }
      _camDesired.copy(_camTarget).addScaledVector(_rayDir, this.currentCamDist);
    }

    const damp = 1 - Math.exp(-11.5 * dt);
    this.camera.position.lerp(_camDesired, damp);

    // Subtle decaying trauma shake
    if (this.cameraTrauma > 0) {
      const shake = this.cameraTrauma * this.cameraTrauma * 0.32;
      _vec3B.set(
        (Math.random() * 2 - 1) * shake,
        (Math.random() * 2 - 1) * shake,
        (Math.random() * 2 - 1) * shake,
      );
      this.camera.position.add(_vec3B);
      this.cameraTrauma = Math.max(0, this.cameraTrauma - dt * 1.9);
    }

    this.camera.lookAt(_camTarget);
  }

  private resetBossEncounter(): void {
    this.boss = createSkyWardenBoss();
    if (this.inventory.defeatedBossIds.includes(this.boss.id)) {
      this.boss.health = 0;
      this.boss.defeated = true;
      this.boss.phase = 'defeated';
    }
    if (this.bossVisual) this.bossVisual.group.visible = this.currentLevel === 2 && !this.boss.defeated;
  }

  private updateBossVisual(dt: number): void {
    if (!this.bossVisual) return;
    const visual = this.bossVisual;
    visual.group.visible = this.currentLevel === 2 && !this.boss.defeated;
    if (!visual.group.visible) return;
    visual.group.position.set(this.boss.x, this.boss.y + Math.sin(this.worldTime * 1.7) * 0.18, this.boss.z);
    visual.core.rotation.y += dt * 1.8;
    visual.outerRing.rotation.z += dt * (this.boss.phase === 'charge' ? 2.8 : 0.65);
    visual.wings.rotation.y += dt * (this.boss.phase === 'charge' ? 3.2 : 0.9);
    visual.telegraphRing.visible = this.boss.phase === 'windup';
    visual.healthBar.visible = this.boss.phase !== 'dormant' || this.boss.health < this.boss.maxHealth;
    const ratio = THREE.MathUtils.clamp(this.boss.health / this.boss.maxHealth, 0, 1);
    visual.healthFill.scale.x = ratio;
    visual.healthFill.position.x = -(1 - ratio) * 0.5;
    visual.coreMat.emissiveIntensity = this.boss.phase === 'charge' ? 1.8 : 1.1;
  }

  private unlockAchievement(id: string): void {
    this.callbacks.onAchievementUnlocked?.(id);
  }

  private get maxStamina(): number {
    return 100 + getSkillBonuses(this.progression).staminaMaxBonus;
  }

  private applyProgressionBonuses(refill: boolean): void {
    const bonuses = getSkillBonuses(this.progression);
    const nextMaxHp = 100 + bonuses.maxHpBonus;
    const hpIncrease = nextMaxHp - this.player.maxHp;
    this.player.maxHp = nextMaxHp;
    this.player.hp = refill
      ? nextMaxHp
      : Math.max(0, Math.min(nextMaxHp, this.player.hp + Math.max(0, hpIncrease)));
    this.stamina = refill ? this.maxStamina : Math.min(this.maxStamina, this.stamina);
  }

  private awardExperience(amount: number): void {
    const result = awardExperienceState(this.progression, amount);
    if (result.gained <= 0) return;
    const previousLevel = this.progression.level;
    this.progression = result.state;
    saveProgressionState(this.progression);
    if (previousLevel < 10 && this.progression.level >= 10) this.unlockAchievement('player_level_10');
    if (previousLevel < 30 && this.progression.level >= 30) this.unlockAchievement('player_level_30');
    if (result.levelsGained > 0) {
      this.applyProgressionBonuses(false);
      this.showBanner(`LEVEL UP! Player level ${this.progression.level} · ${result.levelsGained} skill point(s) earned`);
    }
    this.callbacks.onProgressUpdated?.();
    this.emitHudSnapshot();
  }

  public purchaseSkill(skillId: SkillId): boolean {
    const result = purchaseProgressionSkill(this.progression, skillId);
    if (!result.purchased) {
      this.showBanner(result.reason === 'prerequisite' ? 'Unlock the prerequisite skill first' : 'Skill point required');
      return false;
    }
    this.progression = result.state;
    saveProgressionState(this.progression);
    this.applyProgressionBonuses(false);
    this.showBanner('Skill unlocked · passive bonus applied');
    this.callbacks.onProgressUpdated?.();
    this.emitHudSnapshot();
    return true;
  }

  public respecSkills(): boolean {
    const result = respecProgressionSkills(this.progression, this.inventory.materials.sky_shard, SKILL_RESPEC_COST);
    if (!result.respeced) {
      this.showBanner(`Respec requires ${SKILL_RESPEC_COST} Sky Shards`);
      return false;
    }
    this.progression = result.state;
    this.inventory = { ...this.inventory, materials: { ...this.inventory.materials, sky_shard: result.remainingSkyShards } };
    saveProgressionState(this.progression);
    saveAdventureInventory(this.inventory);
    this.applyProgressionBonuses(false);
    this.callbacks.onProgressUpdated?.();
    this.emitHudSnapshot();
    return true;
  }

  public setPlatformPaused(paused: boolean): void {
    this.platformPaused = paused;
    if (paused) {
      if (this.phase === 'playing') {
        this.hostPauseOwned = true;
        this.pauseGame();
      }
    } else if (this.hostPauseOwned || this.adPausedFromPlaying) {
      this.hostPauseOwned = false;
      this.adPausedFromPlaying = false;
      if (this.phase === 'paused') this.resumeGame();
    }
  }

  public setPlatformAudioEnabled(enabled: boolean): void {
    this.platformAudioEnabled = enabled;
    this.audio.setPlatformAudioEnabled(enabled && !this.adAudioMuted);
  }

  public pauseForAd(): void {
    if (this.phase === 'playing') {
      this.adPausedFromPlaying = true;
      this.pauseGame();
    }
    this.adAudioMuted = true;
    this.audio.setPlatformAudioEnabled(false);
  }

  public resumeAfterAd(): void {
    this.adAudioMuted = false;
    this.audio.setPlatformAudioEnabled(this.platformAudioEnabled);
    if (this.adPausedFromPlaying && !this.platformPaused && this.phase === 'paused') {
      this.adPausedFromPlaying = false;
      this.resumeGame();
    }
  }

  public canRewardedRevive(): boolean {
    return !this.rewardedReviveUsed;
  }

  public canDoubleRewardWithAd(): boolean {
    return this.pendingDoubleRewardShards > 0 && !this.doubleRewardClaimed;
  }

  public reviveAfterRewardedAd(): boolean {
    if (this.phase !== 'defeat' || this.rewardedReviveUsed) return false;
    this.rewardedReviveUsed = true;
    respawnAtCheckpoint(this.player, CHECKPOINTS);
    this.player.hp = Math.max(35, Math.round(this.player.maxHp * 0.55));
    this.player.invulnTimer = 2.2;
    this.stamina = this.maxStamina;
    this.bolts = createStormBoltPool(BOLT_POOL_SIZE);
    this.setPhase('playing');
    if (this.platformPaused) this.setPlatformPaused(true);
    this.showBanner('REWARDED REVIVE · The journey continues!');
    this.persistProgress();
    this.emitHudSnapshot();
    return true;
  }

  public grantRewardedPotion(): void {
    this.inventory = { ...this.inventory, healingPotions: Math.min(99, this.inventory.healingPotions + 1) };
    saveAdventureInventory(this.inventory);
    this.showBanner('Reward claimed · +1 Healing Potion');
    this.emitHudSnapshot();
  }

  public doubleLevelRewardAfterAd(): boolean {
    if (this.phase !== 'victory' || this.doubleRewardClaimed || this.pendingDoubleRewardShards <= 0) return false;
    this.doubleRewardClaimed = true;
    this.inventory = addMaterial(this.inventory, 'sky_shard', this.pendingDoubleRewardShards);
    saveAdventureInventory(this.inventory);
    this.pendingDoubleRewardShards = 0;
    this.showBanner('Reward doubled · +5 Sky Shards');
    this.emitHudSnapshot();
    return true;
  }

  public claimDailyReward(): boolean {
    const result = claimDailyRewardState(this.progression);
    if (!result.reward) return false;
    this.progression = result.state;
    this.inventory = {
      ...this.inventory,
      materials: { ...this.inventory.materials, sky_shard: Math.min(999, this.inventory.materials.sky_shard + result.reward.skyShards) },
      healingPotions: Math.min(99, this.inventory.healingPotions + result.reward.potions),
    };
    saveProgressionState(this.progression);
    saveAdventureInventory(this.inventory);
    this.applyProgressionBonuses(false);
    this.callbacks.onProgressUpdated?.();
    this.emitHudSnapshot();
    return true;
  }

  /** Call when a future/active boss encounter reaches its defeated state. */
  public awardBossDefeatExperience(): void {
    this.awardExperience(XP_REWARDS.boss);
  }

  public recordTutorialAction(action: TutorialAction): void {
    const current = readTutorialProgress(this.progression);
    const next = advanceTutorial(current, action);
    if (next.step === current.step && next.completed === current.completed) return;
    this.progression = saveTutorialProgress(this.progression, next);
    saveProgressionState(this.progression);
    this.callbacks.onProgressUpdated?.();
    this.emitHudSnapshot();
  }

  public skipTutorial(): void {
    this.progression = saveTutorialProgress(this.progression, skipTutorialProgress());
    saveProgressionState(this.progression);
    this.callbacks.onProgressUpdated?.();
    this.emitHudSnapshot();
  }

  public replayTutorial(): void {
    this.progression = saveTutorialProgress(this.progression, replayTutorialProgress());
    saveProgressionState(this.progression);
    this.callbacks.onProgressUpdated?.();
    this.emitHudSnapshot();
  }

  private emitHudSnapshot(): void {
    const count = this.crystalsCollected.filter(Boolean).length;
    const relicCount = this.relicsCollected.filter(Boolean).length;
    const activeIslands = this.getActiveIslands();
    const isl = activeIslands.find((i) => i.id === this.player.currentIslandId) ?? activeIslands[0];
    const liveScore =
      this.phase === 'title'
        ? 0
        : calculateFinalScore(
            count,
            this.player.hp,
            this.elapsedRunSeconds,
            this.damageTaken,
            this.portalUnlocked && this.phase === 'victory',
            this.player.activeCheckpointId,
            relicCount,
          );
    const mapIslands = activeIslands.map((island) => ({
      id: island.id, name: island.name, x: island.x, z: island.z, radius: island.radius,
    }));
    const mapBounds = getMapBounds(mapIslands);
    const revealed = revealMapArea(this.exploration, this.currentLevel, this.player.x, this.player.z, mapBounds);
    if (revealed.changed) {
      this.exploration = revealed.state;
      saveMapExplorationState(this.exploration);
    }
    const exploredCells = this.currentLevel === 2 ? this.exploration.levelTwoCells : this.exploration.levelOneCells;
    const mapPoints = [
      ...CRYSTALS.map((crystal, index) => ({ id: String(crystal.id), x: crystal.x, z: crystal.z, kind: 'crystal' as const, collected: Boolean(this.crystalsCollected[index]) })),
      ...SKY_RELICS.map((relic, index) => ({ id: String(relic.id), x: relic.x, z: relic.z, kind: 'relic' as const, collected: Boolean(this.relicsCollected[index]) })),
      ...CHECKPOINTS.map((checkpoint) => ({ id: `checkpoint-${checkpoint.id}`, x: checkpoint.x, z: checkpoint.z, kind: 'checkpoint' as const, collected: checkpoint.id <= this.player.activeCheckpointId })),
      ...HEALING_SHRINES.map((shrine) => ({ id: shrine.id, x: shrine.x, z: shrine.z, kind: 'shrine' as const })),
      ...this.enemies.filter((enemy) => !enemy.defeated && isEnemySpawnActive(enemy.def, this.environmentState.isNight)).map((enemy) => ({ id: enemy.def.id, x: enemy.x, z: enemy.z, kind: 'enemy' as const })),
      ...(this.currentLevel === 2 && !this.boss.defeated ? [{ id: this.boss.id, x: this.boss.x, z: this.boss.z, kind: 'boss' as const }] : []),
    ];
    const objectives: QuestObjective[] = [];
    if (!this.portalUnlocked) {
      CRYSTALS.forEach((crystal, index) => {
        if (!this.crystalsCollected[index]) objectives.push({ id: String(crystal.id), label: 'Sky Crystal', x: crystal.x, z: crystal.z, kind: 'crystal' });
      });
    } else if (this.currentLevel === 2 && !this.boss.defeated) {
      objectives.push({ id: this.boss.id, label: 'Defeat the Sky Warden', x: this.boss.x, z: this.boss.z, kind: 'boss' });
    } else {
      objectives.push({ id: 'ancient-gate', label: 'Enter the portal', x: PORTAL_DEF.x, z: PORTAL_DEF.z, kind: 'portal' });
    }
    if (objectives.length === 0) {
      const nextCheckpoint = CHECKPOINTS.find((checkpoint) => checkpoint.id > this.player.activeCheckpointId);
      if (nextCheckpoint) objectives.push({ id: `checkpoint-${nextCheckpoint.id}`, label: 'Reach checkpoint', x: nextCheckpoint.x, z: nextCheckpoint.z, kind: 'checkpoint' });
    }
    const compass = resolveQuestCompass(
      { x: this.player.x, z: this.player.z, cameraYaw: this.cameraYaw },
      objectives,
    );
    const tutorialProgress = readTutorialProgress(this.progression);
    const grappleRange = GRAPPLE_MAX_RANGE * getSkillBonuses(this.progression).grappleRangeMultiplier;
    const grappleAvailable = this.grappleState.cooldown <= 0 && !this.grappleState.active && this.stamina >= GRAPPLE_STAMINA_COST && this.grappleAnchorMeshes.some(({ def }) => { const distance = distance3D(this.player, def); return distance >= GRAPPLE_MIN_RANGE && distance <= grappleRange; });
    const mapData = {
      level: this.currentLevel,
      playerX: this.player.x,
      playerZ: this.player.z,
      playerYaw: this.player.yaw,
      cameraYaw: this.cameraYaw,
      currentIslandId: this.player.currentIslandId,
      bounds: mapBounds,
      islands: mapIslands,
      points: mapPoints,
      exploredCells,
    };

    this.callbacks.onHudUpdate({
      phase: this.phase,
      hp: Math.round(this.player.hp),
      maxHp: this.player.maxHp,
      stamina: Math.round((this.stamina / this.maxStamina) * 100),
      playerLevel: this.progression.level,
      experience: this.progression.xp,
      experienceToNextLevel: xpForNextLevel(this.progression.level),
      skillPoints: this.progression.skillPoints,
      comboCount: this.comboCount,
      bossName: this.boss.name,
      bossHp: this.boss.health,
      bossMaxHp: this.boss.maxHealth,
      bossActive: this.currentLevel === 2 && !this.boss.defeated && this.boss.phase !== 'dormant',
      tutorialStep: tutorialProgress.step,
      tutorialCompleted: tutorialProgress.completed,
      objectiveLabel: compass.objective?.label ?? 'Explore the islands',
      objectiveDistance: Math.round(compass.distance),
      objectiveBearing: compass.relativeBearing,
      mapData,
      crystalsCollected: [...this.crystalsCollected],
      crystalCount: count,
      totalCrystals: TOTAL_CRYSTALS,
      relicCount,
      totalRelics: TOTAL_RELICS,
      isGliding: this.player.animState === 'glide',
      score: liveScore,
      bestScore: Math.max(this.bestScore, liveScore),
      islandId: isl.id,
      islandName: isl.name,
      totalIslands: TOTAL_ISLANDS,
      level: this.currentLevel,
      environmentName: this.currentLevel === 2 ? 'Ancient Jungle Realm' : 'Sky Islands',
      portalUnlocked: this.portalUnlocked,
      elapsedSeconds: this.elapsedRunSeconds,
      checkpointId: this.player.activeCheckpointId,
      damageTaken: this.damageTaken,
      bannerText: this.bannerText,
      healingPotions: this.inventory.healingPotions,
      weaponName: WEAPONS[this.inventory.equippedWeapon].name,
      skyShards: this.inventory.materials.sky_shard,
      emberCores: this.inventory.materials.ember_core,
      frostOre: this.inventory.materials.frost_ore,
      unlockedWeapons: [...this.inventory.unlockedWeapons],
      grappleAvailable,
      grappleCooldown: this.grappleState.cooldown,
      dodgeCooldown: this.dodgeState.cooldown,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);

    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    window.removeEventListener('resize', this.handleResize);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.removeEventListener('contextmenu', this.handleContextMenu);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;

    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material?.dispose();
        }
      }
    });

    this.grappleRope.geometry.dispose();
    (this.grappleRope.material as THREE.Material).dispose();
    this.weatherParticles.dispose();
    this.moonMesh.geometry.dispose();
    this.moonMesh.material.dispose();
    this.starField.geometry.dispose();
    this.starField.material.dispose();
    this.textures.dispose();
    this.envRenderTarget.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
