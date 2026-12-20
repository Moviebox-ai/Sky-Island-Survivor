import * as THREE from 'three';
import type {
  BoxPlatformDef,
  CheckpointDef,
  CrystalDef,
  EnemySpawnDef,
  HealingShrineDef,
  IslandDef,
  GraphicsQuality,
  PortalDef,
  SkyRelicDef,
  WindUpdraftDef,
} from '../game/types';
import { CHECKPOINTS, CRYSTALS, PORTAL_DEF } from '../game/worldData';
import type { ProceduralTextureSet } from './textures';
import { createIslandTerrainGeometry, createIslandUndersideGeometry } from './terrain/generator';

export interface PlayerRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  cape: THREE.Mesh;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  contactShadow: THREE.Mesh;
  weapon: THREE.Group;
  weaponBlade: THREE.Mesh;
  weaponGlow: THREE.Mesh;
}

export function createPlayerRig(textures: ProceduralTextureSet): PlayerRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const tunicMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    roughness: 0.62,
    metalness: 0.12,
  });
  const cloakMat = new THREE.MeshStandardMaterial({
    color: 0x0f766e,
    roughness: 0.84,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x78350f,
    roughness: 0.78,
    metalness: 0.06,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.42,
    metalness: 0.65,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xf1c7a5,
    roughness: 0.68,
    metalness: 0.0,
  });
  const visorMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.45,
    roughness: 0.35,
    metalness: 0.15,
  });
  const darkTrimMat = new THREE.MeshStandardMaterial({
    color: 0x172554,
    roughness: 0.48,
    metalness: 0.18,
  });
  const fabricHighlightMat = new THREE.MeshStandardMaterial({
    color: 0x60a5fa,
    roughness: 0.58,
    metalness: 0.08,
  });

  // Legs (pivoted at hip y = 0.72)
  const makeLeg = (xOffset: number) => {
    const legGroup = new THREE.Group();
    legGroup.position.set(xOffset, 0.72, 0);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.3, 6, 12), leatherMat);
    thigh.position.y = -0.24;
    thigh.castShadow = true;
    legGroup.add(thigh);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 0.34), leatherMat);
    boot.position.set(0, -0.58, -0.05);
    boot.castShadow = true;
    legGroup.add(boot);

    const toeCap = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.105, 0.08), darkTrimMat);
    toeCap.position.set(0, -0.59, -0.215);
    toeCap.castShadow = true;
    legGroup.add(toeCap);

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.128, 0.128, 0.07, 12), brassMat);
    cuff.position.y = -0.46;
    legGroup.add(cuff);
    return legGroup;
  };

  const leftLeg = makeLeg(-0.16);
  const rightLeg = makeLeg(0.16);
  bodyPivot.add(leftLeg, rightLeg);

  // Torso (starts at y = 0.72)
  const torso = new THREE.Group();
  torso.position.set(0, 0.72, 0);
  bodyPivot.add(torso);

  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.275, 0.22, 0.62, 14), tunicMat);
  chest.position.y = 0.31;
  chest.castShadow = true;
  torso.add(chest);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.055, 8, 18), cloakMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.6;
  torso.add(collar);

  const chestCompass = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), visorMat);
  chestCompass.position.set(0, 0.42, -0.25);
  torso.add(chestCompass);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.238, 0.238, 0.1, 14), leatherMat);
  belt.position.y = 0.08;
  torso.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.1, 0.06), brassMat);
  buckle.position.set(0, 0.08, -0.23);
  torso.add(buckle);

  // Tailored diagonal utility strap, stitched chest panel and field-kit pouch.
  const shoulderStrap = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.62, 0.045), leatherMat);
  shoulderStrap.position.set(-0.105, 0.34, -0.235);
  shoulderStrap.rotation.z = -0.32;
  shoulderStrap.rotation.y = -0.08;
  shoulderStrap.castShadow = true;
  torso.add(shoulderStrap);

  const strapStud = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), brassMat);
  strapStud.position.set(-0.16, 0.48, -0.268);
  torso.add(strapStud);

  const chestPanel = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.2, 0.035), fabricHighlightMat);
  chestPanel.position.set(0.13, 0.3, -0.245);
  chestPanel.rotation.z = -0.08;
  torso.add(chestPanel);

  const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.19, 0.12), leatherMat);
  pouch.position.set(0.29, 0.04, -0.08);
  pouch.rotation.y = -0.22;
  pouch.castShadow = true;
  torso.add(pouch);

  const pouchFlap = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.065, 0.13), brassMat);
  pouchFlap.position.set(0.29, 0.125, -0.09);
  pouchFlap.rotation.y = -0.22;
  torso.add(pouchFlap);

  // Glider backpack with twin wing-fins
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 0.18), leatherMat);
  pack.position.set(0, 0.36, 0.24);
  pack.castShadow = true;
  torso.add(pack);

  const finGeo = new THREE.BoxGeometry(0.06, 0.34, 0.14);
  const leftFin = new THREE.Mesh(finGeo, brassMat);
  leftFin.position.set(-0.2, 0.44, 0.28);
  leftFin.rotation.z = 0.25;
  const rightFin = new THREE.Mesh(finGeo, brassMat);
  rightFin.position.set(0.2, 0.44, 0.28);
  rightFin.rotation.z = -0.25;
  torso.add(leftFin, rightFin);

  const packCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), visorMat);
  packCore.position.set(0, 0.38, 0.35);
  torso.add(packCore);

  // Deployable Sky Glider Wings (tucked neatly on pack, unfurl when gliding)
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0.14);
  wingShape.lineTo(1.22, 0.28);
  wingShape.lineTo(1.02, -0.26);
  wingShape.lineTo(0.18, -0.18);
  wingShape.closePath();
  const wingGeo = new THREE.ShapeGeometry(wingShape);
  const wingMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.55,
    metalness: 0.08,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
  });
  const leftWing = new THREE.Mesh(wingGeo, wingMat);
  leftWing.position.set(-0.18, 0.44, 0.29);
  leftWing.scale.set(-0.08, 0.25, 1);
  leftWing.rotation.set(0.25, 0.3, 0.35);
  const rightWing = new THREE.Mesh(wingGeo, wingMat);
  rightWing.position.set(0.18, 0.44, 0.29);
  rightWing.scale.set(0.08, 0.25, 1);
  rightWing.rotation.set(0.25, -0.3, -0.35);
  torso.add(leftWing, rightWing);

  // Flowing cape (positioned cleanly behind backpack so it never clips)
  const capeGeo = new THREE.PlaneGeometry(0.5, 0.76, 3, 5);
  capeGeo.translate(0, -0.38, 0);
  const cape = new THREE.Mesh(capeGeo, cloakMat);
  cape.position.set(0, 0.56, 0.34);
  cape.rotation.x = 0.22;
  cape.castShadow = true;
  torso.add(cape);

  // Shoulder pauldrons with brass trim
  const pauldronGeo = new THREE.SphereGeometry(0.15, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.6);
  const leftPauldron = new THREE.Mesh(pauldronGeo, brassMat);
  leftPauldron.position.set(-0.31, 0.56, 0);
  const rightPauldron = new THREE.Mesh(pauldronGeo, brassMat);
  rightPauldron.position.set(0.31, 0.56, 0);
  torso.add(leftPauldron, rightPauldron);

  // Arms
  const makeArm = (xOffset: number) => {
    const arm = new THREE.Group();
    arm.position.set(xOffset, 0.54, 0);
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.32, 5, 10), tunicMat);
    sleeve.position.y = -0.22;
    sleeve.castShadow = true;
    arm.add(sleeve);

    const gauntlet = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.075, 0.17, 10), brassMat);
    gauntlet.position.y = -0.44;
    arm.add(gauntlet);

    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.092, 10, 8), darkTrimMat);
    glove.position.y = -0.55;
    glove.scale.set(0.9, 0.78, 0.9);
    arm.add(glove);
    return arm;
  };
  const leftArm = makeArm(-0.33);
  const rightArm = makeArm(0.33);
  torso.add(leftArm, rightArm);

  // A readable, low-poly explorer blade is always visible in the hero's right hand.
  // The blade palette is switched by the engine when the player equips a weapon.
  const weapon = new THREE.Group();
  weapon.position.set(0, -0.56, -0.015);
  weapon.rotation.z = -0.08;
  rightArm.add(weapon);
  const weaponGripMat = new THREE.MeshStandardMaterial({
    color: 0x713f12, roughness: 0.78, metalness: 0.08,
  });
  const weaponGuardMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24, roughness: 0.3, metalness: 0.82,
  });
  const weaponBladeMat = new THREE.MeshPhysicalMaterial({
    color: 0x93c5fd, emissive: 0x1d4ed8, emissiveIntensity: 0.16,
    roughness: 0.22, metalness: 0.72, clearcoat: 0.85,
  });
  const weaponGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.28, 8), weaponGripMat);
  weaponGrip.position.y = -0.12;
  weapon.add(weaponGrip);
  const weaponPommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), weaponGuardMat);
  weaponPommel.position.y = 0.035;
  weapon.add(weaponPommel);
  const weaponGuard = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.075, 0.11), weaponGuardMat);
  weaponGuard.position.y = -0.29;
  weaponGuard.rotation.z = -0.12;
  weapon.add(weaponGuard);
  const weaponBlade = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.86, 0.065), weaponBladeMat);
  weaponBlade.position.y = -0.76;
  weaponBlade.castShadow = true;
  weapon.add(weaponBlade);
  const bladeTip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 4), weaponBladeMat);
  bladeTip.position.y = -1.29;
  bladeTip.rotation.y = Math.PI * 0.25;
  weapon.add(bladeTip);
  const weaponGlow = new THREE.Mesh(
    new THREE.BoxGeometry(0.035, 0.72, 0.075),
    new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.32 }),
  );
  weaponGlow.position.set(0, -0.76, -0.045);
  weapon.add(weaponGlow);

  // Head + Explorer Hood
  const head = new THREE.Group();
  head.position.set(0, 0.66, 0);
  torso.add(head);

  const headSphere = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 14), skinMat);
  headSphere.position.y = 0.18;
  headSphere.castShadow = true;
  head.add(headSphere);

  const hood = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.68),
    cloakMat,
  );
  hood.position.set(0, 0.2, 0.02);
  hood.rotation.x = 0.22;
  hood.castShadow = true;
  head.add(hood);

  // Explorer goggles: twin luminous lenses, metal rims and a compact bridge.
  const goggleFrameMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.3,
    metalness: 0.78,
  });
  const lensMat = new THREE.MeshPhysicalMaterial({
    color: 0x7dd3fc,
    emissive: 0x0369a1,
    emissiveIntensity: 0.24,
    roughness: 0.16,
    metalness: 0.22,
    clearcoat: 0.9,
  });
  for (const side of [-1, 1]) {
    const lens = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), lensMat);
    lens.position.set(side * 0.071, 0.2, -0.205);
    lens.scale.set(1, 0.82, 0.34);
    head.add(lens);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.057, 0.012, 8, 18), goggleFrameMat);
    rim.position.set(side * 0.071, 0.2, -0.214);
    head.add(rim);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.018, 0.025), darkTrimMat);
    brow.position.set(side * 0.071, 0.27, -0.19);
    brow.rotation.z = side * -0.08;
    head.add(brow);
  }
  const goggleBridge = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.025, 0.025), goggleFrameMat);
  goggleBridge.position.set(0, 0.2, -0.214);
  head.add(goggleBridge);

  const hoodPin = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), brassMat);
  hoodPin.position.set(0, 0.365, -0.12);
  head.add(hoodPin);

  // Soft contact shadow disc
  const contactShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.72, 24),
    new THREE.MeshBasicMaterial({
      map: textures.contactShadowMap,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    }),
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.02;
  root.add(contactShadow);

  return {
    root,
    bodyPivot,
    torso,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    cape,
    leftWing,
    rightWing,
    contactShadow,
    weapon,
    weaponBlade,
    weaponGlow,
  };
}

