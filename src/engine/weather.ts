export type WeatherKind = 'clear' | 'cloudy' | 'rain' | 'storm' | 'snow' | 'dust';

export interface WeatherState {
  kind: WeatherKind;
  intensity: number;
  windX: number;
  windZ: number;
  visibility: number;
  wetness: number;
  lightningChancePerSecond: number;
}

export type WeatherBiome = 'meadow' | 'crags' | 'blossom' | 'azure' | 'desert' | 'frost' | 'obsidian' | 'tempest' | 'starfall' | 'sanctum' | 'ancient_jungle';

const BASE: Record<WeatherKind, Omit<WeatherState, 'kind'>> = {
  clear: { intensity: 0, windX: 0.3, windZ: 0.2, visibility: 1, wetness: 0, lightningChancePerSecond: 0 },
  cloudy: { intensity: 0.35, windX: 1.2, windZ: 0.8, visibility: 0.86, wetness: 0, lightningChancePerSecond: 0 },
  rain: { intensity: 0.62, windX: 2.2, windZ: 1.5, visibility: 0.72, wetness: 0.7, lightningChancePerSecond: 0 },
  storm: { intensity: 1, windX: 5.5, windZ: 3.8, visibility: 0.52, wetness: 1, lightningChancePerSecond: 0.075 },
  snow: { intensity: 0.72, windX: 1.5, windZ: 1.1, visibility: 0.76, wetness: 0.12, lightningChancePerSecond: 0 },
  dust: { intensity: 0.58, windX: 3.8, windZ: 2.1, visibility: 0.58, wetness: 0, lightningChancePerSecond: 0 },
};

const BIOME_BIAS: Record<WeatherBiome, Partial<Record<WeatherKind, number>>> = {
  meadow: { clear: 5, cloudy: 2, rain: 1 },
  crags: { clear: 2, cloudy: 3, rain: 2 },
  blossom: { clear: 4, cloudy: 2, rain: 1 },
  azure: { clear: 3, cloudy: 3, rain: 1 },
  desert: { clear: 4, dust: 4, cloudy: 1 },
  frost: { clear: 2, cloudy: 2, snow: 6 },
  obsidian: { clear: 2, cloudy: 3, rain: 2 },
  tempest: { cloudy: 3, rain: 2, storm: 6 },
  starfall: { clear: 4, cloudy: 2, storm: 1 },
  sanctum: { clear: 5, cloudy: 2 },
  ancient_jungle: { cloudy: 3, rain: 4, storm: 1 },
};

const KINDS = Object.keys(BASE) as WeatherKind[];

/** Stable weighted weather selection; no Math.random so saves/replays are deterministic. */
export function chooseWeather(biome: WeatherBiome, seed: number): WeatherState {
  const weights = BIOME_BIAS[biome] ?? BIOME_BIAS.meadow;
  const total = KINDS.reduce((sum, kind) => sum + (weights[kind] ?? 0), 0);
  const normalizedSeed = Number.isFinite(seed) ? seed : 0;
  const unit = Math.abs(Math.sin(normalizedSeed * 12.9898 + 78.233) * 43758.5453) % 1;
  let cursor = unit * total;
  let selected: WeatherKind = 'clear';
  for (const kind of KINDS) {
    cursor -= weights[kind] ?? 0;
    if (cursor <= 0) {
      selected = kind;
      break;
    }
  }
  return { kind: selected, ...BASE[selected] };
}

export function sampleWeather(kind: WeatherKind, intensity = 1): WeatherState {
  const base = BASE[kind];
  const amount = Math.max(0, Math.min(1, Number.isFinite(intensity) ? intensity : 1));
  return {
    kind,
    intensity: base.intensity * amount,
    windX: base.windX * amount,
    windZ: base.windZ * amount,
    visibility: 1 - (1 - base.visibility) * amount,
    wetness: base.wetness * amount,
    lightningChancePerSecond: base.lightningChancePerSecond * amount,
  };
}

export function hasWeatherImpact(kind: WeatherKind): boolean {
  return kind === 'storm' || kind === 'rain' || kind === 'snow' || kind === 'dust';
}
