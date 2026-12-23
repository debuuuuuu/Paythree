#!/bin/sh
set -eu
: "${PAY3_EXTERNAL_DIRECT_URL:?Missing direct target URL}"
: "${PG_BIN:?Missing PostgreSQL binary directory}"
umask 077
tmp=$(mktemp -d)
cleanup_migration() { rm -rf "$tmp"; }
trap cleanup_migration EXIT
fail() { echo "Database migration failed: $1" >&2; exit 1; }
source_psql() { "$PG_BIN/psql" -X -qAt -h /tmp -U paythree -d paythree -v ON_ERROR_STOP=1 "$@"; }
target_psql() { "$PG_BIN/psql" -X -qAt "$PAY3_EXTERNAL_DIRECT_URL" -v ON_ERROR_STOP=1 "$@"; }
count=$(target_psql -c "SELECT count(*) FROM pg_tables WHERE schemaname = 'public'" 2>"$tmp/error") || fail "target connection"
[ "$count" = 0 ] || fail "target must have no public tables"
"$PG_BIN/pg_dump" -h /tmp -U paythree -d paythree --schema=public --format=custom --no-owner --no-acl -f "$tmp/source.dump" 2>"$tmp/error" || fail "source backup"
"$PG_BIN/pg_restore" --list "$tmp/source.dump" > "$tmp/toc" 2>"$tmp/error" || fail "backup inspection"
# The target already contains the public schema.
sed '/ SCHEMA - public /s/^/;/' "$tmp/toc" > "$tmp/restore-toc"
"$PG_BIN/pg_restore" --exit-on-error --single-transaction --no-owner --no-privileges --no-comments \
  --use-list="$tmp/restore-toc" --dbname="$PAY3_EXTERNAL_DIRECT_URL" "$tmp/source.dump" 2>"$tmp/error" || fail "target restore"
cat > "$tmp/counts.sql" <<'SQL'
SELECT format('SELECT %L || ''|'' || count(*) FROM %I.%I', tablename, schemaname, tablename)
FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename
\gexec
SQL
source_psql -f "$tmp/counts.sql" > "$tmp/source-counts" 2>"$tmp/error" || fail "source counts"
target_psql -f "$tmp/counts.sql" > "$tmp/target-counts" 2>"$tmp/error" || fail "target counts"
cmp -s "$tmp/source-counts" "$tmp/target-counts" || fail "row count mismatch"
echo "PostgreSQL migration completed and table counts match"
