import React, { useEffect, useRef } from 'react';
import type { MiniMapSnapshot } from '../game/types';
import { isMapCellExplored } from '../game/minimap';

interface MiniMapProps {
  snapshot: MiniMapSnapshot;
  expanded?: boolean;
  onOpen?: () => void;
}

const POINT_COLORS: Record<string, string> = {
  crystal: '#38bdf8',
  relic: '#facc15',
  checkpoint: '#34d399',
  shrine: '#c084fc',
  enemy: '#fb7185',
  boss: '#a78bfa',
};

export const MiniMap: React.FC<MiniMapProps> = ({ snapshot, expanded = false, onOpen }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    const width = canvas.width;
    const height = canvas.height;
    const centerX = width / 2;
    const centerY = height / 2;
    const bounds = snapshot.bounds;
    const worldScale = expanded
      ? Math.min((width - 56) / Math.max(1, bounds.maxX - bounds.minX), (height - 56) / Math.max(1, bounds.maxZ - bounds.minZ))
      : Math.min(width, height) / 105;
    context.clearRect(0, 0, width, height);
    context.fillStyle = '#071426';
    context.fillRect(0, 0, width, height);

    const mapPoint = (x: number, z: number): { x: number; y: number } => {
      if (expanded) {
        const padding = 28;
        const worldWidth = Math.max(1, bounds.maxX - bounds.minX);
        const worldDepth = Math.max(1, bounds.maxZ - bounds.minZ);
        const scale = Math.min((width - padding * 2) / worldWidth, (height - padding * 2) / worldDepth);
        return {
          x: centerX + (x - (bounds.minX + bounds.maxX) / 2) * scale,
          y: centerY + (z - (bounds.minZ + bounds.maxZ) / 2) * scale,
        };
      }
      const dx = x - snapshot.playerX;
      const dz = z - snapshot.playerZ;
      const angle = -snapshot.cameraYaw;
      const rotatedX = dx * Math.cos(angle) - dz * Math.sin(angle);
      const rotatedZ = dx * Math.sin(angle) + dz * Math.cos(angle);
      const scale = Math.min(width, height) / 105;
      return { x: centerX + rotatedX * scale, y: centerY + rotatedZ * scale };
    };

    // Revealed map cells provide a persistent low-opacity fog-of-war layer.
    const grid = 32;
    const cellWidth = (bounds.maxX - bounds.minX) / grid;
    const cellDepth = (bounds.maxZ - bounds.minZ) / grid;
    context.fillStyle = 'rgba(56, 189, 248, 0.12)';
    for (const index of snapshot.exploredCells) {
      const cellX = index % grid;
      const cellY = Math.floor(index / grid);
      const worldX = bounds.minX + (cellX + 0.5) * cellWidth;
      const worldZ = bounds.minZ + (cellY + 0.5) * cellDepth;
      const p = mapPoint(worldX, worldZ);
      const edge = mapPoint(worldX + cellWidth, worldZ + cellDepth);
      const rectWidth = Math.max(1, Math.abs(edge.x - p.x));
      const rectHeight = Math.max(1, Math.abs(edge.y - p.y));
      context.fillRect(p.x - rectWidth / 2, p.y - rectHeight / 2, rectWidth, rectHeight);
    }

    for (const island of snapshot.islands) {
      const center = mapPoint(island.x, island.z);
      const radius = Math.max(2, island.radius * worldScale);
      const explored = expanded || island.id === snapshot.currentIslandId || snapshot.exploredCells.some((index) => {
        const cellX = index % grid;
        const cellY = Math.floor(index / grid);
        const worldX = bounds.minX + (cellX + 0.5) * cellWidth;
        const worldZ = bounds.minZ + (cellY + 0.5) * cellDepth;
        return Math.hypot(worldX - island.x, worldZ - island.z) <= island.radius;
      });
      if (!explored) continue;
      context.beginPath();
      context.arc(center.x, center.y, radius, 0, Math.PI * 2);
      context.fillStyle = island.id === snapshot.currentIslandId ? 'rgba(14, 116, 144, 0.58)' : 'rgba(71, 85, 105, 0.48)';
      context.fill();
      context.strokeStyle = island.id === snapshot.currentIslandId ? '#67e8f9' : 'rgba(148, 163, 184, 0.55)';
      context.lineWidth = expanded ? 2 : 1;
      context.stroke();
      if (expanded) {
        context.fillStyle = '#e2e8f0';
        context.font = '11px sans-serif';
        context.textAlign = 'center';
        context.fillText(island.name, center.x, center.y - radius - 6);
      }
    }

    for (const point of snapshot.points) {
      if (point.collected) continue;
      if (!expanded && !isMapCellExplored(snapshot.exploredCells, point.x, point.z, bounds)) continue;
      const distance = Math.hypot(point.x - snapshot.playerX, point.z - snapshot.playerZ);
      if (!expanded && distance > 48) continue;
      const p = mapPoint(point.x, point.z);
      if (p.x < 0 || p.x > width || p.y < 0 || p.y > height) continue;
      context.fillStyle = POINT_COLORS[point.kind] ?? '#e2e8f0';
      context.beginPath();
      const radius = point.kind === 'boss' ? 4.5 : expanded ? 3.5 : 2.7;
      context.arc(p.x, p.y, radius, 0, Math.PI * 2);
      context.fill();
      if (point.kind === 'boss') {
        context.strokeStyle = '#ddd6fe';
        context.lineWidth = 1.5;
        context.stroke();
      }
    }

    const player = expanded ? mapPoint(snapshot.playerX, snapshot.playerZ) : { x: centerX, y: centerY };
    const arrowAngle = snapshot.playerYaw - (expanded ? 0 : snapshot.cameraYaw);
    context.save();
    context.translate(player.x, player.y);
    context.rotate(arrowAngle);
    context.beginPath();
    context.moveTo(0, -8);
    context.lineTo(5.5, 6);
    context.lineTo(0, 3.5);
    context.lineTo(-5.5, 6);
    context.closePath();
    context.fillStyle = '#f8fafc';
    context.fill();
    context.strokeStyle = '#0f172a';
    context.lineWidth = 1.5;
    context.stroke();
    context.restore();

    if (!expanded) {
      context.strokeStyle = 'rgba(186, 230, 253, 0.22)';
      context.lineWidth = 1;
      context.beginPath();
      context.arc(centerX, centerY, width * 0.47, 0, Math.PI * 2);
      context.stroke();
    }
  }, [snapshot, expanded]);

  const canvas = <canvas ref={canvasRef} width={expanded ? 640 : 160} height={expanded ? 640 : 160} className="block h-full w-full" />;

  if (expanded) return canvas;
  return (
    <button type="button" onClick={onOpen} aria-label="Open full world map" title="Tap to open world map" className="relative block h-28 w-28 overflow-hidden rounded-xl border border-cyan-200/30 bg-slate-950/80 shadow-xl pointer-events-auto sm:h-36 sm:w-36">
      {canvas}
      <span className="absolute bottom-1 left-0 right-0 text-center text-[8px] font-bold tracking-widest text-sky-100/80">WORLD MAP</span>
    </button>
  );
};
