#!/usr/bin/env bash
# =============================================================================
# install_linux.sh — Cài đặt toàn bộ Alina Eye Camp lên Linux (Ubuntu/Debian)
# Dùng cho: Mini-PC, NUC, Raspberry Pi, hoặc VPS Ubuntu 22.04+
#
# Cách dùng:
#   chmod +x install_linux.sh
#   sudo bash install_linux.sh            # Full install + systemd service
#   bash install_linux.sh --no-service    # Không tạo systemd (chỉ cài deps)
#   bash install_linux.sh --help
# =============================================================================

set -euo pipefail

# ── Màu sắc ───────────────────────────────────────────────────────────────────
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
MAGENTA='\033[0;35m'
BOLD='\033[1m'
NC='\033[0m'

# ── Flags ─────────────────────────────────────────────────────────────────────
SETUP_SERVICE=true
SETUP_NGINX=false
SKIP_CONFIRM=false

for arg in "$@"; do
  case $arg in
    --no-service)  SETUP_SERVICE=false ;;
    --with-nginx)  SETUP_NGINX=true ;;
    --yes|-y)      SKIP_CONFIRM=true ;;
    --help|-h)
      echo "Cách dùng: bash install_linux.sh [--no-service] [--with-nginx] [--yes]"
      echo "  --no-service   Không tạo systemd service (chỉ cài dependencies)"
      echo "  --with-nginx   Cài và cấu hình Nginx reverse proxy"
      echo "  --yes / -y     Bỏ qua confirm prompt"
      exit 0
      ;;
  esac
done

# ── Kiểm tra OS ───────────────────────────────────────────────────────────────
if ! command -v apt-get &>/dev/null; then
  echo -e "${RED}❌ Script này chỉ hỗ trợ Ubuntu/Debian (apt-get)${NC}"
  echo -e "   Cho CentOS/RHEL: thay 'apt-get' bằng 'yum' hoặc 'dnf'"
  exit 1
fi

# ── Paths ─────────────────────────────────────────────────────────────────────
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
SERVER_DIR="$PROJECT_ROOT/server"
CLIENT_DIR="$PROJECT_ROOT/client"

# Service sẽ chạy dưới user nào
SERVICE_USER="${SUDO_USER:-$(whoami)}"
SERVICE_NAME="alina-eye-camp"

# ── Header ────────────────────────────────────────────────────────────────────
echo -e "${MAGENTA}${BOLD}"
echo "╔══════════════════════════════════════════════════════╗"
echo "║       🏥 Alina Eye Camp — Linux Installer           ║"
echo "╚══════════════════════════════════════════════════════╝"
echo -e "${NC}"
echo -e "${CYAN}Project root : $PROJECT_ROOT${NC}"
echo -e "${CYAN}Server dir   : $SERVER_DIR${NC}"
echo -e "${CYAN}Client dir   : $CLIENT_DIR${NC}"
echo -e "${CYAN}Service user : $SERVICE_USER${NC}"
echo -e "${CYAN}Setup service: $SETUP_SERVICE${NC}"
echo -e "${CYAN}Setup Nginx  : $SETUP_NGINX${NC}"
echo ""

if [ "$SKIP_CONFIRM" = false ]; then
  read -r -p "$(echo -e "${YELLOW}Tiếp tục cài đặt? [Y/n]: ${NC}")" CONFIRM
  CONFIRM="${CONFIRM:-Y}"
  if [[ ! "$CONFIRM" =~ ^[Yy]$ ]]; then
    echo "Hủy."
    exit 0
  fi
fi

# ── Hàm tiện ích ─────────────────────────────────────────────────────────────
log_step() { echo -e "\n${CYAN}${BOLD}▶ $1${NC}"; }
log_ok()   { echo -e "  ${GREEN}✅ $1${NC}"; }
log_warn() { echo -e "  ${YELLOW}⚠️  $1${NC}"; }
log_err()  { echo -e "  ${RED}❌ $1${NC}"; }

# ═══════════════════════════════════════════════════════════════════════════════
# STEP 1: Cập nhật hệ thống & cài system packages
# ═══════════════════════════════════════════════════════════════════════════════
log_step "Cập nhật apt & cài system packages"

apt-get update -qq
apt-get install -y \
  python3 \
  python3-pip \
  python3-venv \
  python3-dev \
  build-essential \
  libssl-dev \
  libffi-dev \
  curl \
  wget \
  git \
  lsof \
  net-tools \
  sqlite3 \
  ufw

log_ok "System packages đã cài xong"

# ═══════════════════════════════════════════════════════════════════════════════
# STEP 2: Cài Node.js (LTS) + npm
# ═══════════════════════════════════════════════════════════════════════════════
log_step "Cài Node.js LTS (NodeSource)"

if ! command -v node &>/dev/null || [ "$(node -e 'console.log(process.versions.node.split(".")[0])')" -lt 18 ]; then
  curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
  apt-get install -y nodejs
  log_ok "Node.js $(node --version) đã cài"
