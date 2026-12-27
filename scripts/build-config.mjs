#!/usr/bin/env node
/* ==========================================================================
 * KOMIB — build-config.mjs (tiada dependency luaran; Node bawaan sahaja)
 *
 * Membaca env NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY dari
 *  1. pembolehubah persekitaran proses (Vercel dashboard / CI), kemudian
 *  2. .env.local, kemudian .env (lokal sahaja)
 * dan menjana js/runtime-env.js untuk frontend statik.
 *
 * Nilai yang hilang -> rentetan kosong -> aplikasi berjalan dalam MOD DEMO.
 * Fail ini TIDAK pernah mencetak nilai kunci ke stdout.
 * ========================================================================== */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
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
