// Neon Kick — Street Soccer: the entry program.
// Copies game/ and screenshots/ from this repository into the output
// directory and writes dossier.json there with buildDossier from the
// kit's vendor/makefun-game.ts. Outside the grader, MAKEFUN_OUTPUT_DIR
// stands in for /output. Node 22, standard library only.

import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)));
const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

const gameDir = join(repoRoot, 'game');
const shotsDir = join(repoRoot, 'screenshots');

if (!existsSync(gameDir)) {
  throw new Error(`Neon Kick: game/ not found under ${repoRoot}`);
}
if (!existsSync(shotsDir)) {
  throw new Error(`Neon Kick: screenshots/ not found under ${repoRoot}`);
}

// Start from an empty output directory so a stale file can never leak
// into the entry (the grader runs this program twice and compares bytes).
// The output directory itself is the grader's mount point: clear only the
// entries inside it, never remove, rename or chmod the directory itself.
mkdirSync(outputDir, { recursive: true });
for (const entry of readdirSync(outputDir)) {
  rmSync(join(outputDir, entry), { recursive: true, force: true });
}

cpSync(gameDir, join(outputDir, 'game'), { recursive: true });
cpSync(shotsDir, join(outputDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
});
if (dossier.byteLength > 1536 * 1024) {
  throw new Error(`Neon Kick: dossier.json is ${dossier.byteLength} bytes, over the 1.5 MiB cap`);
}
writeFileSync(join(outputDir, 'dossier.json'), dossier);
// The grader reads /output as a different user, so the dossier must be
// world-readable even when this shell's umask would leave it 0660.
chmodSync(join(outputDir, 'dossier.json'), 0o644);

console.log(`Neon Kick entry written to ${outputDir}`);
