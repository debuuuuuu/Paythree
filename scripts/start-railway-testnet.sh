#!/bin/sh
set -eu
PG_BIN=/usr/lib/postgresql/15/bin
export PG_BIN
cleanup() { :; }
start_local() {
  : "${PAY3_LOCAL_DB_PASSWORD:?Missing database password}"
  export PGDATA=/var/lib/postgresql/data/paythree
  mkdir -p "$PGDATA"
  chown -R postgres:postgres "$PGDATA"
  chmod 700 "$PGDATA"
  if [ ! -s "$PGDATA/PG_VERSION" ]; then
    password_file=$(mktemp)
    chmod 600 "$password_file"
    printf '%s\n' "$PAY3_LOCAL_DB_PASSWORD" > "$password_file"
    chown postgres:postgres "$password_file"
    runuser -u postgres -- "$PG_BIN/initdb" -D "$PGDATA" -U paythree --auth-local=trust --auth-host=scram-sha-256 --pwfile="$password_file" >/dev/null
    rm -f "$password_file"
  fi
  runuser -u postgres -- "$PG_BIN/pg_ctl" -D "$PGDATA" -l /tmp/paythree-postgres.log -w start -o "-h 127.0.0.1 -p 5432 -k /tmp -c shared_buffers=16MB -c max_connections=20"
  cleanup() {
    runuser -u postgres -- "$PG_BIN/pg_ctl" -D "$PGDATA" -m fast -w stop >/dev/null 2>&1 || true
  }
  trap cleanup EXIT
  if ! "$PG_BIN/psql" -h /tmp -U paythree -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname='paythree'" | grep -q 1; then
    "$PG_BIN/createdb" -h /tmp -U paythree paythree
  fi
}
if [ "${PAY3_MIGRATE_LOCAL_DATABASE:-false}" = true ]; then
  : "${PAY3_MIGRATION_TARGET_POOLED_URL:?Missing pooled migration target}"
  : "${PAY3_MIGRATION_TARGET_DIRECT_URL:?Missing direct migration target}"
  export PAY3_EXTERNAL_DATABASE_URL="$PAY3_MIGRATION_TARGET_POOLED_URL"
  export PAY3_EXTERNAL_DIRECT_URL="$PAY3_MIGRATION_TARGET_DIRECT_URL"
  marker=/var/lib/postgresql/data/.paythree-neon-migrated
  target_id=$(node -e 'process.stdout.write(require("node:crypto").createHash("sha256").update(new URL(process.env.PAY3_EXTERNAL_DIRECT_URL).hostname).digest("hex"))')
  if [ -f "$marker" ]; then
    [ "$(cat "$marker")" = "$target_id" ] || { echo "Migration target changed" >&2; exit 1; }
  else
    [ -s /var/lib/postgresql/data/paythree/PG_VERSION ] || { echo "Existing database volume required" >&2; exit 1; }
    start_local
    sh scripts/migrate-railway-postgres.sh
    umask 077
    printf '%s\n' "$target_id" > "$marker"
    cleanup
    trap - EXIT
  fi
elif [ -z "${PAY3_EXTERNAL_DATABASE_URL:-}" ]; then
  start_local
fi
if [ -n "${PAY3_EXTERNAL_DATABASE_URL:-}" ]; then
  : "${PAY3_EXTERNAL_DIRECT_URL:?Set the unpooled PostgreSQL connection string}"
  export DATABASE_URL="$PAY3_EXTERNAL_DATABASE_URL"
  export DIRECT_URL="$PAY3_EXTERNAL_DIRECT_URL"
else
  export DATABASE_URL="postgresql://paythree:$PAY3_LOCAL_DB_PASSWORD@127.0.0.1:5432/paythree?schema=public"
  export DIRECT_URL="$DATABASE_URL"
fi
npm run db:migrate
node scripts/railway-testnet-services.mjs &
app_pid=$!
trap 'kill -TERM "$app_pid" 2>/dev/null || true' TERM INT
wait "$app_pid"
