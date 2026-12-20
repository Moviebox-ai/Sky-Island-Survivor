import type { EnemySpawnDef } from './types';

/** Night-only encounters are inactive rather than invisible attackers during daylight. */
export function isEnemySpawnActive(spawn: Pick<EnemySpawnDef, 'nightOnly'>, isNight: boolean): boolean {
  return !spawn.nightOnly || isNight;
}
