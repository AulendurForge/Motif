#!/bin/zsh
set -e
cd "${0:A:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null || [[ ! -d node_modules ]]; then
  echo "Run npm ci with Node 24 or newer in this folder, or open Motif.html from the offline download."
  exit 1
fi
node build.js
exec node launch.js --codex
