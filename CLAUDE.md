# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

KOMIB (Koperasi MIMOS Berhad) portal — a multi-tenant "white-label cooperative SaaS" built as a **static vanilla-JS app + Supabase**, deployed to Vercel. There is no framework or bundler; `package.json` exists for dev tests only. Docs, UI strings and comments are in Bahasa Melayu; keep that convention.

## Commands

- Run the app: open `index.html` directly in a browser. Without `js/runtime-env.js` it runs in **Demo mode** (in-browser test data only; demo accounts are for local UAT and must never be presented as production logins).
- Live mode: copy `.env.example` to `.env.local`, fill `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`, then `node scripts/build-config.mjs` (generates the gitignored `js/runtime-env.js`, `vendor/` and `dist/`; this is also the Vercel build command).
- Tests: `npm install` (jsdom, dev-only) then `npm test` (= `node tests/smoke-demo.mjs`). It is a single jsdom smoke script (Demo mode, RBAC flows incl. wrong-role rejection, CSV, security checks) — there is no per-test runner; edit or comment out sections to isolate.
- RLS tests: `tests/rls/run.sh` applies all migrations to an empty throwaway Postgres (PGHOST etc.) and asserts who may do what. Add a case there for every new policy. Never point it at Supabase.
- Browser tests: `node scripts/build-config.mjs && node tests/e2e/run.mjs` (needs Playwright) serves `dist/` with the `vercel.json` headers, so CSP violations fail the test.
- **Only `dist/` is published**, from the `PUBLIC` list in `scripts/build-config.mjs`. Never set `outputDirectory` back to `.`: that exposes `docs/` and `supabase/` publicly.
- CI (`.github/workflows/security-check.yml`) runs a secret scan, forbids tracked `.env*` / `js/runtime-env.js`, and runs `node --check` on every JS file. Locally: `node --check js/<file>.js`.

## Architecture

- **Script load order matters** (plain `<script defer>` globals sharing `window.KOMIB`): `runtime-env.js` → `supabase-client.js` (defines `KOMIB`, `KOMIB.coreReady`) → `white-label.js` → `auth-guard.js` → `admin-7alk.js` → `app-pwa.js`. Later files assume `window.KOMIB` exists. The smoke test evals the first four files in this order, so a new JS file must be added to `index.html`, the `SHELL` list in `sw.js`, and (if it affects behaviour) the test's `FILES`.
- `js/supabase-client.js` is the core: one unified API that has a **Live** implementation (supabase-js v2, anon key only) and a **Demo** implementation (in-browser store) behind the same interface. UI code should call this API, never Supabase directly, so both modes keep working. It also holds the safe helpers (`safeText`, `safeNum`, `fmtMYR`, `fmtDate`, `el()` DOM builder).
- Supabase silently truncates lists at 1,000 rows. Use `fetchAll()` for any list that is counted, summed or exported.
- If the env keys exist but the SDK fails to load, `KOMIB.mode` is `down` (every write rejects, forms disabled). It must never fall back to Demo: users' data would be lost.
- `auth-guard.js`: 3-tier routing (public / member / 7-ALK admin console), registration, login, receipt upload. `admin-7alk.js`: board console, RBAC actions, CSV export. `white-label.js`: theme switcher (tenant colours in Live mode come from `coop_tenants.primary_hex/accent_hex`).
- **RLS is the real authorization layer.** Roles (TREASURER, SECRETARY, CHAIRMAN, SYSTEM_ADMIN, …) are enforced in Postgres policies; the UI only hides controls. Any new privileged action needs a matching RLS policy in a new migration and a Demo-mode equivalent.
- `supabase/migrations/NNN_*.sql` are applied in order via the SQL Editor and must be **idempotent**; add new ones with the next number (001–014 exist; 004–014 are hardening/grants/RLS performance/RBAC/audit fixes). `supabase/seed.sql` is a non-destructive production tenant bootstrap and intentionally creates no demo Auth users, roles, members, ledger, AGM, gallery, or inquiries. Reconcile verified Auth IDs through an audited migration, never email alone.
- Board roles are read-only through the API (migration 013): assign or remove them in the SQL Editor. Server triggers own `approved_by`, `joined_date`, `membership_no`, `created_by`, `verified_by`; never trust client values.
- AGM PDFs live in private bucket `komib-agm` at `agm/{tenant_id}/{file}`; anon can read a file only once its report is `BOARD_APPROVED`/`AGM_ADOPTED`.
- Receipts live in private bucket `komib-receipts` at `receipts/{tenant_id}/{member_id}/{file}`; public assets in `komib-public-assets`.
- PWA: `sw.js` is network-first for navigation, stale-while-revalidate for same-origin static assets, and ignores other origins. **Bump `CACHE` (`komib-shell-vN`) whenever the shell files change.** Third-party libraries are self-hosted in `vendor/`: version, URL and SHA-256 are pinned in `scripts/build-config.mjs` (supabase-js 2.121.0, Chart.js 4.6.4 loaded only when the console opens). A new external origin must be added to the CSP in `vercel.json`.

## Hard rules

- Render UI only through the `el()` DOM builder / `textContent` — no `innerHTML` with data (XSS and `[object Object]` guard).
- Frontend uses the anon/publishable key only. Never add `SUPABASE_SERVICE_ROLE_KEY`, `sb_secret_…`, DB connection strings, or private keys anywhere in the repo (CI blocks them).
- Public pages use plain Malay for members: no table names, role codes, RLS or bucket names. Font sizes and spacing use the `--fs-*` / `--sp-*` tokens. White text only on `--brand-primary` or `--brand-accent-deep`, never on `--brand-accent` (3.2:1).
- Zero PII in code/seed (no IC numbers, bank accounts, passwords). The KOMIB Supabase project and repo must stay separate from MIMOS Academy.
- Brand tokens (`--brand-primary #13165C`, `--brand-accent #00A389`, `--brand-tint #E6F6F3`) live in `css/komib-theme.css`.

## Local note

`mula-claude.bat` is a gitignored local launcher that contains an API token — do not commit it, and do not copy its contents into other files.
