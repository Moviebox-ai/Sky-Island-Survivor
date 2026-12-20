export const MAP_GRID_SIZE = 32;

export interface MapBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface MapIslandPoint {
  id: number;
  name: string;
  x: number;
  z: number;
  radius: number;
}

export type MapPointKind = 'crystal' | 'relic' | 'checkpoint' | 'shrine' | 'enemy' | 'boss';

export interface MapPoint {
  id: string;
  x: number;
  z: number;
  kind: MapPointKind;
  collected?: boolean;
}

export interface MiniMapSnapshot {
  level: number;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  cameraYaw: number;
  currentIslandId: number;
  bounds: MapBounds;
  islands: MapIslandPoint[];
  points: MapPoint[];
  exploredCells: number[];
}

export interface MapExplorationState {
  version: 1;
  levelOneCells: number[];
  levelTwoCells: number[];
}

export function createMapExplorationState(): MapExplorationState {
  return { version: 1, levelOneCells: [], levelTwoCells: [] };
}

export function normalizeMapExplorationState(value: unknown): MapExplorationState {
  const fallback = createMapExplorationState();
  if (!value || typeof value !== 'object') return fallback;
  const raw = value as Partial<MapExplorationState>;
  const normalizeCells = (cells: unknown): number[] => Array.isArray(cells)
    ? [...new Set(cells.filter((cell): cell is number => typeof cell === 'number' && Number.isInteger(cell) && cell >= 0 && cell < MAP_GRID_SIZE * MAP_GRID_SIZE))]
    : [];
  return {
    version: 1,
    levelOneCells: normalizeCells(raw.levelOneCells),
    levelTwoCells: normalizeCells(raw.levelTwoCells),
  };
}

export function getMapBounds(islands: MapIslandPoint[]): MapBounds {
  if (islands.length === 0) return { minX: -1, maxX: 1, minZ: -1, maxZ: 1 };
  return {
    minX: Math.min(...islands.map((island) => island.x - island.radius)),
    maxX: Math.max(...islands.map((island) => island.x + island.radius)),
    minZ: Math.min(...islands.map((island) => island.z - island.radius)),
    maxZ: Math.max(...islands.map((island) => island.z + island.radius)),
  };
}

export function worldToMapCell(x: number, z: number, bounds: MapBounds): { x: number; y: number; index: number } {
  const width = Math.max(0.001, bounds.maxX - bounds.minX);
  const depth = Math.max(0.001, bounds.maxZ - bounds.minZ);
  const cellX = Math.max(0, Math.min(MAP_GRID_SIZE - 1, Math.floor(((x - bounds.minX) / width) * MAP_GRID_SIZE)));
  const cellY = Math.max(0, Math.min(MAP_GRID_SIZE - 1, Math.floor(((z - bounds.minZ) / depth) * MAP_GRID_SIZE)));
  return { x: cellX, y: cellY, index: cellY * MAP_GRID_SIZE + cellX };
}

export function isMapCellExplored(cells: number[], x: number, z: number, bounds: MapBounds): boolean {
  return cells.includes(worldToMapCell(x, z, bounds).index);
}

/** Marks a small 3x3 cell neighborhood; returns the original object when no cell changed. */
export function revealMapArea(
  state: MapExplorationState,
  level: number,
  x: number,
  z: number,
  bounds: MapBounds,
  radiusCells = 1,
): { state: MapExplorationState; changed: boolean } {
  const current = level === 2 ? state.levelTwoCells : state.levelOneCells;
  const center = worldToMapCell(x, z, bounds);
  const next = new Set(current);
  const radius = Math.max(0, Math.min(3, Math.floor(radiusCells)));
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      const cx = center.x + dx;
      const cy = center.y + dy;
      if (cx < 0 || cy < 0 || cx >= MAP_GRID_SIZE || cy >= MAP_GRID_SIZE) continue;
      next.add(cy * MAP_GRID_SIZE + cx);
    }
  }
  if (next.size === current.length) return { state, changed: false };
  const cells = [...next].sort((a, b) => a - b);
  return {
    state: level === 2
      ? { ...state, levelTwoCells: cells }
      : { ...state, levelOneCells: cells },
    changed: true,
  };
}
