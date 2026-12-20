export const GRAPPLE_MAX_RANGE = 26;
export const GRAPPLE_MIN_RANGE = 3;
export const GRAPPLE_COOLDOWN = 2.4;
export const GRAPPLE_STAMINA_COST = 22;
export const GRAPPLE_ACCELERATION = 22;
export const GRAPPLE_MAX_SPEED = 20;

export interface GrappleAnchor {
  id: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  kind: 'island' | 'pillar' | 'tree' | 'floating_rock' | 'ring';
  enabled: boolean;
}

export interface GrappleVector {
  x: number;
  y: number;
  z: number;
}

export interface GrappleState {
  active: boolean;
  anchorId: string | null;
  cooldown: number;
  ropeLength: number;
}

export const EMPTY_GRAPPLE_STATE: GrappleState = {
  active: false, anchorId: null, cooldown: 0, ropeLength: 0,
};

export interface GrappleStartResult {
  state: GrappleState;
  stamina: number;
  started: boolean;
  reason: 'started' | 'cooldown' | 'stamina' | 'range' | 'invalid_anchor';
}

export function distance3D(a: GrappleVector, b: GrappleVector): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

export function beginGrapple(
  player: GrappleVector,
  anchor: GrappleAnchor | null,
  state: GrappleState,
  stamina: number,
  maxRange = GRAPPLE_MAX_RANGE,
  cooldownSeconds = GRAPPLE_COOLDOWN,
): GrappleStartResult {
  if (state.cooldown > 0 || state.active) return { state: { ...state }, stamina, started: false, reason: 'cooldown' };
  if (stamina < GRAPPLE_STAMINA_COST) return { state: { ...state }, stamina, started: false, reason: 'stamina' };
  if (!anchor || !anchor.enabled || !anchor.id) return { state: { ...state }, stamina, started: false, reason: 'invalid_anchor' };
  const distance = distance3D(player, anchor);
  const safeRange = Math.max(GRAPPLE_MIN_RANGE, Math.min(40, Number.isFinite(maxRange) ? maxRange : GRAPPLE_MAX_RANGE));
  if (distance < GRAPPLE_MIN_RANGE || distance > safeRange) {
    return { state: { ...state }, stamina, started: false, reason: 'range' };
  }
  return {
    state: { active: true, anchorId: anchor.id, cooldown: Math.max(0.25, Math.min(10, cooldownSeconds)), ropeLength: distance },
    stamina: stamina - GRAPPLE_STAMINA_COST,
    started: true,
    reason: 'started',
  };
}

/** Pull acceleration is bounded and deterministic; callers integrate velocity/position. */
export function computeGrappleAcceleration(
  player: GrappleVector,
  anchor: GrappleVector,
  strength = GRAPPLE_ACCELERATION,
): GrappleVector {
  const dx = anchor.x - player.x;
  const dy = anchor.y - player.y;
  const dz = anchor.z - player.z;
  const length = Math.max(0.001, Math.hypot(dx, dy, dz));
  const force = Math.max(0, Math.min(1, strength / GRAPPLE_ACCELERATION)) * GRAPPLE_ACCELERATION;
  return { x: dx / length * force, y: dy / length * force, z: dz / length * force };
}

export function stepGrappleState(state: GrappleState, dt: number): GrappleState {
  return {
    ...state,
    cooldown: Math.max(0, state.cooldown - Math.max(0, Math.min(0.1, dt))),
  };
}

export function clampGrappleVelocity(velocity: GrappleVector, maxSpeed = GRAPPLE_MAX_SPEED): GrappleVector {
  const speed = Math.hypot(velocity.x, velocity.y, velocity.z);
  if (speed <= maxSpeed || speed === 0) return { ...velocity };
  const scale = maxSpeed / speed;
  return { x: velocity.x * scale, y: velocity.y * scale, z: velocity.z * scale };
}
