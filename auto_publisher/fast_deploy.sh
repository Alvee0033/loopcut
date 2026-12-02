#!/usr/bin/env bash
set -euo pipefail

# Ultra-fast overlay deploy: streams ONLY compiled backend dist + frontend .next
# directly from local Docker image into VPS container (~40 MB, zero 4GB uploads!)

TARGET="${1:-root@169.40.116.97}"
PASS="${VPS_PASS:-alvee}"

echo "=== [1/3] Syncing docker-compose.yml & ensuring containers up ==="
sshpass -p "$PASS" rsync -avz -e "ssh -o StrictHostKeyChecking=no" /home/alvee/Desktop/video_studio/auto_publisher/docker-compose.yml "$TARGET:/opt/video_studio/auto_publisher/docker-compose.yml"
sshpass -p "$PASS" ssh -o StrictHostKeyChecking=no "$TARGET" "cd /opt/video_studio/auto_publisher && docker compose up -d"

echo "=== [2/3] Streaming compiled dist/ + .next/ directly from image to VPS ==="
docker run --rm --entrypoint="" postiz-studio:latest \
  tar -C /app -czf - --exclude='apps/frontend/.next/cache' --exclude='apps/frontend/.next/node_modules' \
  apps/backend/dist apps/orchestrator/dist apps/frontend/.next apps/frontend/public \
  | sshpass -p "$PASS" ssh -o StrictHostKeyChecking=no "$TARGET" "cat > /tmp/postiz_overlay.tar.gz"

echo "=== [3/3] Extracting into container & restarting PM2 ==="
sshpass -p "$PASS" ssh -o StrictHostKeyChecking=no "$TARGET" bash -s << 'REMOTE'
set -euo pipefail
docker exec -i auto_publisher-postiz-1 tar -xzf - -C /app < /tmp/postiz_overlay.tar.gz
rm -f /tmp/postiz_overlay.tar.gz
docker restart auto_publisher-postiz-1
REMOTE

echo "=== FAST DEPLOY COMPLETE ==="
