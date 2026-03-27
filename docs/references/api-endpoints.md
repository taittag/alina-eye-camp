# API Endpoints Reference

Base URL: `http://<server-ip>:8000`

All responses are JSON. No authentication required.

---

## Health

### `GET /api/health`
Check server status.

**Response 200:**
```json
{ "status": "ok", "version": "1.0.0" }
```

---

## Events

### `GET /api/events`
List all events.

**Query params:** `status` (optional filter), `page` (default 1), `page_size` (default 20)

**Response 200:**
```json
{
  "items": [
    {
      "id": "uuid",
      "name": "Khám mắt Q1/2026",
      "location": "Trường TH Bình Dương",
      "camp_date": "2026-03-15",
      "description": null,
      "status": "active",
      "created_at": "2026-03-01T08:00:00Z",
      "updated_at": "2026-03-01T08:00:00Z",
      "total_patients": 120,
      "completed_patients": 45
    }
  ],
  "total": 1
}
```

### `POST /api/events`
Create a new event.

**Body:**
```json
{
  "name": "Khám mắt Q1/2026",
  "location": "Trường TH Bình Dương",
  "camp_date": "2026-03-15",
  "description": "Mô tả thêm",
  "status": "active"
}
```

**Response 201:** EventResponse object

### `GET /api/events/{event_id}`
Get single event.

### `PATCH /api/events/{event_id}`
Update event fields (partial update).

### `GET /api/events/{event_id}/stats`
Get aggregated statistics.

**Response 200:**
```json
{
  "total_patients": 120,
  "by_station": [
    { "station": "registration", "count": 5 },
    { "station": "vision", "count": 12 }
  ],
  "by_group": [
    { "group": 1, "count": 60 },
    { "group": 2, "count": 35 },
    { "group": 3, "count": 10 }
  ],
  "completed": 45
}
```

---

## Patients

### `GET /api/events/{event_id}/patients`
List patients for an event.

**Query params:**
- `station` — filter by current station
- `page` (default 1)
- `page_size` (default 50)

**Response 200:**
```json
{
  "items": [
    {
      "id": "uuid",
      "event_id": "uuid",
      "patient_code": "P001",
      "full_name": "Nguyễn Văn A",
      "dob": "1985-06-15",
      "gender": "M",
      "phone": "0912345678",
      "address": "123 Đường ABC",
      "current_station": "vision",
      "group_classification": 2,
      "qr_code": "eyecamp://event-uuid/patient-uuid",
      "sync_status": "pending",
      "created_at": "2026-03-15T08:30:00Z",
      "updated_at": "2026-03-15T09:15:00Z"
    }
  ],
  "total": 120,
  "page": 1,
  "page_size": 50
}
```

### `POST /api/events/{event_id}/patients`
Register a new patient. Auto-generates `patient_code` and `qr_code`.

**Body:**
```json
{
  "event_id": "uuid",
  "full_name": "Nguyễn Văn A",
  "dob": "1985-06-15",
  "gender": "M",
  "phone": "0912345678",
  "address": "123 Đường ABC"
}
```

**Response 201:** PatientResponse

### `GET /api/patients/{patient_id}`
Get single patient by ID.

**Response 200:** PatientResponse

### `PATCH /api/patients/{patient_id}`
Update patient demographic fields.

### `PUT /api/patients/{patient_id}/station`
Advance patient to a specific station.

**Body:**
```json
{ "station": "vision" }
```

**Valid values:** `registration`, `vision`, `refraction`, `consultation`, `payment`, `done`

**Response 200:** PatientResponse

### `GET /api/qr/{patient_id}`
Returns a PNG QR code image for the patient.

**Response 200:** `image/png`

---

## Vision Exams

### `POST /api/patients/{patient_id}/vision`
Record vision exam results. Also auto-calculates `group_classification` on the patient.

**Body:**
```json
{
  "patient_id": "uuid",
  "va_right": "6/18",
  "va_left": "6/12",
  "iop_right": 15.5,
  "iop_left": 14.0,
  "notes": "Ghi chú"
}
```

**Response 201:**
```json
{
  "id": "uuid",
  "patient_id": "uuid",
  "va_right": "6/18",
  "va_left": "6/12",
  "iop_right": "15.50",
  "iop_left": "14.00",
  "notes": "Ghi chú",
  "staff_id": null,
  "created_at": "2026-03-15T09:00:00Z"
}
```

