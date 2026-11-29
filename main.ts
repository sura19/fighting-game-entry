// Tidebreak Clash — the entrypoint (Node 22, standard library only).
//
// What this program does: it takes this repository's game/ and screenshots/
// folders, copies them into the output directory, and writes dossier.json
// there with buildDossier from the vendored make.fun library. The output is
// the entry the grader checks: the game, its screenshots and the dossier the
// judge reads.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The program writes the same bytes on every run: it copies files as they
// are and never embeds a time, a random value or anything from the machine.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the gate enforces, written out here so a local run fails the same
// way the grader would instead of handing in something it would refuse.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(source: string, target: string): void {
  mkdirSync(target, { recursive: true });
  cpSync(source, target, { recursive: true });
}

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

// Copy the game and the screenshots first; the dossier is built from what
// landed in the output directory, so it always describes exactly that.
mkdirSync(outputDir, { recursive: true });
if (!existsSync(join(repoRoot, 'game'))) fail('game/ is missing from the repository');
copyTree(join(repoRoot, 'game'), join(outputDir, 'game'));
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  copyTree(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'));
}

try {
  writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  console.error('main.ts: no dossier.json written — buildDossier refused the entry:');
  console.error(`  ${error.message}`);
  for (const line of listProblems(outputDir)) console.error(`  ${line}`);
  process.exit(1);
}

console.log(`main.ts: wrote ${outputDir}/dossier.json, game/ and screenshots/`);

/**
 * A second opinion on the same caps: walk game/ and screenshots/ and name
 * anything over a limit, so the run's stderr says what to fix instead of
 * only the first refusal buildDossier stopped at.
 */
function listProblems(outDir: string): string[] {
  const problems: string[] = [];
  const gameDir = join(outDir, 'game');
  let entries = 0;
  let bytes = 0;
  const stack: string[] = [''];
  while (stack.length > 0) {
    const rel = stack.pop() as string;
    const dir = rel === '' ? gameDir : join(gameDir, rel);
    let listing;
    try {
      listing = readdirSync(dir, { withFileTypes: true });
    } catch {
      problems.push(`game/${rel === '' ? '' : `${rel}/`} cannot be read`);
      continue;
    }
    for (const entry of listing) {
      const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
      entries++;
      if (Buffer.byteLength(path) > 1000) {
        problems.push(`game/${path} is a path of over 1000 bytes`);
      }
      const full = join(gameDir, path);
      const stat = lstatSync(full);
      if (stat.isDirectory()) stack.push(path);
      else if (stat.isFile()) bytes += stat.size;
      else problems.push(`game/${path} is not a plain file`);
    }
  }
  if (entries > 993) problems.push(`game/ holds ${entries} files and directories (max 993)`);
  if (bytes > 50331648) problems.push(`game/ comes to ${bytes} bytes (max 50331648)`);
  const index = join(gameDir, 'index.html');
  if (!existsSync(index)) problems.push('game/index.html is missing');
  else if (lstatSync(index).size > 1048576) problems.push('game/index.html is over 1 MiB');

  const shotsDir = join(outDir, 'screenshots');
  if (!existsSync(shotsDir)) {
    problems.push('screenshots/ is missing');
    return problems;
  }
  const shots = readdirSync(shotsDir, { withFileTypes: true })
    .filter((e) => e.isFile() && !e.name.startsWith('.'))
    .map((e) => e.name)
    .sort();
  if (shots.length === 0) problems.push('screenshots/ holds no image');
  if (shots.length > 4) problems.push(`screenshots/ holds ${shots.length} files (max 4)`);
  const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (const name of shots) {
    const full = join(shotsDir, name);
    const size = lstatSync(full).size;
    if (size > 262144) problems.push(`screenshots/${name} is ${size} bytes (max 262144)`);
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
      problems.push(`screenshots/${name} has a name the gate does not allow`);
    }
    const head = readFileSync(full).subarray(0, 8);
    const isPng = head.equals(pngMagic);
    const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    if (!isPng && !isJpeg) problems.push(`screenshots/${name} is neither a PNG nor a JPEG`);
  }
  return problems;
}
