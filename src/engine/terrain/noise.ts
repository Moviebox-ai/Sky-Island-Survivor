import type { IslandDef } from '../../game/types';

function hash2(x: number, z: number, seed: number): number {
  let n = Math.imul(x | 0, 0x1f123bb5) ^ Math.imul(z | 0, 0x5f356495) ^ Math.imul(seed | 0, 0x6c8e9cf5);
  n = Math.imul(n ^ (n >>> 15), n | 1);
  n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
  return ((n ^ (n >>> 14)) >>> 0) / 4294967295;
}

function valueNoise(x: number, z: number, seed: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const sx = fx * fx * (3 - 2 * fx);
  const sz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz, seed);
  const b = hash2(ix + 1, iz, seed);
  const c = hash2(ix, iz + 1, seed);
  const d = hash2(ix + 1, iz + 1, seed);
  const ab = a + (b - a) * sx;
  const cd = c + (d - c) * sx;
  return (ab + (cd - ab) * sz) * 2 - 1;
}

export function islandTerrainSeed(island: IslandDef): number {
  let seed = Math.imul(island.id + 1, 0x45d9f3b);
  for (let i = 0; i < island.theme.length; i++) seed = Math.imul(seed ^ island.theme.charCodeAt(i), 0x45d9f3b);
  return seed >>> 0;
}

export function sampleIslandTerrainHeight(island: IslandDef, worldX: number, worldZ: number): number {
  const dx = worldX - island.x;
  const dz = worldZ - island.z;
  const radius = Math.hypot(dx, dz);
  const normalized = radius / island.radius;
  if (normalized >= 1) return 0;

  // Preserve the central traversal area and existing authored platform placements.
  const safeCore = 0.48;
  const blend = Math.max(0, Math.min(1, (normalized - safeCore) / (1 - safeCore)));
  const edge = Math.pow(Math.sin(blend * Math.PI * 0.5), 1.35);
  if (blend <= 0) return 0;

  const seed = islandTerrainSeed(island);
  const scale = island.theme === 'crags' || island.theme === 'obsidian' || island.theme === 'sanctum' ? 1.0 : 0.72;
  const px = dx / island.radius;
  const pz = dz / island.radius;
  let amplitude = 0.5;
  let frequency = 3.2;
  let fbm = 0;
  let norm = 0;
  for (let octave = 0; octave < 4; octave++) {
    fbm += valueNoise(px * frequency + seed * 0.000013, pz * frequency - seed * 0.000017, seed + octave * 1013) * amplitude;
    norm += amplitude;
    amplitude *= 0.48;
    frequency *= 2.03;
  }
  const ridged = 1 - Math.abs(valueNoise(px * 5.5 + 13, pz * 5.5 - 7, seed ^ 0x51ed));
  const themeWave = island.theme === 'desert'
    ? Math.sin((px * 2.4 + pz * 0.8) * Math.PI) * 0.16
    : island.theme === 'crags' || island.theme === 'tempest'
      ? Math.max(0, ridged - 0.45) * 0.35
      : 0;
  const height = (fbm / norm * 0.62 + themeWave) * edge * scale;
  return Math.max(-0.42, Math.min(0.42, height));
}