### `GET /api/patients/{patient_id}/vision`
Get latest vision exam for patient.

---

## Refraction Exams

### `POST /api/patients/{patient_id}/refraction`
Record refraction exam results.

**Body:**
```json
{
  "patient_id": "uuid",
  "sph_right": -1.75,
  "cyl_right": -0.50,
  "axis_right": 90,
  "sph_left": -2.00,
  "cyl_left": -0.75,
  "axis_left": 85,
  "pd": 63.0,
  "add_right": null,
  "add_left": null,
  "notes": null
}
```

**Response 201:** RefractionExamResponse

### `GET /api/patients/{patient_id}/refraction`
Get latest refraction exam.

---

## Consultations

### `POST /api/patients/{patient_id}/consultation`
Record consultation outcome.

**Body:**
```json
{
  "patient_id": "uuid",
  "group_number": 2,
  "recommendation": "Kính đơn tròng, Lutein 30 viên",
  "referral_hospital": null,
  "referral_date": null,
  "notes": "Tư vấn bổ sung dinh dưỡng"
}
```

**Response 201:** ConsultationResponse

---

## Orders

### `POST /api/patients/{patient_id}/orders`
Create payment order with line items.

**Body:**
```json
{
  "patient_id": "uuid",
  "items": [
    { "product_id": "uuid", "quantity": 1, "unit_price": 150000 }
  ],
  "payment_method": "cash",
  "notes": null
}
```

**Response 201:**
```json
{
  "id": "uuid",
  "patient_id": "uuid",
  "total_amount": "150000.00",
  "paid_amount": "0.00",
  "payment_status": "pending",
  "payment_method": "cash",
  "ipos_transaction_id": null,
  "ipos_payload": null,
  "notes": null,
  "items": [
    {
      "id": "uuid",
      "order_id": "uuid",
      "product_id": "uuid",
      "quantity": 1,
      "unit_price": "150000.00",
      "total_price": "150000.00"
    }
  ],
  "created_at": "2026-03-15T10:00:00Z",
  "updated_at": "2026-03-15T10:00:00Z"
}
```

### `PATCH /api/orders/{order_id}`
Update payment status (e.g. after iPOS confirmation).

**Body:**
```json
{
  "payment_status": "paid",
  "paid_amount": 150000,
  "ipos_transaction_id": "TXN-12345",
  "ipos_payload": {}
}
```

### `POST /api/orders/ipos-webhook`
Webhook endpoint called by iPOS terminal on payment completion.

**Body:** IPOSWebhookPayload (see schemas/order.py)

---

## Appointments

### `POST /api/patients/{patient_id}/appointments`
Schedule a follow-up appointment.

**Body:**
```json
{
  "patient_id": "uuid",
  "appointment_type": "glasses_delivery",
  "scheduled_date": "2026-03-22T09:00:00Z",
  "location": "Trường TH Bình Dương",
  "notes": null
}
```

**Response 201:** AppointmentResponse

### `GET /api/patients/{patient_id}/appointments`
List all appointments for patient.

---

## Products

### `GET /api/products`
List all products in catalog.

**Response 200:**
```json
[
  {
    "id": "uuid",
    "name": "Kính đơn tròng",
    "category": "glasses",
    "price": "150000.00",
    "unit": "pcs",
    "stock": 50,
    "created_at": "2026-01-01T00:00:00Z"
  }
]
```

---

## Sync

### `GET /api/sync/status`
Get sync queue status.

**Response 200:**
```json
{
  "pending": 5,
  "processing": 0,
  "done": 230,
  "failed": 1,
  "last_sync_at": "2026-03-15T10:05:00Z",
  "firestore_connected": true
}
```

### `POST /api/sync/trigger`
Manually trigger Firestore sync.

**Response 200:**
```json
{ "triggered": true }
```

---

## Error Codes

| HTTP Status | Meaning |
|-------------|---------|
| 400 | Validation error — check request body |
| 404 | Resource not found |
| 409 | Conflict — e.g. duplicate patient_code |
| 422 | Unprocessable entity — Pydantic validation failed |
| 500 | Internal server error |

**Error response format:**
```json
{
  "detail": "Error message describing the problem"
}
```
