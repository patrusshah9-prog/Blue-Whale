#!/bin/bash
# Start Jurassic Dollarland locally on http://localhost:3000
cd "$(dirname "$0")" || exit 1

# If a server is already listening on 3000, just say so.
if lsof -i :3000 -sTCP:LISTEN -n -P >/dev/null 2>&1; then
  echo "Already running: http://localhost:3000"
  exit 0
fi

if [ ! -d ".next" ]; then
  echo "No production build found. Building first..."
  npm run build || exit 1
fi

echo "Starting Jurassic Dollarland on http://localhost:3000 ..."
exec npx next start -p 3000
