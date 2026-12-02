// Cấu hình PM2 — chạy API (java -jar) và Web (Node server) như 2 tiến trình.
// Build + khởi động/cập nhật: bash deploy/pm2-deploy.sh
// MySQL vẫn chạy bằng Docker:  docker compose up -d mysql
const WEB_PORT = process.env.WEB_PORT || 8080;
const API_PORT = process.env.API_PORT || 8081;

module.exports = {
  apps: [
    {
      name: 'hotel-api',
      // cwd = apps/api → Spring tự đọc apps/api/.env (MySQL, JWT, Cloudinary, SendGrid...)
      cwd: './apps/api',
      script: process.env.JAVA_BIN || 'java',
      args: `${process.env.JAVA_OPTS || '-Xms256m -Xmx512m'} -jar run/app.jar`,
      interpreter: 'none',
      // SERVER_ADDRESS: API chỉ nghe trên localhost, bên ngoài phải đi qua hotel-web (cổng WEB_PORT)
      env: { PORT: API_PORT, SERVER_ADDRESS: '127.0.0.1', TZ: 'Asia/Ho_Chi_Minh' },
      autorestart: true,
      restart_delay: 5000,
      max_restarts: 10,
      kill_timeout: 15000,
    },
    {
      name: 'hotel-web',
      cwd: './apps/web',
      script: 'server.mjs',
      env: { PORT: WEB_PORT, API_UPSTREAM: `http://127.0.0.1:${API_PORT}` },
      autorestart: true,
    },
  ],
};
