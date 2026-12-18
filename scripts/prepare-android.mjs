import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const manifestPath = resolve('android/app/src/main/AndroidManifest.xml');
let manifest = readFileSync(manifestPath, 'utf8');

const activityPattern = /(<activity\\b[^>]*android:name="[^"]*MainActivity"[^>]*)(>)/;
if (!activityPattern.test(manifest)) {
  throw new Error('Could not find the generated Capacitor MainActivity in AndroidManifest.xml');
}

manifest = manifest.replace(activityPattern, (_match, openingTag, close) => {
  const withoutExistingOrientation = openingTag.replace(/\\s+android:screenOrientation="[^"]*"/, '');
  return `${withoutExistingOrientation} android:screenOrientation="landscape"${close}`;
});

writeFileSync(manifestPath, manifest);
console.log('Configured the native game activity for landscape orientation.');
