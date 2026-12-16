import * as THREE from 'three';
import type {
  BoxPlatformDef,
  CheckpointDef,
  CrystalDef,
  EnemySpawnDef,
  IslandDef,
  PortalDef,
} from '../game/types';
import type { ProceduralTextureSet } from './textures';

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
  contactShadow: THREE.Mesh;
}

export function createPlayerRig(textures: ProceduralTextureSet): PlayerRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const tunicMat = new THREE.MeshStandardMaterial({
    color: 0x1d4ed8,
    roughness: 0.72,
    metalness: 0.08,
  });
  const cloakMat = new THREE.MeshStandardMaterial({
    color: 0x0f766e,
    roughness: 0.8,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x78350f,
    roughness: 0.78,
    metalness: 0.08,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.28,
    metalness: 0.85,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xf1c7a5,
    roughness: 0.65,
    metalness: 0.0,
  });
  const visorMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.35,
    roughness: 0.2,
    metalness: 0.3,
  });

  // Legs (pivoted at hip y = 0.72)
  const makeLeg = (xOffset: number) => {
    const legGroup = new THREE.Group();
    legGroup.position.set(xOffset, 0.72, 0);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.3, 4, 10), leatherMat);
    thigh.position.y = -0.24;
    thigh.castShadow = true;
    legGroup.add(thigh);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 0.32), leatherMat);
    boot.position.set(0, -0.58, -0.04);
    boot.castShadow = true;
    legGroup.add(boot);

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.07, 10), brassMat);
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

  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.22, 0.62, 12), tunicMat);
  chest.position.y = 0.31;
  chest.castShadow = true;
  torso.add(chest);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.235, 0.1, 12), leatherMat);
  belt.position.y = 0.08;
  torso.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.05), brassMat);
  buckle.position.set(0, 0.08, -0.23);
  torso.add(buckle);

  // Glider backpack
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.4, 0.18), leatherMat);
  pack.position.set(0, 0.36, 0.24);
  pack.castShadow = true;
  torso.add(pack);

  const packCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), visorMat);
  packCore.position.set(0, 0.38, 0.34);
  torso.add(packCore);

  // Flowing cape
  const capeGeo = new THREE.PlaneGeometry(0.48, 0.72, 2, 4);
  capeGeo.translate(0, -0.36, 0);
  const cape = new THREE.Mesh(capeGeo, cloakMat);
  cape.position.set(0, 0.58, 0.23);
  cape.rotation.x = 0.18;
  cape.castShadow = true;
  torso.add(cape);

  // Shoulder pauldrons
  const pauldronGeo = new THREE.SphereGeometry(0.14, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6);
  const leftPauldron = new THREE.Mesh(pauldronGeo, brassMat);
  leftPauldron.position.set(-0.31, 0.56, 0);
  const rightPauldron = new THREE.Mesh(pauldronGeo, brassMat);
  rightPauldron.position.set(0.31, 0.56, 0);
  torso.add(leftPauldron, rightPauldron);

  // Arms
  const makeArm = (xOffset: number) => {
    const arm = new THREE.Group();
    arm.position.set(xOffset, 0.54, 0);
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.32, 4, 8), tunicMat);
    sleeve.position.y = -0.22;
    sleeve.castShadow = true;
    arm.add(sleeve);

    const gauntlet = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.16, 8), brassMat);
    gauntlet.position.y = -0.44;
    arm.add(gauntlet);
    return arm;
  };
  const leftArm = makeArm(-0.33);
  const rightArm = makeArm(0.33);
  torso.add(leftArm, rightArm);

  // Head + Explorer Hood
  const head = new THREE.Group();
  head.position.set(0, 0.66, 0);
  torso.add(head);

  const headSphere = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 12), skinMat);
  headSphere.position.y = 0.18;
  headSphere.castShadow = true;
  head.add(headSphere);

  const hood = new THREE.Mesh(
    new THREE.SphereGeometry(0.235, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.68),
    cloakMat,
  );
  hood.position.set(0, 0.2, 0.02);
  hood.rotation.x = 0.22;
  hood.castShadow = true;
  head.add(hood);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.065, 0.08), visorMat);
  visor.position.set(0, 0.2, -0.18);
  head.add(visor);

  // Soft contact shadow disc
  const contactShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.68, 24),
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
    contactShadow,
  };
}