export function buildIslandGroup(
  island: IslandDef,
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean,
  graphicsQuality: GraphicsQuality,
): THREE.Group {
  const group = new THREE.Group();

  const themePalette: Record<
    IslandDef['theme'],
    {
      topColor: number;
      rockColor: number;
      foliageColor: number;
      accentColor: number;
      lanternColor: number;
      surface: 'grass' | 'sand' | 'snow' | 'basalt';
    }
  > = {
    meadow: {
      topColor: 0x6cb854,
      rockColor: 0x6f7b8b,
      foliageColor: 0x3b9644,
      accentColor: 0xfde047,
      lanternColor: 0x38bdf8,
      surface: 'grass',
    },
    crags: {
      topColor: 0x569658,
      rockColor: 0x5f6b7d,
      foliageColor: 0x226844,
      accentColor: 0x34d399,
      lanternColor: 0x34d399,
      surface: 'grass',
    },
    blossom: {
      topColor: 0x73bf6b,
      rockColor: 0x7a707c,
      foliageColor: 0xf472b6,
      accentColor: 0xfda4af,
      lanternColor: 0xfb7185,
      surface: 'grass',
    },
    azure: {
      topColor: 0x45a38d,
      rockColor: 0x526483,
      foliageColor: 0x25928e,
      accentColor: 0x38bdf8,
      lanternColor: 0x60a5fa,
      surface: 'grass',
    },
    desert: {
      topColor: 0xe6be72,
      rockColor: 0xb97848,
      foliageColor: 0x4d9e3d,
      accentColor: 0xf59e0b,
      lanternColor: 0xfbbf24,
      surface: 'sand',
    },
    frost: {
      topColor: 0xeef6ff,
      rockColor: 0x4f7ba8,
      foliageColor: 0x7ad7eb,
      accentColor: 0x38bdf8,
      lanternColor: 0x22d3ee,
      surface: 'snow',
    },
    obsidian: {
      topColor: 0x3b3f4f,
      rockColor: 0x262133,
      foliageColor: 0xff5a1f,
      accentColor: 0xff6b2c,
      lanternColor: 0xf43f5e,
      surface: 'basalt',
    },
    tempest: {
      topColor: 0x4a756f,
      rockColor: 0x434d62,
      foliageColor: 0x29595c,
      accentColor: 0xfacc15,
      lanternColor: 0xfacc15,
      surface: 'grass',
    },
    starfall: {
      topColor: 0x586ea6,
      rockColor: 0x3d466e,
      foliageColor: 0x8b5cf6,
      accentColor: 0xa78bfa,
      lanternColor: 0x818cf8,
      surface: 'grass',
    },
    sanctum: {
      topColor: 0x7cc49b,
      rockColor: 0x8e9bae,
      foliageColor: 0x4ea87a,
      accentColor: 0xfde68a,
      lanternColor: 0xa78bfa,
      surface: 'grass',
    },
    ancient_jungle: {
      topColor: 0x315f35,
      rockColor: 0x394b3b,
      foliageColor: 0x0f8b50,
      accentColor: 0x6ee7a0,
      lanternColor: 0xfbbf24,
      surface: 'grass',
    },
  };
  const pal = themePalette[island.theme];

  // Top walkable biome plateau
  const topCapHeight = 1.1;
  const terrainSegments = graphicsQuality === 'high' && !isSoftwareGl ? 64 : 44;
  const topGeo = createIslandTerrainGeometry(island, terrainSegments, graphicsQuality === 'high' && !isSoftwareGl ? 52 : 34);
  const useBasaltTex = pal.surface === 'basalt';
  const useGrassTex = pal.surface === 'grass';
  const useSandTex = pal.surface === 'sand';
  const useSnowTex = pal.surface === 'snow';
  const isSanctum = island.theme === 'sanctum';

  const topMap = isSanctum
    ? textures.marbleMap
    : useGrassTex
      ? textures.grassMap
      : useSandTex
        ? textures.sandMap
        : useSnowTex
          ? textures.snowMap
          : textures.stoneMap;
  const topBump = isSanctum
    ? textures.marbleBump
    : useBasaltTex
      ? textures.stoneBump
      : useSandTex
        ? textures.sandBump
        : useSnowTex
          ? textures.snowBump
          : textures.grassBump;

  const topMat = new THREE.MeshPhysicalMaterial({
    color: isSanctum ? 0xf8fafc : useSandTex || useSnowTex ? 0xffffff : pal.topColor,
    map: topMap,
    bumpMap: topBump,
    bumpScale: useSnowTex ? 0.1 : useSandTex ? 0.16 : isSanctum ? 0.06 : 0.14,
    roughnessMap: useGrassTex ? textures.grassRough : useBasaltTex ? textures.stoneRough : null,
    roughness: isSanctum ? 0.38 : useSnowTex ? 0.68 : useSandTex ? 0.9 : 0.84,
    metalness: isSanctum ? 0.14 : useBasaltTex ? 0.14 : 0.03,
    clearcoat: isSanctum ? 0.32 : useSnowTex ? 0.18 : 0.08,
    clearcoatRoughness: isSanctum ? 0.34 : 0.72,
  });
  const topMesh = new THREE.Mesh(topGeo, topMat);
  topMesh.position.set(island.x, island.yTop, island.z);
  topMesh.receiveShadow = !isSoftwareGl;
  topMesh.castShadow = !isSoftwareGl;
  topMesh.userData.camCollider = true;
  group.add(topMesh);

  // Biome overhanging collar seated cleanly below top surface (zero z-fighting)
  const overhangMat = new THREE.MeshStandardMaterial({
    color: useSnowTex ? 0xdbeafe : isSanctum ? 0xe2e8f0 : pal.topColor,
    map: topMap,
    bumpMap: topBump,
    bumpScale: 0.1,
    roughness: isSanctum ? 0.45 : 0.88,
    metalness: isSanctum ? 0.12 : 0.02,
  });
  const overhangRing = new THREE.Mesh(
    new THREE.TorusGeometry(island.radius * 0.985, 0.28, 10, 44),
    overhangMat,
  );
  overhangRing.rotation.x = Math.PI / 2;
  overhangRing.position.set(island.x, island.yTop - 0.42, island.z);
  overhangRing.receiveShadow = !isSoftwareGl;
  group.add(overhangRing);

  // Stone cliff collar just under rim
  const rimGeo = createIslandUndersideGeometry(island, graphicsQuality === 'high' && !isSoftwareGl ? 64 : 40, graphicsQuality === 'high' && !isSoftwareGl ? 12 : 8);
  const rockMat = new THREE.MeshStandardMaterial({
    color: pal.rockColor,
    map: textures.stoneMap,
    bumpMap: textures.stoneBump,
    bumpScale: 0.18,
    roughnessMap: textures.stoneRough,
    roughness: island.theme === 'frost' ? 0.45 : 0.86,
    metalness: island.theme === 'obsidian' ? 0.18 : 0.08,
    flatShading: true,
  });
  const rimMesh = new THREE.Mesh(rimGeo, rockMat);
  rimMesh.position.set(island.x, island.yTop, island.z);
  rimMesh.receiveShadow = !isSoftwareGl;
  rimMesh.userData.camCollider = true;
  group.add(rimMesh);

  // Tapered underside rock spire with rich crag displacement
  const spireHeight = island.depth - 2.8;
  const spireGeo = new THREE.ConeGeometry(island.radius * 0.86, spireHeight, graphicsQuality === 'high' && !isSoftwareGl ? 20 : 16, 5);
  spireGeo.rotateX(Math.PI);
  const posAttr = spireGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vy = posAttr.getY(i);
    const vz = posAttr.getZ(i);
    const noise =
      Math.sin(vx * 0.65 + island.id) * Math.cos(vz * 0.65 - island.id) * 1.15 +
      Math.sin(vy * 0.9 + vx * 0.4) * 0.45;
    posAttr.setXYZ(i, vx + noise * 0.52, vy, vz + noise * 0.52);
  }
  spireGeo.computeVertexNormals();
  const spireMesh = new THREE.Mesh(spireGeo, rockMat);
  spireMesh.position.set(island.x, island.yTop - topCapHeight - 2.1 - spireHeight * 0.5, island.z);
  spireMesh.userData.camCollider = true;
  group.add(spireMesh);

  // Secondary hanging rock spurs around island perimeter
  const spurCount = 7;
  for (let i = 0; i < spurCount; i++) {
    const ang = (i / spurCount) * Math.PI * 2 + island.id * 0.7;
    const dist = island.radius * (0.55 + (i % 2) * 0.15);
    const spurH = 4.8 + (i % 3) * 2.5;
    const spur = new THREE.Mesh(new THREE.ConeGeometry(1.6 + (i % 2) * 0.65, spurH, 7), rockMat);
    spur.rotation.x = Math.PI;
    spur.position.set(
      island.x + Math.cos(ang) * dist,
      island.yTop - 3.3 - spurH * 0.5,
      island.z + Math.sin(ang) * dist,
    );
    group.add(spur);
  }

  // Orbiting floating satellite rocks around island underside for dramatic depth
  for (let i = 0; i < 4; i++) {
    const fAng = (i / 4) * Math.PI * 2 + island.id * 1.1;
    const fDist = island.radius + 1.8 + (i % 2) * 1.4;
    const fRock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.55 + (i % 3) * 0.25, 0),
      rockMat,
    );
    fRock.position.set(
      island.x + Math.cos(fAng) * fDist,
      island.yTop - 2.6 - (i % 3) * 1.6,
      island.z + Math.sin(fAng) * fDist,
    );
    fRock.rotation.set(i * 0.7, fAng, i * 0.4);
    group.add(fRock);
  }

  // Cascading sky-waterfalls on lush/celestial islands (positioned away from bridges)
  if (
    island.theme === 'meadow' ||
    island.theme === 'blossom' ||
    island.theme === 'azure' ||
    island.theme === 'sanctum' ||
    island.theme === 'ancient_jungle'
  ) {
    const wfAngle = island.id === 1 ? 2.45 : island.id === 3 ? 0.65 : island.id === 4 ? 0.55 : 2.35;
    const wfX = island.x + Math.cos(wfAngle) * (island.radius + 0.15);
    const wfZ = island.z + Math.sin(wfAngle) * (island.radius + 0.15);
    const wfMat = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      roughness: 0.5,
      metalness: 0.02,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const fallStream = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.15, 13.5, 10, 1, true), wfMat);
    fallStream.position.set(wfX, island.yTop - 6.9, wfZ);
    group.add(fallStream);

    const mistRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.05, 0.28, 6, 16),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.42, depthWrite: false }),
    );
    mistRing.rotation.x = Math.PI / 2;
    mistRing.position.set(wfX, island.yTop - 13.2, wfZ);
    group.add(mistRing);
  }

  // Biome-adaptive surface scatter: grass tufts / sakura petals / frost shards / desert scrub / ember shards
  const scatterGeo =
    island.theme === 'blossom'
      ? new THREE.CircleGeometry(0.16, 5)
      : island.theme === 'frost' || island.theme === 'obsidian'
        ? new THREE.OctahedronGeometry(0.09, 0)
        : new THREE.ConeGeometry(0.055, 0.36, 3);
  if (island.theme === 'blossom') {
    scatterGeo.rotateX(-Math.PI / 2);
  } else {
    scatterGeo.translate(0, 0.18, 0);
  }

  const scatterMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: island.theme === 'obsidian' ? 0x7c2d12 : 0x000000,
    emissiveIntensity: island.theme === 'obsidian' ? 0.25 : 0,
    roughness: 0.9,
    metalness: 0.02,
  });

  const clusterCount = isSoftwareGl || graphicsQuality === 'low'
    ? 28
    : graphicsQuality === 'high'
      ? 64
      : 44;
  const bladesPerCluster = graphicsQuality === 'high' && !isSoftwareGl ? 4 : 3;
  const tuftCount = clusterCount * bladesPerCluster;
  const tuftInst = new THREE.InstancedMesh(scatterGeo, scatterMat, tuftCount);
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  for (let c = 0; c < clusterCount; c++) {
    const a = (c * 2.39996 + island.id) % (Math.PI * 2);
    const r = (0.28 + 0.64 * Math.sqrt((c + 1) / clusterCount)) * island.radius;
    const cx = island.x + Math.cos(a) * r;
    const cz = island.z + Math.sin(a) * r;
    for (let b = 0; b < bladesPerCluster; b++) {
      const idx = c * bladesPerCluster + b;
      const ba = a + (b / bladesPerCluster) * Math.PI * 2;
      const ox = Math.cos(ba) * 0.16;
      const oz = Math.sin(ba) * 0.16;
      if (island.theme === 'blossom') {
        dummy.position.set(cx + ox * 1.8, island.yTop + 0.025, cz + oz * 1.8);
        dummy.rotation.set(0, ba, 0);
      } else {
        dummy.position.set(cx + ox, island.yTop - 0.02, cz + oz);
        dummy.rotation.set(Math.sin(ba) * 0.24, ba, -Math.cos(ba) * 0.24);
      }
      const s = 0.78 + ((c + b) % 4) * 0.14;
      dummy.scale.set(s, s * (0.85 + (b % 2) * 0.24), s);
      dummy.updateMatrix();
      tuftInst.setMatrixAt(idx, dummy.matrix);

      if (island.theme === 'blossom') {
        tint.setHex(b % 2 === 0 ? 0xf9a8d4 : 0xfda4af);
      } else if (island.theme === 'desert') {
        tint.setHex(b % 2 === 0 ? 0xc2934b : 0x7a9942);
      } else if (island.theme === 'frost') {
        tint.setHex(b % 2 === 0 ? 0xbae6fd : 0x67e8f9);
      } else if (island.theme === 'obsidian') {
        tint.setHex(b % 2 === 0 ? 0xf97316 : 0xf43f5e);
      } else {
        tint
          .setHex(pal.topColor)
          .multiplyScalar(0.62)
          .offsetHSL(((c + b) % 5 - 2) * 0.015, 0.04, ((b % 3) - 1) * 0.03);
      }
      tuftInst.setColorAt(idx, tint);
    }
  }
  tuftInst.instanceMatrix.needsUpdate = true;
  if (tuftInst.instanceColor) tuftInst.instanceColor.needsUpdate = true;
  tuftInst.computeBoundingSphere();
  group.add(tuftInst);

  // Shared biome materials for flora & perimeter structures
  const trunkMat = new THREE.MeshStandardMaterial({
    color: island.theme === 'blossom' ? 0x4b3339 : island.theme === 'desert' ? 0x8a5b35 : 0x734b2e,
    map: textures.barkMap,
    bumpMap: textures.barkBump,
    bumpScale: 0.14,
    roughness: 0.9,
    metalness: 0.02,
  });

  const pillarMat = new THREE.MeshStandardMaterial({
    color: island.theme === 'sanctum' ? 0xf8fafc : island.theme === 'desert' ? 0xd4a36a : 0x475569,
    map: island.theme === 'sanctum' ? textures.marbleMap : textures.stoneMap,
    bumpMap: island.theme === 'sanctum' ? textures.marbleBump : textures.stoneBump,
    bumpScale: 0.1,
    roughness: island.theme === 'sanctum' ? 0.3 : 0.65,
    metalness: island.theme === 'sanctum' ? 0.22 : 0.2,
  });

  const lanternGlowMat = new THREE.MeshStandardMaterial({
    color: pal.lanternColor,
    emissive: pal.lanternColor,
    emissiveIntensity: 0.45,
    roughness: 0.4,
    metalness: 0.05,
  });

  const isClearOfPathAndSpawn = (px: number, pz: number, minDist = 4.2): boolean => {
    if (Math.abs(px - island.x) < 3.4 || Math.abs(pz - island.z) < 3.4) return false;
    for (const cp of CHECKPOINTS) {
      if (cp.islandId === island.id && Math.hypot(px - cp.x, pz - cp.z) < minDist) return false;
    }
    for (const cr of CRYSTALS) {
      if (cr.islandId === island.id && Math.hypot(px - cr.x, pz - cr.z) < minDist) return false;
    }
    if (island.id === 10 && Math.hypot(px - PORTAL_DEF.x, pz - PORTAL_DEF.z) < minDist + 1.2) {
      return false;
    }
    return true;
  };

  // Biome-specific Flora & Signature Rim Structures (keeping center bridge paths & checkpoints completely clear)
  const treeAngles = [0.55, 1.25, 2.25, 2.75, 3.85, 4.9, 5.65];
  treeAngles.forEach((ang, idx) => {
    const tx = island.x + Math.cos(ang) * (island.radius * 0.77);
    const tz = island.z + Math.sin(ang) * (island.radius * 0.77);
    if (!isClearOfPathAndSpawn(tx, tz, 4.4)) return;

    const feature = new THREE.Group();
    const scale = 0.88 + ((idx + island.id) % 3) * 0.16;
    feature.position.set(tx, island.yTop, tz);
    feature.scale.setScalar(scale);

    const canopyColor = new THREE.Color(pal.foliageColor).offsetHSL(
      ((idx % 3) - 1) * 0.02,
      0.04,
      ((idx % 2) - 0.5) * 0.05,
    );
    const canopyMat = new THREE.MeshStandardMaterial({
      color: canopyColor,
      roughness: 0.72,
      metalness: 0.04,
    });

    if (island.theme === 'crags' || island.theme === 'frost' || island.theme === 'tempest') {
      // Multi-tiered Alpine / Frost / Storm Pine Tree
      const pineTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.3, 2.2, 8), trunkMat);
      pineTrunk.position.y = 1.1;
      pineTrunk.castShadow = !isSoftwareGl;
      feature.add(pineTrunk);

      const tierMat =
        island.theme === 'frost'
          ? new THREE.MeshStandardMaterial({ color: idx % 2 === 0 ? 0x2c6f82 : 0x3b8ea5, roughness: 0.68 })
          : canopyMat;
      const snowCapMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.9 });

      [
        { y: 2.0, r: 1.45, h: 1.75 },
        { y: 3.1, r: 1.12, h: 1.55 },
        { y: 4.1, r: 0.78, h: 1.35 },
      ].forEach((tier) => {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(tier.r, tier.h, 8), tierMat);
        cone.position.y = tier.y;
        cone.castShadow = !isSoftwareGl;
        feature.add(cone);

        if (island.theme === 'frost') {
          const cap = new THREE.Mesh(new THREE.ConeGeometry(tier.r * 0.72, tier.h * 0.48, 8), snowCapMat);
          cap.position.y = tier.y + tier.h * 0.28;
          feature.add(cap);
        }
      });

      if (island.theme === 'tempest') {
        // Brass lightning conductor rod rising past treetop
        const rod = new THREE.Mesh(
          new THREE.CylinderGeometry(0.05, 0.08, 1.3, 6),
          new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.85, roughness: 0.25 }),
        );
        rod.position.y = 4.95;
        feature.add(rod);
        const spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), lanternGlowMat);
        spark.position.y = 5.68;
        feature.add(spark);
      }
    } else if (island.theme === 'desert') {
      // Curved Desert Oasis Palm Tree with arched, tapered olive-green fronds
      for (let seg = 0; seg < 4; seg++) {
        const trunkSeg = new THREE.Mesh(
          new THREE.CylinderGeometry(0.18 - seg * 0.025, 0.23 - seg * 0.025, 0.9, 8),
          trunkMat,
        );
        trunkSeg.position.set(seg * 0.14, 0.42 + seg * 0.82, seg * 0.06);
        trunkSeg.rotation.z = -0.14;
        trunkSeg.castShadow = !isSoftwareGl;
        feature.add(trunkSeg);
      }
      const crownX = 0.45;
      const crownY = 3.45;
      const crownZ = 0.2;
      const palmMat = new THREE.MeshStandardMaterial({
        color: 0x2f7d32,
        roughness: 0.76,
        metalness: 0.04,
      });
      const coconut = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.22, 0),
        new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.85 }),
      );
      coconut.position.set(crownX, crownY - 0.16, crownZ);
      feature.add(coconut);

      for (let f = 0; f < 6; f++) {
        const fa = (f / 6) * Math.PI * 2 + idx * 0.3;
        const frondGroup = new THREE.Group();
        frondGroup.position.set(crownX, crownY, crownZ);
        frondGroup.rotation.y = fa;

        const inner = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.95, 4), palmMat);
        inner.scale.set(1.0, 1.0, 0.25);
        inner.rotation.x = Math.PI * 0.38;
        inner.position.set(0, 0.14, 0.42);
        inner.castShadow = !isSoftwareGl;
        frondGroup.add(inner);

        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.95, 4), palmMat);
        tip.scale.set(0.95, 1.0, 0.22);
        tip.rotation.x = Math.PI * 0.64;
        tip.position.set(0, -0.02, 1.08);
        frondGroup.add(tip);

        feature.add(frondGroup);
      }
    } else if (island.theme === 'obsidian') {
      // Volcanic Basalt Spire + Molten Ember Core (no green foliage!)
      const magmaMat = new THREE.MeshStandardMaterial({
        color: 0xff6b2c,
        emissive: 0xff4500,
        emissiveIntensity: 0.65,
        roughness: 0.45,
      });
      const basePool = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 0.16, 8), magmaMat);
      basePool.position.y = 0.08;
      feature.add(basePool);

      const spike1 = new THREE.Mesh(new THREE.ConeGeometry(0.55, 3.3, 6), rockMat);
      spike1.position.set(-0.2, 1.65, 0);
      spike1.rotation.z = 0.12;
      spike1.castShadow = !isSoftwareGl;
      feature.add(spike1);

      const spike2 = new THREE.Mesh(new THREE.ConeGeometry(0.38, 2.3, 5), rockMat);
      spike2.position.set(0.42, 1.15, 0.2);
      spike2.rotation.z = -0.22;
      feature.add(spike2);

      const emberGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), magmaMat);
      emberGem.position.set(0.08, 3.55, 0.06);
      feature.add(emberGem);
    } else if (island.theme === 'azure' || island.theme === 'starfall') {
      // Towering Crystal Spire Cluster Tree
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.72, 0.7, 7), pillarMat);
      plinth.position.y = 0.35;
      feature.add(plinth);

      const crystalMat = new THREE.MeshStandardMaterial({
        color: pal.accentColor,
        emissive: pal.lanternColor,
        emissiveIntensity: 0.3,
        roughness: 0.38,
        metalness: 0.2,
      });
      const mainShard = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 0), crystalMat);
      mainShard.scale.set(0.75, 2.6, 0.75);
      mainShard.position.y = 2.0;
      mainShard.castShadow = !isSoftwareGl;
      feature.add(mainShard);

      const sideShard = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), crystalMat);
      sideShard.scale.set(0.7, 2.0, 0.7);
      sideShard.position.set(0.48, 1.35, 0.22);
      sideShard.rotation.z = -0.35;
      feature.add(sideShard);

      if (island.theme === 'starfall') {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.85, 0.06, 8, 20),
          new THREE.MeshStandardMaterial({ color: 0xfde68a, metalness: 0.85, roughness: 0.2 }),
        );
        ring.position.y = 2.2;
        ring.rotation.x = Math.PI * 0.38;
        feature.add(ring);
      }
    } else if (island.theme === 'ancient_jungle') {
      // Giant rainforest tree with buttress roots, layered canopy and hanging vines.
      const rootMat = new THREE.MeshStandardMaterial({ color: 0x5b3d26, map: textures.barkMap, roughness: 0.94 });
      const root = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.68, 1.15, 9), rootMat);
      root.position.y = 0.55;
      feature.add(root);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, 3.8, 9), trunkMat);
      trunk.position.y = 2.45;
      trunk.castShadow = !isSoftwareGl;
      feature.add(trunk);
      for (let r = 0; r < 4; r++) {
        const angle = r * Math.PI * 0.5 + idx * 0.35;
        const buttress = new THREE.Mesh(new THREE.ConeGeometry(0.34, 1.8, 5), rootMat);
        buttress.position.set(Math.cos(angle) * 0.55, 0.72, Math.sin(angle) * 0.55);
        buttress.rotation.z = -Math.cos(angle) * 0.45;
        buttress.rotation.x = Math.sin(angle) * 0.45;
        feature.add(buttress);
      }
      for (let layer = 0; layer < 3; layer++) {
        const crown = new THREE.Mesh(
          new THREE.DodecahedronGeometry(1.35 - layer * 0.18, 1),
          new THREE.MeshStandardMaterial({
            color: [0x176b3a, 0x238447, 0x39a85d][(idx + layer) % 3],
            roughness: 0.84,
          }),
        );
        crown.position.set(
          Math.sin(layer * 2.1 + idx) * 0.34,
          4.1 + layer * 0.72,
          Math.cos(layer * 1.7 + idx) * 0.28,
        );
        crown.scale.set(1.22, 0.72, 1.08);
        crown.castShadow = !isSoftwareGl;
        crown.userData.windSway = { phase: island.id * 0.6 + idx * 0.8 + layer, amplitude: 0.028, speed: 0.9 };
        feature.add(crown);
      }
      const vineMat = new THREE.MeshStandardMaterial({ color: 0x2f8b45, roughness: 0.9 });
      for (let vine = 0; vine < 3; vine++) {
        const angle = vine * Math.PI * 0.66 + idx;
        const strand = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.055, 2.1, 5), vineMat);
        strand.position.set(Math.cos(angle) * 0.92, 3.45, Math.sin(angle) * 0.92);
        strand.rotation.z = Math.cos(angle) * 0.18;
        strand.rotation.x = Math.sin(angle) * 0.18;
        feature.add(strand);
      }
      // High-detail tropical canopy: layered waxy leaves with subtle sheen and natural variation.
      const leafMat = new THREE.MeshPhysicalMaterial({
        color: 0x2d9a52,
        roughness: 0.58,
        metalness: 0.0,
        sheen: 0.32,
        sheenRoughness: 0.78,
        side: THREE.DoubleSide,
      });
      const leafGeo = new THREE.SphereGeometry(0.2, 9, 6);
      const leafCount = graphicsQuality === 'high' && !isSoftwareGl ? 24 : 12;
      const leafInstances = new THREE.InstancedMesh(leafGeo, leafMat, leafCount);
      const leafDummy = new THREE.Object3D();
      const leafTint = new THREE.Color();
      for (let leaf = 0; leaf < leafCount; leaf++) {
        const angle = leaf * 2.39996 + idx * 0.71;
        const layer = leaf % 3;
        const radius = 0.65 + (leaf % 4) * 0.19;
        leafDummy.position.set(
          Math.cos(angle) * radius,
          3.85 + layer * 0.68 + Math.sin(leaf * 1.7) * 0.18,
          Math.sin(angle) * radius,
        );
        leafDummy.rotation.set(
          0.35 + Math.sin(angle) * 0.42,
          -angle,
          Math.cos(angle) * 0.28,
        );
        leafDummy.scale.set(0.72 + (leaf % 3) * 0.16, 0.12, 1.55 + (leaf % 4) * 0.12);
        leafDummy.updateMatrix();
        leafInstances.setMatrixAt(leaf, leafDummy.matrix);
        leafTint.setHex([0x1d7540, 0x2d9951, 0x55b96a, 0x17633a][leaf % 4]);
        leafInstances.setColorAt(leaf, leafTint);
      }
      leafInstances.instanceMatrix.needsUpdate = true;
      if (leafInstances.instanceColor) leafInstances.instanceColor.needsUpdate = true;
      leafInstances.computeBoundingSphere();
      leafInstances.userData.windSway = { phase: island.id * 0.7 + idx, amplitude: 0.035, speed: 1.25 };
      leafInstances.castShadow = !isSoftwareGl;
      feature.add(leafInstances);

      // Fern undergrowth around the trunk; instancing keeps the added detail inexpensive.
      const fernGeo = new THREE.ConeGeometry(0.105, 0.78, 5);
      const fernMat = new THREE.MeshStandardMaterial({
        color: 0x247c43,
        roughness: 0.86,
        side: THREE.DoubleSide,
      });
      const fernCount = graphicsQuality === 'high' && !isSoftwareGl ? 16 : 8;
      const ferns = new THREE.InstancedMesh(fernGeo, fernMat, fernCount);
      const fernDummy = new THREE.Object3D();
      for (let fern = 0; fern < fernCount; fern++) {
        const angle = fern * 2.39996 + idx;
        const radius = 0.72 + (fern % 4) * 0.2;
        fernDummy.position.set(Math.cos(angle) * radius, 0.34, Math.sin(angle) * radius);
        fernDummy.rotation.set(Math.sin(angle) * 0.24, angle, Math.cos(angle) * 0.24);
        fernDummy.scale.set(0.72, 0.8 + (fern % 3) * 0.16, 0.72);
        fernDummy.updateMatrix();
        ferns.setMatrixAt(fern, fernDummy.matrix);
      }
      ferns.instanceMatrix.needsUpdate = true;
      ferns.computeBoundingSphere();
      ferns.userData.windSway = { phase: island.id * 0.9 + idx * 0.4, amplitude: 0.045, speed: 1.55 };
      ferns.castShadow = !isSoftwareGl;
      feature.add(ferns);

      // Damp moss cushions and weathered stones at the roots add grounded surface detail.
      const mossMat = new THREE.MeshStandardMaterial({ color: 0x397b42, roughness: 1.0 });
      for (let patch = 0; patch < 4; patch++) {
        const angle = patch * Math.PI * 0.5 + idx * 0.4;
        const moss = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 6), mossMat);
        moss.position.set(Math.cos(angle) * 0.78, 0.12, Math.sin(angle) * 0.78);
        moss.scale.set(1.35, 0.22, 0.9);
        feature.add(moss);
      }
      const lianaCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.55, 5.0, 0.15),
        new THREE.Vector3(-0.78, 4.2, 0.3),
        new THREE.Vector3(-0.62, 3.25, 0.55),
        new THREE.Vector3(-0.82, 2.35, 0.48),
      ]);
      const liana = new THREE.Mesh(
        new THREE.TubeGeometry(lianaCurve, 14, 0.035, 5, false),
        new THREE.MeshStandardMaterial({ color: 0x286c3b, roughness: 0.92 }),
      );
      feature.add(liana);

      const ruinStone = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.9, 0.62), pillarMat);
      ruinStone.position.set(1.15, 0.95, -0.45);
      ruinStone.rotation.y = 0.22;
      feature.add(ruinStone);
      const rune = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), lanternGlowMat);
      rune.position.set(1.15, 2.05, -0.45);
      feature.add(rune);
    } else if (island.theme === 'sanctum') {
      // Gilded White-Marble Temple Colonnade + Laurel Crown
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.88, roughness: 0.22 });
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.45, 1.1), pillarMat);
      plinth.position.y = 0.22;
      feature.add(plinth);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 3.2, 12), pillarMat);
      col.position.y = 1.95;
      col.castShadow = !isSoftwareGl;
      feature.add(col);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.28, 0.95), goldMat);
      cap.position.y = 3.65;
      feature.add(cap);
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), lanternGlowMat);
      orb.position.y = 4.25;
      feature.add(orb);
    } else {
      // Meadow Oak & Sakura Blossom Tree
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.35, 2.5, 9), trunkMat);
      trunk.position.y = 1.25;
      trunk.castShadow = !isSoftwareGl;
      feature.add(trunk);

      const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 1.1, 6), trunkMat);
      branch.position.set(0.34, 2.05, 0.1);
      branch.rotation.z = -0.65;
      feature.add(branch);

      const rootCollar = new THREE.Mesh(new THREE.ConeGeometry(0.58, 0.6, 7), trunkMat);
      rootCollar.position.y = 0.25;
      feature.add(rootCollar);

      const crown1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.3, 1), canopyMat);
      crown1.position.set(0, 2.85, 0);
      crown1.castShadow = !isSoftwareGl;
      crown1.userData.windSway = { phase: island.id * 0.7 + idx, amplitude: 0.018, speed: 0.85 };
      feature.add(crown1);

      const crown2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.94, 1), canopyMat);
      crown2.position.set(0.52, 3.45, -0.25);
      crown2.castShadow = !isSoftwareGl;
      crown2.userData.windSway = { phase: island.id * 0.8 + idx * 0.5, amplitude: 0.024, speed: 1.0 };
      feature.add(crown2);

      const crown3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.8, 1), canopyMat);
      crown3.position.set(-0.44, 3.35, 0.35);
      crown3.userData.windSway = { phase: island.id * 0.9 + idx * 0.35, amplitude: 0.022, speed: 0.95 };
      feature.add(crown3);

      const crown4 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.62, 0), canopyMat);
      crown4.position.set(0.05, 3.95, 0.12);
      crown4.userData.windSway = { phase: island.id + idx * 0.6, amplitude: 0.026, speed: 1.1 };
      feature.add(crown4);

      if (island.theme === 'meadow' || island.theme === 'blossom') {
        const leafColor = island.theme === 'blossom' ? 0xf5a6cf : 0x3f9149;
        const leafMat = new THREE.MeshPhysicalMaterial({
          color: leafColor,
          roughness: 0.68,
          sheen: 0.28,
          sheenRoughness: 0.82,
          side: THREE.DoubleSide,
        });
        const leafGeo = new THREE.SphereGeometry(0.17, 8, 6);
        const leafCount = graphicsQuality === 'high' && !isSoftwareGl ? 18 : 9;
        const leaves = new THREE.InstancedMesh(leafGeo, leafMat, leafCount);
        const leafDummy = new THREE.Object3D();
        const leafTint = new THREE.Color();
        for (let leaf = 0; leaf < leafCount; leaf++) {
          const angle = leaf * 2.39996 + idx * 0.6;
          const height = 2.8 + (leaf % 4) * 0.36;
          leafDummy.position.set(
            Math.cos(angle) * (0.72 + (leaf % 3) * 0.2),
            height,
            Math.sin(angle) * (0.72 + (leaf % 3) * 0.2),
          );
          leafDummy.rotation.set(0.35, -angle, Math.cos(angle) * 0.32);
          leafDummy.scale.set(0.72, 0.12, 1.35);
          leafDummy.updateMatrix();
          leaves.setMatrixAt(leaf, leafDummy.matrix);
          leafTint.setHex(island.theme === 'blossom'
            ? [0xf9a8d4, 0xfbcfe8, 0xec7db4][leaf % 3]
            : [0x287a3a, 0x459d4d, 0x66ad55][leaf % 3]);
          leaves.setColorAt(leaf, leafTint);
        }
        leaves.instanceMatrix.needsUpdate = true;
        if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true;
        leaves.computeBoundingSphere();
        leaves.userData.windSway = { phase: island.id * 0.75 + idx, amplitude: 0.022, speed: 1.15 };
        leaves.castShadow = !isSoftwareGl;
        feature.add(leaves);
      }
    }

    group.add(feature);
  });

  // Glowing biome rune lantern pillars / desert obelisks / ice shards flanking each island
  const lanternAngles = [0.75, 2.45, 4.15];
  lanternAngles.forEach((ang) => {
    const lx = island.x + Math.cos(ang) * (island.radius * 0.86);
    const lz = island.z + Math.sin(ang) * (island.radius * 0.86);
    if (Math.abs(lx - island.x) < 3.0 || Math.abs(lz - island.z) < 3.0) return;

    const post = new THREE.Group();
    post.position.set(lx, island.yTop, lz);

    if (island.theme === 'desert') {
      // Sandstone Obelisk
      const ob = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.36, 2.2, 4), pillarMat);
      ob.position.y = 1.1;
      ob.rotation.y = Math.PI * 0.25;
      ob.castShadow = !isSoftwareGl;
      post.add(ob);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.45, 4), lanternGlowMat);
      tip.position.y = 2.4;
      tip.rotation.y = Math.PI * 0.25;
      post.add(tip);
    } else if (island.theme === 'frost') {
      // Jagged Glacial Ice Pillar
      const shard = new THREE.Mesh(
        new THREE.ConeGeometry(0.36, 2.2, 5),
        new THREE.MeshStandardMaterial({
          color: 0xbae6fd,
          roughness: 0.42,
          metalness: 0.08,
          transparent: true,
          opacity: 0.9,
        }),
      );
      shard.position.y = 1.1;
      post.add(shard);
    } else {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 1.5, 6), pillarMat);
      col.position.y = 0.75;
      col.castShadow = !isSoftwareGl;
      post.add(col);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.42), pillarMat);
      cap.position.y = 1.55;
      post.add(cap);
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), lanternGlowMat);
      orb.position.y = 1.82;
      post.add(orb);
    }

    group.add(post);
  });

  // Perimeter boulders / crystal rocks
  const boulderAngles = [0.95, 2.05, 3.4, 4.4, 5.25];
  boulderAngles.forEach((ang, idx) => {
    const bx = island.x + Math.cos(ang) * (island.radius * 0.83);
    const bz = island.z + Math.sin(ang) * (island.radius * 0.83);
    if (Math.abs(bx - island.x) < 3.0 || Math.abs(bz - island.z) < 3.0) return;

    const boulderMat =
      island.theme === 'frost'
        ? new THREE.MeshStandardMaterial({
            color: 0xa5f3fc,
            roughness: 0.48,
            metalness: 0.06,
          })
        : rockMat;
    const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68 + (idx % 2) * 0.32, 0), boulderMat);
    boulder.position.set(bx, island.yTop + 0.25, bz);
    boulder.rotation.set(idx * 0.4, ang, idx * 0.2);
    boulder.castShadow = !isSoftwareGl;
    boulder.receiveShadow = !isSoftwareGl;
    group.add(boulder);
  });

  return group;
}

