# Hotel Management System

Hệ thống **quản lý khách sạn & đặt phòng trực tuyến**: website đặt phòng cho khách và trang quản trị cho lễ tân / quản lý (sơ đồ phòng, nhận – trả phòng, hoá đơn, dịch vụ, khuyến mãi, phân ca nhân viên...).

Repo được tổ chức dạng **monorepo**:

| App | Thư mục | Công nghệ |
| --- | --- | --- |
| API | [`apps/api`](apps/api) | Java 17 · Spring Boot 2.7 · Spring Security + JWT · Spring Data JPA · MySQL 8 |
| Web | [`apps/web`](apps/web) | React 18 · Vite 6 · TypeScript · Ant Design 5 · TanStack Query · Zustand |

---

## Mục lục

1. [Kiến trúc](#1-kiến-trúc)
2. [Công nghệ sử dụng](#2-công-nghệ-sử-dụng)
3. [Chức năng hệ thống](#3-chức-năng-hệ-thống)
4. [Cấu trúc thư mục](#4-cấu-trúc-thư-mục)
5. [Chạy môi trường dev](#5-chạy-môi-trường-dev)
6. [Biến môi trường](#6-biến-môi-trường)
7. [CI/CD](#7-cicd)
8. [Deploy](#8-deploy)
9. [Tài liệu API](#9-tài-liệu-api)
10. [Quy tắc nghiệp vụ](#10-quy-tắc-nghiệp-vụ)
11. [Lưu ý & hạn chế đã biết](#11-lưu-ý--hạn-chế-đã-biết)

---

## 1. Kiến trúc

```mermaid
flowchart LR
  subgraph Client
    W[Web React<br/>Vite + Ant Design]
  end
  subgraph Server
    N[nginx<br/>static + proxy /api] --> A[Spring Boot API<br/>:8081]
    A --> DB[(MySQL 8)]
    S[Scheduler 02:00<br/>xoá ảnh CCCD hết hạn] --> A
  end
  W -- HTTPS / JWT --> N
  A -- upload ảnh --> C[Cloudinary]
  A -- upload file --> S3[AWS S3]
  A -- gửi OTP --> SG[SendGrid]
  A -- tạo mã QR --> VQ[VietQR]
  SP[SePay webhook] -- giao dịch chuyển khoản --> A
```

- **Web** là SPA. Khi dev, Vite proxy `/api` sang API nên không cần cấu hình CORS. Khi chạy Docker, nginx phục vụ file tĩnh và proxy `/api` sang container API. Khi deploy tách domain (Vercel + Render), web gọi API qua `VITE_API_URL` và API cho phép origin qua `CORS_ALLOWED_ORIGINS`.
- **API** là REST stateless, xác thực bằng JWT (header `Authorization: Bearer <token>`), phân quyền theo vai trò `ADMIN`, `STAFF`, `CUSTOMER`.
- **Thanh toán**: API tạo mã VietQR với nội dung `THANHTOAN BILL <id>`. Khi khách chuyển khoản, SePay gọi webhook `/api/sepay/webhook` → API khớp số tiền và tự xác nhận hoá đơn. Lễ tân cũng có thể xác nhận thủ công (tiền mặt/chuyển khoản).

## 2. Công nghệ sử dụng

### Backend (`apps/api`)

| Thành phần | Công nghệ |
| --- | --- |
| Ngôn ngữ / runtime | Java 17 (source level 1.8), Maven Wrapper |
| Framework | Spring Boot 2.7.18 (Web, Data JPA, Security, Validation, Mail) |
| Cơ sở dữ liệu | MySQL 8 (Hibernate, `ddl-auto=none` — schema nằm ở `apps/api/db/db.sql`) |
| Xác thực | JWT (jjwt 0.11.5), BCrypt |
| Tài liệu API | springdoc-openapi (Swagger UI) |
| Lưu ảnh | Cloudinary (ảnh phòng, loại phòng, dịch vụ, khuyến mãi, đánh giá, CCCD), AWS S3 (`/api/images/upload`) |
| Email | SendGrid (OTP đăng ký) |
| Thanh toán | VietQR (sinh mã QR), SePay (webhook xác nhận chuyển khoản) |
| Khác | Lombok, ModelMapper, `@Scheduled` dọn ảnh CCCD |

### Frontend (`apps/web`)

| Thành phần | Công nghệ |
| --- | --- |
| Build | Vite 6, TypeScript 5 (strict) |
| UI | React 18, Ant Design 5 (locale `vi_VN`), @ant-design/icons |
| Data fetching | TanStack Query 5 + Axios (interceptor gắn JWT, tự đăng xuất khi 401) |
| State | Zustand (phiên đăng nhập, giỏ đặt phòng — lưu localStorage) |
| Routing | React Router 6 |
| Ngày giờ | dayjs (locale `vi`) |
| Chất lượng code | ESLint 9 (typescript-eslint, react-hooks) |

### Hạ tầng

pnpm workspace · Docker / Docker Compose · nginx · GitHub Actions · GHCR · Render · Vercel.

## 3. Chức năng hệ thống

### Khách hàng (website đặt phòng)

- **Trang chủ**: tìm phòng theo ngày nhận/trả & số khách, ưu đãi đang chạy, các hạng phòng (giá sau khuyến mãi), đánh giá nổi bật, địa điểm lân cận.
- **Tìm phòng trống**: gom theo loại phòng (kiểu OTA), lọc theo giá/tiện nghi, sắp xếp; chọn **nhiều phòng** trong cùng 1 đơn; tự áp dụng khuyến mãi tốt nhất của loại phòng.
- **Chi tiết loại phòng**: thư viện ảnh, diện tích, giường, sức chứa, tiện nghi, chính sách, đánh giá.
- **Đặt phòng**: xác nhận thông tin, chính sách, tổng tiền (tạm tính + VAT 10%) → tạo hoá đơn → **thanh toán VietQR** (tự xác nhận qua SePay) hoặc thanh toán tại quầy.
- **Đăng ký có OTP email**, đăng nhập, cập nhật hồ sơ, đổi mật khẩu.
- **Đặt phòng của tôi**: theo dõi trạng thái (sắp tới / đang ở / hoàn tất / đã huỷ), huỷ phòng, **gọi dịch vụ phòng**, xem hoá đơn, viết đánh giá.
- **Hoá đơn của tôi**: chi tiết phòng + dịch vụ, thanh toán online.
- **Đánh giá**: điểm trung bình, phân bố sao, lọc theo loại; viết/sửa/xoá đánh giá kèm ảnh.

### Lễ tân / Nhân viên (`/admin`, vai trò STAFF & ADMIN)

- **Tổng quan**: công suất phòng, khách đang lưu trú, doanh thu, hoá đơn chưa thu, danh sách khách đến/đi hôm nay với nút nhận/trả phòng nhanh.
- **Sơ đồ phòng**: lưới phòng theo tầng, màu theo trạng thái (trống / có khách / đang dọn / bảo trì), tên khách đang ở & khách sắp đến; thao tác nhận phòng, trả phòng, gọi dịch vụ, xem hoá đơn ngay trên phòng.
- **Đặt phòng**: lọc theo trạng thái/ngày/từ khoá; **nhận phòng** (chụp ảnh CCCD), **trả phòng** (mở thu tiền), huỷ, gọi dịch vụ.
- **Đặt phòng tại quầy** (walk-in): chọn ngày → chọn phòng trống + khuyến mãi → khách vãng lai (tên, SĐT, CCCD) hoặc khách có tài khoản.
- **Hoá đơn**: thống kê đã thu / chờ thu, thu tiền (QR hoặc tiền mặt), đánh dấu đã nhận phòng, **in hoá đơn**.
- **Dịch vụ phòng**: danh sách order dịch vụ, sửa số lượng, huỷ, xoá (tự cập nhật tiền hoá đơn).
- **Khách hàng**: hồ sơ, ảnh CCCD, lịch sử lưu trú, **gỡ hạn chế** cho khách bị khoá do huỷ phòng nhiều lần.
- **Lịch phân ca** (xem theo tuần, ai đang trong ca), **Ca làm việc** (xem).

### Quản trị (vai trò ADMIN)

- Danh mục: **Phòng**, **Loại phòng** (giá, tiện nghi, ảnh, ngừng kinh doanh), **Trạng thái phòng**, **Dịch vụ** & **Nhóm dịch vụ**, **Khuyến mãi** (banner, % giảm, thời gian, bật/tắt), **KM theo loại phòng**, **Địa điểm lân cận**.
- Nhân sự: **Tài khoản** (tạo, sửa, khoá/mở, đổi vai trò, xoá), **Vai trò**, **Ca làm việc**, **Phân ca** (bấm vào lịch tuần để phân ca).
- Kiểm duyệt **đánh giá**.

## 4. Cấu trúc thư mục

```
.
├── apps/
│   ├── api/                        # Spring Boot API
│   │   ├── db/db.sql               # Schema + dữ liệu mẫu (MySQL dump)
│   │   ├── db/seed-dev.sql         # Đặt mật khẩu 123456 cho tài khoản mẫu (chỉ dev)
│   │   ├── src/main/java/com/javaweb/
│   │   │   ├── controller/  api/   # REST controllers (+ webhook SePay)
│   │   │   ├── service/ impl/      # Nghiệp vụ
│   │   │   ├── repository/         # Spring Data JPA
│   │   │   ├── model/entity|dto/   # Entity & DTO
│   │   │   ├── security/ config/   # JWT, phân quyền, CORS, OpenAPI
│   │   │   └── scheduler/          # Job dọn ảnh CCCD
│   │   ├── Dockerfile  mvnw  pom.xml  .env.example
│   └── web/                        # React + Vite
│       ├── src/
│       │   ├── api/                # axios client, types, toàn bộ endpoint
│       │   ├── components/         # Thành phần dùng chung (thanh toán, hoá đơn, check-in...)
│       │   ├── layouts/            # PublicLayout, AdminLayout
│       │   ├── pages/public|auth|account|admin/
│       │   ├── store/              # zustand: auth, cart
│       │   └── lib/                # format, hằng số
│       ├── Dockerfile  nginx.conf.template  vercel.json
├── .github/workflows/ci.yml        # Lint, typecheck, build, test, đẩy image GHCR
├── .github/workflows/deploy.yml    # Deploy Render / Vercel / VPS
├── docker-compose.yml              # Chạy local đầy đủ
├── docker-compose.prod.yml         # Production trên VPS (build tại chỗ hoặc image GHCR, HTTPS qua Caddy)
├── deploy/                         # Caddyfile, prod.env.example
├── render.yaml                     # Render Blueprint
├── package.json  pnpm-workspace.yaml
└── .env.example
```

## 5. Chạy môi trường dev

### Yêu cầu

- **Docker** + Docker Compose v2
- **Node.js ≥ 20** và **pnpm** (`corepack enable` là có pnpm đúng phiên bản)
- **JDK 17** (chỉ cần nếu chạy API trực tiếp, không qua Docker). Không cần cài Maven — dùng `./mvnw`.

### Cách 1 — Chạy toàn bộ bằng Docker (nhanh nhất)

```bash
cp .env.example .env          # sửa secret nếu cần
docker compose up -d --build  # MySQL + API + Web
```

| Dịch vụ | URL |
| --- | --- |
| Website | http://localhost:8080 |
| API | http://localhost:8081 (health: `/ping`) |
| Swagger UI | http://localhost:8081/swagger-ui.html |
| MySQL | `localhost:3307` (user `hotel` / `hotel123`, DB `railway`) |

Lần đầu khởi động, MySQL tự nạp `apps/api/db/db.sql` và `seed-dev.sql`. Muốn nạp lại từ đầu: `docker compose down -v`.

### Cách 2 — Dev có hot-reload (khuyến nghị khi code)

```bash
corepack enable
pnpm install

# 1) Database
pnpm db:up                                   # = docker compose up -d mysql

# 2) API (terminal 1) — Spring đọc thêm biến từ apps/api/.env
cp apps/api/.env.example apps/api/.env
pnpm dev:api                                 # = cd apps/api && ./mvnw spring-boot:run

# 3) Web (terminal 2)
pnpm dev:web                                 # http://localhost:5173 (proxy /api → :8081)
```

Hoặc chạy cả API và web cùng lúc: `pnpm dev`.

### Tài khoản dùng thử (sau khi nạp `seed-dev.sql`)

| Vai trò | Email | Mật khẩu |
| --- | --- | --- |
| Admin | `admin@gmail.com` | `123456` |
| Staff | `hai@gmail.com` | `123456` |
| Customer | `over2505@gmail.com` | `123456` |

> Không dùng `seed-dev.sql` trên production.

### Lệnh hữu ích

| Lệnh | Mô tả |
| --- | --- |
| `pnpm dev` | Chạy API + web song song |
| `pnpm lint` / `pnpm typecheck` | Kiểm tra code web |
| `pnpm build` | Build web (`apps/web/dist`) và API (`apps/api/target/*.jar`) |
| `pnpm docker:up` / `pnpm docker:down` | Bật/tắt toàn bộ stack Docker |
| `cd apps/api && ./mvnw verify` | Build + test API |

### Các tích hợp bên thứ ba khi dev

Ứng dụng khởi động được với giá trị giả (`dummy`) cho Cloudinary/S3/SendGrid/SePay, nhưng các chức năng sau cần key thật:

- Upload ảnh (phòng, loại phòng, dịch vụ, khuyến mãi, đánh giá, CCCD) → **Cloudinary**
- Upload ảnh địa điểm → **AWS S3** (hoặc dán URL ảnh)
- Đăng ký tài khoản khách (gửi OTP) → **SendGrid**
- Tự xác nhận chuyển khoản → **SePay** (cấu hình webhook trỏ về `https://<api>/api/sepay/webhook`, header `Authorization` chứa `SEPAY_API_KEY`)

## 6. Biến môi trường

### API (`apps/api/.env` khi chạy trực tiếp, hoặc `.env` gốc khi chạy Docker)

| Biến | Bắt buộc | Mô tả |
| --- | --- | --- |
| `PORT` | | Cổng HTTP (mặc định `8081`; Render tự truyền) |
| `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_DB`, `MYSQL_USER`, `MYSQL_PASSWORD` | ✔ | Kết nối MySQL |
| `JWT_SECRET` | ✔ | Khoá ký JWT HS256, **≥ 32 ký tự** |
| `JWT_EXPIRATION` | ✔ | Thời hạn token (ms), ví dụ `86400000` = 1 ngày |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | ✔ | Lưu ảnh |
| `AWS_REGION`, `AWS_BUCKET_NAME`, `AWS_ACCESS_KEY`, `AWS_SECRET_KEY` | ✔ | S3 (không được để trống) |
| `SENDGRID_API_KEY`, `MAIL_USERNAME` | ✔ | Gửi email OTP |
| `SEPAY_API_KEY` | ✔ | Token xác thực webhook SePay |
| `CORS_ALLOWED_ORIGINS` | | Danh sách origin được phép, phân tách dấu phẩy |

### Web (`apps/web/.env`)

| Biến | Mô tả |
| --- | --- |
| `VITE_API_URL` | URL gốc của API khi build production. Để trống nếu web & API cùng domain (Docker/nginx). Ví dụ: `https://hotel-api.onrender.com` |
| `VITE_PROXY_TARGET` | Chỉ dùng khi dev — đích proxy `/api` (mặc định `http://localhost:8081`) |

### Docker Compose (`.env` gốc)

Xem [`.env.example`](.env.example): gồm biến MySQL, biến API ở trên, cổng host (`WEB_PORT`, `API_PORT`, `MYSQL_PORT`) và `IMAGE_PREFIX`/`IMAGE_TAG` cho `docker-compose.prod.yml`.

## 7. CI/CD

### CI — [`.github/workflows/ci.yml`](.github/workflows/ci.yml)

Chạy trên mọi Pull Request và push vào `main`:

1. **changes** — phát hiện app nào thay đổi (`dorny/paths-filter`); trên PR chỉ chạy job của app bị ảnh hưởng.
2. **api** — JDK 17, cache Maven, `./mvnw -B verify`, lưu file `.jar` làm artifact.
3. **web** — pnpm + Node 22, `lint` → `typecheck` → `build`, lưu `dist` làm artifact.
4. **docker** (chỉ trên `main`) — build và đẩy 2 image lên GitHub Container Registry:
   - `ghcr.io/<owner>/<repo>-api:latest` và `:sha-xxxxxxx`
   - `ghcr.io/<owner>/<repo>-web:latest` và `:sha-xxxxxxx`

### CD — [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)

Tự chạy khi CI trên `main` **thành công** (hoặc chạy tay: *Actions → Deploy → Run workflow*). Có 3 đích, **đích nào chưa cấu hình secret thì tự bỏ qua**:

| Đích | Secrets cần thêm (*Settings → Secrets and variables → Actions*) |
| --- | --- |
| API → Render | `RENDER_DEPLOY_HOOK_API` |
| Web → Vercel | `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` |
| Toàn bộ → VPS | `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY`, `VPS_PATH` |

Các job dùng GitHub Environment `production` — có thể bật *Required reviewers* để duyệt trước khi deploy.

## 8. Deploy

### Phương án A — Render (API) + Vercel (Web) + MySQL managed

1. **Database**: tạo MySQL 8 (Railway, Aiven, PlanetScale-compatible, AWS RDS...). Import schema:
   ```bash
   mysql -h <host> -P <port> -u <user> -p <db> < apps/api/db/db.sql
   ```
   > `db.sql` có lệnh `CREATE DATABASE railway; USE railway;` — nếu DB của bạn tên khác, sửa 2 dòng đầu file hoặc đặt `MYSQL_DB=railway`.
2. **API trên Render**: *New → Blueprint* → chọn repo (dùng [`render.yaml`](render.yaml)), hoặc *New → Web Service → Docker* với Dockerfile `apps/api/Dockerfile`, context `apps/api`, health check `/ping`.
   - Điền các biến môi trường ở mục 6, `CORS_ALLOWED_ORIGINS=https://<domain-vercel>`.
   - *Settings → Deploy Hook* → copy URL vào secret `RENDER_DEPLOY_HOOK_API`.
3. **Web trên Vercel**: *Import project* → **Root Directory = `apps/web`**, Framework = Vite (Vercel tự nhận pnpm workspace).
   - Env: `VITE_API_URL=https://<api>.onrender.com`.
   - Lấy `VERCEL_TOKEN` (Account Settings → Tokens), `VERCEL_ORG_ID` và `VERCEL_PROJECT_ID` (file `.vercel/project.json` sau khi chạy `npx vercel link` trong `apps/web`) → thêm vào GitHub secrets.
   - `vercel.json` đã cấu hình rewrite SPA.
4. Merge vào `main` → CI xanh → Deploy tự chạy.

> Có thể deploy web lên Render Static Site (đã khai báo trong `render.yaml`) thay cho Vercel.

### Phương án B — Một VPS với Docker Compose (build ngay trên VPS)

Yêu cầu: VPS Ubuntu 22.04/24.04, **RAM ≥ 2 GB** (1 GB thì cần thêm swap), mở cổng 22/80/443. Có tên miền thì trỏ bản ghi **A** về IP VPS để bật HTTPS.

```bash
# 1. Cài Docker
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER && newgrp docker

# 2. Lấy code (repo private: dùng Personal Access Token hoặc deploy key)
git clone -b feat/monorepo https://github.com/<owner>/<repo>.git hotel && cd hotel

# 3. Cấu hình
cp deploy/prod.env.example .env
nano .env        # DOMAIN, mật khẩu MySQL, JWT_SECRET (openssl rand -base64 32), key Cloudinary/SendGrid/SePay
#   Có tên miền: giữ COMPOSE_PROFILES=https, WEB_PORT=127.0.0.1:8080
#   Chỉ có IP  : COMPOSE_PROFILES=   và   WEB_PORT=80

# 4. Build & chạy (file .env đã chọn sẵn docker-compose.prod.yml)
docker compose up -d --build
docker compose logs -f api     # chờ "Started Application"
```

- Truy cập `https://<tên-miền>` (Caddy tự xin chứng chỉ Let's Encrypt) hoặc `http://<IP-VPS>`.
- Chỉ Caddy/nginx mở cổng ra ngoài; API và MySQL nằm trong mạng nội bộ Docker.
- **Cập nhật phiên bản**: `git pull && docker compose up -d --build`.
- **Tự deploy từ GitHub**: thêm secrets `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY`, `VPS_PATH` (đường dẫn thư mục `hotel`). Sau khi merge `main`, workflow Deploy SSH vào VPS, `git pull` rồi build lại (hoặc kéo image GHCR nếu `.env` có `IMAGE_PREFIX=ghcr.io/...`).
- **Sao lưu DB**: `docker compose exec mysql sh -c 'mysqldump -uroot -p"$MYSQL_ROOT_PASSWORD" railway' > backup-$(date +%F).sql`.
- Webhook SePay: `https://<tên-miền>/api/sepay/webhook`.
- ⚠️ Tài khoản `admin@gmail.com` trong `db.sql` có mật khẩu `123456` — **đổi ngay sau khi deploy** (trang Tài khoản → Thông tin tài khoản).

### Phương án B2 — VPS chạy bằng PM2 (không cần sudo)

API (`java -jar`) và Web (`apps/web/server.mjs`: phục vụ file tĩnh + proxy `/api`) chạy dưới **PM2**; chỉ MySQL chạy bằng Docker. Một lệnh để build và cập nhật: [`deploy/pm2-deploy.sh`](deploy/pm2-deploy.sh) — build lỗi thì dừng, bản đang chạy giữ nguyên.

**Cài đặt một lần** (không cần sudo, mọi thứ nằm trong `$HOME`):

```bash
# Node 22 + pnpm + PM2 (qua nvm)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash
. ~/.nvm/nvm.sh && nvm install 22 && corepack enable && npm i -g pm2

# JDK 17 (Temurin) vào ~/.jdks/jdk-17
mkdir -p ~/.jdks && curl -L "https://api.adoptium.net/v3/binary/latest/17/ga/linux/x64/jdk/hotspot/normal/eclipse" | tar xz -C ~/.jdks
ln -sfn ~/.jdks/jdk-17.* ~/.jdks/jdk-17 && ~/.jdks/jdk-17/bin/java -version

# MySQL (Docker) — chỉ chạy service mysql, mở 127.0.0.1:3307
cd ~/hotel && docker compose up -d mysql

# Cấu hình API: Spring đọc apps/api/.env
cp apps/api/.env.example apps/api/.env && chmod 600 apps/api/.env
#   MYSQL_HOST=127.0.0.1  MYSQL_PORT=3307  MYSQL_USER/MYSQL_PASSWORD như .env gốc, JWT_SECRET, key Cloudinary/SendGrid/SePay

# Lần chạy đầu
bash deploy/pm2-deploy.sh --no-pull

# Tự chạy lại sau khi VPS khởi động (không cần sudo)
(crontab -l 2>/dev/null; echo '@reboot . $HOME/.nvm/nvm.sh && pm2 resurrect') | crontab -
```

**Mỗi lần có code mới**: `cd ~/hotel && bash deploy/pm2-deploy.sh` (tự `git pull` → build → `pm2 reload`). Với GitHub Actions (secrets `VPS_*`), workflow Deploy tự nhận ra chế độ PM2 và chạy script này.

| Việc | Lệnh |
| --- | --- |
| Build + đổi bản + reload (không pull) | `pnpm release` |
| Chỉ build (chưa đụng bản đang chạy) | `pnpm release:build` |
| Đổi sang bản vừa build | `pnpm release:swap` rồi `pnpm pm2:reload` |
| Trạng thái | `pm2 status` |
| Log | `pm2 logs hotel-api` / `pm2 logs hotel-web` |
| Khởi động lại | `pm2 restart hotel-api` |
| Đổi cổng web | `WEB_PORT=9090 bash deploy/pm2-deploy.sh --no-pull` |

> Không chạy đồng thời với container `api`/`web` của Docker (trùng cổng 8080/8081): chuyển sang PM2 thì `docker compose rm -sf api web` và chỉ `docker compose up -d mysql`.

### Phương án C — Tự build image không qua CI

```bash
docker build -t hotel-api ./apps/api
docker build -t hotel-web -f apps/web/Dockerfile .                          # web gọi /api cùng domain
docker build -t hotel-web --build-arg VITE_API_URL=https://api.example.com -f apps/web/Dockerfile .
```

## 9. Tài liệu API

Swagger UI: `http://<api>/swagger-ui.html` (nhấn **Authorize** và dán JWT lấy từ `/api/auth/login`).

| Nhóm | Endpoint chính | Quyền |
| --- | --- | --- |
| Xác thực | `POST /api/auth/login`, `POST /api/auth/send-otp?email=`, `POST /api/auth/register/customer`, `POST /api/auth/register/admin` | Public |
| Người dùng | `GET /api/user/me`, `PUT /api/user/profile`, `GET /api/user/getAll?idRole=`, `GET /api/user/{id}` | Đăng nhập / Staff / Admin |
| Tài khoản | `GET/POST /api/account`, `PUT /api/account/{userId}`, `PUT /api/account/active/{id}`, `PUT /api/account/{id}/updateRole?roleId=`, `DELETE /api/account/{id}` | Admin |
| Vai trò | `GET/POST /api/roles`, `PUT/DELETE /api/roles/{id}` | Admin |
| Loại phòng | `GET /api/roomtypes/getAll`, `/search`, `/{id}`; `POST /create`, `PUT /update/{id}` (multipart), `DELETE /{id}` | GET public, ghi: Admin |
| Phòng | `GET /api/rooms/getAll`, `/search`, `/search/room-available?checkIn=&checkOut=`, `/{id}`; `POST /create`, `PUT /update/{id}` (multipart), `DELETE /{id}` | GET public, ghi: Admin |
| Trạng thái phòng | `GET/POST /api/room-statuses`, `PUT/DELETE /api/room-statuses/{id}` | GET public, ghi: Admin |
| Đặt phòng | `POST /api/booking/create`, `GET /api/booking/getAll`, `GET /api/booking/{id}`, `PUT /api/booking/cancel/{id}`, `POST /api/booking/check-in/{id}` (multipart `cccdImage`), `POST /api/booking/check-out/{id}` | Đăng nhập (khách chỉ thấy đơn của mình) |
| Hoá đơn | `GET /api/bills`, `/{id}`, `/{id}/status`, `/{id}/payment-info`; `POST /{id}/checkout-confirm?paymentMethodId=1\|2`; `PUT /update-status/{id}` | Đăng nhập / Staff |
| Dịch vụ phòng | `POST /api/booking-services/add`, `PUT /update-quantity/{id}?quantity=`, `PUT /cancel/{id}`, `DELETE /delete/{id}`, `GET /api/booking-services`, `GET /booking-room/{id}` | Đăng nhập |
| Dịch vụ | `GET /api/services/getAll`, `/search`, `/{id}`; `POST /create`, `PUT /update/{id}` (multipart), `DELETE /{id}` | GET public, ghi: Admin |
| Nhóm dịch vụ | `GET/POST /api/service-category`, `PUT/DELETE /api/service-category/{id}` | GET public, ghi: Admin |
| Khuyến mãi | `GET /api/promotions/getAll`, `/search`, `/{id}`; `POST /create`, `PUT /update/{id}` (multipart), `PUT /update-status/{id}?isActive=`, `DELETE /{id}` | GET public, ghi: Admin |
| KM theo loại phòng | `GET /api/room-promotions/getAll`, `/search`, `/{id}`; `POST /create`, `PUT /update/{id}`, `DELETE /delete/{id}` | GET public, ghi: Admin |
| Đánh giá | `GET /api/reviews/getAll`, `/search`, `/{id}`; `POST /create`, `PUT /update/{id}` (multipart), `DELETE /{id}`; `DELETE /api/review-images?src=` | GET public, ghi: Customer/Admin |
| Ảnh | `DELETE /api/room-images?src=`, `/api/room-type-images?src=`, `/api/service-images?src=`; `POST /api/images/upload` (S3) | Admin / Đăng nhập |
| Ca làm | `GET /api/shifts/getAll`, `/search`, `/{id}`; `POST /create`, `PUT /update/{id}`, `PUT /update-active/{id}`, `DELETE /{id}` | GET: Staff, ghi: Admin |
| Phân ca | `GET /api/shiftings/getAll`, `/search`, `/{id}`; `POST /create`, `POST /search-by-datetime`, `PUT /update/{id}`, `DELETE /{id}` | GET: Staff, ghi: Admin |
| Địa điểm | `GET/POST /api/locations`, `GET/PUT/DELETE /api/locations/{id}` | GET public, ghi: Admin |
| Blacklist | `GET /api/blacklist/checkUser/{customerId}`, `POST /api/blacklist/reset/{customerId}` | Staff |
| Webhook | `POST /api/sepay/webhook` | Token SePay |
| Health | `GET /ping` | Public |

Phần lớn response được bọc trong `{ success, status, message, data, timestamp, path }`; một số endpoint (đặt phòng, hoá đơn, dịch vụ phòng, địa điểm) trả dữ liệu thô — client web đã xử lý cả hai dạng trong `apps/web/src/api/client.ts`.

## 10. Quy tắc nghiệp vụ

**Mã trạng thái** (dữ liệu nền trong `db.sql`, code dựa vào ID nên không đổi ID):

| Bảng | Giá trị |
| --- | --- |
| `roomstatus` | 1 Available · 2 Occupied · 3 Cleaning · 4 Maintenance |
| `paymentstatus` | 1 Pending · 2 Completed · 3 Canceled · 4 Checked-in |
| `paymentmethod` | 1 QR Banking · 2 Cash |
| `bookingroom.status` | 0 Đã huỷ · 1 Hiệu lực · 2 Đã trả phòng |
| `bookingservice.status` | 0 Đã gọi · 1 Hoàn thành · 2 Đã huỷ |

**Luồng đặt phòng**

1. Khách/lễ tân chọn ngày → API trả phòng trống (loại trừ phòng bảo trì và phòng có booking hiệu lực chồng lấn).
2. `POST /api/booking/create`: khoá bi quan (pessimistic lock) từng phòng theo thứ tự ID để tránh đặt trùng, kiểm tra lịch, tạo **1 hoá đơn** cho nhiều phòng. Giờ hợp đồng: nhận **14:00**, trả **12:00**.
3. Tiền phòng = giá loại phòng × số đêm × (1 − % khuyến mãi); VAT 10%.
4. Khách vãng lai: nếu SĐT đã có trong hệ thống thì gắn vào khách đó, ngược lại tạo khách mới không có tài khoản.

**Huỷ phòng & hạn chế**: huỷ **sau 30 phút** kể từ khi đặt **và** trong vòng **1 ngày** trước giờ nhận phòng → tính 1 lần huỷ muộn. Từ **3 lần** trở lên khách bị chặn đặt phòng cho tới khi lễ tân gỡ hạn chế.

**Nhận phòng**: lưu giờ thực tế, phòng → Occupied, lưu ảnh CCCD (Cloudinary); hoá đơn → Checked-in.
**Trả phòng**: lưu giờ, phòng → Available, đặt hạn xoá ảnh CCCD sau **30 ngày**; job chạy **02:00** hằng ngày xoá ảnh hết hạn.
**Thanh toán**: xác nhận thanh toán hoá đơn (SePay hoặc lễ tân) sẽ trả phòng **toàn bộ** phòng trong hoá đơn và đặt hoá đơn → Completed.

## 11. Lưu ý & hạn chế đã biết

Các điểm dưới đây thuộc backend hiện tại, nên xử lý trước khi chạy production:

- **Bảo mật**
  - `POST /api/auth/register/admin` đang public → ai cũng có thể tự tạo tài khoản ADMIN. Nên giới hạn cho ADMIN hoặc gỡ bỏ.
  - `POST /api/bills/{id}/checkout-confirm` và `POST /api/booking/check-in|check-out/{id}` chỉ yêu cầu đăng nhập (không giới hạn vai trò) — khách có thể tự xác nhận thanh toán. UI chỉ hiển thị các nút này cho lễ tân, nhưng nên thêm `@PreAuthorize("hasAnyRole('ADMIN','STAFF')")`.
  - `JwtUtil` in `JWT_SECRET` ra log khi khởi động — cần xoá dòng log.
  - Số tài khoản nhận tiền VietQR đang hard-code trong `VietQRUtils` — nên đưa vào biến môi trường.
- **Nghiệp vụ**
  - Khi huỷ 1 phòng trong hoá đơn nhiều phòng, tổng tiền được tính lại theo giá 1 đêm (không nhân số đêm, không gồm dịch vụ).
  - Thanh toán trước khi ở (VietQR ngay sau khi đặt) sẽ đánh dấu các phòng là "đã trả phòng" do dùng chung luồng `confirmCheckoutByBill`.
  - `paymentDate` của hoá đơn là thời điểm tạo, không cập nhật khi thanh toán.
  - OTP lưu trong bộ nhớ — mất khi restart và không dùng được khi chạy nhiều instance.

### Thay đổi so với repo backend gốc

Khi chuyển sang monorepo, API có một số chỉnh sửa nhỏ để phục vụ giao diện:

- `BookingResponseDTO` và `BillResponseDTO.BillRoomDTO` trả thêm `status` của từng phòng đặt (để phân biệt phòng đã huỷ).
- `GET /api/rooms/**` cho phép truy cập public (khách chưa đăng nhập vẫn tìm được phòng trống).
- CORS cấu hình qua biến `CORS_ALLOWED_ORIGINS`.
- Spring tự đọc `apps/api/.env` khi chạy local; thêm Maven Wrapper; Dockerfile có cache dependency và healthcheck.
- `db.sql`: cột thừa `bookingservice.idServicePromotion` (code không dùng) đổi thành `NULL` được — trước đây với MySQL strict mode, mọi lệnh **gọi dịch vụ phòng đều lỗi 500**. Với DB đang chạy, cần migrate:
  ```sql
  ALTER TABLE bookingservice MODIFY idServicePromotion int NULL;
  ```
