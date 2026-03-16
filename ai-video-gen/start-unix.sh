#!/usr/bin/env bash
set -e

echo ""
echo "============================================="
echo "  AI Video Generator - Quick Start (Mac/Linux)"
echo "============================================="
echo ""

# ── Check dependencies ────────────────────────────────────────────────────────
check() {
  command -v "$1" >/dev/null 2>&1 || { echo "[ERROR] '$1' not found. $2"; exit 1; }
}
check python3  "Install Python 3.10+ from https://python.org"
check node     "Install Node.js 18+ from https://nodejs.org"
check npm      "npm should come with Node.js"

PYTHON=$(command -v python3)
echo "✅ Python: $($PYTHON --version)"
echo "✅ Node:   $(node --version)"

# ── Backend setup ─────────────────────────────────────────────────────────────
cd "$(dirname "$0")/backend"

if [ ! -d "venv" ]; then
  echo ""
  echo "[1/4] Creating Python virtual environment..."
  $PYTHON -m venv venv
fi

echo "[2/4] Activating venv and installing packages..."
source venv/bin/activate
pip install --upgrade pip -q
pip install -r requirements.txt -q
echo "✅ Backend dependencies installed"

# ── Start backend in background ───────────────────────────────────────────────
echo "[3/4] Starting Python backend..."
python app.py &
BACKEND_PID=$!
echo "✅ Backend started (PID $BACKEND_PID)"

# ── Frontend setup ────────────────────────────────────────────────────────────
cd ../frontend
if [ ! -d "node_modules" ]; then
  echo "[4/4] Installing frontend dependencies..."
  npm install
fi

echo ""
echo "============================================="
echo "  Backend  : http://localhost:5000"
echo "  Frontend : http://localhost:5173"
echo "============================================="
echo ""
echo "Starting frontend dev server... (Ctrl+C to stop all)"
echo ""

# Trap to kill backend when script exits
trap "kill $BACKEND_PID 2>/dev/null; echo 'Servers stopped.'" EXIT

npm run dev
