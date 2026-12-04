# Travel-AI Backend

REST API NestJS 11 cho nền tảng lập lịch du lịch: PostgreSQL/pgvector, OpenAI RAG, Redis cache, JWT rotation, RBAC và Cloudinary.

## Tính năng

- Auth bằng access token 15 phút và refresh token xoay vòng trong cookie httpOnly.
- Trip CRUD, itinerary, tối ưu tuyến theo khoảng cách, chi phí và public sharing.
- RAG semantic retrieval, chat streaming NDJSON, conversation memory và lịch sử chat.
- Recommendation kết hợp yêu cầu hiện tại, favorite/review và vector similarity.
- Place full-text search, pagination, review và favorite.
- Upload ảnh Cloudinary, rate limit, Swagger, health check và Sentry tùy chọn.
- TypeORM migrations cho schema, pgvector/HNSW và GIN full-text index.

## Chạy local

Trước khi chạy API, mở Docker Desktop rồi chạy `npm run infra:up` và `npm run db:check`.
Compose dùng PostgreSQL 15 để tương thích volume hiện có của dự án; không đổi major version trên cùng volume. Nếu nâng cấp, cần backup và migrate dữ liệu trước.
Redis của dự án dùng cổng host `6380` để tránh xung đột với Redis của ứng dụng khác; đặt `REDIS_URL=redis://localhost:6380` khi chạy API ngoài Docker.

Yêu cầu Node.js 22+, PostgreSQL có extension pgvector và Redis (Redis không bắt buộc vì có memory fallback).

```bash
copy .env.example .env
npm ci
npm run migration:run
npm run seed:run
npm run dev
```

- API: `http://localhost:8080/api/v1`
- Swagger: `http://localhost:8080/api/docs`
- Health: `http://localhost:8080/api/v1/health`

Trong development có thể đặt `DB_SYNCHRONIZE=true`. Production luôn tắt synchronize và tự chạy migration đã commit.

## Biến môi trường

Xem `.env.example`. Các secret bắt buộc khi production là `DB_PASSWORD`, `JWT_SECRET`, `JWT_REFRESH_SECRET` và `OPENAI_API_KEY`. Cloudinary và Sentry là tích hợp tùy chọn; để trống khi chưa cấu hình.

## Kiểm tra

```bash
npm run lint
npm test -- --runInBand
npm run test:e2e -- --runInBand
npm run build
npm audit
```

E2E backend cần một PostgreSQL test; workflow GitHub Actions đã khai báo service `pgvector/pgvector:pg17`.

## Docker Compose

Từ thư mục này:

```bash
docker compose up --build
```

Stack gồm PostgreSQL/pgvector (`5433`), Redis (`6380` trên host, `6379` trong Docker), API (`8080`) và frontend (`3000`). Trước khi deploy, thay toàn bộ secret mặc định và đặt `CORS_ORIGINS` thành domain thật.

## Lưu ảnh bằng Cloudinary

Backend dùng Cloudinary SDK `upload_stream`, trả `secure_url` và `public_id`, tương tự ChillFlix. File đi qua bộ nhớ, không lưu vào ổ đĩa backend. Database lưu URL ảnh trong `users.avatar` hoặc `travel_places.imageUrl`.

Điền vào `.env` backend (không đưa API secret vào frontend):

```dotenv
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
CLOUDINARY_FOLDER=travel-ai
```

Có thể dùng `CLOUDINARY_NAME` như ChillFlix thay cho `CLOUDINARY_CLOUD_NAME`. Docker Compose đã truyền các biến này vào API container; khởi động lại backend sau khi đổi cấu hình.

- `POST /api/v1/uploads/image`: Bearer token và multipart field `file`.
- Chấp nhận JPEG, PNG, GIF, WebP tối đa 5 MB; kiểm tra chữ ký file và giới hạn kích thước ảnh đầu ra 1600 × 1200.
- Kết quả: `{ EC: 0, EM: "Image uploaded", data: { url, publicId, width, height } }`.
- Avatar: giao diện Hồ sơ upload ảnh rồi lưu `data.url` qua `PATCH /api/v1/user/me`.
- Ảnh địa điểm: quản trị viên upload rồi gửi `imageUrl: data.url` trong API tạo/cập nhật địa điểm.
- Thiếu cấu hình hoặc Cloudinary lỗi: HTTP 503 với thông báo hiển thị trên giao diện; không tự chuyển sang lưu local.

## Migration commands

```bash
npm run migration:generate -- src/database/migrations/TenMigration
npm run migration:run
npm run migration:revert
```

Không dùng `synchronize` để thay đổi schema production.
