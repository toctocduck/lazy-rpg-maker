#!/usr/bin/env bash
# BUILD THE LINUX PACKAGES
# When it finishes, the files are in dist/
set -euo pipefail
cd "$(dirname "$0")"

if [ ! -d node_modules ]; then
  echo "First run: installing what it needs (a minute or two)…"
  npm install --no-audit --no-fund
fi

echo "Building the packages…"
npm run dist

echo
echo "Done. In dist/ you will find:"
ls -1 dist/*.deb dist/*.AppImage 2>/dev/null || echo "  (nothing yet, read the messages above)"