else
  log_ok "Node.js $(node --version) đã có sẵn (skip)"
fi

# ═══════════════════════════════════════════════════════════════════════════════
# STEP 3: Cài Python venv cho backend
# ═══════════════════════════════════════════════════════════════════════════════
log_step "Tạo Python virtualenv cho backend"

cd "$SERVER_DIR"

if [ ! -d "venv" ]; then
  python3 -m venv venv
  log_ok "Tạo venv mới tại $SERVER_DIR/venv"
else
  log_warn "venv đã tồn tại — bỏ qua tạo mới"
fi

# Upgrade pip trước
venv/bin/pip install --upgrade pip --quiet

log_step "Cài Python dependencies từ requirements.txt"
venv/bin/pip install -r requirements.txt --quiet
log_ok "Tất cả Python packages đã cài"

# ═══════════════════════════════════════════════════════════════════════════════
# STEP 4: Cài npm dependencies cho frontend
# ═══════════════════════════════════════════════════════════════════════════════
log_step "Cài npm dependencies cho frontend"

cd "$CLIENT_DIR"
npm install --silent
log_ok "npm packages đã cài xong"

# ═══════════════════════════════════════════════════════════════════════════════
# STEP 5: Build frontend production bundle
# ═══════════════════════════════════════════════════════════════════════════════
log_step "Build frontend production bundle (Vite)"

npm run build
log_ok "Frontend bundle đã build xong tại $CLIENT_DIR/dist/"

# ═══════════════════════════════════════════════════════════════════════════════
# STEP 6: Chạy database migrations
# ═══════════════════════════════════════════════════════════════════════════════
log_step "Chạy database migrations"

cd "$SERVER_DIR"
if venv/bin/python db/migrations/run_migrations.py; then
  log_ok "DB migrations hoàn tất"
else
  log_warn "Migration lỗi (có thể DB đã có sẵn) — tiếp tục..."
fi

# ═══════════════════════════════════════════════════════════════════════════════
# STEP 7: Tạo file .env nếu chưa có
# ═══════════════════════════════════════════════════════════════════════════════
log_step "Kiểm tra .env config"

cd "$SERVER_DIR"
if [ ! -f ".env" ]; then
  # Lấy IP LAN của máy
  LOCAL_IP=$(hostname -I | awk '{print $1}' 2>/dev/null || echo "0.0.0.0")
  cat > .env << EOF
# Alina Eye Camp — Environment Config
# Được tạo tự động bởi install_linux.sh
# Chỉnh sửa thủ công nếu cần

HOST=0.0.0.0
PORT=8000
ENV=production

# Database — đường dẫn tuyệt đối để tránh lỗi CWD
DB_PATH=$SERVER_DIR/alina_camp.db

# CORS — cho phép tablets cùng mạng truy cập
# Thay * bằng IP cụ thể nếu cần bảo mật hơn
CORS_ORIGINS=*

# Firebase/GCP — điền vào nếu dùng cloud sync
FIREBASE_CREDENTIALS_PATH=
FIREBASE_PROJECT_ID=

# Sync interval (giây)
SYNC_INTERVAL_SECONDS=60

# Thông tin server
SERVER_NAME=Alina Eye Camp Mini-PC
EOF
  log_ok ".env đã tạo tại $SERVER_DIR/.env"
  echo -e "     ${YELLOW}👉 Xem và chỉnh: nano $SERVER_DIR/.env${NC}"
else
  log_warn ".env đã tồn tại — không ghi đè"
fi

# ═══════════════════════════════════════════════════════════════════════════════
# STEP 8: Tạo systemd service
# ═══════════════════════════════════════════════════════════════════════════════
if [ "$SETUP_SERVICE" = true ]; then
  log_step "Tạo systemd service: $SERVICE_NAME"

  if [ "$EUID" -ne 0 ]; then
    log_warn "Cần chạy với sudo để tạo systemd service. Bỏ qua bước này."
    log_warn "Tạo thủ công bằng: sudo bash install_linux.sh --yes"
  else
    cat > "/etc/systemd/system/$SERVICE_NAME.service" << EOF
[Unit]
Description=Alina Eye Camp Backend Server
Documentation=https://github.com/taittag/alina-eye-camp
After=network.target
Wants=network.target

[Service]
Type=exec
User=$SERVICE_USER
WorkingDirectory=$SERVER_DIR
EnvironmentFile=-$SERVER_DIR/.env
ExecStart=$SERVER_DIR/venv/bin/uvicorn main:app --host 0.0.0.0 --port 8000 --app-dir $SERVER_DIR
Restart=on-failure
RestartSec=5
StandardOutput=journal
StandardError=journal
SyslogIdentifier=$SERVICE_NAME

# Bảo mật cơ bản
NoNewPrivileges=yes
PrivateTmp=yes

