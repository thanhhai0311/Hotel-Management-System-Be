#!/usr/bin/env bash
# Build và (khởi động lại) hệ thống bằng PM2.
#   bash deploy/pm2-deploy.sh            # git pull → build → pm2 reload
#   bash deploy/pm2-deploy.sh --no-pull  # bỏ qua git pull (đã pull rồi)
# Build lỗi thì dừng ngay, bản đang chạy giữ nguyên.
set -euo pipefail
cd "$(dirname "$0")/.."

# Nạp Node/PM2 (nvm) và Java khi chạy không tương tác (cron, GitHub Actions qua SSH)
export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
# shellcheck disable=SC1091
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"
if [ -x "$HOME/.jdks/jdk-17/bin/java" ]; then
  export JAVA_HOME="$HOME/.jdks/jdk-17"
  export PATH="$JAVA_HOME/bin:$PATH"
fi
export JAVA_BIN="${JAVA_BIN:-$(command -v java)}"

[ "${1:-}" = "--no-pull" ] || git pull --ff-only

echo "==> [1/4] Web: cài thư viện, kiểm tra kiểu, build"
pnpm install --frozen-lockfile
pnpm --filter web typecheck
pnpm --filter web exec vite build --outDir dist-next --emptyOutDir

echo "==> [2/4] API: build jar"
(cd apps/api && ./mvnw -B -q -DskipTests package)

echo "==> [3/4] Chuyển sang bản mới"
mkdir -p apps/api/run
# Copy rồi mv: JVM đang chạy giữ file cũ, không bị hỏng giữa chừng
cp apps/api/target/hotel-management-system-*.jar apps/api/run/app.jar.next
mv -f apps/api/run/app.jar.next apps/api/run/app.jar
rm -rf apps/web/dist-prev
[ -d apps/web/dist ] && mv apps/web/dist apps/web/dist-prev
mv apps/web/dist-next apps/web/dist

pm2 startOrReload ecosystem.config.cjs --update-env
pm2 save >/dev/null

echo "==> [4/4] Chờ API sẵn sàng"
PORT="${WEB_PORT:-8080}"
for _ in $(seq 1 60); do
  if curl -fs "http://127.0.0.1:${PORT}/ping" >/dev/null; then
    echo "OK: http://<IP-VPS>:${PORT}"
    pm2 status
    exit 0
  fi
  sleep 3
done
echo "API không lên sau 3 phút. Log gần nhất:" >&2
pm2 logs hotel-api --lines 40 --nostream >&2
exit 1
