#!/usr/bin/env bash
# Jalankan pada Postgres KOSONG dan boleh buang (bukan Supabase produksi).
# Sambungan melalui PGHOST/PGPORT/PGUSER/PGPASSWORD. Pangkalan data ujian dicipta dan dibuang.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
DB=komib_rls_test
case "${PGHOST:-localhost}" in *supabase*) echo "Dihentikan: PGHOST ialah Supabase."; exit 1;; esac
psql -q -d postgres -c "DROP DATABASE IF EXISTS $DB" -c "CREATE DATABASE $DB"
for r in anon authenticated service_role; do psql -q -d postgres -c "DROP ROLE IF EXISTS $r"; done
export PGOPTIONS='-c client_min_messages=warning'
psql -q -v ON_ERROR_STOP=1 -d $DB -f "$ROOT/tests/rls/stub-supabase.sql"
for pass in 1 2; do                       # dua kali: sahkan idempotent
  for f in "$ROOT"/supabase/migrations/*.sql; do psql -q -v ON_ERROR_STOP=1 -d $DB -f "$f"; done
done
psql -q -d $DB -f "$ROOT/tests/rls/integrity.sql"
