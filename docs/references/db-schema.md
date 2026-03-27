# Database Schema Reference

SQLite database via SQLAlchemy ORM. File path: `server/alina_camp.db` (configurable via `DB_PATH` env).

---

## Tables

### `events`
Represents one eye camp session.

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | VARCHAR(36) | PK | UUID v4 |
| `name` | VARCHAR(255) | NOT NULL | e.g. "Khám mắt Q1/2026" |
| `location` | VARCHAR(500) | NOT NULL | Camp venue |
| `camp_date` | DATE | NOT NULL | |
| `description` | TEXT | NULL | Optional details |
| `status` | VARCHAR | NOT NULL | `draft` \| `active` \| `completed` \| `archived` |
| `created_at` | DATETIME(tz) | NOT NULL | UTC |
| `updated_at` | DATETIME(tz) | NOT NULL | UTC, auto-updated |

**Indexes:** PK on `id`

---

### `patients`
One patient registration per event.

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | VARCHAR(36) | PK | UUID v4 |
| `event_id` | VARCHAR(36) | FK → events.id, INDEX | Cascade delete |
| `patient_code` | VARCHAR(20) | UNIQUE NOT NULL | Sequential: P001, P002... |
| `full_name` | VARCHAR(255) | NOT NULL | |
| `dob` | DATE | NULL | Date of birth |
| `gender` | VARCHAR | NULL | `M` \| `F` \| `other` |
| `phone` | VARCHAR(30) | NULL | |
| `address` | TEXT | NULL | |
| `current_station` | VARCHAR | NOT NULL | Enum: see Station Flow |
| `group_classification` | INTEGER | NULL | 1, 2, or 3 (set after vision exam) |
| `qr_code` | VARCHAR(255) | UNIQUE NOT NULL | Format: `eyecamp://{event_id}/{patient_id}` |
| `sync_status` | VARCHAR | NOT NULL | `pending` \| `synced` |
| `created_at` | DATETIME(tz) | NOT NULL | UTC |
| `updated_at` | DATETIME(tz) | NOT NULL | UTC, auto-updated |

**Indexes:** PK, `event_id`, `qr_code` (unique)

**Station Flow:** `registration` → `vision` → `refraction` → `consultation` → `payment` → `done`

**Group Classification Logic** (auto-computed at vision exam):
- Group 1: VA ≥ 0.5 AND IOP ≤ 21 → normal
- Group 2: VA < 0.5 → needs glasses
- Group 3: VA < 0.3 OR IOP > 21 → hospital referral required

---

### `vision_exams`
Visual acuity and intraocular pressure measurements.

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | VARCHAR(36) | PK | UUID v4 |
| `patient_id` | VARCHAR(36) | FK → patients.id, INDEX | Cascade delete |
| `va_right` | VARCHAR(20) | NULL | e.g. "6/6", "6/18", "CF", "HM", "PL", "NPL" |
| `va_left` | VARCHAR(20) | NULL | Same format |
| `iop_right` | NUMERIC(6,2) | NULL | mmHg |
| `iop_left` | NUMERIC(6,2) | NULL | mmHg |
| `notes` | TEXT | NULL | |
| `staff_id` | VARCHAR(36) | FK → staff.id (SET NULL) | NULL |
| `created_at` | DATETIME(tz) | NOT NULL | UTC |

**VA String Values:** `6/6`, `6/9`, `6/12`, `6/18`, `6/24`, `6/36`, `6/60`, `CF` (count fingers), `HM` (hand motion), `PL` (perception of light), `NPL` (no perception of light)

---

### `refraction_exams`
Optical prescription measurements.

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | VARCHAR(36) | PK | UUID v4 |
| `patient_id` | VARCHAR(36) | FK → patients.id, INDEX | Cascade delete |
| `sph_right` | NUMERIC(6,2) | NULL | Sphere right eye (diopters, −30 to +30) |
| `cyl_right` | NUMERIC(6,2) | NULL | Cylinder right eye (diopters, −10 to +10) |
| `axis_right` | INTEGER | NULL | Axis right eye (0–180°) |
| `sph_left` | NUMERIC(6,2) | NULL | Sphere left eye |
| `cyl_left` | NUMERIC(6,2) | NULL | Cylinder left eye |
| `axis_left` | INTEGER | NULL | Axis left eye |
| `pd` | NUMERIC(5,1) | NULL | Pupillary distance mm (40–80) |
| `add_right` | NUMERIC(5,2) | NULL | Reading add right (0–4) |
| `add_left` | NUMERIC(5,2) | NULL | Reading add left (0–4) |
| `notes` | TEXT | NULL | |
| `staff_id` | VARCHAR(36) | FK → staff.id (SET NULL) | NULL |
| `created_at` | DATETIME(tz) | NOT NULL | UTC |

---

### `consultations`
Clinical consultation records.

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | VARCHAR(36) | PK | UUID v4 |
| `patient_id` | VARCHAR(36) | FK → patients.id, INDEX | Cascade delete |
| `group_number` | INTEGER | NOT NULL | 1, 2, or 3 |
| `recommendation` | TEXT | NULL | Free-text recommendation |
| `referral_hospital` | VARCHAR(500) | NULL | Hospital name for group 3 |
| `referral_date` | DATE | NULL | Scheduled referral date |
| `notes` | TEXT | NULL | Consultation notes |
| `staff_id` | VARCHAR(36) | FK → staff.id (SET NULL) | NULL |
| `created_at` | DATETIME(tz) | NOT NULL | UTC |

