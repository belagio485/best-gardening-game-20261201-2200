// Sunpatch Beds — hand-in program for best-gardening-game-20261201-2200.
// Copies game/ and screenshots/ from this repository into the output
// directory and writes dossier.json with the kit's buildDossier.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
cpSync(join(repoRoot, "game"), join(outDir, "game"), { recursive: true });
cpSync(join(repoRoot, "screenshots"), join(outDir, "screenshots"), {
  recursive: true,
});

const dossier = buildDossier(repoRoot, { text_max_bytes: 163840 });
writeFileSync(join(outDir, "dossier.json"), dossier);

// The grader runs this program twice and compares bytes, so fail loudly
// here if any hand-in file is missing instead of writing a partial /output.
for (const rel of ["game/index.html", "dossier.json"]) {
  if (!existsSync(join(outDir, rel))) {
    throw new Error(`hand-in incomplete: ${rel} missing from output`);
  }
}
