#!/usr/bin/env bash
# =============================================================================
# start_backend.sh — Khởi động Backend Server (FastAPI + Uvicorn)
# Dùng cho: MacOS local dev hoặc Linux production
# =============================================================================

set -euo pipefail

# ── Màu sắc terminal ──────────────────────────────────────────────────────────
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m' # No Color

# ── Tìm đường dẫn root của project ───────────────────────────────────────────
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
SERVER_DIR="$PROJECT_ROOT/server"

echo -e "${CYAN}${BOLD}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${CYAN}${BOLD}  🏥 Alina Eye Camp — Backend Server            ${NC}"
echo -e "${CYAN}${BOLD}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"

# ── Kiểm tra thư mục server ───────────────────────────────────────────────────
if [ ! -d "$SERVER_DIR" ]; then
  echo -e "${RED}❌ Không tìm thấy thư mục server: $SERVER_DIR${NC}"
  exit 1
fi

cd "$SERVER_DIR"
echo -e "${CYAN}📁 Working dir: $SERVER_DIR${NC}"

# ── Tìm Python / venv ─────────────────────────────────────────────────────────
if [ -f "venv/bin/python" ]; then
  PYTHON="venv/bin/python"
  UVICORN="venv/bin/uvicorn"
  echo -e "${GREEN}✅ Dùng virtualenv: venv/${NC}"
elif [ -f ".venv/bin/python" ]; then
  PYTHON=".venv/bin/python"
  UVICORN=".venv/bin/uvicorn"
  echo -e "${GREEN}✅ Dùng virtualenv: .venv/${NC}"
else
  PYTHON=$(command -v python3 2>/dev/null || command -v python 2>/dev/null)
  UVICORN=$(command -v uvicorn 2>/dev/null || true)
  if [ -z "$PYTHON" ]; then
    echo -e "${RED}❌ Không tìm thấy Python. Cần tạo venv trước:${NC}"
    echo -e "   cd server && python3 -m venv venv && venv/bin/pip install -r requirements.txt"
    exit 1
  fi
  echo -e "${YELLOW}⚠️  Dùng system Python: $PYTHON${NC}"
fi

if [ ! -f "$UVICORN" ] && ! command -v uvicorn &>/dev/null; then
  echo -e "${RED}❌ uvicorn chưa được cài đặt. Chạy:${NC}"
  echo -e "   cd server && venv/bin/pip install -r requirements.txt"
  exit 1
fi

# ── Load .env nếu có ──────────────────────────────────────────────────────────
if [ -f ".env" ]; then
  set -a
  # shellcheck disable=SC1091
  source .env
  set +a
  echo -e "${GREEN}✅ Đã load .env${NC}"
fi

# ── Cấu hình mặc định (có thể override bằng env vars) ────────────────────────
HOST="${HOST:-0.0.0.0}"
PORT="${PORT:-8000}"
RELOAD_FLAG=""

# Dev mode: bật --reload
if [ "${ENV:-development}" = "development" ]; then
  RELOAD_FLAG="--reload"
  echo -e "${YELLOW}🔄 Development mode: auto-reload BẬT${NC}"
else
  echo -e "${GREEN}🚀 Production mode: auto-reload TẮT${NC}"
fi

# ── Kiểm tra cổng đang bận không ─────────────────────────────────────────────
if lsof -ti:"$PORT" &>/dev/null; then
  echo -e "${YELLOW}⚠️  Cổng $PORT đang bị chiếm. Đang kill process cũ...${NC}"
  lsof -ti:"$PORT" | xargs kill -9 2>/dev/null || true
  sleep 1
  echo -e "${GREEN}✅ Đã giải phóng cổng $PORT${NC}"
fi

# ── Chạy migration trước nếu có ──────────────────────────────────────────────
if [ -f "db/migrations/run_migrations.py" ]; then
  echo -e "${CYAN}🔄 Đang chạy database migrations...${NC}"
  "$PYTHON" db/migrations/run_migrations.py && echo -e "${GREEN}✅ Migration xong${NC}" || \
    echo -e "${YELLOW}⚠️  Migration lỗi — tiếp tục start server...${NC}"
fi

# ── Khởi động uvicorn ─────────────────────────────────────────────────────────
echo ""
echo -e "${GREEN}${BOLD}🚀 Khởi động server tại http://$HOST:$PORT${NC}"
echo -e "${CYAN}   Health check: http://localhost:$PORT/api/health${NC}"
echo -e "${CYAN}   API docs:     http://localhost:$PORT/docs${NC}"
echo -e "${CYAN}   (Ctrl+C để dừng)${NC}"
echo ""

# shellcheck disable=SC2086
exec "$UVICORN" main:app \
  --host "$HOST" \
  --port "$PORT" \
  --app-dir "$SERVER_DIR" \
  $RELOAD_FLAG \
  --log-level info
