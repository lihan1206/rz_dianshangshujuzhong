#!/bin/zsh
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT_DIR"

STAMP="$(date +"%Y%m%d_%H%M%S")"
OUT_DIR="$ROOT_DIR/release"
OUT_FILE="$OUT_DIR/dianshangshujuzhongtai_light_${STAMP}.tar.gz"

mkdir -p "$OUT_DIR"

tar -czf "$OUT_FILE" \
  --exclude='.git' \
  --exclude='.github' \
  --exclude='.idea' \
  --exclude='.vscode' \
  --exclude='.DS_Store' \
  --exclude='node_modules' \
  --exclude='frontend/node_modules' \
  --exclude='dist' \
  --exclude='frontend/dist' \
  --exclude='build' \
  --exclude='target' \
  --exclude='venv' \
  --exclude='.venv' \
  --exclude='backend/.venv' \
  --exclude='__pycache__' \
  --exclude='*.pyc' \
  --exclude='*.pyo' \
  --exclude='*.pyd' \
  --exclude='*.tsbuildinfo' \
  --exclude='*.tar.gz' \
  --exclude='*.tgz' \
  --exclude='release' \
  --exclude='frontend/dist' \
  --exclude='frontend/coverage' \
  --exclude='coverage' \
  --exclude='htmlcov' \
  --exclude='playwright-report' \
  --exclude='test-results' \
  --exclude='tests' \
  --exclude='test' \
  --exclude='spec' \
  --exclude='specs' \
  --exclude='__tests__' \
  --exclude='scripts/qa*' \
  --exclude='scripts/test*' \
  --exclude='scripts/*test*' \
  --exclude='scripts/*qa*' \
  --exclude='scripts/*smoke*' \
  --exclude='scripts/*playwright*' \
  --exclude='scripts/*cypress*' \
  --exclude='scripts/*jest*' \
  --exclude='scripts/*vitest*' \
  .

echo "Created: $OUT_FILE"
