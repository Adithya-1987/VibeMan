#!/bin/bash

# Script to safely detect and free port 5173
echo "[port-fix] Checking port 5173 availability..."

# find process using 5173 (compatible with macOS)
PID=$(lsof -tn -i:5173 2>/dev/null || true)
if [ -n "$PID" ]; then
  # check process command (macOS compatible)
  CMD=$(ps -p $PID -o comm= 2>/dev/null || echo "unknown")
  echo "[port-fix] port 5173 occupied by PID $PID ($CMD)."
  if echo "$CMD" | grep -Eiq 'node|vite|npm|pnpm|yarn'; then
    echo "[port-fix] Attempting graceful kill of PID $PID (node/vite dev detected)."
    kill $PID 2>/dev/null || true
    sleep 2
    if kill -0 $PID 2>/dev/null; then
      echo "[port-fix] Force killing PID $PID"
      kill -9 $PID 2>/dev/null || true
      sleep 1
    fi
    if lsof -tn -i:5173 >/dev/null 2>&1; then
      echo "[port-fix][ERROR] Could not free port 5173 after kill."
      exit 1
    else
      echo "[port-fix] Freed port 5173."
    fi
  else
    echo "[port-fix][WARN] PID $PID is not a dev server process ($CMD). Aborting auto-kill. Please free port 5173 manually and re-run."
    exit 2
  fi
else
  echo "[port-fix] port 5173 is free."
fi
