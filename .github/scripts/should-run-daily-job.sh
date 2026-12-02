#!/usr/bin/env bash
# Decides whether this start of the "Daily price update" workflow is needed.
# Writes skip=true|false to $GITHUB_OUTPUT. Never calls the backend.
#
# Skip (skip=true) when, for the same JST calendar day, another run of this
# workflow has
#   - a finished "update-prices" job with conclusion success, or
#   - an "update-prices" job still queued/running AND an older run id
#     (the older run wins, so two simultaneous guards never both skip), or
#   - already failed MAX_FAILED times (default 2): stop retrying and leave the
#     failure visible instead of burning more Rakuten / Yahoo! API calls.
# Manual starts (workflow_dispatch) always run. If the GitHub API call fails
# the answer is skip=false (fail open = the old behaviour).
set -u
event="${EVENT_NAME:-schedule}"
out="${GITHUB_OUTPUT:-/dev/stdout}"
emit() { echo "skip=$1" >> "$out"; }

if [ "$event" != "schedule" ]; then
  echo "event=$event: manual/other start always runs"
  emit false
  exit 0
fi

today="${TODAY_JST:-$(TZ=Asia/Tokyo date +%F)}"
cur="${GITHUB_RUN_ID:?GITHUB_RUN_ID is required}"
max_failed="${MAX_FAILED:-2}"
repo="${GITHUB_REPOSITORY:?GITHUB_REPOSITORY is required}"

runs=$(gh api "repos/${repo}/actions/workflows/update-prices.yml/runs?per_page=30" \
  --jq '.workflow_runs[] | [.id, (.run_started_at // .created_at)] | @tsv') || {
  echo "could not list runs; running (fail open)"
  emit false
  exit 0
}

ok=0; busy=0; failed=0
while IFS=$'\t' read -r id ts; do
  [ -n "${id:-}" ] || continue
  [ "$id" = "$cur" ] && continue
  [ "$(TZ=Asia/Tokyo date -d "$ts" +%F 2>/dev/null)" = "$today" ] || continue
  jobs=$(gh api "repos/${repo}/actions/runs/${id}/jobs" \
    --jq '.jobs[] | select(.name=="update-prices") | [.status, (.conclusion // "")] | @tsv') || continue
  while IFS=$'\t' read -r st con; do
    case "$st" in
      completed)
        case "$con" in
          success) ok=$((ok + 1)) ;;
          failure|timed_out) failed=$((failed + 1)) ;;
        esac ;;
      queued|in_progress|waiting|pending)
        [ "$id" -lt "$cur" ] && busy=$((busy + 1)) ;;
    esac
  done <<< "$jobs"
done <<< "$runs"

echo "JST date $today: succeeded=$ok running_older=$busy failed=$failed (max_failed=$max_failed)"
if [ "$ok" -gt 0 ]; then
  echo "already succeeded today -> skip"; emit true
elif [ "$busy" -gt 0 ]; then
  echo "an older run is already working on it -> skip"; emit true
elif [ "$failed" -ge "$max_failed" ]; then
  echo "failed $failed times today; not retrying more -> skip"; emit true
else
  emit false
fi
