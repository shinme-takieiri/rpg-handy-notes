#!/usr/bin/env bash
# Lance les tests de cloisonnement sur une base Postgres jetable.
# Usage : PGURL=postgres://... supabase/tests/run.sh
# Par défaut, utilise le Postgres local de l'utilisateur courant.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
db="rpg_handy_notes_test_$$"
psql_base=(psql -v ON_ERROR_STOP=1 -q)
createdb "$db"
trap 'dropdb --if-exists "$db"' EXIT
"${psql_base[@]}" -d "$db" -f "$here/stub_auth.sql"
for m in "$here"/../migrations/*.sql; do
  "${psql_base[@]}" -d "$db" -f "$m"
done
"${psql_base[@]}" -d "$db" -f "$here/grants.sql"
"${psql_base[@]}" -d "$db" -f "$here/rls_spoilers.sql" > /dev/null
