import { useEffect, useCallback, useRef } from 'react'
import { useNetworkStore } from '../store/network.store'
import { api } from '../lib/api'
import { processSyncQueue } from '../lib/db'
import { getServerUrl } from '../config/server'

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

  // Track previous online state to detect false→true transition
  const prevOnlineRef = useRef<boolean>(serverOnline)

  const checkServer = useCallback(async () => {
    try {
      await api.get('/api/health', { timeout: 3000 })
      const wasOffline = !prevOnlineRef.current
      prevOnlineRef.current = true
      setServerOnline(true)
      // Replay any writes that were queued while server was offline
      if (wasOffline) {
        processSyncQueue(getServerUrl()).catch(console.error)
      }
      return true
    } catch {
      prevOnlineRef.current = false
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
