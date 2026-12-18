# Sky Island Survivor

A 3D third-person survival adventure built with **Three.js**, **WebGL**, **TypeScript**, and **React**. Explore ten biome-themed floating islands, collect Sky Crystals and relics, fight Storm Sentinels, challenge the Sky Warden, craft weapons, and reach the summit portal.

## Gameplay

- **10 Floating Islands** with distinct biome themes, bridges, platforms, checkpoints, moving rafts, shrines, and updrafts.
- **Three Storm Sentinel archetypes** with patrol, pursuit, telegraphed melee, and ranged bolt attacks.
- **Melee combat** with directional attack arcs, weapon damage/range/cooldown, enemy health, and defeat rewards.
- **Final boss encounter**: The Sky Warden uses a telegraphed charge attack and has a dedicated health bar.
- **Inventory and crafting**: persistent Sky Shards, Ember Cores, Frost Ore, healing potions, and unlockable weapons.
- **Progress persistence**: inventory is validated and normalized before loading from local storage.
- **Graphics scaling**: quality presets and a reduced device-pixel-ratio cap on touch devices.
- **Playgama HTML5 integration** with safe standalone fallback.

## Controls

- **Desktop**: WASD / Arrow Keys move · Space jump/glide · Shift sprint · Mouse drag / Q / E camera · F attack · H heal · M mute · R restart · Esc / P pause.
- **Touch**: left joystick, right-side camera drag, jump, sprint, attack, and heal buttons.

## Development

```bash
npm install
npm run dev
npm run lint
npm test
npm run build
```

The production web bundle is generated in dist/ and can be used for the HTML5/Playgama deployment flow.

## Project Structure

- src/game/ — simulation, physics, enemy AI, adventure combat/boss/inventory rules, persistence, and tests.
- src/engine/ — Three.js world, rendering, animation, audio, and gameplay orchestration.
- src/components/ — React title screen, HUD, inventory, settings, outcome dialogs, and touch controls.
- src/sdk/ — Playgama Bridge integration.

## Android status

The current project is a browser-based HTML5 game with touch controls and a landscape-oriented web manifest. It is not yet a native Android Studio/Capacitor project and does not produce an APK/AAB. Native Android packaging, Android lifecycle integration, and device testing remain a separate delivery step.
