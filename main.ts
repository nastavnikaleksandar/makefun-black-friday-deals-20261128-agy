// main.ts — build the make.fun submission dossier for the Black Friday Deal Finder.
//
// The site itself is this directory's app/ folder: plain static files (HTML, CSS, ES
// modules) a browser opens at app/index.html, with every deal held in its own files and
// nothing it runs, styles or shows loading over the network. This program hands the entry
// in: it copies app/ and screenshots/ from beside this file into the output directory and
// writes dossier.json, the summary the judge reads (the screenshots, the first load's files
// and byte counts, and the source), using the vendored make.fun library.
//
// Leave vendor/makefun-frontend.ts exactly as it is: the scorer requires dossier.json to be
// byte for byte what its own copy of buildDossier writes, so the options below and the call
// itself must not drift.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

// The directory this file lives in (the repository root).
const HERE = fileURLToPath(new URL('.', import.meta.url));

// Where the finished entry is written: /output in the grader, or $MAKEFUN_OUTPUT_DIR here.
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps (reference/gate.json). Only text_max_bytes shapes the dossier bytes;
// the others refuse an entry the scorer would refuse (more than 4 screenshots or one over
// 256 KiB; more than 993 files and directories in app/, or 16 MiB of app files — app/ counts
// beside /output's own 1000-entry cap, its screenshots/ and dossier.json).
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
};

// Recursively copy one directory tree into another, creating the destination first.
function copyTree(from: string, to: string): void {
  mkdirSync(to, { recursive: true });
  cpSync(from, to, { recursive: true });
}

function build(): void {
  mkdirSync(OUTPUT_DIR, { recursive: true });

  // The site the judge serves and the screenshots it looks at.
  copyTree(join(HERE, 'app'), join(OUTPUT_DIR, 'app'));

  const shotsOut = join(OUTPUT_DIR, 'screenshots');
  mkdirSync(shotsOut, { recursive: true });
  if (existsSync(join(HERE, 'screenshots'))) {
    copyTree(join(HERE, 'screenshots'), shotsOut);
  }

  // The dossier is deterministic for a given app/ + screenshots/ tree and caps.
  const dossier = buildDossier(OUTPUT_DIR, CAPS);
  writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossier);
}

build();