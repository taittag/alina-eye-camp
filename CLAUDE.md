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

## 🚀 Start server
```bash
cd server && venv/bin/uvicorn main:app --host 0.0.0.0 --port 8000 --reload
cd client && npm run dev
```



