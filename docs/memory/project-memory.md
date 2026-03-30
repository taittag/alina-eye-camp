# 🧠 Project Memory — Alina Eye Camp
> Đọc file này khi: bắt đầu session mới, implement feature phức tạp, debug sync/offline.
> KHÔNG cần đọc cho task nhỏ (sửa UI, fix typo, thêm field đơn giản).

---

## 📐 Architecture

```
server/          FastAPI + SQLite (offline-first, LAN WiFi)
├── routers/     API endpoints (patients, exams, consultations, sync...)
├── services/    Business logic
├── schemas/     Pydantic request/response models
├── db/          SQLAlchemy models + migrations
└── sync/        Firestore sync worker (background)

client/          React 18 + Vite PWA + TypeScript + Tailwind
├── pages/       Route-level components
│   └── stations/ Station-specific pages
├── components/  Shared UI (PatientCard, StationQueue, QRScanner...)
├── hooks/       usePatient.ts — ALL patient hooks here (consolidated)
├── store/       Zustand: event.store, network.store, station.store
└── lib/         api.ts (axios), db.ts (Dexie/IndexedDB), query-client.ts
```

**Station flow:** `registration → vision → refraction → consultation → payment → done`

**Group shortcut:** Group 1 (VA≥0.5 AND IOP≤21) → skip refraction, go `vision → consultation` directly

---

## 🔑 Critical Patterns

### snake_case ↔ camelCase bridge
Server returns `snake_case`. Client expects `camelCase`. Bridge in `hooks/usePatient.ts`:
```typescript
export function normalizePatient(p: any) {
  return {
    patientCode: p.patient_code ?? p.patientCode ?? '',
    fullName: p.full_name ?? p.fullName ?? '',
    currentStation: p.current_station ?? p.currentStation ?? '',
    groupClassification: p.group_classification ?? p.groupClassification ?? null,
    // ...
  }
}
```
All `useEventPatients` / `usePatient` hooks apply `select: data.map(normalizePatient)`.

### API payload naming (server-side)
- Consultation: `group_number` (1/2/3), `recommendation`, `referral_hospital`, `referral_date`
- Exam: `va_right`, `va_left`, `iop_right`, `iop_left`, `group_classification`
- Refraction: `sph_right/left`, `cyl_right/left`, `axis_right/left`, `pd`, `add_right/left`

### Offline write pattern
```typescript
try {
  await api.post('/api/patients/{id}/exam', payload)
} catch {
  await addToSyncQueue('/api/patients/{id}/exam', 'POST', payload)
}
```

### QR navigation — MUST use useEffect (not inline in render)
```typescript
const [scannedQR, setScannedQR] = useState<string | null>(null)
const { data: scannedPatient } = usePatientByQR(scannedQR)
useEffect(() => {
  if (scannedPatient) navigate(`/station/vision/${scannedPatient.id}`)
}, [scannedPatient, navigate])
```

---

## 🎨 UI Rules (Tablet-first)

- Touch targets: **min 48px height** (`min-h-[48px]`)
- Primary device: Android tablet 1280×800, touch-only
- No `<select>` for lists > 5 items → use `DrumPicker` (in RefractionExamPage) or button grid
- VA input: `VAGrid` component (4-col button grid, color-coded)
- IOP input: `IOPInput` numpad component (no system keyboard)
- SPH/CYL/ADD: `DrumPicker` component (scroll drum, no keyboard)
- Font: min 13px labels, 15px body
- Use `active:` for touch interaction (not `hover:` as primary)

---

## 📁 Key Files Reference

| File | When to read |
|------|-------------|
| `docs/references/db-schema.md` | Adding/modifying DB tables |
| `docs/references/api-endpoints.md` | Adding/modifying API routes |
| `docs/references/sync-strategy.md` | Debugging offline sync |
| `client/src/hooks/usePatient.ts` | All patient data fetching |
| `server/db/models.py` | DB schema ORM |
| `server/routers/` | API route implementations |

---

## ✅ Completed Work (as of 2026-03-27)

- `PatientListPage.tsx` — new `/patients` route with search + station filters
- `VisionExamPage.tsx` — VAGrid + IOPInput numpad (tablet-friendly)
- `RefractionExamPage.tsx` — DrumPicker for SPH/CYL/ADD (no keyboard)
- `ConsultationPage.tsx` — fixed API schema (`group_number`, `referral_hospital`)
- `RegistrationHub.tsx` — cleaned up, removed `toCardPatient` double-map
- `VisionQueuePage.tsx` — QR navigation fixed with `useEffect`
- `hooks/usePatient.ts` — consolidated + `normalizePatient()` helper
- `PatientCard.tsx` — accepts both `snake_case` and `camelCase`
- `App.tsx` — `/patients` route added

---

## 🔄 Pending / Known Issues

- `PaymentPage.tsx` — not yet implemented (only queue page exists)
- `RefractionQueuePage/ConsultationQueuePage` — `patientsData` still has legacy unwrap pattern (harmless but messy)
- Firestore credentials not configured (optional feature, works offline without it)
- `venv/` in `server/` — use `server/venv/bin/uvicorn` to run

---

## 🚀 Dev Commands

```bash
# Backend (from project root)
cd server && venv/bin/uvicorn main:app --host 0.0.0.0 --port 8000 --reload

# Frontend
cd client && npm run dev

# Health check
curl http://localhost:8000/api/health
```
