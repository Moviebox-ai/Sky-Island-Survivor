# Sky Island Survivor

A browser-based 3D third-person survival adventure built with **Three.js 0.187**, **React 19**, **TypeScript**, and **Vite**. Explore ten biome-themed floating islands and the Ancient Jungle Realm, collect crystals and relics, fight biome-specific enemies, craft weapons, and reach the summit gate.

## Gameplay and rendering

- Ten distinct floating-island biomes plus the Ancient Jungle Realm.
- Deterministic procedural island heightfields with island-specific seeds, radial edge taper, and a jagged hanging-rock underside.
- Shared terrain height sampling between the rendered island mesh and player ground-support physics.
- Existing bridges, platforms, checkpoints, crystals, shrines, enemies, and portal placements retain their authored gameplay coordinates; the central traversal plateau is intentionally kept nearly level.
- Instanced foliage and biome props, existing procedural albedo/bump/roughness maps, animated sky, cloud sea, and quality-scaled shadow rendering.
- Melee combat, six enemy archetypes across both realms, the telegraphed Sky Warden boss encounter, inventory/crafting, persistent progress, and touch controls.
- Dynamic 9-minute day-night cycle with interpolated sky, fog, lighting and exposure, plus procedural moon and night stars.
- Deterministic biome-weighted weather (clear/cloudy/rain/storm/snow/desert dust), quality-scaled pooled particles, procedural ambience and thunder; rain/storm also reduce PBR material roughness temporarily.
- Weather gusts influence airborne gliding; selected enemies remain dormant until night; time-of-day and environment settings persist with saved journeys and restore on resume.
- Grappling hook with twenty authored island anchors, center-screen raycast targeting, curved rope, cooldown and stamina costs.
- Directional dodge roll with stamina/cooldown, dust feedback and a 0.3-second invulnerability window; stamina is shown in the HUD.
- XP progression from enemies, crystals, relics, boss and quest milestones; player levels 1–30 with one skill point per level.
- An 18-node skill tree across Warrior, Explorer and Survivor branches, with prerequisites, modest passive bonuses and a 10 Sky Shard respec cost.
- Seven-day UTC daily login streak with Sky Shards, healing potions and XP boosts.
- Fog-of-war mini-map with nearby crystals, relics, shrines, checkpoints and enemies; tap the map to open the ten-island overview.
- Live quest compass with objective direction and distance, plus an eight-action interactive tutorial with skip and replay controls.
- Playgama rewarded placements for one revive per run, a one-time double-victory reward and a free healing potion; interstitials are restricted to level completion/restart and use the Bridge 180-second frequency limiter.
- Playgama achievements for progression milestones, score submission for three leaderboard categories, and a records/achievements modal with loading, offline and unsupported-platform states. Local achievements and personal-best records remain available without online services.
- Playgama HTML5 integration with a safe standalone browser fallback.

## Controls

| Action | Desktop | Touch / HUD |
|---|---|---|
| Move | WASD / Arrow Keys | Left joystick |
| Camera | Mouse drag / Q / E | Drag right side of screen |
| Jump / glide | Space (hold to glide) | Jump button (hold to glide) |
| Sprint | Shift | Sprint button |
| Attack | F | Large red Attack button |
| Dodge roll | Ctrl / Alt | Purple Roll button |
| Grapple | G / Right-click | Yellow Hook button |
| Sprint | Shift | Sprint toggle |
| Grapple | G / Right-click | Hook button |
| Dodge roll | Ctrl / Alt | Roll button |
| Heal | H | Heart button in HUD |
| Inventory / skills | HUD backpack / Skills buttons | HUD backpack / Skills buttons |
| World map | Click mini-map | Tap mini-map |
| Pause / settings | Esc / P / HUD | HUD pause button |
| Mute | M | HUD sound button |

## Environment settings

