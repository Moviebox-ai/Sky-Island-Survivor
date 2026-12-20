export interface EnvironmentPalette {
  zenith: number;
  midSky: number;
  horizon: number;
  sunGlow: number;
  fog: number;
  fogDensity: number;
  sunIntensity: number;
  hemisphereIntensity: number;
  exposure: number;
}

export interface EnvironmentCycleConfig {
  cycleDurationSeconds: number;
  speed: number;
  fixedTime: number | null;
}

export interface EnvironmentCycleState {
  timeOfDay: number;
  sunElevation: number;
  sunAzimuth: number;
  isNight: boolean;
  moonVisibility: number;
  starVisibility: number;
  palette: EnvironmentPalette;
}

export const DEFAULT_ENVIRONMENT_CYCLE: EnvironmentCycleConfig = {
  cycleDurationSeconds: 540,
  speed: 1,
  fixedTime: null,
};

const KEYFRAMES: Array<{ time: number; palette: EnvironmentPalette }> = [
  { time: 0, palette: { zenith: 0x08152f, midSky: 0x172b50, horizon: 0x6d5269, sunGlow: 0xf08a68, fog: 0x26334f, fogDensity: 0.0014, sunIntensity: 0.08, hemisphereIntensity: 0.28, exposure: 0.78 } },
  { time: 0.20, palette: { zenith: 0x173b78, midSky: 0x4d83bd, horizon: 0xf1a77e, sunGlow: 0xffc18d, fog: 0x9e9ab0, fogDensity: 0.0008, sunIntensity: 1.55, hemisphereIntensity: 0.92, exposure: 0.98 } },
  { time: 0.50, palette: { zenith: 0x134fb5, midSky: 0x479df0, horizon: 0xd2ecff, sunGlow: 0xfff1c9, fog: 0x9bd1fa, fogDensity: 0.0006, sunIntensity: 2.6, hemisphereIntensity: 1.16, exposure: 1.07 } },
  { time: 0.78, palette: { zenith: 0x3a326e, midSky: 0x9a648d, horizon: 0xf0a078, sunGlow: 0xffa16e, fog: 0xb47d86, fogDensity: 0.001, sunIntensity: 1.25, hemisphereIntensity: 0.78, exposure: 0.96 } },
  { time: 1, palette: { zenith: 0x08152f, midSky: 0x172b50, horizon: 0x6d5269, sunGlow: 0xf08a68, fog: 0x26334f, fogDensity: 0.0014, sunIntensity: 0.08, hemisphereIntensity: 0.28, exposure: 0.78 } },
];

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

function mixHex(a: number, b: number, t: number): number {
  const channel = (shift: number) => Math.round(lerp((a >> shift) & 255, (b >> shift) & 255, t));
  return (channel(16) << 16) | (channel(8) << 8) | channel(0);
}

function interpolatePalette(time: number): EnvironmentPalette {
  let left = KEYFRAMES[0];
  let right = KEYFRAMES[KEYFRAMES.length - 1];
  for (let i = 0; i < KEYFRAMES.length - 1; i++) {
    if (time >= KEYFRAMES[i].time && time <= KEYFRAMES[i + 1].time) {
      left = KEYFRAMES[i];
      right = KEYFRAMES[i + 1];
      break;
    }
  }
  const span = Math.max(0.0001, right.time - left.time);
  const t = clamp01((time - left.time) / span);
  const a = left.palette;
  const b = right.palette;
  return {
    zenith: mixHex(a.zenith, b.zenith, t),
    midSky: mixHex(a.midSky, b.midSky, t),
    horizon: mixHex(a.horizon, b.horizon, t),
    sunGlow: mixHex(a.sunGlow, b.sunGlow, t),
    fog: mixHex(a.fog, b.fog, t),
    fogDensity: lerp(a.fogDensity, b.fogDensity, t),
    sunIntensity: lerp(a.sunIntensity, b.sunIntensity, t),
    hemisphereIntensity: lerp(a.hemisphereIntensity, b.hemisphereIntensity, t),
    exposure: lerp(a.exposure, b.exposure, t),
  };
}

/** Pure clock sampler. Time is normalized to [0, 1), where 0 is midnight. */
export function sampleEnvironmentCycle(
  elapsedSeconds: number,
  config: EnvironmentCycleConfig = DEFAULT_ENVIRONMENT_CYCLE,
): EnvironmentCycleState {
  const duration = Math.max(60, Number.isFinite(config.cycleDurationSeconds) ? config.cycleDurationSeconds : 540);
  const speed = Math.max(0.05, Math.min(8, Number.isFinite(config.speed) ? config.speed : 1));
  const timeOfDay = config.fixedTime === null
    ? ((Math.max(0, elapsedSeconds) * speed / duration) % 1)
    : clamp01(config.fixedTime);
  const angle = timeOfDay * Math.PI * 2 - Math.PI / 2;
  const sunElevation = Math.sin(angle);
  const sunAzimuth = timeOfDay * Math.PI * 2;
  const isNight = sunElevation < -0.12;
  const twilight = clamp01((0.12 - sunElevation) / 0.5);
  return {
    timeOfDay,
    sunElevation,
    sunAzimuth,
    isNight,
    moonVisibility: isNight ? clamp01((-sunElevation + 0.12) / 0.7) : 0,
    starVisibility: isNight ? clamp01((-sunElevation - 0.05) / 0.55) : 0,
    palette: interpolatePalette(timeOfDay),
  };
}

export function normalizeTimeOfDay(value: unknown, fallback = 0.28): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? ((value % 1) + 1) % 1
    : fallback;
}
