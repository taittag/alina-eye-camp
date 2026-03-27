-- ============================================================
-- Alina Eye Camp — Initial Schema Migration
-- Version: 001
-- ============================================================

PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

-- ------------------------------------------------------------
-- staff (referenced by other tables, created first)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS staff (
    id          TEXT PRIMARY KEY NOT NULL,          -- UUID stored as text
    name        TEXT NOT NULL,
    role        TEXT NOT NULL,
    created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

-- ------------------------------------------------------------
-- products
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS products (
    id          TEXT PRIMARY KEY NOT NULL,
    name        TEXT NOT NULL,
    category    TEXT NOT NULL,
    price       REAL NOT NULL CHECK (price >= 0),
    unit        TEXT NOT NULL DEFAULT 'pcs',
    stock       INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
    created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

-- ------------------------------------------------------------
-- events
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS events (
    id          TEXT PRIMARY KEY NOT NULL,
    name        TEXT NOT NULL,
    location    TEXT NOT NULL,
    camp_date   TEXT NOT NULL,                      -- ISO-8601 date YYYY-MM-DD
    description TEXT,
    status      TEXT NOT NULL DEFAULT 'draft'
                    CHECK (status IN ('draft', 'active', 'completed', 'archived')),
    created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
    updated_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

-- ------------------------------------------------------------
-- patients
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS patients (
    id                   TEXT PRIMARY KEY NOT NULL,
    event_id             TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    patient_code         TEXT NOT NULL UNIQUE,
    full_name            TEXT NOT NULL,
    dob                  TEXT,                      -- ISO-8601 date YYYY-MM-DD
    gender               TEXT CHECK (gender IN ('M', 'F', 'other')),
    phone                TEXT,
    address              TEXT,
    current_station      TEXT NOT NULL DEFAULT 'registration'
                             CHECK (current_station IN (
                                 'registration', 'vision', 'refraction',
                                 'consultation', 'payment', 'done'
                             )),
    group_classification INTEGER CHECK (group_classification IN (1, 2, 3)),
    qr_code              TEXT NOT NULL UNIQUE,
    sync_status          TEXT NOT NULL DEFAULT 'pending'
                             CHECK (sync_status IN ('pending', 'synced')),
    created_at           TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
    updated_at           TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_patients_event_id     ON patients(event_id);
CREATE INDEX IF NOT EXISTS idx_patients_patient_code ON patients(patient_code);
CREATE INDEX IF NOT EXISTS idx_patients_station      ON patients(current_station);
CREATE INDEX IF NOT EXISTS idx_patients_sync_status  ON patients(sync_status);

-- ------------------------------------------------------------
-- vision_exams
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS vision_exams (
    id          TEXT PRIMARY KEY NOT NULL,
    patient_id  TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    va_right    TEXT,
    va_left     TEXT,
    iop_right   REAL,
    iop_left    REAL,
    notes       TEXT,
    staff_id    TEXT REFERENCES staff(id) ON DELETE SET NULL,
    created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_vision_exams_patient_id ON vision_exams(patient_id);

-- ------------------------------------------------------------
-- refraction_exams
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS refraction_exams (
    id          TEXT PRIMARY KEY NOT NULL,
    patient_id  TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    sph_right   REAL,
    cyl_right   REAL,
    axis_right  INTEGER,
    sph_left    REAL,
    cyl_left    REAL,
    axis_left   INTEGER,
    pd          REAL,
    add_right   REAL,
    add_left    REAL,
    notes       TEXT,
    staff_id    TEXT REFERENCES staff(id) ON DELETE SET NULL,
    created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_refraction_exams_patient_id ON refraction_exams(patient_id);

-- ------------------------------------------------------------
-- consultations
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS consultations (
    id                 TEXT PRIMARY KEY NOT NULL,
    patient_id         TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    group_number       INTEGER NOT NULL CHECK (group_number IN (1, 2, 3)),
    recommendation     TEXT,
    referral_hospital  TEXT,
    referral_date      TEXT,                        -- ISO-8601 date YYYY-MM-DD
    notes              TEXT,
    staff_id           TEXT REFERENCES staff(id) ON DELETE SET NULL,
    created_at         TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_consultations_patient_id ON consultations(patient_id);

-- ------------------------------------------------------------
-- orders
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS orders (
    id                   TEXT PRIMARY KEY NOT NULL,
    patient_id           TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    total_amount         REAL NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
    paid_amount          REAL NOT NULL DEFAULT 0 CHECK (paid_amount >= 0),
    payment_status       TEXT NOT NULL DEFAULT 'pending'
                             CHECK (payment_status IN ('pending', 'paid', 'partial')),
    payment_method       TEXT CHECK (payment_method IN ('cash', 'ipos', 'transfer')),
    ipos_transaction_id  TEXT,
    ipos_payload         TEXT,                      -- JSON stored as text
    notes                TEXT,
    created_at           TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
    updated_at           TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_orders_patient_id          ON orders(patient_id);
CREATE INDEX IF NOT EXISTS idx_orders_ipos_transaction_id ON orders(ipos_transaction_id);
CREATE INDEX IF NOT EXISTS idx_orders_payment_status      ON orders(payment_status);

-- ------------------------------------------------------------
-- order_items
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS order_items (
    id          TEXT PRIMARY KEY NOT NULL,
    order_id    TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id  TEXT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
    quantity    INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
    unit_price  REAL NOT NULL CHECK (unit_price >= 0),
    total_price REAL NOT NULL CHECK (total_price >= 0)
);

CREATE INDEX IF NOT EXISTS idx_order_items_order_id   ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product_id ON order_items(product_id);

-- ------------------------------------------------------------
-- appointments
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS appointments (
    id                TEXT PRIMARY KEY NOT NULL,
    patient_id        TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    appointment_type  TEXT NOT NULL
                          CHECK (appointment_type IN (
                              'glasses_delivery', 'hospital_referral', 'followup'
                          )),
    scheduled_date    TEXT NOT NULL,
    location          TEXT,
    notes             TEXT,
    status            TEXT NOT NULL DEFAULT 'scheduled'
                          CHECK (status IN ('scheduled', 'completed', 'cancelled')),
    created_at        TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_appointments_patient_id     ON appointments(patient_id);
CREATE INDEX IF NOT EXISTS idx_appointments_scheduled_date ON appointments(scheduled_date);
CREATE INDEX IF NOT EXISTS idx_appointments_status         ON appointments(status);

-- ------------------------------------------------------------
-- sync_queue
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS sync_queue (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    table_name   TEXT NOT NULL,
    record_id    TEXT NOT NULL,
    operation    TEXT NOT NULL CHECK (operation IN ('insert', 'update', 'delete')),
    payload      TEXT,                              -- JSON stored as text
    status       TEXT NOT NULL DEFAULT 'pending'
                     CHECK (status IN ('pending', 'processing', 'done', 'failed')),
    retry_count  INTEGER NOT NULL DEFAULT 0,
    created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
    processed_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_sync_queue_status     ON sync_queue(status);
CREATE INDEX IF NOT EXISTS idx_sync_queue_table_name ON sync_queue(table_name);
CREATE INDEX IF NOT EXISTS idx_sync_queue_record_id  ON sync_queue(record_id);

-- ------------------------------------------------------------
-- Triggers: keep updated_at current on events and patients
-- ------------------------------------------------------------
CREATE TRIGGER IF NOT EXISTS trg_events_updated_at
    AFTER UPDATE ON events
    FOR EACH ROW
BEGIN
    UPDATE events SET updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
    WHERE id = OLD.id;
END;

CREATE TRIGGER IF NOT EXISTS trg_patients_updated_at
    AFTER UPDATE ON patients
    FOR EACH ROW
BEGIN
    UPDATE patients SET updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
    WHERE id = OLD.id;
END;

CREATE TRIGGER IF NOT EXISTS trg_orders_updated_at
    AFTER UPDATE ON orders
    FOR EACH ROW
BEGIN
    UPDATE orders SET updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
    WHERE id = OLD.id;
END;
