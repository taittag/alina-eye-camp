# Alina Eye Camp

Hệ thống quản lý sự kiện khám mắt lưu động, chạy offline-first qua WiFi nội bộ.

## Tổng quan
- Mini-PC làm server chạy FastAPI + SQLite
- Tablet/iPad kết nối qua WiFi nội bộ
- Không cần internet để vận hành
- Tự đồng bộ lên Firestore khi có internet

## Quick Start

### Backend
```bash
cd server
pip install -r requirements.txt
cp ../.env.example .env   # chỉnh sửa nếu cần
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

### Frontend
```bash
cd client
npm install
npm run dev
```

Truy cập: `http://<IP_server>:5173` từ bất kỳ thiết bị nào trong mạng nội bộ.

## Luồng khám bệnh nhân

```
Đăng ký (QR cấp thẻ)
  → Tiền khám (VA + IOP)
  → Khám kính (SPH/CYL/AXIS)
  → Tư vấn (phân nhóm 1/2/3)
  → Thu ngân (thanh toán + hẹn lịch)
  → Hoàn thành
```

### Phân loại nhóm (tự động từ kết quả tiền khám)
| Nhóm | Tiêu chí | Hành động |
|------|----------|-----------|
| 1 | VA ≥ 6/12 (≥ 0.5) & IOP ≤ 21 | Bình thường, tư vấn dinh dưỡng |
| 2 | VA < 6/12 (< 0.5) | Cần kính điều chỉnh |
| 3 | VA < 6/18 (< 0.3) hoặc IOP > 21 | Cần chuyển viện |

## Tech Stack

| Layer | Công nghệ |
|-------|-----------|
| Backend | Python 3.11, FastAPI, SQLAlchemy, SQLite |
| Frontend | React 18, Vite, TypeScript, Tailwind CSS |
| Offline DB | Dexie (IndexedDB wrapper) |
| State | Zustand + TanStack Query |
| Sync | SQLite → Firestore (background worker) |
| QR | html5-qrcode (scanner) + server PNG endpoint |
| PWA | vite-plugin-pwa (offline capable) |

## Scripts
```bash
# Tạo sự kiện mới
python scripts/setup_event.py --name "Khám mắt Q1/2026" --location "Trường TH Bình Dương" --date 2026-03-15

# Backup database
python scripts/backup_db.py
```
