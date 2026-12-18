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

## Android (Capacitor)

The web game is wrapped with **Capacitor 8** so the same React + Three.js codebase can run as an Android application. The native project is generated from the checked-in Capacitor configuration; the Android build does not fork or duplicate the game UI.

### Requirements

- Node.js 22 or newer.
- Android Studio with Android SDK Platform 36 and a compatible Android SDK Build Tools installation.
- JDK 21 (Android Studio can provide the JDK).

### First-time Android setup

```bash
npm install
npm run build
npm run android:init
node scripts/prepare-android.mjs
npx cap sync android
npm run android:open
```

### Build a debug APK

```bash
npm run android:build
```

The APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`. The Android activity is configured for landscape orientation, matching the game controls and world layout.

GitHub Actions also generates the native Android project, builds a debug APK, and uploads it as the `sky-island-survivor-android-debug` workflow artifact. This is a debug build, not a signed Play Store release. A production AAB still requires a release signing key and secure signing configuration.

Minimum Android support follows Capacitor 8 (Android 7 / API 24+). Physical-device gameplay, performance, audio focus, and lifecycle behavior must still be validated before release.
