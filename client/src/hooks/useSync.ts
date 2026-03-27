import { useCallback } from 'react'
import { api } from '../lib/api'
import { useNetworkStore } from '../store/network.store'

export function useSync() {
  const { pendingSyncCount, lastSyncAt } = useNetworkStore()

  const triggerSync = useCallback(async () => {
    try {
      await api.post('/api/sync/trigger')
    } catch (e) {
      console.error('Sync trigger failed', e)
    }
  }, [])

  return { pendingSyncCount, lastSyncAt, triggerSync }
}
