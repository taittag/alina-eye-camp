import { useEffect, useCallback } from 'react'
import { useNetworkStore } from '../store/network.store'
import { api } from '../lib/api'

export function useNetwork() {
  const {
    serverOnline,
    internetOnline,
    pendingSyncCount,
    lastSyncAt,
    setServerOnline,
    setPendingSyncCount,
    setLastSyncAt,
  } = useNetworkStore()

  const checkServer = useCallback(async () => {
    try {
      await api.get('/api/health', { timeout: 3000 })
      setServerOnline(true)
      return true
    } catch {
      setServerOnline(false)
      return false
    }
  }, [setServerOnline])

  const checkSyncStatus = useCallback(async () => {
    try {
      const res = await api.get('/api/sync/status', { timeout: 3000 })
      setPendingSyncCount(res.data.pending_count || 0)
      setLastSyncAt(res.data.last_sync_at)
    } catch {
      // Silently ignore — server may be offline
    }
  }, [setPendingSyncCount, setLastSyncAt])

  useEffect(() => {
    checkServer()
    checkSyncStatus()
    const interval = setInterval(() => {
      checkServer()
      checkSyncStatus()
    }, 15000)
    return () => clearInterval(interval)
  }, [checkServer, checkSyncStatus])

  return { serverOnline, internetOnline, pendingSyncCount, lastSyncAt, checkServer }
}
