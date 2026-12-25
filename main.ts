// EMBER ISLE â€” entry packaging script (Node 22, ESM, no dependencies beyond vendor/makefun-game.ts)
// Copies game/ and screenshots/ into the output directory and writes dossier.json.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = resolve(process.env.MAKEFUN_OUTPUT_DIR || join(here, 'out'));

mkdirSync(out, { recursive: true });
for (const name of ['game', 'screenshots']) {
  cpSync(join(here, name), join(out, name), { recursive: true });
}

const dossier = buildDossier(out, {
  text_max_bytes: 400000,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});

writeFileSync(join(out, 'dossier.json'), dossier);
console.log(`dossier.json written to ${join(out, 'dossier.json')} (${dossier.byteLength} bytes)`);
