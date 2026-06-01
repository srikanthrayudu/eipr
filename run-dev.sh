#!/usr/bin/env bash
set -Eeuo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$ROOT_DIR/backend"
FRONTEND_DIR="$ROOT_DIR/frontend"

BACKEND_VENV_BIN="${BACKEND_VENV_BIN:-$BACKEND_DIR/.venv/bin}"
BACKEND_CMD="${BACKEND_CMD:-$BACKEND_VENV_BIN/uvicorn app.main:app --reload --host 0.0.0.0 --port 8000}"
FRONTEND_CMD="${FRONTEND_CMD:-npm run dev -- --host 0.0.0.0 --port 5173}"

DRY_RUN=false
if [[ "${1:-}" == "--dry-run" ]]; then
  DRY_RUN=true
elif [[ "${1:-}" == "--help" || "${1:-}" == "-h" ]]; then
  cat <<'EOF'
Run SafeTrade backend and frontend together.

Usage:
  ./run-dev.sh
  ./run-dev.sh --dry-run

Optional env overrides:
  BACKEND_VENV_BIN=/path/to/backend/.venv/bin
  BACKEND_CMD="custom backend command"
  FRONTEND_CMD="custom frontend command"
EOF
  exit 0
fi

for dir in "$BACKEND_DIR" "$FRONTEND_DIR"; do
  if [[ ! -d "$dir" ]]; then
    echo "Missing directory: $dir" >&2
    exit 1
  fi
done

if [[ "$DRY_RUN" == true ]]; then
  echo "Backend dir : $BACKEND_DIR"
  echo "Frontend dir: $FRONTEND_DIR"
  echo "Backend cmd : $BACKEND_CMD"
  echo "Frontend cmd: $FRONTEND_CMD"
  exit 0
fi

if [[ ! -x "$BACKEND_VENV_BIN/uvicorn" ]]; then
  echo "Backend virtualenv uvicorn not found at: $BACKEND_VENV_BIN/uvicorn" >&2
  echo "Create backend venv and install deps first." >&2
  exit 1
fi

if ! command -v npm >/dev/null 2>&1; then
  echo "npm is not installed or not in PATH." >&2
  exit 1
fi

backend_pid=""
frontend_pid=""

cleanup() {
  set +e
  if [[ -n "$backend_pid" ]] && kill -0 "$backend_pid" >/dev/null 2>&1; then
    kill "$backend_pid" >/dev/null 2>&1
  fi
  if [[ -n "$frontend_pid" ]] && kill -0 "$frontend_pid" >/dev/null 2>&1; then
    kill "$frontend_pid" >/dev/null 2>&1
  fi
  wait >/dev/null 2>&1
}

trap cleanup EXIT INT TERM

echo "Starting backend..."
(
  cd "$BACKEND_DIR"
  exec bash -lc "$BACKEND_CMD"
) &
backend_pid=$!

echo "Starting frontend..."
(
  cd "$FRONTEND_DIR"
  exec bash -lc "$FRONTEND_CMD"
) &
frontend_pid=$!

echo "Backend PID : $backend_pid"
echo "Frontend PID: $frontend_pid"
echo "Press Ctrl+C to stop both services."

wait -n "$backend_pid" "$frontend_pid"

