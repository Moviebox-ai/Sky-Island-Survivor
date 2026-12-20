# Sky Island Survivor

A browser-based 3D third-person survival adventure built with **Three.js 0.187**, **React 19**, **TypeScript**, and **Vite**. Explore ten biome-themed floating islands and the Ancient Jungle Realm, collect crystals and relics, fight biome-specific enemies, craft weapons, and reach the summit gate.

## Gameplay and rendering

- Ten distinct floating-island biomes plus the Ancient Jungle Realm.
- Deterministic procedural island heightfields with island-specific seeds, radial edge taper, and a jagged hanging-rock underside.
- Shared terrain height sampling between the rendered island mesh and player ground-support physics.
- Existing bridges, platforms, checkpoints, crystals, shrines, enemies, and portal placements retain their authored gameplay coordinates; the central traversal plateau is intentionally kept nearly level.
- Instanced foliage and biome props, existing procedural albedo/bump/roughness maps, animated sky, cloud sea, and quality-scaled shadow rendering.
- Melee combat, six enemy archetypes across both realms, inventory/crafting, persistent progress, and touch controls.
- Dynamic 9-minute day-night cycle with interpolated sky, fog, lighting and exposure, plus procedural moon and night stars.
- Deterministic biome-weighted weather (clear/cloudy/rain/storm/snow/desert dust), quality-scaled pooled particles, procedural ambience and thunder; rain/storm also reduce PBR material roughness temporarily.
- Weather gusts influence airborne gliding; selected enemies remain dormant until night; time-of-day and environment settings persist with saved journeys and restore on resume.
- Grappling hook with twenty authored island anchors, center-screen raycast targeting, curved rope, cooldown and stamina costs.
- Directional dodge roll with stamina/cooldown, dust feedback and a 0.3-second invulnerability window; stamina is shown in the HUD.
- Playgama HTML5 integration with a safe standalone browser fallback.

## Controls

- **Desktop**: WASD / Arrow Keys move · Space jump/glide · Shift sprint · Mouse drag / Q / E camera · F attack · G / Right-click grapple · Ctrl / Alt dodge · H heal · M mute · R restart · Esc / P pause.
- **Touch**: left joystick, right-side camera drag, jump, sprint, attack, grapple (Hook), dodge (Roll), and heal buttons.

## Environment settings

- **Day-night cycle**: approximately 9 real-time minutes per in-game day; cycle speed can be adjusted from 0.25x to 4x.
- **Time of day**: dynamic, dawn, midday, sunset, or midnight.
- **Weather effects**: toggle rain, snow, storm, and dust effects. Weather is weighted by biome (Frostpeak favors snow, Golden Dune favors dust, Tempest Ridge favors storms).
- **Graphics quality**: weather particle count scales down on low quality and software WebGL.

## Development

Requires Node.js compatible with the Vite 8 toolchain.

```bash
npm install
npm run dev
npm run lint
npm test
npm run build
```

The production web bundle is generated in `dist/` for HTML5/Playgama deployment. The GitHub Pages workflow also runs type-checking, unit tests, and a production build for pull requests.

## Procedural terrain

Terrain shape is deterministic from the island ID and biome. No runtime random state is used, so reloads and saved journeys keep the same island silhouettes. The center of each island remains a safe, mostly level gameplay area; terrain relief increases toward the perimeter.

## Optional CC0 texture assets

The current built-in procedural textures remain the guaranteed fallback. External CC0 PBR maps can be added without changing source code once the texture loader is enabled in a future graphics phase.

Recommended sources:
- [Poly Haven](https://polyhaven.com/textures) — CC0 materials.
- [ambientCG](https://ambientcg.com/list?category=Surface) — CC0 PBR materials.

Keep downloaded assets out of the initial game bundle unless they are compressed and size-budgeted. For larger texture sets, use Git LFS or KTX2/Basis assets rather than committing uncompressed 4K JPG maps.

Suggested layout for future material packs:

```text
public/textures/
  grass/{albedo,normal,rough,ao}.jpg
  rock/{albedo,normal,rough,ao}.jpg
  sand/{albedo,normal,rough,ao}.jpg
  snow/{albedo,normal,rough,ao}.jpg
  bark/{albedo,normal,rough,ao}.jpg
  marble/{albedo,normal,rough,ao}.jpg
  basalt/{albedo,normal,rough,ao}.jpg
  manifest.json
```

Use matching material maps from a single CC0 asset, keep their filenames consistent, and retain the source attribution/license metadata alongside the download record.

## Quality and performance

- **Low**: reduced terrain tessellation, no real-time shadows on software GL, reduced foliage/particles, and conservative DPR.
- **Medium**: balanced terrain detail, shadows where supported, and adaptive DPR.
- **High**: increased terrain/underside tessellation, higher shadow-map resolution, and denser decorative instances.

These presets describe relative rendering cost; FPS must be measured on target devices. Mid-range Android 30 FPS and flagship 60 FPS remain performance targets, not verified guarantees.

## Project structure

- `src/game/` — simulation, physics, enemy AI, combat/inventory rules, persistence, and tests.
- `src/engine/` — Three.js world, terrain generator, rendering, animation, audio, and gameplay orchestration.
- `src/components/` — React title screen, HUD, inventory, settings, outcome dialogs, and touch controls.
- `src/sdk/` — Playgama Bridge integration.

## Platform

This is a browser-based HTML5 game with touch controls. It is not a native Android Studio/Capacitor project and does not produce an APK/AAB.