export function createBoxPlatformMesh(
  box: BoxPlatformDef,
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(box.x, box.yTop - box.height * 0.5, box.z);

  const isWood = box.kind === 'wood';
  const isAltar = box.kind === 'altar';

  const mat = new THREE.MeshStandardMaterial({
    color: isWood ? 0xa3734a : isAltar ? 0xf1f5f9 : 0x828ea0,
    map: isWood ? textures.woodMap : isAltar ? textures.marbleMap : textures.stoneMap,
    bumpMap: isWood ? textures.woodBump : isAltar ? textures.marbleBump : textures.stoneBump,
    bumpScale: isWood ? 0.12 : isAltar ? 0.08 : 0.15,
    ...(isWood || isAltar ? {} : { roughnessMap: textures.stoneRough }),
    roughness: isWood ? 0.74 : isAltar ? 0.38 : 0.68,
    metalness: isAltar ? 0.18 : 0.08,
  });

  const slab = new THREE.Mesh(new THREE.BoxGeometry(box.width, box.height, box.depth), mat);
  slab.receiveShadow = !isSoftwareGl;
  slab.castShadow = !isSoftwareGl;
  slab.userData.camCollider = true;
  g.add(slab);

  const trimMat = isAltar
    ? new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        roughness: 0.42,
        metalness: 0.65,
      })
    : new THREE.MeshStandardMaterial({
        color: isWood ? 0x5c3a21 : 0x475569,
        roughness: 0.78,
        metalness: 0.1,
      });
  // Seated 0.03m below slab top face so coplanar faces never z-fight
  const trim = new THREE.Mesh(
    new THREE.BoxGeometry(box.width + 0.14, 0.1, box.depth + 0.14),
    trimMat,
  );
  trim.position.y = box.height * 0.5 - 0.08;
  trim.receiveShadow = !isSoftwareGl;
  g.add(trim);

  if (isWood) {
    // Underside timber cross-beam supports
    const beam = new THREE.Mesh(
      new THREE.BoxGeometry(box.width * 0.86, 0.22, box.depth * 0.86),
      trimMat,
    );
    beam.position.y = -box.height * 0.5 - 0.1;
    g.add(beam);

    const postGeo = new THREE.CylinderGeometry(0.08, 0.09, 0.78, 8);
    const lanternMat = new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.45,
      roughness: 0.38,
    });
    const offsets = [
      [-box.width * 0.45, -box.depth * 0.42],
      [box.width * 0.45, -box.depth * 0.42],
      [-box.width * 0.45, box.depth * 0.42],
      [box.width * 0.45, box.depth * 0.42],
    ];
    for (const [ox, oz] of offsets) {
      const post = new THREE.Mesh(postGeo, trimMat);
      post.position.set(ox, box.height * 0.5 + 0.35, oz);
      g.add(post);

      const capGlow = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), lanternMat);
      capGlow.position.set(ox, box.height * 0.5 + 0.8, oz);
      g.add(capGlow);
    }
  }

  return g;
}

