# Sky Island Survivor

A browser-based 3D third-person survival adventure built with **Three.js 0.187**, **React 19**, **TypeScript**, and **Vite**. Explore ten sky-island biomes and the Ancient Jungle Realm, collect crystals and relics, fight biome-specific sentinels, craft weapons, and reach the summit portal.

## Gameplay

- **Two 10-island realms** with biome-specific terrain palettes, bridges, platforms, checkpoints, moving rafts, shrines, and updrafts.
- **Procedural island silhouettes** use deterministic, island/theme-seeded multi-octave value noise. The walkable centre stays deliberately gentle so existing routes and platform placements remain playable.
- **Terrain-aware physics** samples the same deterministic height function used to generate the rendered heightfield.
- **Combat and progression** include three Level 1 sentinel archetypes, three Ancient Jungle enemy archetypes, melee weapons, inventory, crafting, healing, and persistent journey progress.
- **Graphics scaling** includes low/medium/high presets, adaptive device-pixel-ratio scaling on touch devices, instanced foliage/cloud/particle systems, and a safe software-WebGL fallback.
- **Playgama HTML5 integration** with a standalone browser fallback.

## Controls

- **Desktop**: WASD / Arrow Keys move · Space jump/glide · Shift sprint · Mouse drag / Q / E camera · F attack · H heal · M mute · R restart · Esc / P pause.
- **Touch**: left joystick, right-side camera drag, jump, sprint, attack, and heal buttons.

## Development

Requires a current Node.js release compatible with Vite 8 and npm.

```bash
npm install
npm run dev
npm run lint
npm test
npm run build
```

The production web bundle is generated in `dist/` for HTML5/Playgama hosting. GitHub Pages deployment uses `.github/workflows/pages.yml`; keep the Vite base path configuration intact.

## Graphics and performance

- **Low**: lower terrain tessellation and vegetation density, shadows disabled on the software renderer / low preset, and reduced device pixel ratio.
- **Medium**: balanced terrain detail, standard vegetation density, PCF soft shadows where supported, and adaptive DPR on touch devices.
- **High**: denser terrain tessellation, richer scatter and higher shadow-map resolution. This preset has the highest GPU and memory cost.
- **Adaptive resolution** reduces render pixel ratio on sustained slow frames on touch devices. Software WebGL keeps shadows disabled and uses a conservative pixel ratio.
- FPS varies by browser, GPU, thermal state, screen resolution, and scene. No fixed 30/60 FPS guarantee is made without physical-device profiling.

## Terrain implementation

- `src/engine/terrain/generator.ts` contains deterministic value-noise/fBm sampling, the polar top heightfield, and the irregular tapered underside mesh.
- `src/engine/models.ts` creates the island terrain geometry and retains the existing biome material palette, underside spires, scatter, and waterfalls.
- `src/game/physics.ts` samples `sampleIslandTerrainHeight()` for island ground support; the central route remains close to the authored `yTop` values.
- Terrain seeds derive from stable island IDs and biome identifiers, not `Math.random()`, so saved journeys do not change the island shape between sessions.

## Texture assets

The current project continues to use its procedural canvas textures in `src/engine/textures.ts`; no third-party binary texture assets are required. If you add external PBR maps later, use CC0 assets from [ambientCG](https://ambientcg.com/) or [Poly Haven](https://polyhaven.com/), retain their asset IDs and license notes, and provide these maps under `public/textures/<material>/`:

```text
public/textures/
  grass/albedo.jpg
  grass/normal.jpg
  grass/rough.jpg
  grass/ao.jpg
  rock/albedo.jpg
  rock/normal.jpg
  rock/rough.jpg
  rock/ao.jpg
  sand/albedo.jpg
  sand/normal.jpg
  sand/rough.jpg
  sand/ao.jpg
  snow/albedo.jpg
  snow/normal.jpg
  snow/rough.jpg
  snow/ao.jpg
  manifest.json
```

Use tileable 1K maps for low, 2K for medium, and optional 4K maps for high. Prefer KTX2/Basis for web delivery and Git LFS for large source assets. Keep a procedural fallback whenever optional files are absent; do not make game startup depend on downloading texture assets.

## Project structure

- `src/game/` — simulation, physics, enemy AI, combat/inventory rules, persistence, and tests.
- `src/engine/` — Three.js world, procedural textures, terrain generation, rendering, animation, audio, and gameplay orchestration.
- `src/components/` — React title screen, HUD, inventory, settings, outcome dialogs, and touch controls.
- `src/sdk/` — Playgama Bridge integration.
- `.github/workflows/pages.yml` — CI checks and GitHub Pages deployment.

## Platform

This is a **browser-based HTML5 game** with touch controls. It is not a native Android Studio/Capacitor project and does not produce an APK/AAB. Native Android packaging and physical-device testing are outside this repository's current build.