export function buildIslandGroup(
  island: IslandDef,
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean,
): THREE.Group {
  const group = new THREE.Group();

  const themePalette: Record<IslandDef['theme'], { grass: number; rock: number; foliage: number }> = {
    meadow: { grass: 0x62a84e, rock: 0x697482, foliage: 0x3b8c42 },
    crags: { grass: 0x5c9b57, rock: 0x606b79, foliage: 0x2f7d4d },
    azure: { grass: 0x4f9775, rock: 0x55647c, foliage: 0x2a7668 },
    tempest: { grass: 0x4b7768, rock: 0x465063, foliage: 0x275b56 },
    sanctum: { grass: 0x5d9d7a, rock: 0x5a6578, foliage: 0x38846a },
  };
  const pal = themePalette[island.theme];

  // Top walkable grass cylinder plateau
  const topCapHeight = 1.1;
  const topGeo = new THREE.CylinderGeometry(island.radius, island.radius * 0.98, topCapHeight, 28, 1);
  const topMat = new THREE.MeshStandardMaterial({
    color: pal.grass,
    map: textures.grassMap,
    bumpMap: textures.grassBump,
    bumpScale: 0.08,
    roughness: 0.85,
    metalness: 0.04,
  });
  const topMesh = new THREE.Mesh(topGeo, topMat);
  topMesh.position.set(island.x, island.yTop - topCapHeight * 0.5, island.z);
  topMesh.receiveShadow = !isSoftwareGl;
  topMesh.castShadow = !isSoftwareGl;
  group.add(topMesh);

  // Stone rim collar just under grass lip
  const rimGeo = new THREE.CylinderGeometry(island.radius * 0.99, island.radius * 0.88, 2.2, 24, 1);
  const rockMat = new THREE.MeshStandardMaterial({
    color: pal.rock,
    map: textures.stoneMap,
    bumpMap: textures.stoneBump,
    bumpScale: 0.14,
    roughness: 0.88,
    metalness: 0.08,
    flatShading: true,
  });
  const rimMesh = new THREE.Mesh(rimGeo, rockMat);
  rimMesh.position.set(island.x, island.yTop - topCapHeight - 1.0, island.z);
  rimMesh.receiveShadow = !isSoftwareGl;
  group.add(rimMesh);

  // Tapered underside rock spire
  const spireHeight = island.depth - 3.0;
  const spireGeo = new THREE.ConeGeometry(island.radius * 0.86, spireHeight, 12, 3);
  spireGeo.rotateX(Math.PI);
  // Subtle organic crag displacement on underside vertices
  const posAttr = spireGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vy = posAttr.getY(i);
    const vz = posAttr.getZ(i);
    const noise = Math.sin(vx * 0.7 + island.id) * Math.cos(vz * 0.7 - island.id) * 0.9;
    posAttr.setXYZ(i, vx + noise * 0.5, vy, vz + noise * 0.5);
  }
  spireGeo.computeVertexNormals();
  const spireMesh = new THREE.Mesh(spireGeo, rockMat);
  spireMesh.position.set(island.x, island.yTop - topCapHeight - 2.0 - spireHeight * 0.5, island.z);
  group.add(spireMesh);

  // Secondary hanging rock spurs around island perimeter
  const spurCount = 5;
  for (let i = 0; i < spurCount; i++) {
    const ang = (i / spurCount) * Math.PI * 2 + island.id * 0.7;
    const dist = island.radius * 0.62;
    const spurH = 4.5 + (i % 3) * 2.2;
    const spur = new THREE.Mesh(new THREE.ConeGeometry(1.7 + (i % 2) * 0.6, spurH, 7), rockMat);
    spur.rotation.x = Math.PI;
    spur.position.set(
      island.x + Math.cos(ang) * dist,
      island.yTop - 3.2 - spurH * 0.5,
      island.z + Math.sin(ang) * dist,
    );
    group.add(spur);
  }

  // Stylized multi-part trees placed along the outer rim (never blocking center paths!)
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x6b472b,
    map: textures.woodMap,
    roughness: 0.88,
    metalness: 0.02,
  });
  const canopyMat = new THREE.MeshStandardMaterial({
    color: pal.foliage,
    roughness: 0.76,
    metalness: 0.04,
  });

  const treeAngles = [0.6, 1.35, 2.35, 3.85, 4.9, 5.6];
  treeAngles.forEach((ang, idx) => {
    // Keep north/south/east/west bridge entries clear
    const tx = island.x + Math.cos(ang) * (island.radius * 0.76);
    const tz = island.z + Math.sin(ang) * (island.radius * 0.76);
    // Skip if too close to bridge exits on cardinal axes
    if (Math.abs(tx - island.x) < 3.4 || Math.abs(tz - island.z) < 3.4) return;

    const tree = new THREE.Group();
    const scale = 0.85 + ((idx + island.id) % 3) * 0.16;
    tree.position.set(tx, island.yTop, tz);
    tree.scale.setScalar(scale);

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.34, 2.4, 8), trunkMat);
    trunk.position.y = 1.2;
    trunk.castShadow = !isSoftwareGl;
    tree.add(trunk);

    const rootCollar = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.55, 7), trunkMat);
    rootCollar.position.y = 0.25;
    tree.add(rootCollar);

    const crown1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.25, 0), canopyMat);
    crown1.position.set(0, 2.8, 0);
    crown1.castShadow = !isSoftwareGl;
    tree.add(crown1);

    const crown2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.92, 0), canopyMat);
    crown2.position.set(0.45, 3.55, -0.25);
    crown2.castShadow = !isSoftwareGl;
    tree.add(crown2);

    const crown3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.76, 0), canopyMat);
    crown3.position.set(-0.4, 3.35, 0.35);
    tree.add(crown3);

    group.add(tree);
  });

  // Perimeter boulders & ruin pillars
  const boulderAngles = [0.95, 2.05, 3.4, 4.4, 5.25];
  boulderAngles.forEach((ang, idx) => {
    const bx = island.x + Math.cos(ang) * (island.radius * 0.83);
    const bz = island.z + Math.sin(ang) * (island.radius * 0.83);
    if (Math.abs(bx - island.x) < 3.0 || Math.abs(bz - island.z) < 3.0) return;

    const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65 + (idx % 2) * 0.3, 0), rockMat);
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
    color: isWood ? 0x9c6d44 : isAltar ? 0x94a3b8 : 0x7c8798,
    map: isWood ? textures.woodMap : textures.stoneMap,
    bumpMap: isWood ? textures.woodBump : textures.stoneBump,
    bumpScale: isWood ? 0.08 : 0.1,
    roughness: isWood ? 0.78 : 0.72,
    metalness: isAltar ? 0.18 : 0.06,
  });

  const slab = new THREE.Mesh(new THREE.BoxGeometry(box.width, box.height, box.depth), mat);
  slab.receiveShadow = !isSoftwareGl;
  slab.castShadow = !isSoftwareGl;
  g.add(slab);

  // Accent bevel / trim frame
  const trimMat = new THREE.MeshStandardMaterial({
    color: isAltar ? 0xfbbf24 : isWood ? 0x5c3a21 : 0x475569,
    roughness: isAltar ? 0.35 : 0.75,
    metalness: isAltar ? 0.7 : 0.12,
  });
  const trim = new THREE.Mesh(
    new THREE.BoxGeometry(box.width + 0.12, 0.12, box.depth + 0.12),
    trimMat,
  );
  trim.position.y = box.height * 0.5 - 0.06;
  trim.receiveShadow = !isSoftwareGl;
  g.add(trim);

  // Wood bridge side rope posts
  if (isWood) {
    const postGeo = new THREE.CylinderGeometry(0.08, 0.09, 0.7, 6);
    const offsets = [
      [-box.width * 0.45, -box.depth * 0.42],
      [box.width * 0.45, -box.depth * 0.42],
      [-box.width * 0.45, box.depth * 0.42],
      [box.width * 0.45, box.depth * 0.42],
    ];
    for (const [ox, oz] of offsets) {
      const post = new THREE.Mesh(postGeo, trimMat);
      post.position.set(ox, box.height * 0.5 + 0.32, oz);
      g.add(post);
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
    roughness: 0.55,
    metalness: 0.35,
  });
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.75, 0.35, 8), plinthMat);
  plinth.position.y = 0.175;
  plinth.receiveShadow = !isSoftwareGl;
  group.add(plinth);

  const gemMat = new THREE.MeshPhysicalMaterial({
    color: def.colorHex,
    emissive: def.colorHex,
    emissiveIntensity: 0.55,
    roughness: 0.12,
    metalness: 0.1,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    transmission: isSoftwareGl ? 0 : 0.55,
    transparent: true,
    opacity: isSoftwareGl ? 0.88 : 0.96,
    ior: 1.8,
  });
  const gemGeo = new THREE.OctahedronGeometry(0.56, 0);
  gemGeo.scale(0.75, 1.45, 0.75);
  const gem = new THREE.Mesh(gemGeo, gemMat);
  gem.position.y = 1.25;
  group.add(gem);

  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    emissive: def.colorHex,
    emissiveIntensity: 0.7,
    roughness: 0.25,
    metalness: 0.8,
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.04, 8, 28), ringMat);
  ring.position.y = 1.25;
  ring.rotation.x = Math.PI * 0.38;
  group.add(ring);

  const beamMat = new THREE.MeshBasicMaterial({
    color: def.colorHex,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.58, 7.5, 12, 1, true), beamMat);
  beam.position.y = 3.9;
  group.add(beam);

  let light: THREE.PointLight | null = null;
  if (addPointLight) {
    light = new THREE.PointLight(def.colorHex, 2.5, 9, 2);
    light.position.y = 1.4;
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

  const baseMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.65, metalness: 0.2 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.35, 0.16, 12), baseMat);
  base.position.y = 0.08;
  group.add(base);

  const ringMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    emissive: 0x38bdf8,
    emissiveIntensity: def.id === 1 ? 1.0 : 0.15,
    roughness: 0.3,
    metalness: 0.6,
  });
  const runeRing = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.05, 8, 24), ringMat);
  runeRing.rotation.x = -Math.PI / 2;
  runeRing.position.y = 0.17;
  group.add(runeRing);

  const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 1.5, 6), baseMat);
  obelisk.position.set(-1.1, 0.75, 0);
  group.add(obelisk);

  const flame = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.22, 0),
    new THREE.MeshBasicMaterial({
      color: def.id === 1 ? 0x38bdf8 : 0x64748b,
      transparent: true,
      opacity: 0.9,
    }),
  );
  flame.position.set(-1.1, 1.78, 0);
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
}

