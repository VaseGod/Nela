#!/usr/bin/env bash
set -euo pipefail

echo "🚀 Nela Setup Script"
echo "===================="

# ── Check prerequisites ────────────────────────────────────

echo ""
echo "Checking prerequisites..."

# Node.js
if ! command -v node &>/dev/null; then
  echo "❌ Node.js not found. Install Node 20+: https://nodejs.org"
  exit 1
fi
NODE_VERSION=$(node -v | sed 's/v//' | cut -d. -f1)
if [ "$NODE_VERSION" -lt 20 ]; then
  echo "❌ Node.js 20+ required. Found: $(node -v)"
  exit 1
fi
echo "  ✅ Node.js $(node -v)"

# pnpm
if ! command -v pnpm &>/dev/null; then
  echo "  📦 Installing pnpm..."
  npm install -g pnpm@latest
fi
echo "  ✅ pnpm $(pnpm -v)"

# Python (optional)
if command -v python3 &>/dev/null; then
  echo "  ✅ Python $(python3 --version | cut -d' ' -f2)"
else
  echo "  ⚠️  Python 3.11+ not found (optional — needed for infra linting)"
fi

# Docker (optional)
if command -v docker &>/dev/null; then
  echo "  ✅ Docker $(docker --version | cut -d' ' -f3 | tr -d ',')"
else
  echo "  ⚠️  Docker not found (optional — needed for docker compose)"
fi

# ── Install dependencies ──────────────────────────────────

echo ""
echo "Installing dependencies..."
pnpm install

# ── Build ─────────────────────────────────────────────────

echo ""
echo "Building packages..."
pnpm build

# ── Environment ───────────────────────────────────────────

if [ ! -f .env ]; then
  echo ""
  echo "Creating .env from .env.example..."
  cp .env.example .env
  echo "  ✅ .env created — edit it with your config"
fi

# ── Docker (optional) ────────────────────────────────────

if command -v docker &>/dev/null; then
  echo ""
  echo "Starting Docker services (postgres)..."
  docker compose -f infra/docker/docker-compose.yml up -d postgres || {
    echo "  ⚠️  Docker compose failed — you can start it manually later"
  }
fi

# ── Done ──────────────────────────────────────────────────

echo ""
echo "✅ Setup complete!"
echo ""
echo "Next steps:"
echo "  1. Edit .env with your model provider config"
echo "  2. pnpm test        # Run tests"
echo "  3. agent serve      # Start the orchestrator"
echo "  4. agent run \"your task\""