export interface CrystalVisual {
  group: THREE.Group;
  gem: THREE.Mesh;
  ring: THREE.Mesh;
  beam: THREE.Mesh;
  light: THREE.PointLight | null;
}

export function createCrystalVisual(
  def: CrystalDef,
  isSoftwareGl: boolean,
  addPointLight: boolean,
): CrystalVisual {
  const group = new THREE.Group();
  group.position.set(def.x, def.y, def.z);

  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.5,
    metalness: 0.4,
  });
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.78, 0.36, 10), plinthMat);
  plinth.position.y = 0.18;
  plinth.receiveShadow = !isSoftwareGl;
  group.add(plinth);

  const gemMat = new THREE.MeshStandardMaterial({
    color: def.colorHex,
    emissive: def.colorHex,
    emissiveIntensity: 0.45,
    roughness: 0.28,
    metalness: 0.18,
  });
  const gemGeo = new THREE.OctahedronGeometry(0.6, 0);
  gemGeo.scale(0.75, 1.5, 0.75);
  const gem = new THREE.Mesh(gemGeo, gemMat);
  gem.position.y = 1.28;
  group.add(gem);

  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    emissive: def.colorHex,
    emissiveIntensity: 0.25,
    roughness: 0.42,
    metalness: 0.65,
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.045, 10, 36), ringMat);
  ring.position.y = 1.28;
  ring.rotation.x = Math.PI * 0.38;
  group.add(ring);

  const beamMat = new THREE.MeshBasicMaterial({
    color: def.colorHex,
    transparent: true,
    opacity: 0.11,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.64, 8.6, 16, 1, true), beamMat);
  beam.position.y = 4.3;
  group.add(beam);

  let light: THREE.PointLight | null = null;
  if (addPointLight) {
    light = new THREE.PointLight(def.colorHex, 1.2, 8, 2);
    light.position.y = 1.45;
    group.add(light);
  }

  return { group, gem, ring, beam, light };
}

