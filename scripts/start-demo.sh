#!/usr/bin/env bash
# Local hackathon demo — starts backend + frontend
set -e

ROOT="$(cd "$(dirname "$0")/.." && pwd)"

echo "Starting Green Claims Scorer (local demo)..."

# Free port 8000 if something is already running
if lsof -nP -iTCP:8000 -sTCP:LISTEN >/dev/null 2>&1; then
  echo "Port 8000 in use — stop the other server first, or run: kill \$(lsof -t -i:8000)"
  exit 1
fi

cd "$ROOT/backend"
if [ ! -d .venv ]; then
  echo "Creating Python venv..."
  python3 -m venv .venv
  source .venv/bin/activate
  pip install -r requirements.txt
else
  source .venv/bin/activate
fi

cd "$ROOT/frontend"
if [ ! -d node_modules ]; then
  echo "Installing frontend dependencies..."
  npm install
fi

echo ""
echo "Backend:  http://127.0.0.1:8000"
echo "Frontend: http://localhost:5173"
echo "Report:   http://127.0.0.1:8000/report"
echo ""
echo "Press Ctrl+C to stop both servers."
echo ""

cd "$ROOT/backend"
source .venv/bin/activate
uvicorn app.main:app --reload --port 8000 &
BACKEND_PID=$!

cleanup() {
  kill "$BACKEND_PID" 2>/dev/null || true
}
trap cleanup EXIT

cd "$ROOT/frontend"
npm run dev
