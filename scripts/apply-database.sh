#!/usr/bin/env bash
# Apply migrations, sample data, and the database tests.
# Point this at a running Postgres. Defaults match scripts/start-database.sh.
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"

export PGHOST="${PGHOST:-127.0.0.1}"
export PGPORT="${PGPORT:-54322}"
export PGUSER="${PGUSER:-supabase_admin}"
export PGDATABASE="${PGDATABASE:-postgres}"
export PGPASSWORD="${PGPASSWORD:-postgres}"

echo "Applying to ${PGUSER}@${PGHOST}:${PGPORT}/${PGDATABASE}"

for migration in "$root"/supabase/migrations/*.sql; do
  echo "Applying $(basename "$migration")"
  psql -v ON_ERROR_STOP=1 -f "$migration"
done

echo "Applying seed.sql"
psql -v ON_ERROR_STOP=1 -f "$root/supabase/seed.sql"

echo "Running database tests"
required_tests=(
  01_foundation.sql
  02_m2_kyc.sql
  03_m3_matching.sql
  04_m4_live_trip.sql
  05_realtime_pin.sql
  06_p0_security.sql
  07_p1_service_zones.sql
  08_p1_passenger_safety.sql
  09_p1_rider_admin_ops.sql
  10_p2_route_performance.sql
  11_final_review.sql
)
for suite in "${required_tests[@]}"; do
  if [[ ! -f "$root/supabase/tests/$suite" ]]; then
    echo "Missing database test: $suite"
    exit 1
  fi
done

for test in "$root"/supabase/tests/*.sql; do
  echo "Running $(basename "$test")"
  output="$(psql -v ON_ERROR_STOP=1 -f "$test")"
  printf '%s\n' "$output"
  if printf '%s\n' "$output" | grep -Eq "Looks like you failed|Looks like you planned"; then
    echo "Database test failed: $(basename "$test")"
    exit 1
  fi
done

echo "Database checks passed."
