// Taman Embun — Kebun 4 Musim: program penyerahan entry (Node 22, stdlib saja).
// Menyalin game/ dan screenshots/ dari repo ini ke /output, lalu menulis
// /output/dossier.json dengan buildDossier dari vendor/makefun-game.ts.
// Di luar grader, MAKEFUN_OUTPUT_DIR menggantikan /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// main.ts harus deterministik: dua kali jalan menulis byte yang sama,
// karena game/ dan screenshots/ adalah file tetap dan buildDossier
// menulis JSON kanonis yang sama dari isi yang sama.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Batas gate kompetisi ini (lihat RULES.txt): game/ maks 993 entri dan
// 48 MiB, tiap path maks 1000 byte, screenshot maks 4 file @ 256 KiB,
// dossier.json maks 1,5 MiB, teks dossier maks 160 KiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(out, err));
  process.exitCode = 1;
}

// ---- Laporan penolakan: semua alasan buildDossier menolak, bukan hanya yang pertama ----

function isDir(path: string): boolean {
  try {
    return lstatSync(path).isDirectory();
  } catch {
    return false;
  }
}

function listDir(path: string, shown: string, found: string[]) {
  try {
    return readdirSync(path, { withFileTypes: true });
  } catch {
    found.push(`dossier: ${shown} tidak bisa dibaca`);
    return [];
  }
}

function dossierRefusals(dir: string): string[] {
  const found: string[] = [];
  const n = (v: number): string => v.toLocaleString('en-US');

  // game/: file biasa dan direktori saja, dalam batas jumlah, ukuran, dan panjang path.
  const treeDir = join(dir, 'game');
  if (!isDir(treeDir)) {
    found.push('dossier: game/ hilang atau bukan direktori');
  } else {
    let entries = 0;
    let totalBytes = 0;
    const stack = [''];
    while (stack.length > 0) {
      const rel = stack.pop()!;
      for (const e of listDir(rel === '' ? treeDir : join(treeDir, rel), rel === '' ? 'game/' : `game/${rel}/`, found)) {
        const path = rel === '' ? e.name : `${rel}/${e.name}`;
        if (Buffer.byteLength(path) > GAME_PATH_MAX_BYTES) {
          found.push(`dossier cap: game/${path} panjangnya ${n(Buffer.byteLength(path))} byte (maks ${n(GAME_PATH_MAX_BYTES)})`);
        }
        entries++;
        const st = lstatSync(join(treeDir, path));
        if (st.isDirectory()) stack.push(path);
        else if (st.isFile()) totalBytes += st.size;
        else found.push(`dossier: game/${path} bukan file biasa (game/ hanya file dan direktori)`);
      }
    }
    if (entries > 993) found.push(`dossier cap: game/ berisi ${n(entries)} entri (maks 993)`);
    if (totalBytes > 50331648) found.push(`dossier cap: game/ berukuran ${n(totalBytes)} byte (maks 48 MiB)`);
    const indexPath = join(treeDir, 'index.html');
    if (!existsSync(indexPath)) found.push('dossier: game/index.html hilang');
    else if (lstatSync(indexPath).size > INDEX_HTML_MAX_BYTES) {
      found.push(`dossier cap: game/index.html ${n(lstatSync(indexPath).size)} byte (maks ${n(INDEX_HTML_MAX_BYTES)})`);
    }
  }

  // screenshots/: 3-4 gambar, nama sah, maks 256 KiB, PNG atau JPEG.
  const shotsDir = join(dir, 'screenshots');
  if (!isDir(shotsDir)) {
    found.push('dossier: screenshots/ hilang atau bukan direktori');
  } else {
    const shots = listDir(shotsDir, 'screenshots/', found)
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) found.push('dossier: screenshots/ kosong');
    if (shots.length > Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES)) {
      found.push(`dossier cap: screenshots/ berisi ${n(shots.length)} file (maks 4)`);
    }
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const path = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        found.push(`dossier: screenshots/${name}: nama harus huruf, angka, dan . _ - (1-128 karakter)`);
      }
      if (lstatSync(path).size > Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES)) {
        found.push(`dossier cap: screenshots/${name} ${n(lstatSync(path).size)} byte (maks 256 KiB)`);
      }
      const head = Buffer.alloc(8);
      const fd = openSync(path, 'r');
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      if (!head.equals(png) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        found.push(`dossier: screenshots/${name} bukan PNG atau JPEG`);
      }
    }
  }
  return found;
}

function refusalReport(dir: string, err: Error): string {
  let found: string[] = [];
  try {
    found = dossierRefusals(dir);
  } catch {
    // buildDossier tetap memberi alasannya sendiri di bawah.
  }
  if (found.length === 0) return `main.ts: dossier.json tidak ditulis: ${err.message}`;
  return [
    `main.ts: dossier.json tidak ditulis: buildDossier menolak entry ini (${found.length} alasan):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier berhenti di yang pertama: ${err.message})`,
  ].join('\n');
}
