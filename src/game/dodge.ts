export const DODGE_DURATION = 0.52;
export const DODGE_IFRAME_DURATION = 0.3;
export const DODGE_COOLDOWN = 1.35;
export const DODGE_STAMINA_COST = 26;
export const DODGE_SPEED = 15.5;

export interface DodgeState {
  timer: number;
  cooldown: number;
  iframeTimer: number;
  directionX: number;
  directionZ: number;
}

export const EMPTY_DODGE_STATE: DodgeState = {
  timer: 0, cooldown: 0, iframeTimer: 0, directionX: 0, directionZ: -1,
};

export interface DodgeStartResult {
  state: DodgeState;
  stamina: number;
  started: boolean;
}

/** Converts camera-relative movement into a normalized world-space roll direction. */
export function resolveDodgeDirection(moveX: number, moveZ: number, cameraYaw: number, fallbackYaw: number): { x: number; z: number } {
  const length = Math.hypot(moveX, moveZ);
  if (length < 0.08) return { x: -Math.sin(fallbackYaw), z: -Math.cos(fallbackYaw) };
  const x = moveX / length;
  const z = moveZ / length;
  return {
    x: x * Math.cos(cameraYaw) - z * Math.sin(cameraYaw),
    z: -x * Math.sin(cameraYaw) - z * Math.cos(cameraYaw),
  };
}

export function startDodge(
  state: DodgeState,
  stamina: number,
  moveX: number,
  moveZ: number,
  cameraYaw: number,
  playerYaw: number,
): DodgeStartResult {
  if (state.cooldown > 0 || state.timer > 0 || stamina < DODGE_STAMINA_COST) {
    return { state: { ...state }, stamina, started: false };
  }
  const direction = resolveDodgeDirection(moveX, moveZ, cameraYaw, playerYaw);
  return {
    state: {
      timer: DODGE_DURATION,
      cooldown: DODGE_COOLDOWN,
      iframeTimer: DODGE_IFRAME_DURATION,
      directionX: direction.x,
      directionZ: direction.z,
    },
    stamina: stamina - DODGE_STAMINA_COST,
    started: true,
  };
}

export function stepDodge(state: DodgeState, dt: number): DodgeState {
  const delta = Math.max(0, Math.min(0.1, Number.isFinite(dt) ? dt : 0));
  return {
    ...state,
    timer: Math.max(0, state.timer - delta),
    cooldown: Math.max(0, state.cooldown - delta),
    iframeTimer: Math.max(0, state.iframeTimer - delta),
  };
}

export function isDodgeInvulnerable(state: DodgeState): boolean {
  return state.iframeTimer > 0;
}
