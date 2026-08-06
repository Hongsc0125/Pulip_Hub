#!/usr/bin/env bash
# origin/main 에 새 커밋 있으면 pull + 백엔드 의존성 설치 + 서비스 재시작.
# systemd timer(pulip-deploy.timer)가 1분마다 실행. 로그는 journalctl -u pulip-deploy.
set -e
cd /root/pulip_hub

git fetch --quiet origin main
LOCAL=$(git rev-parse HEAD)
REMOTE=$(git rev-parse origin/main)

if [ "$LOCAL" = "$REMOTE" ]; then
  exit 0   # 최신 — 변경 없음
fi

echo "$(date '+%F %T') deploy ${LOCAL:0:7} -> ${REMOTE:0:7}"
git pull --quiet --ff-only origin main
npm --prefix server install --omit=dev --no-audit --no-fund >/dev/null 2>&1 || true
systemctl restart pulip-hub
echo "$(date '+%F %T') restarted ($(git rev-parse --short HEAD))"