- **Day-night cycle**: approximately 9 real-time minutes per in-game day; cycle speed can be adjusted from 0.25x to 4x.
- **Time of day**: dynamic, dawn, midday, sunset, or midnight.
- **Weather effects**: toggle rain, snow, storm, and dust effects. Weather is weighted by biome (Frostpeak favors snow, Golden Dune favors dust, Tempest Ridge favors storms).
- **Graphics quality**: weather particle count scales down on low quality and software WebGL; mini-map/HUD refresh drops to 5 Hz on Low and runs at 10 Hz on Medium/High.
- **Mini-map**: independently toggleable; explored cells are saved per realm.
- **Tutorial**: replay from Settings; progress/completion is stored with the player progression save.

## HUD and touch preferences

- Phones default to the Minimal HUD; Standard and Full styles are selectable in Settings.
- HUD scale (70–130%), action-button size, left-handed mode, haptic feedback, floating-joystick preference and mini-map size are saved in the versioned settings record. Older settings receive safe defaults on load.
- The mobile HUD uses a compact health/stamina/XP strip, a one-line objective pill, a three-button utility menu and a circular map button. The action cluster keeps Attack as the primary target with Jump, Hook and Roll arranged around it.
- Touch input uses independent pointer IDs for movement, camera, jump and action presses so simultaneous joystick + jump + attack input remains supported.

## Progression and navigation

- XP thresholds, skill effects, prerequisites, daily reward values and respec cost are centralized in `src/game/skills.ts`.
- Tutorial steps and action matching live in `src/game/tutorial.ts`; the eight steps advance from actual player input rather than a timed slideshow.
- Quest compass calculations are pure functions in `src/game/questCompass.ts`.
- Fog-of-war grid and exploration normalization are in `src/game/minimap.ts`; persisted exploration uses a separate versioned local-storage record.
- Old saves are normalized with defaults for newly added controls, progression, tutorial and exploration fields.

## Playgama Bridge setup

- `index.html` loads the official Bridge v2 stable script before the Vite entry point. `src/main.tsx` awaits Bridge initialization before mounting React, but continues normally if Bridge is unavailable.
- `playgama-bridge-config.json` defines the ad placements, leaderboard IDs and achievement metadata. No private credentials or platform tokens are committed.
- Rewarded placement IDs: `revive_after_death`, `double_level_reward`, `free_healing_potion`. Interstitial placement IDs: `level_completed`, `game_restart`. The adapter also configures the Bridge minimum interstitial delay to 180 seconds.
- The adapter grants rewards only after the Bridge reports the `rewarded` state. Production builds never simulate ad completion. A development-only mock is enabled by Vite's `import.meta.env.DEV` when a Bridge ad is unavailable.
- Online Playgama in-game leaderboards require a Playgama Bridge SaaS public token and the `leaderboards` SaaS feature enabled for the `playgama` platform. Add the token from the Playgama dashboard to the Bridge configuration in your deployment workflow; do not commit private credentials. Until enabled, the UI reports the online board as unavailable and shows genuine local personal-best records instead.
- Configure `fastest_completion` to sort ascending (lower seconds are better); `total_score` and `crystals_collected` should sort descending. The app submits these scores after a run. Platform-native leaderboard modes are delegated to Bridge when available.
- Platform pause/audio events pause the game and respect host mute state. Rewarded/interstitial flows additionally mute audio and resume only the phase they paused.

## HUD screenshot capture

Install Playwright once (`npm install -D playwright` and `npx playwright install chromium`), start the game with `npm run dev`, then run `npm run screenshot:hud`. The script captures landscape phone, tablet and desktop viewport screenshots into `artifacts/hud/`. It attempts to start a new run from the title screen before capture; use a stable local test save for repeatable gameplay state.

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
- `src/components/` — React title screen, HUD, inventory, settings, outcome dialogs, touch controls, mini-map/world map, tutorial and leaderboard UI.
- `src/sdk/` — Playgama Bridge integration and adapter tests.

## Platform

This is a browser-based HTML5 game with touch controls. It is not a native Android Studio/Capacitor project and does not produce an APK/AAB.
