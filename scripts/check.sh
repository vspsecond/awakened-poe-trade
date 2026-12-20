#!/usr/bin/env bash
# Checks for the lite branch: lint, build and tests. The same script runs locally and in CI.
set -euo pipefail
command -v npm >/dev/null || export PATH="/c/Program Files/nodejs:$PATH"
cd "$(dirname "$0")/../renderer"
if [ -n "${CI:-}" ] || [ ! -d node_modules ]; then npm ci --no-audit --no-fund; fi
npm run lint
npm run build
npx vitest run
