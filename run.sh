#!/usr/bin/env bash
# RUN LAZY RPG MAKER
# Double click this file, or run "./run.sh": it does the rest.
set -euo pipefail
cd "$(dirname "$0")"

if [ ! -d node_modules ]; then
  echo "First run: installing what it needs (a minute or two)…"
  npm install --no-audit --no-fund
fi

echo "Building…"
npm run build --silent

echo "Opening Lazy RPG Maker."
exec npm start --silent
