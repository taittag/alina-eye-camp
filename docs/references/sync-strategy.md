# Offline Sync Strategy

## Overview

Alina Eye Camp uses a **3-tier offline-first architecture** to ensure data is never lost even when the network is unavailable at any level.

```
Tablet (browser) ──WiFi──> Mini-PC (FastAPI + SQLite) ──Internet──> Firestore (cloud)
     Tier 1                        Tier 2                                Tier 3
```

---

## Tier 1: Browser → Local Server (WiFi LAN)

### Normal operation
All writes from the tablet UI go directly to the FastAPI server via `axios`. The LAN connection over WiFi is assumed to be fast and reliable within the camp venue.

### When server is offline
If `axios` receives a network error or timeout, the write is captured in **IndexedDB** via Dexie:

```typescript
// client/src/lib/db.ts
await addToSyncQueue(endpoint, method, payload)
```

The `SyncQueueItem` stored in IndexedDB contains:
- `endpoint`: API path (e.g. `/api/patients/uuid/vision`)
- `method`: HTTP method (`POST`, `PATCH`, etc.)
- `payload`: Full request body as JSON
- `status`: `pending` → `processing` → `done` | `failed`
- `retryCount`: Incremented on each failed attempt (max 5)

### Retry processing
`processSyncQueue(baseUrl)` in `db.ts` is called periodically by the `useNetwork` hook when server comes back online. It replays all `pending` items in creation order.

---

## Tier 2: Mini-PC SQLite → Sync Queue Table

Every write to the SQLite database automatically adds an entry to the `sync_queue` table via `_add_to_sync_queue()` in `patient_service.py` and `exam_service.py`.

```python
# server/services/patient_service.py
_add_to_sync_queue(
    db,
    table_name="patients",
    record_id=patient_id,
    operation=SyncOperationEnum.insert,
    payload=_patient_to_dict(patient),
)
```

The sync queue entry contains:
- `table_name`: Maps to Firestore collection name
- `record_id`: UUID of the affected record
- `operation`: `insert` | `update` | `delete`
- `payload`: Serialised JSON snapshot of the record
- `status`: `pending` → `processing` → `done` | `failed`
- `retry_count`: Incremented on Firestore error

---

## Tier 3: SQLite → Firestore (Internet)

The `SyncWorker` (`server/sync/sync_worker.py`) runs as a background task in FastAPI. Every `SYNC_INTERVAL_SECONDS` (default: 60s) it:

1. Probes internet connectivity via `NetworkProbe` (`server/sync/network_probe.py`)
2. If online: fetches all `pending` sync_queue entries
3. Writes each to Firestore via `FirestoreAdapter` (`server/sync/firestore_adapter.py`)
4. Marks entries as `done` on success, increments `retry_count` on failure
5. Marks as `failed` after 5 retries

### Conflict Resolution
Handled in `server/sync/conflict_resolver.py`. Strategy: **last-write-wins by `updated_at` timestamp**.

- Server record `updated_at` vs Firestore document `updated_at`
- If local is newer → overwrite Firestore
- If Firestore is newer → skip (another device already wrote a newer version)

---

## Network Detection

### Client-side
`useNetwork` hook (`client/src/hooks/useNetwork.ts`) polls `GET /api/health` every 5 seconds and updates `useNetworkStore`:
- `serverOnline`: Can reach the LAN server
- `internetOnline`: Server has internet access (from `/api/sync/status`)
- `pendingSyncCount`: Count of pending IndexedDB items

The `NetworkBanner` component shows a dismissible warning when the server is unreachable.

### Server-side
`NetworkProbe` does a lightweight HTTP HEAD to a reliable external URL (e.g. `https://www.google.com`) with a 3-second timeout.

---

## Data Guarantees

| Scenario | Data safety |
|----------|-------------|
| Tablet loses WiFi mid-write | Write saved to IndexedDB, replayed when WiFi returns |
| Server crashes between writes | SQLite WAL ensures atomicity; sync_queue replayed on restart |
| Internet outage during camp | SQLite is source of truth; Firestore syncs when internet returns |
| Both WiFi and internet down | All writes buffered in IndexedDB; nothing is lost |
| Power failure on mini-PC | SQLite is durable; pending sync_queue items replay on restart |

---

## Debugging

### Check sync status
```
GET /api/sync/status
```

### Force a sync
```
POST /api/sync/trigger
```

### View pending sync_queue items (SQLite)
```sql
SELECT * FROM sync_queue WHERE status = 'pending' ORDER BY created_at;
```

### View failed items
```sql
SELECT * FROM sync_queue WHERE status = 'failed';
```

### Reset failed items for retry
```sql
UPDATE sync_queue SET status = 'pending', retry_count = 0
WHERE status = 'failed';
```

### Clear IndexedDB (browser)
Open DevTools → Application → IndexedDB → AlinaCampDB → syncQueue → clear

---

## Configuration

| Setting | Default | Notes |
|---------|---------|-------|
| `SYNC_INTERVAL_SECONDS` | 60 | How often SyncWorker runs |
| `FIREBASE_CREDENTIALS_PATH` | `` | Path to service account JSON; leave empty to disable Firestore |
| `FIREBASE_PROJECT_ID` | `` | Required if Firestore enabled |

Firestore sync is **optional**. If `FIREBASE_CREDENTIALS_PATH` is empty, the SyncWorker skips Tier 3 and the system operates as a pure local SQLite database.
