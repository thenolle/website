#!/usr/bin/env bash
set -euo pipefail
cd /srv/thenolle.com
git pull --ff-only
bun install --frozen-lockfile
bun run build
sudo systemctl restart thenolle
sleep 1
curl -fsS http://127.0.0.1:3000/api/health