export function createSentinelVisual(spawn: EnemySpawnDef): SentinelVisual {
  const group = new THREE.Group();
  group.position.set(spawn.homeX, spawn.homeY, spawn.homeZ);

  const isPatrol = spawn.archetype === 'patrol_sentinel';
  const isSeeker = spawn.archetype === 'seeker_storm';
  const primaryHex = isPatrol ? 0x6366f1 : isSeeker ? 0xe11d48 : 0xf59e0b;
  const armorHex = isPatrol ? 0x1e293b : isSeeker ? 0x31102f : 0x1c1917;

  const armorMat = new THREE.MeshStandardMaterial({
    color: armorHex,
    roughness: 0.32,
    metalness: 0.78,
  });
  const coreMat = new THREE.MeshStandardMaterial({
    color: primaryHex,
    emissive: primaryHex,
    emissiveIntensity: 1.4,
    roughness: 0.2,
    metalness: 0.2,
  });

  // Central armored hull + glowing storm core
  const core = new THREE.Mesh(
    isSeeker ? new THREE.OctahedronGeometry(0.42, 0) : new THREE.IcosahedronGeometry(0.38, 0),
    coreMat,
  );
  group.add(core);

  const cowl = new THREE.Mesh(
    new THREE.SphereGeometry(0.46, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    armorMat,
  );
  cowl.position.y = 0.05;
  group.add(cowl);

  // Rotating orbital storm ring
  const outerRing = new THREE.Mesh(
    new THREE.TorusGeometry(isPatrol ? 0.68 : 0.78, 0.055, 8, 20),
    armorMat,
  );
  outerRing.rotation.x = Math.PI * 0.35;
  group.add(outerRing);

  // Storm vane blades / wings
  const wings = new THREE.Group();
  const bladeCount = isPatrol ? 2 : isSeeker ? 4 : 3;
  const bladeGeo = new THREE.BoxGeometry(0.14, 0.56, 0.36);
  for (let i = 0; i < bladeCount; i++) {
    const angle = (i / bladeCount) * Math.PI * 2;
    const blade = new THREE.Mesh(bladeGeo, armorMat);
    blade.position.set(Math.cos(angle) * 0.68, 0, Math.sin(angle) * 0.68);
    blade.rotation.y = -angle;
    blade.rotation.z = 0.32;
    wings.add(blade);
  }
  group.add(wings);

  // Telegraph warning ring (visible during windup & attack)
  const telegraphMat = new THREE.MeshBasicMaterial({
    color: 0xff3b30,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const telegraphRing = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.35, 28), telegraphMat);
  telegraphRing.rotation.x = -Math.PI / 2;
  telegraphRing.position.y = -1.1;
  group.add(telegraphRing);

  return { group, core, outerRing, wings, telegraphRing, coreMat, telegraphMat };
}

export interface PortalVisual {
  group: THREE.Group;
  vortex: THREE.Mesh;
  vortexMat: THREE.MeshBasicMaterial;
  outerRing: THREE.Mesh;
  innerRing: THREE.Mesh;
  ringMat: THREE.MeshStandardMaterial;
}

export function createPortalVisual(def: PortalDef): PortalVisual {
  const group = new THREE.Group();
  group.position.set(def.x, def.y, def.z);
  group.rotation.y = def.facingYaw;

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.72,
    metalness: 0.22,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.3,
    metalness: 0.85,
  });

  // Twin megalith arch pillars
  const pillarGeo = new THREE.BoxGeometry(0.85, 4.4, 0.95);
  const leftPillar = new THREE.Mesh(pillarGeo, stoneMat);
  leftPillar.position.set(-2.1, 2.2, 0);
  const rightPillar = new THREE.Mesh(pillarGeo, stoneMat);
  rightPillar.position.set(2.1, 2.2, 0);
  group.add(leftPillar, rightPillar);

  const lintel = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.85, 1.15), stoneMat);
  lintel.position.set(0, 4.65, 0);
  group.add(lintel);

  const keystone = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), goldMat);
  keystone.position.set(0, 5.25, 0);
  group.add(keystone);

  const ringMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.35,
    roughness: 0.25,
    metalness: 0.7,
  });

  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.12, 12, 36), ringMat);
  outerRing.position.set(0, 2.3, 0);
  group.add(outerRing);

  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.07, 10, 32), goldMat);
  innerRing.position.set(0, 2.3, 0);
  group.add(innerRing);

  const vortexMat = new THREE.MeshBasicMaterial({
    color: 0x1e293b,
    transparent: true,
    opacity: 0.32,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const vortex = new THREE.Mesh(new THREE.CircleGeometry(1.62, 32), vortexMat);
  vortex.position.set(0, 2.3, 0);
  group.add(vortex);

  return { group, vortex, vortexMat, outerRing, innerRing, ringMat };
}
