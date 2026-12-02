#!/usr/bin/env bash
set -euo pipefail

if [ $# -lt 1 ]; then
  echo "Usage: ./deploy_vps.sh <user@vps_ip> [ssh_port]"
  exit 1
fi

TARGET="$1"
PORT="${2:-22}"
REMOTE_DIR="/opt/video_studio"

echo "=== [1/4] Preparing remote directory on $TARGET ==="
ssh -p "$PORT" "$TARGET" "mkdir -p $REMOTE_DIR/auto_publisher $REMOTE_DIR/Rendered_Videos"

echo "=== [2/4] Syncing auto_publisher + Rendered_Videos ==="
rsync -avz -e "ssh -p $PORT" /home/alvee/Desktop/video_studio/auto_publisher/ "$TARGET:$REMOTE_DIR/auto_publisher/"
rsync -avz -e "ssh -p $PORT" /home/alvee/Desktop/video_studio/Rendered_Videos/ "$TARGET:$REMOTE_DIR/Rendered_Videos/"

echo "=== [3/4] Installing Docker (if missing) & starting Postiz + Auto-Publisher ==="
ssh -p "$PORT" "$TARGET" bash -s << 'REMOTE'
set -euo pipefail
if ! command -v docker >/dev/null 2>&1; then
  curl -fsSL https://get.docker.com | sh
fi
cd /opt/video_studio/auto_publisher
if [ ! -f .env ]; then
  cp .env.example .env
  PUBLIC_IP=$(curl -s ifconfig.me || echo "localhost")
  sed -i "s|YOUR_VPS_IP|$PUBLIC_IP|g" .env
fi
docker compose up -d --build
REMOTE

echo "=== [4/4] Done! ==="
echo "Postiz UI:         http://<VPS_IP>:5000"
echo "Auto-Publisher UI: http://<VPS_IP>:8090"
