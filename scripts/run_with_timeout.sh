#!/usr/bin/env bash
# scripts/run_with_timeout.sh <seconds> -- <command...>
set -u

if [ "$#" -lt 3 ]; then
  echo "Usage: $0 <seconds> -- <command...>"
  exit 2
fi

TIMEOUT="$1"; shift
if [ "$1" != "--" ]; then
  echo "Missing -- separator"
  exit 2
fi
shift

CMD=( "$@" )
TS=$(date +%Y%m%d-%H%M%S)
LOG_DIR="logs"
mkdir -p "$LOG_DIR"
LOG_FILE="$LOG_DIR/run_with_timeout-$TS.log"

echo "[run_with_timeout] starting: ${CMD[*]}" | tee -a "$LOG_FILE"

# start in its own process group
( "${CMD[@]}" ) >"$LOG_FILE" 2>&1 & CHILD=$!

# Wait with loop so we can kill whole PG on timeout
SECONDS_WAITED=0
while kill -0 "$CHILD" >/dev/null 2>&1; do
  if [ "$SECONDS_WAITED" -ge "$TIMEOUT" ]; then
    echo "[run_with_timeout] timeout ($TIMEOUT s) reached, killing PID $CHILD" | tee -a "$LOG_FILE"
    # kill process gracefully then force
    kill -TERM "$CHILD" 2>/dev/null || true
    sleep 1
    kill -KILL "$CHILD" 2>/dev/null || true
    echo "[run_with_timeout] killed PID $CHILD" | tee -a "$LOG_FILE"
    exit 124
  fi
  sleep 1
  SECONDS_WAITED=$((SECONDS_WAITED+1))
done

wait "$CHILD"
EXIT=$?
echo "[run_with_timeout] finished with exit code $EXIT" | tee -a "$LOG_FILE"
exit $EXIT
