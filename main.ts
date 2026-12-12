// Emberfall Spire — hand-in program (Node 22, standard library only).
// The game is this directory's game/ folder: plain static files a
// desktop browser loads fully offline (game/index.html and its ES
// modules, no library and no network request). This program copies
// game/ and screenshots/ to /output and writes /output/dossier.json
// with the vendored make.fun library, after printing a lantern-gate
// pre-flight that names every part of the spire and refuses to hand
// in a deck with a missing card. Every screenshot is a real frame of
// the game itself, staged by game/src/shots.js and drawn by its own
// renderer: the cover is a mid-battle hand with enemy intents showing.
//
// Serve the game locally with `node serve.ts`, then open
// http://localhost:8080. Outside the grader's container,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The parts of the spire, in the order a reader meets them: the page,
// the tuning, the dice, the cards, the enemies, the room map, the
// relics, the run itself, the artwork, the renderer, the input, the
// chimes, the screenshot scenes and the loop.
const SPIRE_PARTS: [string, string][] = [
  ['page', 'game/index.html'],
  ['tuning', 'game/src/config.js'],
  ['dice', 'game/src/random.js'],
  ['cards', 'game/src/cards.js'],
  ['enemies', 'game/src/enemies.js'],
  ['map', 'game/src/map.js'],
  ['relics', 'game/src/relics.js'],
  ['run', 'game/src/world.js'],
  ['artwork', 'game/src/art.js'],
  ['renderer', 'game/src/render.js'],
  ['input', 'game/src/input.js'],
  ['chimes', 'game/src/sound.js'],
  ['scenes', 'game/src/shots.js'],
  ['loop', 'game/src/main.js'],
  ['dossier', 'vendor/makefun-game.ts'],
];

function lanternGate(root: string): string[] {
  const lines = SPIRE_PARTS.map(([label, rel]) => {
    const path = join(root, rel);
    if (!existsSync(path)) {
      throw new Error(`lantern gate: ${rel} is missing — the spire cannot be handed in without its ${label}`);
    }
    return `  ${label.padEnd(9)} ${rel} (${lstatSync(path).size.toLocaleString('en-US')} bytes)`;
  });
  const shotsDir = join(root, 'screenshots');
  const shots = existsSync(shotsDir)
    ? readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort()
    : [];
  if (shots.length < 3 || shots.length > 4) {
    throw new Error(`lantern gate: screenshots/ holds ${shots.length} image(s), the entry needs 3 or 4`);
  }
  for (const name of shots) {
    const bytes = lstatSync(join(shotsDir, name)).size;
    if (bytes > 262144) throw new Error(`lantern gate: screenshots/${name} is ${bytes} bytes, over the 256 KiB cap`);
    lines.push(`  ${'shot'.padEnd(9)} screenshots/${name} (${bytes.toLocaleString('en-US')} bytes)`);
  }
  return lines;
}

console.log('Emberfall Spire — lantern gate:');
for (const line of lanternGate(here)) console.log(line);

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('dossier.json written — the lantern is ready to hand in.');
} catch (err) {
  console.error(`main.ts: no dossier.json written: ${err instanceof Error ? err.message : String(err)}`);
  process.exitCode = 1;
}
