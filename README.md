# Sky Island Survivor

A 3D third-person survival adventure built with **Three.js**, **WebGL**, **TypeScript**, and **React**. Explore five connected floating islands above the clouds, collect five magical Sky Crystals, evade three distinct Storm Sentinel archetypes, activate checkpoints, and escape through the Ancient Portal.

## Features

- **5 Connected Floating Sky Islands**: Dawn Meadow Haven, Whispering Crags, Azure Spire Terrace, Tempest Ridge, and Sanctum of the Sky Gate — linked by timber sky-bridges, floating stepping stones, and moving hover rafts.
- **Articulated 3D Character**: Procedural animations for idle breathing, distance-synced walk/run gait, jump takeoff, falling, landing squash-and-stretch, and smooth third-person follow camera with terrain occlusion pull-in.
- **3 Storm Sentinel AI Archetypes**:
  - `patrol_sentinel`: Corridor patroller with telegraphed windup lunges.
  - `seeker_storm`: Island chaser with steering pursuit and dash bursts.
  - `tempest_orbiter`: Elevated flanker firing pooled storm bolts with visual/audio windup telegraphs.
- **Procedural Visuals & Audio**: 100% self-contained procedural `CanvasTexture` materials, `RoomEnvironment` PBR reflections, `Sky.js` atmospheric scattering, instanced cloud sea, pooled particle bursts, and Web Audio API synthesized music & sound effects (zero external asset 404s).
- **Playgama HTML5 Ready**: Includes `src/sdk/playgama.ts` lifecycle integration (`window.bridge`) with safe standalone fallback, persistent `localStorage` best scores & settings, and mobile touch controls.

## Controls

- **Desktop**: `WASD` / `Arrow Keys` Move · `Space` Jump · `Shift` Sprint · Drag Mouse or `Q`/`E` Rotate Camera · `M` Mute · `R` Restart · `Esc` / `P` Pause
- **Mobile / Touch**: Left virtual analog joystick, right-side camera drag, Jump button, Sprint toggle (supports both portrait and landscape).

## Project Structure

- `src/game/` — Pure decoupled simulation (`types.ts`, `worldData.ts`, `physics.ts`, `enemyAi.ts`, `storage.ts`, `physics.test.ts`).
- `src/engine/` — Three.js rendering & audio (`SkyWorldEngine.ts`, `models.ts`, `textures.ts`, `audio.ts`).
- `src/components/` — Game UI (`TitleScreen.tsx`, `GameHud.tsx`, `TouchControls.tsx`, `SettingsModal.tsx`, `StatusModals.tsx`).
- `src/sdk/playgama.ts` — Playgama Bridge HTML5 SDK wrapper.

## Development & Publishing

```bash
npm install
npm run dev      # Start local dev server on port 3000
npm run lint     # TypeScript check
npm run build    # Production bundle in dist/ for Playgama upload
```
