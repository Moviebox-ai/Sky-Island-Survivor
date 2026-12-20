import * as THREE from 'three';
import type { GraphicsQuality } from '../game/types';
import type { WeatherState } from './weather';

/** One draw-call particle field with deterministic respawns and a bounded CPU update. */
export class WeatherParticleField {
  private readonly points: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>;
  private readonly positions: Float32Array;
  private readonly velocities: Float32Array;
  private readonly count: number;
  private readonly radius = 22;
  private elapsed = 0;

  constructor(scene: THREE.Scene, quality: GraphicsQuality, softwareGl: boolean) {
    this.count = softwareGl || quality === 'low' ? 72 : quality === 'medium' ? 150 : 240;
    this.positions = new Float32Array(this.count * 3);
    this.velocities = new Float32Array(this.count);
    for (let i = 0; i < this.count; i++) {
      const seed = i + 1;
      this.positions[i * 3] = (Math.sin(seed * 12.9898) * 43758.5453 % 1) * this.radius;
      this.positions[i * 3 + 1] = ((Math.sin(seed * 78.233) * 19341.17 % 1) + 1) * 13;
      this.positions[i * 3 + 2] = (Math.sin(seed * 39.425) * 17321.71 % 1) * this.radius;
      this.velocities[i] = 0.7 + (Math.abs(Math.sin(seed * 4.17)) * 0.9);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3).setUsage(THREE.DynamicDrawUsage));
    const material = new THREE.PointsMaterial({
      color: 0xe5f4ff,
      size: quality === 'high' ? 0.13 : 0.1,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this.points = new THREE.Points(geometry, material);
    this.points.frustumCulled = false;
    this.points.visible = false;
    scene.add(this.points);
  }

  update(dt: number, origin: { x: number; y: number; z: number }, weather: WeatherState): void {
    this.elapsed += dt;
    const active = weather.kind === 'rain' || weather.kind === 'storm' || weather.kind === 'snow' || weather.kind === 'dust';
    this.points.visible = active && weather.intensity > 0.02;
    if (!this.points.visible) return;

    const position = this.points.geometry.getAttribute('position') as THREE.BufferAttribute;
    const material = this.points.material;
    material.color.setHex(weather.kind === 'dust' ? 0xd9b77c : weather.kind === 'snow' ? 0xeaf7ff : 0xb8dfff);
    material.opacity = weather.kind === 'storm' ? 0.82 : 0.62;
    for (let i = 0; i < this.count; i++) {
      const offset = i * 3;
      const fallSpeed = weather.kind === 'snow' ? 2.1 : weather.kind === 'dust' ? 0.8 : 13;
      this.positions[offset] += weather.windX * dt + Math.sin(this.elapsed + i) * dt * 0.18;
      this.positions[offset + 1] -= fallSpeed * this.velocities[i] * Math.max(0.2, weather.intensity) * dt;
      this.positions[offset + 2] += weather.windZ * dt;
      const dx = this.positions[offset] - origin.x;
      const dz = this.positions[offset + 2] - origin.z;
      if (this.positions[offset + 1] < origin.y - 2 || Math.abs(dx) > this.radius || Math.abs(dz) > this.radius) {
        this.positions[offset] = origin.x + Math.sin((i + 1) * 12.9898 + this.elapsed) * this.radius;
        this.positions[offset + 1] = origin.y + 8 + (Math.abs(Math.sin(i * 2.13 + this.elapsed)) * 10);
        this.positions[offset + 2] = origin.z + Math.cos((i + 1) * 7.17 + this.elapsed) * this.radius;
      }
    }
    position.needsUpdate = true;
    this.points.geometry.computeBoundingSphere();
  }

  dispose(): void {
    this.points.removeFromParent();
    this.points.geometry.dispose();
    this.points.material.dispose();
  }
}
