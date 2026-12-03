#!/bin/zsh
cd "$(dirname "$0")"
echo "Starting SevaLive on http://localhost:3000 ..."
(sleep 3 && open "http://localhost:3000") &
npm run dev
