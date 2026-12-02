#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
WORKER_SCRIPT="${SCRIPT_DIR}/worker.py"
ENV_FILE="${SCRIPT_DIR}/.env"
SERVICE_NAME="antigravity-video-worker.service"
USER_SYSTEMD_DIR="${HOME}/.config/systemd/user"
SERVICE_PATH="${USER_SYSTEMD_DIR}/${SERVICE_NAME}"
PYTHON_BIN="$(command -v python3)"

if [ ! -f "${WORKER_SCRIPT}" ]; then
  echo "Error: worker.py not found at ${WORKER_SCRIPT}" >&2
  exit 1
fi

if ! command -v systemctl >/dev/null 2>&1; then
  echo "Error: systemctl not found." >&2
  exit 1
fi

if ! command -v agy >/dev/null 2>&1 && [ ! -x "${HOME}/.local/bin/agy" ]; then
  echo "Warning: 'agy' binary not found in PATH or ${HOME}/.local/bin/agy" >&2
fi

if [ ! -f "${ENV_FILE}" ] || ! grep -q '^WORKER_TOKEN=' "${ENV_FILE}" 2>/dev/null; then
  echo "Note: WORKER_TOKEN not found in ${ENV_FILE}. Set WORKER_TOKEN in ${ENV_FILE} before/after starting if your VPS requires auth."
fi

mkdir -p "${USER_SYSTEMD_DIR}"

cat > "${SERVICE_PATH}" <<EOF
[Unit]
Description=Antigravity Local RTX 3050 GPU Video Render Worker
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
WorkingDirectory=${SCRIPT_DIR}
Environment=PYTHONUNBUFFERED=1
Environment=PATH=${HOME}/.local/bin:/usr/local/bin:/usr/bin:/bin
Environment=STUDIO_API_URL=${STUDIO_API_URL:-http://169.40.116.97:5000/api/studio}
Environment=VIDEO_STUDIO_DIR=${VIDEO_STUDIO_DIR:-/home/alvee/Desktop/video_studio}
Environment=POLL_INTERVAL=${POLL_INTERVAL:-5}
EnvironmentFile=-${ENV_FILE}
ExecStart=${PYTHON_BIN} -u ${WORKER_SCRIPT}
Restart=always
RestartSec=5
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=default.target
EOF

chmod 0644 "${SERVICE_PATH}"
chmod +x "${WORKER_SCRIPT}"

# Enable lingering so systemd --user keeps the worker running across logouts/reboots
if command -v loginctl >/dev/null 2>&1; then
  loginctl enable-linger "${USER}" >/dev/null 2>&1 || \
    echo "Note: Could not enable linger automatically; run 'sudo loginctl enable-linger ${USER}' if needed across reboots."
fi

systemctl --user daemon-reload
systemctl --user enable "${SERVICE_NAME}"
systemctl --user restart "${SERVICE_NAME}"

echo "Installed and started ${SERVICE_NAME} at ${SERVICE_PATH}"
systemctl --user --no-pager --full status "${SERVICE_NAME}" || true
echo ""
echo "Useful commands:"
echo "  journalctl --user -u ${SERVICE_NAME} -f"
echo "  systemctl --user restart ${SERVICE_NAME}"
echo "  systemctl --user stop ${SERVICE_NAME}"
