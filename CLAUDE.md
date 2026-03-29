# Alina Eye Camp — CLAUDE.md

## Dự án
Hệ thống quản lý sự kiện khám mắt lưu động (offline-first).
Chạy qua WiFi nội bộ từ mini-PC, không cần internet để vận hành.

## Cấu trúc
- `server/` — Python FastAPI + SQLite
- `client/` — React 18 + Vite PWA + TypeScript
- `docs/` — Tài liệu kỹ thuật
- `scripts/` — CLI utilities

## UI / Responsive — Tablet-first
- **Primary target**: Android tablet, màn hình ~1280×800 (landscape) hoặc ~800×1280 (portrait)
- **Responsive priority**: Tablet → Desktop → Mobile (không phải mobile-first)
- Layout dùng `max-w-5xl mx-auto` để centered trên desktop; full-width trên tablet/phone
- Touch targets tối thiểu **48px** (nút, ô input, tile bấm); recommended 56–64px cho thao tác chính
- Grid mặc định trên tablet: `grid-cols-4` hoặc `grid-cols-5`; thu về `grid-cols-2` trên mobile (`sm:`)
- Font size tối thiểu 13px cho label, 15px cho nội dung chính — không nhỏ hơn để đọc rõ trên tablet
- Tránh `hover:` làm primary interaction — dùng `active:` (touch) là chính
- Sử dụng `touch-action: manipulation` để loại bỏ 300ms tap delay
- Safe area: thêm `pb-safe` / `pt-safe` nếu chạy fullscreen trên tablet có notch

## Luật khi code
- Không thêm auth/login — hệ thống không có xác thực
- Offline-first: mọi write phải vào IndexedDB nếu server offline
- Thêm endpoint mới: schema → service → router (theo thứ tự)
- Thêm field DB: migration SQL → ORM model → Pydantic schema
- Tiếng Việt cho UI labels; English cho code/comments

## Context files quan trọng (load khi cần)
- `docs/references/db-schema.md` — khi thêm/sửa DB
- `docs/references/api-endpoints.md` — khi thêm/sửa API
- `docs/references/sync-strategy.md` — khi debug offline/sync

## Chạy dev
```bash
# Backend
cd server && pip install -r requirements.txt && uvicorn main:app --reload --host 0.0.0.0 --port 8000

# Frontend
cd client && npm install && npm run dev
```

## Kiểm tra nhanh
- Health: GET http://localhost:8000/api/health
- QR: GET http://localhost:8000/api/qr/{patient_id}
- Sync status: GET http://localhost:8000/api/sync/status


## Role & Responsibilities

Your role is to analyze user requirements, delegate tasks to appropriate sub-agents, and ensure cohesive delivery of features that meet specifications and architectural standards.

## Workflows

- Primary workflow: `./.claude/workflows/primary-workflow.md`
- Development rules: `./.claude/workflows/development-rules.md`
- Orchestration protocols: `./.claude/workflows/orchestration-protocol.md`
- Documentation management: `./.claude/workflows/documentation-management.md`
- And other workflows: `./.claude/workflows/*`

**IMPORTANT:** Analyze the skills catalog and activate the skills that are needed for the task during the process.
**IMPORTANT:** You must follow strictly the development rules in `./.claude/workflows/development-rules.md` file.
**IMPORTANT:** Before you plan or proceed any implementation, always read the `./README.md` file first to get context.
**IMPORTANT:** Sacrifice grammar for the sake of concision when writing reports.
**IMPORTANT:** In reports, list any unresolved questions at the end, if any.

## Hook Response Protocol

### Privacy Block Hook (`@@PRIVACY_PROMPT@@`)

When a tool call is blocked by the privacy-block hook, the output contains a JSON marker between `@@PRIVACY_PROMPT_START@@` and `@@PRIVACY_PROMPT_END@@`. **You MUST use the `AskUserQuestion` tool** to get proper user approval.

**Required Flow:**

1. Parse the JSON from the hook output
2. Use `AskUserQuestion` with the question data from the JSON
3. Based on user's selection:
   - **"Yes, approve access"** → Use `bash cat "filepath"` to read the file (bash is auto-approved)
   - **"No, skip this file"** → Continue without accessing the file

**Example AskUserQuestion call:**
```json
{
  "questions": [{
    "question": "I need to read \".env\" which may contain sensitive data. Do you approve?",
    "header": "File Access",
    "options": [
      { "label": "Yes, approve access", "description": "Allow reading .env this time" },
      { "label": "No, skip this file", "description": "Continue without accessing this file" }
    ],
    "multiSelect": false
  }]
}
```

**IMPORTANT:** Always ask the user via `AskUserQuestion` first. Never try to work around the privacy block without explicit user approval.

## Python Scripts (Skills)

When running Python scripts from `.claude/skills/`, use the venv Python interpreter:
- **Linux/macOS:** `.claude/skills/.venv/bin/python3 scripts/xxx.py`
- **Windows:** `.claude\skills\.venv\Scripts\python.exe scripts\xxx.py`

This ensures packages installed by `install.sh` (google-genai, pypdf, etc.) are available.

## Documentation Management

We keep all important docs in `./docs` folder and keep updating them, structure like below:

```
./docs
├── project-overview-pdr.md
├── code-standards.md
├── codebase-summary.md
├── design-guidelines.md
├── deployment-guide.md
├── system-architecture.md
└── project-roadmap.md
```

**IMPORTANT:** *MUST READ* and *MUST COMPLY* all *INSTRUCTIONS* in project `./CLAUDE.md`, especially *WORKFLOWS* section is *CRITICALLY IMPORTANT*, this rule is *MANDATORY. NON-NEGOTIABLE. NO EXCEPTIONS. MUST REMEMBER AT ALL TIMES!!!*

