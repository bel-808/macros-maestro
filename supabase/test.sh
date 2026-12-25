#!/bin/sh
# Checks who can read and change what. Needs an empty Postgres server; set PGHOST and PGUSER for yours.
set -eu
cd "$(dirname "$0")"
if [ -n "$(psql -X -At -d postgres -c "select 1 from pg_roles where rolname in ('anon', 'authenticated')")" ]; then
  echo "This server already has Supabase's roles. Use a separate, empty one." >&2
  exit 1
fi
db="account_rules_$$"
createdb "$db"
status=0
PGOPTIONS='-c client_min_messages=warning' psql -X -q -o /dev/null -d "$db" -f schema.test.sql || status=1
dropdb "$db"
for role in anon authenticated; do dropuser --if-exists "$role"; done
exit $status
