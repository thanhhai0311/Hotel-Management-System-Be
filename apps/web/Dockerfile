# Build context: thư mục gốc monorepo (cần pnpm-lock.yaml + pnpm-workspace.yaml)
#   docker build -f apps/web/Dockerfile .
FROM node:22-alpine AS build
WORKDIR /repo
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json apps/web/
RUN pnpm install --frozen-lockfile --filter web
COPY apps/web apps/web
# Để trống → web gọi API cùng domain (nginx proxy /api). Đặt URL nếu API ở domain khác.
ARG VITE_API_URL=
ENV VITE_API_URL=$VITE_API_URL
RUN pnpm --filter web build

FROM nginx:1.27-alpine
# Template được envsubst khi container khởi động (biến API_UPSTREAM)
COPY apps/web/nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /repo/apps/web/dist /usr/share/nginx/html
ENV API_UPSTREAM=http://api:8081
EXPOSE 80