export interface CheckpointVisual {
  group: THREE.Group;
  flame: THREE.Mesh;
  ringMat: THREE.MeshStandardMaterial;
}

export function createCheckpointVisual(def: CheckpointDef): CheckpointVisual {
  const group = new THREE.Group();
  group.position.set(def.x, def.y, def.z);

  const baseMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.6, metalness: 0.25 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.32, 0.06, 16), baseMat);
  base.position.y = 0.03;
  group.add(base);

  const ringMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    emissive: 0x38bdf8,
    emissiveIntensity: def.id === 1 ? 0.45 : 0.05,
    roughness: 0.42,
    metalness: 0.45,
  });
  const runeRing = new THREE.Mesh(new THREE.TorusGeometry(0.94, 0.03, 8, 28), ringMat);
  runeRing.rotation.x = -Math.PI / 2;
  runeRing.position.y = 0.068;
  group.add(runeRing);

  const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.23, 1.55, 6), baseMat);
  obelisk.position.set(-1.1, 0.78, 0);
  group.add(obelisk);

  const flame = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.24, 0),
    new THREE.MeshStandardMaterial({
      color: def.id === 1 ? 0x38bdf8 : 0x64748b,
      emissive: def.id === 1 ? 0x38bdf8 : 0x334155,
      emissiveIntensity: def.id === 1 ? 0.55 : 0.1,
      roughness: 0.35,
    }),
  );
  flame.position.set(-1.1, 1.82, 0);
  group.add(flame);

  return { group, flame, ringMat };
}

