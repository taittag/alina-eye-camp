import Dexie, { type Table } from 'dexie'

export interface SyncQueueItem {
  id?: number
  endpoint: string
  method: string
  payload: unknown
  createdAt: number
  retryCount: number
  status: 'pending' | 'processing' | 'done' | 'failed'
}

export interface CachedPatient {
  id: string
  eventId: string
  patientCode: string
  fullName: string
  qrCode: string
  currentStation: string
  groupClassification?: number
  updatedAt: number
}

class AlinaCampDB extends Dexie {
  syncQueue!: Table<SyncQueueItem>
  patients!: Table<CachedPatient>

  constructor() {
    super('AlinaCampDB')
    this.version(1).stores({
      syncQueue: '++id, status, createdAt',
      patients: 'id, eventId, qrCode, currentStation',
    })
  }
}

export const db = new AlinaCampDB()

export async function addToSyncQueue(endpoint: string, method: string, payload: unknown): Promise<void> {
  await db.syncQueue.add({
    endpoint,
    method,
    payload,
    createdAt: Date.now(),
    retryCount: 0,
    status: 'pending'
  })
}

export async function processSyncQueue(baseUrl: string): Promise<void> {
  const pending = await db.syncQueue.where('status').equals('pending').toArray()
  for (const item of pending) {
    await db.syncQueue.update(item.id!, { status: 'processing' })
    try {
      const res = await fetch(`${baseUrl}${item.endpoint}`, {
        method: item.method,
        headers: { 'Content-Type': 'application/json' },
        body: item.method !== 'GET' ? JSON.stringify(item.payload) : undefined,
      })
      if (res.ok) {
        await db.syncQueue.update(item.id!, { status: 'done' })
      } else {
        throw new Error(`HTTP ${res.status}`)
      }
    } catch {
      const retries = (item.retryCount || 0) + 1
      await db.syncQueue.update(item.id!, {
        status: retries >= 5 ? 'failed' : 'pending',
        retryCount: retries
      })
    }
  }
}
