// Draws the app's launcher icons into app/src/main/res before Gradle builds the app. They come from the same code as
// the web icons (server/src/install.ts), so the repository holds no image files and the app's icon matches the one a
// phone gets from "Add to home screen". Needs the server built first: (cd server && npm ci && npm run build)
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { iconPng } from '../server/dist/install.js';

const res = join(dirname(fileURLToPath(import.meta.url)), 'app/src/main/res');
// density: [the icon on older phones (48 dp), the full-bleed layer of the adaptive icon (108 dp)], in pixels.
const DENSITIES = { mdpi: [48, 108], hdpi: [72, 162], xhdpi: [96, 216], xxhdpi: [144, 324], xxxhdpi: [192, 432] };
for (const [density, [icon, full]] of Object.entries(DENSITIES)) {
  const dir = join(res, `mipmap-${density}`);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'ic_launcher.png'), iconPng(icon));
  writeFileSync(join(dir, 'ic_launcher_full.png'), iconPng(full));
}
console.log('Drew the launcher icons into', res);
