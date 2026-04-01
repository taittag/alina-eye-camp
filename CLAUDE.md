# Alina Eye Camp — CLAUDE.md

## 📌 Project Memory
> **Đọc khi bắt đầu session mới hoặc cần context sâu:**
> `docs/memory/project-memory.md`
>
> Không cần đọc cho task đơn giản (sửa UI nhỏ, fix typo, thêm field).

---

## ⚡ Quick Rules

- **No auth** — hệ thống không có login/xác thực
- **Offline-first** — mọi write phải fallback `addToSyncQueue()` nếu server offline
- **Tablet-first UI** — touch target min 48px, không dùng `<select>` cho > 5 items
- **API naming** — server trả `snake_case`, client dùng `camelCase` → bridge qua `normalizePatient()`
- **Tiếng Việt** cho UI labels; English cho code/comments/variable names
- **DB changes** — migration SQL → ORM model → Pydantic schema (theo thứ tự)

## 📂 Docs khi cần
- DB schema: `docs/references/db-schema.md`
- API spec: `docs/references/api-endpoints.md`
- Sync strategy: `docs/references/sync-strategy.md`

## 🚀 Start servers (scripts)
```bash
# MacOS local dev
bash scripts/start_backend.sh    # FastAPI tại :8000 (auto-reload)
bash scripts/start_frontend.sh   # Vite tại :5173

# Linux production (chạy lần đầu với sudo)
sudo bash scripts/install_linux.sh             # Full install + systemd
sudo bash scripts/install_linux.sh --with-nginx # Thêm Nginx reverse proxy
sudo bash scripts/install_linux.sh --no-service # Chỉ cài deps, không systemd
```

---

## 🧠 Engineering Skills (từ ECC best practices)

### 🏗️ Architecture & Design
- **Service Layer Pattern** — Business logic tách khỏi data access (`services/` folder)
- **Repository Pattern** — `db/database.py` = data access layer, không để SQL raw trong router
- **Error handling** — Centralized error handler `middleware/error_handlers.py`; HTTP status codes đúng nghĩa
- **Structured Logging** — Log JSON format: `timestamp`, `level`, `request_id`; không log PII

### 🗄️ Database Design
- **Migration-first** — Schema change → SQL migration trước (`db/migrations/`), rồi update ORM + Pydantic
- **N+1 prevention** — Dùng JOIN thay vì loop queries; SQLAlchemy `selectinload()`/`joinedload()`
- **Index strategy** — Index trên: `patient.qr_code` (unique), `patient.event_id` (filter), `exam.patient_id` (join)
- **Transaction pattern** — Multi-table ops (patient + appointment) phải wrap trong `db.begin()`

### 🌐 API Design
- **RESTful URL** — Resource plural, kebab-case: `/api/events/{id}/patients`
- **Status codes** — 200 GET, 201 POST create, 204 DELETE, 400 validation, 404 not found, 409 conflict, 422 bad data
- **Response format** — `{"data": {...}}` single; `{"data": [...], "meta": {"total": N}}` list
- **Error format** — `{"error": {"code": "not_found", "message": "Patient not found"}}`
- **Pagination** — List endpoints: `?limit=&offset=` hoặc `?page=`

### 🔒 Security (OWASP-based)
- **Input validation** — Pydantic schemas validate TẤT CẢ input; không trust raw request
- **SQL injection** — Dùng SQLAlchemy ORM/parameterized; KHÔNG bao giờ f-string vào SQL
- **CORS** — `CORS_ORIGINS` trong `.env`; production dùng IP cụ thể, không dùng `*`
- **File upload** — Import Excel: validate `.xlsx` only, limit 10MB, wrap try/except
- **No secrets in code** — Firebase creds, DB path → `.env`; không commit vào git
- **Rate limiting** — `slowapi` cho POST `/api/patients` và `/api/sync`

### 🖥️ UI/UX Design (Tablet-first)
- **Touch targets** — Min 48x48px cho mọi button/input (WCAG 2.1 AA)
- **Font size** — Min 16px body; labels đọc được dưới nắng
- **Color contrast** — Ratio >= 4.5:1 (WCAG AA); `text-gray-900` trên `bg-white`
- **Loading states** — Mọi async action cần spinner/skeleton; không để UI "đơ"
- **Error feedback** — Toast notifications; lỗi network phải dễ hiểu (không show stack trace)
- **Offline indicators** — Rõ ràng khi server offline; sync queue counter visible

### ⚡ Performance
- **React Query** — Dùng `staleTime`/`cacheTime` hợp lý; tránh redundant fetches
- **Vite bundle** — Lazy-load station pages (`React.lazy()`); không import all upfront
- **SQLite WAL mode** — Đã enabled; giữ nguyên cho concurrent read performance
- **QR image** — Max 300x300px PNG; không serve ảnh lớn qua API

### 🔄 Deployment (Linux mini-PC)
- **systemd service** — `alina-eye-camp.service` auto-restart khi crash; log: `journalctl -u alina-eye-camp -f`
- **Nginx** — Reverse proxy: `/api/*` → uvicorn :8000; `/` → React `dist/`
- **Env vars** — Mọi config qua `.env`; validate tại startup (fail fast nếu thiếu)
- **Health check** — `GET /api/health` → 200 nếu DB accessible; dùng cho systemd + Nginx probe
- **Backup** — `scripts/backup_db.py` cron daily; backup trước khi alter schema
- **Sync queue** — `processSyncQueue()` trigger khi server transition offline→online (`useNetwork.ts`)


