#!/usr/bin/env bash
# =============================================================================
# start_frontend.sh — Khởi động Frontend Dev Server (Vite + React)
# Dùng cho: MacOS local dev hoặc Linux production preview
# =============================================================================

set -euo pipefail

# ── Màu sắc terminal ──────────────────────────────────────────────────────────
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m'

# ── Tìm đường dẫn root của project ───────────────────────────────────────────
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
CLIENT_DIR="$PROJECT_ROOT/client"

echo -e "${CYAN}${BOLD}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${CYAN}${BOLD}  🖥️  Alina Eye Camp — Frontend Dev Server       ${NC}"
echo -e "${CYAN}${BOLD}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"

# ── Kiểm tra thư mục client ───────────────────────────────────────────────────
if [ ! -d "$CLIENT_DIR" ]; then
  echo -e "${RED}❌ Không tìm thấy thư mục client: $CLIENT_DIR${NC}"
  exit 1
fi

cd "$CLIENT_DIR"
echo -e "${CYAN}📁 Working dir: $CLIENT_DIR${NC}"

# ── Tìm npm / node ────────────────────────────────────────────────────────────
# Ưu tiên: Homebrew (macOS Apple Silicon) → NVM → system
NPM_PATHS=(
  "/opt/homebrew/bin/npm"         # macOS Apple Silicon (M1/M2/M3)
  "/usr/local/bin/npm"            # macOS Intel / Linux via brew
  "$HOME/.nvm/versions/node/$(ls "$HOME/.nvm/versions/node" 2>/dev/null | sort -V | tail -1)/bin/npm"
  "$(command -v npm 2>/dev/null)"
)

NPM=""
for p in "${NPM_PATHS[@]}"; do
  if [ -f "$p" ] && [ -x "$p" ]; then
    NPM="$p"
    break
  fi
done

if [ -z "$NPM" ]; then
  echo -e "${RED}❌ Không tìm thấy npm. Cài Node.js tại: https://nodejs.org${NC}"
  exit 1
fi

NODE_VERSION=$("$NPM" --version 2>/dev/null || echo "unknown")
echo -e "${GREEN}✅ Dùng npm: $NPM (v$NODE_VERSION)${NC}"

# ── Kiểm tra node_modules ─────────────────────────────────────────────────────
if [ ! -d "node_modules" ]; then
  echo -e "${YELLOW}📦 node_modules chưa có. Đang cài packages...${NC}"
  "$NPM" install
  echo -e "${GREEN}✅ Cài xong node_modules${NC}"
fi

# ── Kiểm tra cổng 5173 có đang bận không ─────────────────────────────────────
VITE_PORT="${VITE_PORT:-5173}"
if lsof -ti:"$VITE_PORT" &>/dev/null; then
  echo -e "${YELLOW}⚠️  Cổng $VITE_PORT đang bị chiếm. Đang kill process cũ...${NC}"
  lsof -ti:"$VITE_PORT" | xargs kill -9 2>/dev/null || true
  sleep 1
  echo -e "${GREEN}✅ Đã giải phóng cổng $VITE_PORT${NC}"
fi

# ── Mode: dev hoặc preview (build) ───────────────────────────────────────────
MODE="${1:-dev}"  # Tham số 1: "dev" (mặc định) hoặc "preview"

echo ""
if [ "$MODE" = "preview" ]; then
  echo -e "${CYAN}🏗️  Đang build production bundle...${NC}"
  "$NPM" run build
  echo -e "${GREEN}✅ Build xong. Khởi động preview server...${NC}"
  echo -e "${GREEN}${BOLD}🚀 Preview tại http://localhost:$VITE_PORT${NC}"
  exec "$NPM" run preview -- --port "$VITE_PORT" --host
else
  echo -e "${GREEN}${BOLD}🚀 Khởi động Vite dev server tại http://localhost:$VITE_PORT${NC}"
  echo -e "${CYAN}   Network: http://0.0.0.0:$VITE_PORT (tablets cùng mạng truy cập được)${NC}"
  echo -e "${CYAN}   (Ctrl+C để dừng)${NC}"
  echo ""
  exec "$NPM" run dev -- --host --port "$VITE_PORT"
fi
