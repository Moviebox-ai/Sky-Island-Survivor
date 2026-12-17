import * as THREE from 'three';
import type {
  BoxPlatformDef,
  CheckpointDef,
  CrystalDef,
  EnemySpawnDef,
  HealingShrineDef,
  IslandDef,
  PortalDef,
  SkyRelicDef,
  WindUpdraftDef,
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
    roughness: 0.68,
    metalness: 0.1,
  });
  const cloakMat = new THREE.MeshStandardMaterial({
    color: 0x0f766e,
    roughness: 0.78,
    metalness: 0.06,
    side: THREE.DoubleSide,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x78350f,
    roughness: 0.74,
    metalness: 0.1,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.22,
    metalness: 0.88,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xf1c7a5,
    roughness: 0.6,
    metalness: 0.0,
  });
  const visorMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.85,
    roughness: 0.18,
    metalness: 0.3,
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
    return arm;
  };
  const leftArm = makeArm(-0.33);
  const rightArm = makeArm(0.33);
  torso.add(leftArm, rightArm);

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

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.068, 0.085), visorMat);
  visor.position.set(0, 0.2, -0.18);
  head.add(visor);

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
    contactShadow,
  };
}

export function buildIslandGroup(
  island: IslandDef,
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean,
): THREE.Group {
  const group = new THREE.Group();

  const themePalette: Record<
    IslandDef['theme'],
    { grass: number; rock: number; foliage: number; lantern: number }
  > = {
    meadow: { grass: 0x6cb854, rock: 0x6f7b8b, foliage: 0x3b9644, lantern: 0x38bdf8 },
    crags: { grass: 0x61a65b, rock: 0x657182, foliage: 0x2f8652, lantern: 0x34d399 },
    azure: { grass: 0x52a37f, rock: 0x5b6b84, foliage: 0x2a8072, lantern: 0x60a5fa },
    tempest: { grass: 0x4f8372, rock: 0x4c576b, foliage: 0x29645e, lantern: 0xfbbf24 },
    obsidian: { grass: 0x4a696c, rock: 0x383d52, foliage: 0x2b5d5e, lantern: 0xf43f5e },
    starfall: { grass: 0x58869a, rock: 0x4c5a7a, foliage: 0x336c82, lantern: 0x818cf8 },
    sanctum: { grass: 0x66aa84, rock: 0x647084, foliage: 0x3a8f72, lantern: 0xa78bfa },
  };
  const pal = themePalette[island.theme];

  // Top walkable grass cylinder plateau
  const topCapHeight = 1.1;
  const topGeo = new THREE.CylinderGeometry(island.radius, island.radius * 0.985, topCapHeight, 36, 1);
  const topMat = new THREE.MeshStandardMaterial({
    color: pal.grass,
    map: textures.grassMap,
    bumpMap: textures.grassBump,
    bumpScale: 0.12,
    roughnessMap: textures.grassRough,
    roughness: 0.88,
    metalness: 0.03,
  });
  const topMesh = new THREE.Mesh(topGeo, topMat);
  topMesh.position.set(island.x, island.yTop - topCapHeight * 0.5, island.z);
  topMesh.receiveShadow = !isSoftwareGl;
  topMesh.castShadow = !isSoftwareGl;
  topMesh.userData.camCollider = true;
  group.add(topMesh);

  // Mossy overhanging turf rim collar seated cleanly below top surface (zero z-fighting)
  const overhangMat = new THREE.MeshStandardMaterial({
    color: pal.grass,
    map: textures.grassMap,
    bumpMap: textures.grassBump,
    bumpScale: 0.1,
    roughness: 0.9,
    metalness: 0.02,
  });
  const overhangRing = new THREE.Mesh(
    new THREE.TorusGeometry(island.radius * 0.985, 0.26, 8, 36),
    overhangMat,
  );
  overhangRing.rotation.x = Math.PI / 2;
  overhangRing.position.set(island.x, island.yTop - 0.42, island.z);
  overhangRing.receiveShadow = !isSoftwareGl;
  group.add(overhangRing);

  // Stone cliff collar just under grass lip
  const rimGeo = new THREE.CylinderGeometry(island.radius * 0.98, island.radius * 0.87, 2.4, 28, 1);
  const rockMat = new THREE.MeshStandardMaterial({
    color: pal.rock,
    map: textures.stoneMap,
    bumpMap: textures.stoneBump,
    bumpScale: 0.18,
    roughnessMap: textures.stoneRough,
    roughness: 0.86,
    metalness: 0.08,
    flatShading: true,
  });
  const rimMesh = new THREE.Mesh(rimGeo, rockMat);
  rimMesh.position.set(island.x, island.yTop - topCapHeight - 1.05, island.z);
  rimMesh.receiveShadow = !isSoftwareGl;
  rimMesh.userData.camCollider = true;
  group.add(rimMesh);

  // Tapered underside rock spire with rich crag displacement
  const spireHeight = island.depth - 2.8;
  const spireGeo = new THREE.ConeGeometry(island.radius * 0.86, spireHeight, 16, 4);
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

  // Instanced 3D grass tufts clustered naturally across the meadow & perimeter
  const grassBladeGeo = new THREE.ConeGeometry(0.055, 0.36, 3);
  grassBladeGeo.translate(0, 0.18, 0);
  const grassTuftMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.0,
  });
  const clusterCount = 36;
  const bladesPerCluster = 3;
  const tuftCount = clusterCount * bladesPerCluster;
  const tuftInst = new THREE.InstancedMesh(grassBladeGeo, grassTuftMat, tuftCount);
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  for (let c = 0; c < clusterCount; c++) {
    const a = ((c * 2.39996) + island.id) % (Math.PI * 2);
    const r = (0.28 + 0.64 * Math.sqrt((c + 1) / clusterCount)) * island.radius;
    const cx = island.x + Math.cos(a) * r;
    const cz = island.z + Math.sin(a) * r;
    for (let b = 0; b < bladesPerCluster; b++) {
      const idx = c * bladesPerCluster + b;
      const ba = a + (b / bladesPerCluster) * Math.PI * 2;
      const ox = Math.cos(ba) * 0.11;
      const oz = Math.sin(ba) * 0.11;
      dummy.position.set(cx + ox, island.yTop - 0.02, cz + oz);
      dummy.rotation.set(Math.sin(ba) * 0.24, ba, -Math.cos(ba) * 0.24);
      const s = 0.78 + ((c + b) % 4) * 0.14;
      dummy.scale.set(s, s * (0.85 + (b % 2) * 0.22), s);
      dummy.updateMatrix();
      tuftInst.setMatrixAt(idx, dummy.matrix);
      tint
        .setHex(pal.grass)
        .multiplyScalar(0.58)
        .offsetHSL(((c + b) % 5 - 2) * 0.015, 0.04, ((b % 3) - 1) * 0.03);
      tuftInst.setColorAt(idx, tint);
    }
  }
  tuftInst.instanceMatrix.needsUpdate = true;
  if (tuftInst.instanceColor) tuftInst.instanceColor.needsUpdate = true;
  tuftInst.computeBoundingSphere();
  group.add(tuftInst);

  // Stylized multi-part trees placed along the outer rim (keeping center paths clear)
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x734b2e,
    map: textures.barkMap,
    bumpMap: textures.barkBump,
    bumpScale: 0.14,
    roughness: 0.9,
    metalness: 0.02,
  });

  const treeAngles = [0.55, 1.25, 2.25, 2.75, 3.85, 4.9, 5.65];
  treeAngles.forEach((ang, idx) => {
    const tx = island.x + Math.cos(ang) * (island.radius * 0.77);
    const tz = island.z + Math.sin(ang) * (island.radius * 0.77);
    if (Math.abs(tx - island.x) < 3.4 || Math.abs(tz - island.z) < 3.4) return;

    const tree = new THREE.Group();
    const scale = 0.88 + ((idx + island.id) % 3) * 0.16;
    tree.position.set(tx, island.yTop, tz);
    tree.scale.setScalar(scale);

    const canopyColor = new THREE.Color(pal.foliage).offsetHSL(
      ((idx % 3) - 1) * 0.02,
      0.04,
      ((idx % 2) - 0.5) * 0.05,
    );
    const canopyMat = new THREE.MeshStandardMaterial({
      color: canopyColor,
      roughness: 0.74,
      metalness: 0.04,
    });

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.35, 2.5, 9), trunkMat);
    trunk.position.y = 1.25;
    trunk.castShadow = !isSoftwareGl;
    tree.add(trunk);

    const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 1.1, 6), trunkMat);
    branch.position.set(0.34, 2.05, 0.1);
    branch.rotation.z = -0.65;
    tree.add(branch);

    const rootCollar = new THREE.Mesh(new THREE.ConeGeometry(0.58, 0.6, 7), trunkMat);
    rootCollar.position.y = 0.25;
    tree.add(rootCollar);

    const crown1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.3, 1), canopyMat);
    crown1.position.set(0, 2.85, 0);
    crown1.castShadow = !isSoftwareGl;
    tree.add(crown1);

    const crown2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.94, 1), canopyMat);
    crown2.position.set(0.52, 3.45, -0.25);
    crown2.castShadow = !isSoftwareGl;
    tree.add(crown2);

    const crown3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.8, 1), canopyMat);
    crown3.position.set(-0.44, 3.35, 0.35);
    tree.add(crown3);

    const crown4 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.62, 0), canopyMat);
    crown4.position.set(0.05, 3.95, 0.12);
    tree.add(crown4);

    group.add(tree);
  });

  // Glowing ancient rune lantern pillars flanking each island
  const lanternAngles = [0.75, 2.45, 4.15];
  const pillarMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    map: textures.stoneMap,
    bumpMap: textures.stoneBump,
    bumpScale: 0.1,
    roughness: 0.65,
    metalness: 0.2,
  });
  const lanternGlowMat = new THREE.MeshStandardMaterial({
    color: pal.lantern,
    emissive: pal.lantern,
    emissiveIntensity: 1.9,
    roughness: 0.2,
    metalness: 0.1,
  });
  lanternAngles.forEach((ang) => {
    const lx = island.x + Math.cos(ang) * (island.radius * 0.86);
    const lz = island.z + Math.sin(ang) * (island.radius * 0.86);
    if (Math.abs(lx - island.x) < 3.0 || Math.abs(lz - island.z) < 3.0) return;
    const post = new THREE.Group();
    post.position.set(lx, island.yTop, lz);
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
    group.add(post);
  });

  // Perimeter boulders
  const boulderAngles = [0.95, 2.05, 3.4, 4.4, 5.25];
  boulderAngles.forEach((ang, idx) => {
    const bx = island.x + Math.cos(ang) * (island.radius * 0.83);
    const bz = island.z + Math.sin(ang) * (island.radius * 0.83);
    if (Math.abs(bx - island.x) < 3.0 || Math.abs(bz - island.z) < 3.0) return;

    const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68 + (idx % 2) * 0.32, 0), rockMat);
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
    color: isWood ? 0xa3734a : isAltar ? 0x9aa9be : 0x828ea0,
    map: isWood ? textures.woodMap : textures.stoneMap,
    bumpMap: isWood ? textures.woodBump : textures.stoneBump,
    bumpScale: isWood ? 0.1 : 0.14,
    ...(isWood ? {} : { roughnessMap: textures.stoneRough }),
    roughness: isWood ? 0.76 : 0.68,
    metalness: isAltar ? 0.22 : 0.08,
  });

  const slab = new THREE.Mesh(new THREE.BoxGeometry(box.width, box.height, box.depth), mat);
  slab.receiveShadow = !isSoftwareGl;
  slab.castShadow = !isSoftwareGl;
  slab.userData.camCollider = true;
  g.add(slab);

  const trimMat = new THREE.MeshStandardMaterial({
    color: isAltar ? 0xfbbf24 : isWood ? 0x5c3a21 : 0x475569,
    roughness: isAltar ? 0.26 : 0.75,
    metalness: isAltar ? 0.82 : 0.12,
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
    const postGeo = new THREE.CylinderGeometry(0.08, 0.09, 0.78, 6);
    const lanternMat = new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.5,
      roughness: 0.2,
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

      const capGlow = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), lanternMat);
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

  const gemMat = new THREE.MeshPhysicalMaterial({
    color: def.colorHex,
    emissive: def.colorHex,
    emissiveIntensity: 1.15,
    roughness: 0.1,
    metalness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    transmission: isSoftwareGl ? 0 : 0.48,
    transparent: true,
    opacity: isSoftwareGl ? 0.9 : 0.98,
    ior: 1.85,
  });
  const gemGeo = new THREE.OctahedronGeometry(0.58, 0);
  gemGeo.scale(0.75, 1.5, 0.75);
  const gem = new THREE.Mesh(gemGeo, gemMat);
  gem.position.y = 1.28;
  group.add(gem);

  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    emissive: def.colorHex,
    emissiveIntensity: 1.1,
    roughness: 0.22,
    metalness: 0.85,
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.045, 10, 32), ringMat);
  ring.position.y = 1.28;
  ring.rotation.x = Math.PI * 0.38;
  group.add(ring);

  const beamMat = new THREE.MeshBasicMaterial({
    color: def.colorHex,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.62, 8.2, 14, 1, true), beamMat);
  beam.position.y = 4.1;
  group.add(beam);

  let light: THREE.PointLight | null = null;
  if (addPointLight) {
    light = new THREE.PointLight(def.colorHex, 2.8, 10, 2);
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
    emissiveIntensity: def.id === 1 ? 1.4 : 0.15,
    roughness: 0.28,
    metalness: 0.65,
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
      emissiveIntensity: def.id === 1 ? 1.8 : 0.2,
      roughness: 0.2,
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
    roughness: 0.28,
    metalness: 0.84,
  });
  const coreMat = new THREE.MeshStandardMaterial({
    color: primaryHex,
    emissive: primaryHex,
    emissiveIntensity: 1.85,
    roughness: 0.18,
    metalness: 0.25,
  });

  const core = new THREE.Mesh(
    isSeeker ? new THREE.OctahedronGeometry(0.44, 0) : new THREE.IcosahedronGeometry(0.4, 0),
    coreMat,
  );
  group.add(core);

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
    roughness: 0.68,
    metalness: 0.24,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.24,
    metalness: 0.88,
  });

  const pillarGeo = new THREE.BoxGeometry(0.88, 4.5, 0.98);
  const leftPillar = new THREE.Mesh(pillarGeo, stoneMat);
  leftPillar.position.set(-2.15, 2.25, 0);
  const rightPillar = new THREE.Mesh(pillarGeo, stoneMat);
  rightPillar.position.set(2.15, 2.25, 0);
  group.add(leftPillar, rightPillar);

  const lintel = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.88, 1.18), stoneMat);
  lintel.position.set(0, 4.7, 0);
  group.add(lintel);

  const keystone = new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 0), goldMat);
  keystone.position.set(0, 5.32, 0);
  group.add(keystone);

  const ringMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.45,
    roughness: 0.22,
    metalness: 0.72,
  });

  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.78, 0.13, 12, 40), ringMat);
  outerRing.position.set(0, 2.32, 0);
  group.add(outerRing);

  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.08, 10, 36), goldMat);
  innerRing.position.set(0, 2.32, 0);
  group.add(innerRing);

  const vortexMat = new THREE.MeshBasicMaterial({
    color: 0x1e293b,
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const vortex = new THREE.Mesh(new THREE.CircleGeometry(1.65, 36), vortexMat);
  vortex.position.set(0, 2.32, 0);
  group.add(vortex);

  return { group, vortex, vortexMat, outerRing, innerRing, ringMat };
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
    emissiveIntensity: 1.45,
    roughness: 0.18,
    metalness: 0.9,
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
    emissiveIntensity: 1.6,
    roughness: 0.2,
    metalness: 0.2,
  });
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), crystalMat);
  crystal.scale.set(0.9, 1.35, 0.9);
  crystal.position.y = 0.95;
  group.add(crystal);

  return { group, crystal, crystalMat, ringMat };
}