export interface SentinelVisual {
  group: THREE.Group;
  core: THREE.Mesh;
  outerRing: THREE.Mesh;
  wings: THREE.Group;
  telegraphRing: THREE.Mesh;
  coreMat: THREE.MeshStandardMaterial;
  telegraphMat: THREE.MeshBasicMaterial;
  healthBar: THREE.Group;
  healthFill: THREE.Mesh;
  healthFillMat: THREE.MeshBasicMaterial;
}

export function createSentinelVisual(spawn: EnemySpawnDef): SentinelVisual {
  const group = new THREE.Group();
  group.position.set(spawn.homeX, spawn.homeY, spawn.homeZ);

  const isPatrol = spawn.archetype === 'patrol_sentinel';
  const isSeeker = spawn.archetype === 'seeker_storm';
  const isVineStalker = spawn.archetype === 'vine_stalker';
  const isSporeShaman = spawn.archetype === 'spore_shaman';
  const isCanopyHunter = spawn.archetype === 'canopy_hunter';
  const primaryHex = isVineStalker ? 0x84cc16
    : isSporeShaman ? 0x86efac
      : isCanopyHunter ? 0xfacc15
        : isPatrol ? 0x6366f1 : isSeeker ? 0xe11d48 : 0xf59e0b;
  const armorHex = isVineStalker ? 0x365314
    : isSporeShaman ? 0x14532d
      : isCanopyHunter ? 0x713f12
        : isPatrol ? 0x1e293b : isSeeker ? 0x31102f : 0x1c1917;

  const armorMat = new THREE.MeshStandardMaterial({
    color: armorHex,
    roughness: 0.28,
    metalness: 0.84,
  });
  const coreMat = new THREE.MeshStandardMaterial({
    color: primaryHex,
    emissive: primaryHex,
    emissiveIntensity: 0.45,
    roughness: 0.35,
    metalness: 0.2,
  });

  const core = new THREE.Mesh(
    isSeeker ? new THREE.OctahedronGeometry(0.44, 0) : new THREE.IcosahedronGeometry(0.4, 0),
    coreMat,
  );
  group.add(core);

  // Damage-only health strip: compact, readable, and unlit so it stays legible.
  const healthBar = new THREE.Group();
  healthBar.position.set(0, 1.42, 0);
  const healthBack = new THREE.Mesh(
    new THREE.BoxGeometry(1.16, 0.14, 0.045),
    new THREE.MeshBasicMaterial({ color: 0x111827, transparent: true, opacity: 0.88, depthWrite: false }),
  );
  healthBack.position.z = -0.035;
  healthBar.add(healthBack);
  const healthFillMat = new THREE.MeshBasicMaterial({ color: 0x4ade80, depthWrite: false });
  const healthFill = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.085, 0.055), healthFillMat);
  healthFill.position.z = 0.005;
  healthBar.add(healthFill);
  healthBar.visible = false;
  group.add(healthBar);

  const cowl = new THREE.Mesh(
    new THREE.SphereGeometry(0.48, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
    armorMat,
  );
  cowl.position.y = 0.05;
  group.add(cowl);

  const outerRing = new THREE.Mesh(
    new THREE.TorusGeometry(isPatrol ? 0.72 : 0.82, 0.06, 8, 24),
    armorMat,
  );
  outerRing.rotation.x = Math.PI * 0.35;
  group.add(outerRing);

  const wings = new THREE.Group();
  const bladeCount = isPatrol ? 2 : isSeeker ? 4 : 3;
  const bladeGeo = new THREE.BoxGeometry(0.14, 0.6, 0.38);
  for (let i = 0; i < bladeCount; i++) {
    const angle = (i / bladeCount) * Math.PI * 2;
    const blade = new THREE.Mesh(bladeGeo, armorMat);
    blade.position.set(Math.cos(angle) * 0.72, 0, Math.sin(angle) * 0.72);
    blade.rotation.y = -angle;
    blade.rotation.z = 0.32;
    wings.add(blade);

    const tipShard = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), coreMat);
    tipShard.position.set(Math.cos(angle) * 0.85, 0.32, Math.sin(angle) * 0.85);
    wings.add(tipShard);
  }
  group.add(wings);

  if (isVineStalker) {
    const body = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.28, 0.72, 5, 8),
      new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.94 }),
    );
    body.rotation.z = Math.PI * 0.5;
    body.position.y = -0.08;
    group.add(body);
    const vineMat = new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.82 });
    for (let tendril = 0; tendril < 4; tendril++) {
      const angle = (tendril / 4) * Math.PI * 2;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(angle) * 0.18, 0.0, Math.sin(angle) * 0.18),
        new THREE.Vector3(Math.cos(angle) * 0.68, -0.18, Math.sin(angle) * 0.68),
        new THREE.Vector3(Math.cos(angle + 0.45) * 0.9, -0.62, Math.sin(angle + 0.45) * 0.9),
      ]);
      group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.055, 5, false), vineMat));
    }
    const thornMat = new THREE.MeshStandardMaterial({ color: 0xd9f99d, roughness: 0.55 });
    for (let thorn = 0; thorn < 3; thorn++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.32, 5), thornMat);
      spike.position.set(-0.18 + thorn * 0.18, 0.36, 0);
      spike.rotation.z = -0.6;
      group.add(spike);
    }
  } else if (isSporeShaman) {
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.25, 0.85, 9),
      new THREE.MeshStandardMaterial({ color: 0xd6d3a8, roughness: 0.96 }),
    );
    stem.position.y = -0.18;
    group.add(stem);
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.72, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
      new THREE.MeshPhysicalMaterial({ color: 0x16a34a, roughness: 0.38, sheen: 0.4 }),
    );
    cap.position.y = 0.45;
    group.add(cap);
    const spotMat = new THREE.MeshStandardMaterial({ color: 0xd9f99d, roughness: 0.7 });
    for (let spot = 0; spot < 7; spot++) {
      const angle = spot * 2.39996;
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 5), spotMat);
      dot.position.set(Math.cos(angle) * 0.48, 0.66 + (spot % 3) * 0.08, Math.sin(angle) * 0.48);
      group.add(dot);
    }
    const sporeMat = new THREE.MeshBasicMaterial({ color: 0xa3e635 });
    for (let spore = 0; spore < 3; spore++) {
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 7, 6), sporeMat);
      const angle = spore * Math.PI * 2 / 3;
      orb.position.set(Math.cos(angle) * 1.0, 0.2 + spore * 0.18, Math.sin(angle) * 1.0);
      group.add(orb);
    }
  } else if (isCanopyHunter) {
    const mask = new THREE.Mesh(
      new THREE.SphereGeometry(0.38, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0x854d0e, roughness: 0.62, metalness: 0.08 }),
    );
    mask.scale.set(1.0, 0.72, 0.78);
    mask.position.y = 0.08;
    group.add(mask);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 7, 6), eyeMat);
      eye.position.set(side * 0.17, 0.12, 0.3);
      group.add(eye);
      const claw = new THREE.Mesh(
        new THREE.ConeGeometry(0.13, 0.7, 5),
        new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.72 }),
      );
      claw.position.set(side * 0.78, -0.3, 0.12);
      claw.rotation.z = side * -0.55;
      group.add(claw);
    }
  }

  const telegraphMat = new THREE.MeshBasicMaterial({
    color: 0xff3b30,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const telegraphRing = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.4, 32), telegraphMat);
  telegraphRing.rotation.x = -Math.PI / 2;
  telegraphRing.position.y = -1.1;
  group.add(telegraphRing);

  return { group, core, outerRing, wings, telegraphRing, coreMat, telegraphMat, healthBar, healthFill, healthFillMat };
}

