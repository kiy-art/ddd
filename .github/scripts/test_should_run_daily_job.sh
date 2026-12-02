#!/usr/bin/env bash
# Offline test for should-run-daily-job.sh (a fake `gh` stands in for GitHub).
# Run: bash .github/scripts/test_should_run_daily_job.sh
set -u
here="$(cd "$(dirname "$0")" && pwd)"
tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
cat > "$tmp/gh" <<'FAKE'
#!/usr/bin/env bash
case "$*" in
  *"/jobs"*) id=$(echo "$*" | sed -E 's#.*/runs/([0-9]+)/jobs.*#\1#'); v="FAKE_JOBS_$id"; printf '%s\n' "${!v:-}" ;;
  *) printf '%s\n' "${FAKE_RUNS:-}" ;;
esac
FAKE
chmod +x "$tmp/gh"
fail=0
run() { # name expected event
  : > "$tmp/out"
  PATH="$tmp:$PATH" GITHUB_OUTPUT="$tmp/out" GITHUB_RUN_ID=100 GITHUB_REPOSITORY=o/r \
    TODAY_JST=2026-12-02 EVENT_NAME="${3:-schedule}" bash "$here/should-run-daily-job.sh" > /dev/null
  got=$(cat "$tmp/out")
  if [ "$got" = "skip=$2" ]; then echo "ok   $1"; else echo "FAIL $1 (got '$got', want skip=$2)"; fail=1; fi
}
T=$'\t'
export FAKE_RUNS=""
run "no other runs" false
export FAKE_RUNS="90${T}2026-12-02T01:00:00Z" FAKE_JOBS_90="completed${T}success"
run "success today (JST 10:00)" true
export FAKE_RUNS="90${T}2026-12-01T09:44:00Z" FAKE_JOBS_90="completed${T}success"
run "success yesterday JST 18:44 does not count" false
export FAKE_RUNS="90${T}2026-12-01T15:30:00Z" FAKE_JOBS_90="completed${T}success"
run "UTC 12/1 15:30 = JST 12/2 00:30 counts as today" true
export FAKE_RUNS="90${T}2026-12-02T01:00:00Z" FAKE_JOBS_90="in_progress${T}"
run "older run in progress" true
export FAKE_RUNS="110${T}2026-12-02T01:00:00Z" FAKE_JOBS_110="in_progress${T}"
run "newer run in progress (older wins, we go)" false
export FAKE_RUNS="90${T}2026-12-02T01:00:00Z" FAKE_JOBS_90="completed${T}skipped"
run "skipped job is not a success" false
export FAKE_RUNS="90${T}2026-12-02T01:00:00Z" FAKE_JOBS_90="completed${T}failure"
run "one failure today -> retry" false
export FAKE_RUNS="90${T}2026-12-02T01:00:00Z
80${T}2026-12-01T23:00:00Z" FAKE_JOBS_90="completed${T}failure" FAKE_JOBS_80="completed${T}failure"
run "two failures today -> stop" true
export FAKE_RUNS="90${T}2026-12-02T01:00:00Z" FAKE_JOBS_90="completed${T}success"
run "manual start always runs" false workflow_dispatch
exit $fail
