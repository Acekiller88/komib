#!/usr/bin/env node
/* ==========================================================================
 * KOMIB — build-config.mjs (tiada dependency luaran; Node bawaan sahaja)
 *
 * Membaca env NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY dari
 *  1. pembolehubah persekitaran proses (Vercel dashboard / CI), kemudian
 *  2. .env.local, kemudian .env (lokal sahaja)
 * dan menjana js/runtime-env.js untuk frontend statik.
 *
 * Kemudian ia:
 *  - memuat turun pustaka pihak ketiga ke vendor/ dan mengesahkan SHA-256;
 *  - membina dist/ daripada senarai PUBLIC di bawah. Vercel menerbitkan dist/
 *    SAHAJA, jadi docs/, supabase/ dan tests/ tidak lagi boleh dibaca umum.
 *
 * Nilai yang hilang -> rentetan kosong -> aplikasi berjalan dalam MOD DEMO.
 * Fail ini TIDAK pernah mencetak nilai kunci ke stdout.
 * ========================================================================== */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, existsSync, rmSync, cpSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function parseEnvFile(path) {
  const out = {};
  if (!existsSync(path)) return out;
  try {
    const lines = readFileSync(path, 'utf8').split(/\r?\n/);
    for (const raw of lines) {
      const line = raw.trim();
      if (!line || line.startsWith('#')) continue;
      const eq = line.indexOf('=');
      if (eq === -1) continue;
      const key = line.slice(0, eq).trim();
      let val = line.slice(eq + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      out[key] = val;
    }
  } catch (err) {
    console.warn('[build-config] Gagal membaca', path, '-', err.message);
  }
  return out;
}

const fileEnv = { ...parseEnvFile(resolve(root, '.env')), ...parseEnvFile(resolve(root, '.env.local')) };

function pick(name) {
  return process.env[name] || fileEnv[name] || '';
}

const url = pick('NEXT_PUBLIC_SUPABASE_URL').trim();
const anonKey = pick('NEXT_PUBLIC_SUPABASE_ANON_KEY').trim();

const js = `/* AUTO-GENERATED oleh scripts/build-config.mjs — JANGAN edit secara manual.
 * Fail ini di-gitignore dan TIDAK boleh mengandungi kunci rahsia selain
 * anon/publishable key (nilai awam mengikut rekabentuk Supabase). */
window.KOMIB_ENV = Object.freeze({
  NEXT_PUBLIC_SUPABASE_URL: ${JSON.stringify(url)},
  NEXT_PUBLIC_SUPABASE_ANON_KEY: ${JSON.stringify(anonKey)}
});
`;

mkdirSync(resolve(root, 'js'), { recursive: true });
writeFileSync(resolve(root, 'js', 'runtime-env.js'), js, 'utf8');

console.log('[build-config] js/runtime-env.js dijana — mod: ' +
  (url && anonKey ? 'LIVE (Supabase)' : 'DEMO (kunci tidak dikonfigur — ini normal untuk preview statik)'));

/* ------------------------- Pustaka pihak ketiga -------------------------
 * Naik taraf versi: tukar nama fail, url dan sha256 di sini, kemudian rujukan
 * dalam index.html, sw.js atau js/admin-7alk.js. Hash: medan "hash" di
 * https://data.jsdelivr.com/v1/packages/npm/<pakej>@<versi> */
const VENDOR = [
  { file: 'supabase-2.121.0.js',
    url: 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/dist/umd/supabase.js',
    sha256: 'TsO36HseQcOxHmL/OloGa7jzXMGKnwbql+A+1YlSt4I=' },
  { file: 'chart-4.6.4.js',
    url: 'https://cdn.jsdelivr.net/npm/chart.js@4.6.4/dist/chart.umd.min.js',
    sha256: 'NytI59TYiSW2IJFQ5giWZPb6hmW93yZdmZZJjE2fHy8=' }
];
const strict = Boolean(process.env.VERCEL || process.env.CI);
const sha256 = (buf) => createHash('sha256').update(buf).digest('base64');

async function download(src) {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(src, { signal: AbortSignal.timeout(20000) });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return Buffer.from(await res.arrayBuffer());
    } catch (err) {
      if (i === 3) throw err;
      await new Promise((r) => setTimeout(r, 1000 * i));
    }
  }
}

mkdirSync(resolve(root, 'vendor'), { recursive: true });
for (const v of VENDOR) {
  const path = resolve(root, 'vendor', v.file);
  if (existsSync(path) && sha256(readFileSync(path)) === v.sha256) continue;
  let buf;
  try {
    buf = await download(v.url);
  } catch (err) {
    // Vercel/CI: gagalkan build; deployment lama kekal aktif. Lokal: Mod Demo masih boleh digunakan.
    if (strict) { console.error('[build-config] GAGAL memuat turun', v.file, '-', err.message); process.exit(1); }
    console.warn('[build-config] AMARAN:', v.file, 'tidak dimuat turun -', err.message);
    continue;
  }
  const got = sha256(buf);
  if (got !== v.sha256) {
    console.error(`[build-config] HASH TIDAK SEPADAN: ${v.file} (${buf.length} bait)\n  dijangka ${v.sha256}\n  diterima ${got}`);
    process.exit(1);
  }
  writeFileSync(path, buf);
}

/* ------------------------------ dist/ ----------------------------------
 * Fail baharu untuk umum mesti ditambah di sini dengan sengaja. */
const PUBLIC = ['index.html', 'manifest.webmanifest', 'sw.js', 'css', 'js', 'icons', 'vendor'];
const dist = resolve(root, 'dist');
rmSync(dist, { recursive: true, force: true });
for (const p of PUBLIC) cpSync(resolve(root, p), resolve(dist, p), { recursive: true });
console.log('[build-config] dist/ dibina: ' + PUBLIC.join(', '));