export interface PortalVisual {
  group: THREE.Group;
  vortex: THREE.Mesh;
  vortexMat: THREE.ShaderMaterial;
  outerRing: THREE.Mesh;
  innerRing: THREE.Mesh;
  ringMat: THREE.MeshStandardMaterial;
  light: THREE.PointLight;
}

export function createPortalVisual(def: PortalDef, textures: ProceduralTextureSet): PortalVisual {
  const group = new THREE.Group();
  group.position.set(def.x, def.y, def.z);
  group.rotation.y = def.facingYaw;

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    map: textures.marbleMap,
    bumpMap: textures.marbleBump,
    bumpScale: 0.08,
    roughness: 0.38,
    metalness: 0.2,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.42,
    metalness: 0.65,
  });

  const pillarGeo = new THREE.BoxGeometry(0.88, 4.5, 0.98);
  const leftPillar = new THREE.Mesh(pillarGeo, stoneMat);
  leftPillar.position.set(-2.15, 2.25, 0);
  const rightPillar = new THREE.Mesh(pillarGeo, stoneMat);
  rightPillar.position.set(2.15, 2.25, 0);
  group.add(leftPillar, rightPillar);

  const plinthGeo = new THREE.BoxGeometry(1.18, 0.35, 1.24);
  const leftBase = new THREE.Mesh(plinthGeo, goldMat);
  leftBase.position.set(-2.15, 0.18, 0);
  const rightBase = new THREE.Mesh(plinthGeo, goldMat);
  rightBase.position.set(2.15, 0.18, 0);
  group.add(leftBase, rightBase);

  const lintel = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.88, 1.18), stoneMat);
  lintel.position.set(0, 4.7, 0);
  group.add(lintel);

  const keystone = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), goldMat);
  keystone.position.set(0, 5.36, 0);
  group.add(keystone);

  const ringMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.25,
    roughness: 0.38,
    metalness: 0.55,
  });

  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.78, 0.13, 14, 48), ringMat);
  outerRing.position.set(0, 2.32, 0);
  group.add(outerRing);

  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.08, 12, 42), goldMat);
  innerRing.position.set(0, 2.32, 0);
  group.add(innerRing);

  const vortexMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uUnlocked: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uUnlocked;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        float a = atan(p.y, p.x);
        float swirl = sin(a * 5.0 - r * 9.0 + uTime * 3.8);
        float swirl2 = cos(a * 3.0 + r * 6.0 - uTime * 2.4);
        float wave = 0.5 + 0.5 * (swirl * 0.6 + swirl2 * 0.4);
        float core = smoothstep(0.95, 0.05, r);
        float rim = smoothstep(0.68, 0.98, r) * (1.0 - smoothstep(0.95, 1.0, r));
        vec3 lockedCol = mix(vec3(0.08, 0.12, 0.22), vec3(0.18, 0.28, 0.48), wave);
        vec3 activeCol = mix(vec3(0.05, 0.52, 0.95), vec3(0.65, 0.92, 1.0), wave * core + rim);
        activeCol += vec3(0.45, 0.35, 0.95) * (1.0 - core) * 0.55;
        vec3 col = mix(lockedCol, activeCol, uUnlocked);
        float alpha = mix(0.32 * core, (0.45 + 0.52 * wave) * smoothstep(1.0, 0.18, r), uUnlocked);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  const vortex = new THREE.Mesh(new THREE.CircleGeometry(1.68, 44), vortexMat);
  vortex.position.set(0, 2.32, 0);
  group.add(vortex);

  const light = new THREE.PointLight(0x38bdf8, 0, 14, 2);
  light.position.set(0, 2.35, 0.8);
  group.add(light);

  return { group, vortex, vortexMat, outerRing, innerRing, ringMat, light };
}

