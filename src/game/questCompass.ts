export interface QuestPlayerPosition { x: number; z: number; cameraYaw: number; }
export interface QuestObjective { id: string; label: string; x: number; z: number; kind: 'crystal' | 'portal' | 'checkpoint' | 'boss' | 'relic'; }
export interface QuestCompassReading { objective: QuestObjective | null; distance: number; relativeBearing: number; }

export function selectNearestObjective(
  player: { x: number; z: number },
  objectives: QuestObjective[],
): QuestObjective | null {
  let nearest: QuestObjective | null = null;
  let nearestDistance = Number.POSITIVE_INFINITY;
  for (const objective of objectives) {
    const distance = Math.hypot(objective.x - player.x, objective.z - player.z);
    if (distance < nearestDistance) {
      nearest = objective;
      nearestDistance = distance;
    }
  }
  return nearest;
}

export function resolveQuestCompass(
  player: QuestPlayerPosition,
  objectives: QuestObjective[],
): QuestCompassReading {
  const objective = selectNearestObjective(player, objectives);
  if (!objective) return { objective: null, distance: 0, relativeBearing: 0 };
  const dx = objective.x - player.x;
  const dz = objective.z - player.z;
  const angle = Math.atan2(dx, -dz);
  const delta = angle - player.cameraYaw;
  const relativeBearing = Math.atan2(Math.sin(delta), Math.cos(delta));
  return { objective, distance: Math.hypot(dx, dz), relativeBearing };
}
