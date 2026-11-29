// Hand-in program for Cosmoforge: Gravity Lab.
// It mirrors the repository's game/ and screenshots/ folders into the output
// directory, then asks the vendored library to describe that output as a
// dossier and stores the resulting bytes next to the copied folders.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const target = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(target, { recursive: true });
cpSync(join(here, 'game'), join(target, 'game'), { recursive: true });
cpSync(join(here, 'screenshots'), join(target, 'screenshots'), { recursive: true });

const dossier = buildDossier(target, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(target, 'dossier.json'), dossier);
console.log('Cosmoforge handed in to ' + target);