[Install]
WantedBy=multi-user.target
EOF

    systemctl daemon-reload
    systemctl enable "$SERVICE_NAME"
    systemctl restart "$SERVICE_NAME"

    sleep 2

    if systemctl is-active --quiet "$SERVICE_NAME"; then
      log_ok "Service '$SERVICE_NAME' đang chạy!"
      log_ok "Tự động start khi reboot: ✅"
    else
      log_err "Service không start được. Xem log: journalctl -u $SERVICE_NAME -n 50"
    fi
  fi
fi

# ═══════════════════════════════════════════════════════════════════════════════
# STEP 9: Cài và cấu hình Nginx (tùy chọn)
# ═══════════════════════════════════════════════════════════════════════════════
if [ "$SETUP_NGINX" = true ]; then
  log_step "Cài và cấu hình Nginx reverse proxy"

  apt-get install -y nginx

  LOCAL_IP=$(hostname -I | awk '{print $1}' 2>/dev/null || echo "localhost")

  cat > "/etc/nginx/sites-available/$SERVICE_NAME" << EOF
# Nginx config cho Alina Eye Camp
# API backend proxy + Frontend static files
server {
    listen 80;
    server_name $LOCAL_IP localhost;

    # Tăng giới hạn upload (cho import Excel)
    client_max_body_size 50M;

    # ── Frontend (React build) ────────────────────────────────
    root $CLIENT_DIR/dist;
    index index.html;

    location / {
        try_files \$uri \$uri/ /index.html;
    }

    # ── API Backend (proxy đến FastAPI) ───────────────────────
    location /api/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_cache_bypass \$http_upgrade;
        proxy_read_timeout 120s;
    }

    # ── API Docs ──────────────────────────────────────────────
    location /docs {
        proxy_pass http://127.0.0.1:8000/docs;
        proxy_set_header Host \$host;
    }
    location /openapi.json {
        proxy_pass http://127.0.0.1:8000/openapi.json;
    }
}
EOF

  ln -sf "/etc/nginx/sites-available/$SERVICE_NAME" "/etc/nginx/sites-enabled/"
  rm -f /etc/nginx/sites-enabled/default

  nginx -t && systemctl reload nginx
  log_ok "Nginx đã cấu hình — truy cập tại http://$LOCAL_IP"
fi

# ═══════════════════════════════════════════════════════════════════════════════
# STEP 10: Cấu hình Firewall (UFW)
# ═══════════════════════════════════════════════════════════════════════════════
log_step "Cấu hình UFW Firewall"

if command -v ufw &>/dev/null; then
  ufw allow ssh    2>/dev/null || true
  ufw allow 8000   2>/dev/null || true  # FastAPI direct
  ufw allow 5173   2>/dev/null || true  # Vite dev (nếu cần)
  if [ "$SETUP_NGINX" = true ]; then
    ufw allow 'Nginx HTTP'  2>/dev/null || true
  fi
  log_ok "Firewall: port 22 (SSH), 8000 (API), 5173 (Vite) đã mở"
else
  log_warn "UFW không có — bỏ qua firewall config"
fi

# ═══════════════════════════════════════════════════════════════════════════════
# DONE — In thông tin tóm tắt
# ═══════════════════════════════════════════════════════════════════════════════
LOCAL_IP=$(hostname -I | awk '{print $1}' 2>/dev/null || echo "localhost")

echo ""
echo -e "${MAGENTA}${BOLD}"
echo "╔══════════════════════════════════════════════════════╗"
echo "║           ✅ Cài đặt hoàn tất!                      ║"
echo "╚══════════════════════════════════════════════════════╝"
echo -e "${NC}"

echo -e "${GREEN}${BOLD}Thông tin kết nối:${NC}"
echo -e "  🖥️  API Backend   : ${CYAN}http://$LOCAL_IP:8000${NC}"
echo -e "  📋 API Docs      : ${CYAN}http://$LOCAL_IP:8000/docs${NC}"
echo -e "  ❤️  Health check  : ${CYAN}http://$LOCAL_IP:8000/api/health${NC}"
if [ "$SETUP_NGINX" = true ]; then
  echo -e "  🌐 Frontend (Nginx): ${CYAN}http://$LOCAL_IP${NC}"
fi
echo ""

echo -e "${GREEN}${BOLD}Lệnh quản lý:${NC}"
echo -e "  Xem status    : ${CYAN}systemctl status $SERVICE_NAME${NC}"
echo -e "  Xem logs      : ${CYAN}journalctl -u $SERVICE_NAME -f${NC}"
echo -e "  Restart       : ${CYAN}sudo systemctl restart $SERVICE_NAME${NC}"
echo -e "  Chỉnh .env    : ${CYAN}nano $SERVER_DIR/.env${NC}"
echo ""
echo -e "${YELLOW}👉 Cấu hình server URL trên từng tablet: Settings → Server URL → http://$LOCAL_IP:8000${NC}"
echo ""
