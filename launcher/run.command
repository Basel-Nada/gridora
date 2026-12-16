#!/bin/bash
cd "$(dirname "$0")" || exit 1
if [ ! -f "launcher/server.js" ]; then
  echo ""
  echo "  File launcher/server.js is missing. Unzip the whole folder again."
  echo ""
  read -r _
  exit 1
fi
if ! command -v node >/dev/null 2>&1; then
  echo ""
  echo "  Node.js is not installed. Download it from https://nodejs.org (LTS), then run this file again."
  echo "  You can still play alone: open index.html by double-click."
  echo ""
  read -r _
  exit 1
fi
node "$(dirname "$0")/launcher/server.js"
