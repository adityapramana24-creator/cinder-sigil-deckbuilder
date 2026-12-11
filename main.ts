// Cinder Sigil — entrypoint: copy game/ and screenshots/ into the output
// directory and write dossier.json there with buildDossier.
//
// Runs under Node 22 with the standard library only, no network, no
// install. Deterministic: the same repository always produces the same
// bytes in the output directory, so running it twice gives byte-identical
// trees. The output directory is $MAKEFUN_OUTPUT_DIR, or /output when
// that variable is unset (the grader's layout).
import { buildDossier } from './vendor/makefun-game.ts';
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoDir = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function copyTree(name: string): void {
  const src = join(repoDir, name);
  const dst = join(outDir, name);
  if (existsSync(dst)) rmSync(dst, { recursive: true, force: true });
  cpSync(src, dst, { recursive: true });
}

mkdirSync(outDir, { recursive: true });
copyTree('game');
copyTree('screenshots');

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);