export interface SkyRelicVisual {
  group: THREE.Group;
  star: THREE.Mesh;
  halo: THREE.Mesh;
}

export function createSkyRelicVisual(def: SkyRelicDef): SkyRelicVisual {
  const group = new THREE.Group();
  group.position.set(def.x, def.y, def.z);

  const pedMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.55,
    metalness: 0.35,
  });
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.5, 0.22, 8), pedMat);
  ped.position.y = 0.11;
  group.add(ped);

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.35,
    roughness: 0.38,
    metalness: 0.65,
  });
  const starGeo = new THREE.OctahedronGeometry(0.42, 0);
  starGeo.scale(1, 1.15, 0.5);
  const star = new THREE.Mesh(starGeo, goldMat);
  star.position.y = 1.05;
  group.add(star);

  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.58, 0.04, 8, 24),
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.72,
    }),
  );
  halo.position.y = 1.05;
  group.add(halo);

  return { group, star, halo };
}

export interface WindUpdraftVisual {
  group: THREE.Group;
  rings: THREE.Mesh[];
}

export function createWindUpdraftVisual(def: WindUpdraftDef): WindUpdraftVisual {
  const group = new THREE.Group();
  group.position.set(def.x, def.y, def.z);

  const pad = new THREE.Mesh(
    new THREE.RingGeometry(0.55, def.radius * 0.92, 24),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  pad.rotation.x = -Math.PI / 2;
  pad.position.y = 0.05;
  group.add(pad);

  const rings: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(def.radius * (0.58 + (i % 2) * 0.14), 0.045, 6, 24),
      new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0x7dd3fc : 0xbae6fd,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      }),
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.4 + i * 1.4;
    group.add(ring);
    rings.push(ring);
  }

  return { group, rings };
}

export interface HealingShrineVisual {
  group: THREE.Group;
  crystal: THREE.Mesh;
  crystalMat: THREE.MeshStandardMaterial;
  ringMat: THREE.MeshBasicMaterial;
}

export function createHealingShrineVisual(def: HealingShrineDef): HealingShrineVisual {
  const group = new THREE.Group();
  group.position.set(def.x, def.y, def.z);

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.58, 0.72, 0.24, 10),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.58, metalness: 0.3 }),
  );
  base.position.y = 0.12;
  group.add(base);

  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x34d399,
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const aura = new THREE.Mesh(new THREE.RingGeometry(0.76, 1.05, 24), ringMat);
  aura.rotation.x = -Math.PI / 2;
  aura.position.y = 0.06;
  group.add(aura);

  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 0.45,
    roughness: 0.35,
    metalness: 0.15,
  });
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), crystalMat);
  crystal.scale.set(0.9, 1.35, 0.9);
  crystal.position.y = 0.95;
  group.add(crystal);

  return { group, crystal, crystalMat, ringMat };
}

export interface BossVisual {
  group: THREE.Group;
  core: THREE.Mesh;
  coreMat: THREE.MeshStandardMaterial;
  outerRing: THREE.Mesh;
  innerRing: THREE.Mesh;
  satellites: THREE.Group;
  light: THREE.PointLight;
}

export function createBossVisual(isSoftwareGl: boolean): BossVisual {
  const group = new THREE.Group();

  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x312e81,
    emissive: 0x7c3aed,
    emissiveIntensity: 0.35,
    roughness: 0.4,
    metalness: 0.45,
  });
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(1.65, 1), coreMat);
  core.castShadow = !isSoftwareGl;
  core.receiveShadow = true;
  group.add(core);

  const armorMat = new THREE.MeshStandardMaterial({
    color: 0x1e1b4b,
    roughness: 0.45,
    metalness: 0.65,
  });
  const crown = new THREE.Mesh(
    new THREE.SphereGeometry(1.85, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.42),
    armorMat,
  );
  crown.position.y = 0.22;
  group.add(crown);

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.42,
    metalness: 0.65,
  });
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.11, 10, 40), goldMat);
  outerRing.rotation.x = Math.PI * 0.35;
  group.add(outerRing);

  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.08, 10, 36), coreMat);
  innerRing.rotation.y = Math.PI * 0.4;
  group.add(innerRing);

  const satellites = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), goldMat);
    shard.scale.set(0.75, 1.8, 0.75);
    shard.position.set(Math.cos(a) * 2.85, 0, Math.sin(a) * 2.85);
    shard.rotation.z = 0.28;
    satellites.add(shard);
  }
  group.add(satellites);

  const light = new THREE.PointLight(0xa78bfa, 3.2, 16, 2);
  group.add(light);

  return { group, core, coreMat, outerRing, innerRing, satellites, light };
}


