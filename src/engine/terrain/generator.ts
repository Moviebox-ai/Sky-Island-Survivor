import * as THREE from 'three';
import type { IslandDef } from '../../game/types';

/** Small deterministic value-noise field; no runtime randomness or external dependency. */
function hash2(x: number, z: number, seed: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(seed, 1442695041);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295 * 2 - 1;
}
function smooth(t: number): number { return t * t * (3 - 2 * t); }
function valueNoise(x: number, z: number, seed: number): number {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = smooth(x - ix), fz = smooth(z - iz);
  const a = hash2(ix, iz, seed), b = hash2(ix + 1, iz, seed);
  const c = hash2(ix, iz + 1, seed), d = hash2(ix + 1, iz + 1, seed);
  return THREE.MathUtils.lerp(THREE.MathUtils.lerp(a, b, fx), THREE.MathUtils.lerp(c, d, fx), fz);
}
function fbm(x: number, z: number, seed: number): number {
  let sum = 0, amp = 0.55, freq = 1, norm = 0;
  for (let octave = 0; octave < 5; octave++) {
    sum += valueNoise(x * freq, z * freq, seed + octave * 97) * amp;
    norm += amp; amp *= 0.5; freq *= 2.03;
  }
  return sum / norm;
}
function terrainAmplitude(theme: IslandDef['theme']): number {
  switch (theme) {
    case 'crags': case 'obsidian': case 'tempest': return 0.82;
    case 'desert': case 'frost': case 'starfall': return 0.62;
    case 'sanctum': case 'azure': return 0.38;
    case 'ancient_jungle': return 0.55;
    default: return 0.46;
  }
}

/** World-space deterministic ground height shared by renderer and physics. */
export function sampleIslandTerrainHeight(island: IslandDef, x: number, z: number): number {
  const dx = x - island.x, dz = z - island.z;
  const radius = Math.hypot(dx, dz);
  if (radius >= island.radius) return island.yTop - 1.25;
  const nx = dx / island.radius, nz = dz / island.radius;
  const seed = island.id * 7919 + island.theme.length * 104729;
  const edge = THREE.MathUtils.smoothstep(radius / island.radius, 0.68, 0.98);
  // Keep the central gameplay route nearly level; sculpt the perimeter and silhouette.
  const broad = fbm(nx * 2.8 + 13, nz * 2.8 - 7, seed);
  const detail = fbm(nx * 8.5 - 3, nz * 8.5 + 11, seed + 31);
  let sculpt = broad * 0.16 + detail * 0.055;
  if (island.theme === 'desert') sculpt += Math.sin((nx * 1.8 + nz * 0.7) * 9 + seed) * 0.08;
  if (island.theme === 'crags' || island.theme === 'tempest') sculpt += Math.abs(broad) * 0.14;
  const interior = (1 - edge) * sculpt * 0.16;
  const rim = edge * (fbm(nx * 5, nz * 5, seed + 71) * terrainAmplitude(island.theme) + 0.18);
  const taper = THREE.MathUtils.smoothstep(radius / island.radius, 0.86, 1) * -0.72;
  return island.yTop + interior + rim + taper;
}

/** Polar heightfield with radial taper; segment count scales with the quality preset. */
export function createIslandTerrainGeometry(
  island: IslandDef,
  radialSegments: number,
  rings = Math.max(10, Math.floor(radialSegments * 0.62)),
): THREE.BufferGeometry {
  const positions: number[] = [0, 0, 0];
  const uvs: number[] = [0.5, 0.5];
  const indices: number[] = [];
  for (let ring = 1; ring <= rings; ring++) {
    const r = ring / rings;
    for (let segment = 0; segment < radialSegments; segment++) {
      const angle = segment / radialSegments * Math.PI * 2;
      const nx = Math.cos(angle) * r, nz = Math.sin(angle) * r;
      const x = island.x + nx * island.radius, z = island.z + nz * island.radius;
      positions.push(nx * island.radius, sampleIslandTerrainHeight(island, x, z) - island.yTop, nz * island.radius);
      uvs.push(0.5 + nx * 0.5, 0.5 + nz * 0.5);
    }
  }
  for (let segment = 0; segment < radialSegments; segment++) {
    const next = (segment + 1) % radialSegments;
    indices.push(0, 1 + segment, 1 + next);
  }
  for (let ring = 1; ring < rings; ring++) {
    const inner = 1 + (ring - 1) * radialSegments;
    const outer = 1 + ring * radialSegments;
    for (let segment = 0; segment < radialSegments; segment++) {
      const next = (segment + 1) % radialSegments;
      indices.push(inner + segment, outer + segment, outer + next);
      indices.push(inner + segment, outer + next, inner + next);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

/** Irregular tapered underside mesh replaces the old cylindrical cliff wall. */
export function createIslandUndersideGeometry(
  island: IslandDef,
  radialSegments: number,
  rings = 9,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const seed = island.id * 7919 + island.theme.length * 104729 + 503;
  for (let ring = 0; ring <= rings; ring++) {
    const t = ring / rings;
    const baseRadius = island.radius * (0.985 - t * 0.76);
    const y = -0.35 - t * Math.max(4, island.depth - 0.4);
    for (let segment = 0; segment < radialSegments; segment++) {
      const angle = segment / radialSegments * Math.PI * 2;
      const angular = valueNoise(Math.cos(angle) * 3 + t * 4, Math.sin(angle) * 3 - t * 5, seed);
      const fine = valueNoise(Math.cos(angle) * 9, Math.sin(angle) * 9, seed + 19);
      const radius = baseRadius * (1 + angular * 0.075 + fine * 0.035);
      const verticalBreak = t > 0.55 ? Math.abs(angular) * t * 1.1 : 0;
      positions.push(Math.cos(angle) * radius, y - verticalBreak, Math.sin(angle) * radius);
      uvs.push(segment / radialSegments * 4, t * 3);
    }
  }
  for (let ring = 0; ring < rings; ring++) {
    const row = ring * radialSegments, nextRow = (ring + 1) * radialSegments;
    for (let segment = 0; segment < radialSegments; segment++) {
      const next = (segment + 1) % radialSegments;
      indices.push(row + segment, nextRow + segment, nextRow + next);
      indices.push(row + segment, nextRow + next, row + next);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}