---

### `orders`
Payment orders — one per payment session.

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | VARCHAR(36) | PK | UUID v4 |
| `patient_id` | VARCHAR(36) | FK → patients.id, INDEX | Cascade delete |
| `total_amount` | NUMERIC(12,2) | NOT NULL, default 0 | Computed from items |
| `paid_amount` | NUMERIC(12,2) | NOT NULL, default 0 | |
| `payment_status` | VARCHAR | NOT NULL | `pending` \| `paid` \| `partial` |
| `payment_method` | VARCHAR | NULL | `cash` \| `ipos` \| `transfer` |
| `ipos_transaction_id` | VARCHAR(255) | NULL, INDEX | iPOS reference |
| `ipos_payload` | JSON | NULL | Full iPOS webhook payload |
| `notes` | TEXT | NULL | |
| `created_at` | DATETIME(tz) | NOT NULL | UTC |
| `updated_at` | DATETIME(tz) | NOT NULL | UTC, auto-updated |

---

### `order_items`
Line items within an order.

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | VARCHAR(36) | PK | UUID v4 |
| `order_id` | VARCHAR(36) | FK → orders.id, INDEX | Cascade delete |
| `product_id` | VARCHAR(36) | FK → products.id, INDEX | RESTRICT delete |
| `quantity` | INTEGER | NOT NULL, ≥ 1 | |
| `unit_price` | NUMERIC(12,2) | NOT NULL, ≥ 0 | Price at time of sale |
| `total_price` | NUMERIC(12,2) | NOT NULL | `unit_price × quantity` |

---

### `products`
Product/service catalog.

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | VARCHAR(36) | PK | UUID v4 |
| `name` | VARCHAR(255) | NOT NULL | Product name |
| `category` | VARCHAR(100) | NOT NULL | e.g. "glasses", "supplement" |
| `price` | NUMERIC(12,2) | NOT NULL | Default selling price |
| `unit` | VARCHAR(50) | NOT NULL, default "pcs" | |
| `stock` | INTEGER | NOT NULL, default 0 | |
| `created_at` | DATETIME(tz) | NOT NULL | UTC |

---

### `appointments`
Follow-up appointment scheduling.

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | VARCHAR(36) | PK | UUID v4 |
| `patient_id` | VARCHAR(36) | FK → patients.id, INDEX | Cascade delete |
| `appointment_type` | VARCHAR | NOT NULL | `glasses_delivery` \| `hospital_referral` \| `followup` |
| `scheduled_date` | DATETIME(tz) | NOT NULL | ISO-8601 |
| `location` | VARCHAR(500) | NULL | |
| `notes` | TEXT | NULL | |
| `status` | VARCHAR | NOT NULL | `scheduled` \| `completed` \| `cancelled` |
| `created_at` | DATETIME(tz) | NOT NULL | UTC |

---

### `staff`
Staff members performing exams.

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | VARCHAR(36) | PK | UUID v4 |
| `name` | VARCHAR(255) | NOT NULL | |
| `role` | VARCHAR(100) | NOT NULL | e.g. "optometrist", "doctor" |
| `created_at` | DATETIME(tz) | NOT NULL | UTC |

---

### `sync_queue`
Offline write queue for Firestore sync.

| Column | Type | Constraints | Notes |
|--------|------|-------------|-------|
| `id` | INTEGER | PK, autoincrement | |
| `table_name` | VARCHAR(100) | NOT NULL | Target Firestore collection |
| `record_id` | VARCHAR(36) | NOT NULL | UUID of the record |
| `operation` | VARCHAR | NOT NULL | `insert` \| `update` \| `delete` |
| `payload` | JSON | NULL | Serialised record data |
| `status` | VARCHAR | NOT NULL | `pending` \| `processing` \| `done` \| `failed` |
| `retry_count` | INTEGER | NOT NULL, default 0 | |
| `created_at` | DATETIME(tz) | NOT NULL | UTC |
| `processed_at` | DATETIME(tz) | NULL | When successfully synced |

---

## Relationships Summary

```
events (1) ──── (N) patients
patients (1) ──── (N) vision_exams
patients (1) ──── (N) refraction_exams
patients (1) ──── (N) consultations
patients (1) ──── (N) orders
orders   (1) ──── (N) order_items
order_items (N) ── (1) products
patients (1) ──── (N) appointments
```

---

## Firestore Collection Mapping

| SQLite table | Firestore collection | Document ID |
|---|---|---|
| `events` | `events` | `event.id` |
| `patients` | `patients` | `patient.id` |
| `vision_exams` | `vision_exams` | `exam.id` |
| `refraction_exams` | `refraction_exams` | `exam.id` |
| `consultations` | `consultations` | `consultation.id` |
| `orders` | `orders` | `order.id` |
| `appointments` | `appointments` | `appointment.id` |

---

## Index Recommendations

```sql
-- Frequently queried combinations
CREATE INDEX IF NOT EXISTS idx_patients_event_station
  ON patients (event_id, current_station);

CREATE INDEX IF NOT EXISTS idx_sync_queue_status_created
  ON sync_queue (status, created_at);

CREATE INDEX IF NOT EXISTS idx_orders_patient_status
  ON orders (patient_id, payment_status);
```
