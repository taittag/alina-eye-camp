import { create } from 'zustand'

interface NetworkStore {
  serverOnline: boolean
  internetOnline: boolean
  pendingSyncCount: number
  lastSyncAt: string | null
  setServerOnline: (v: boolean) => void
  setInternetOnline: (v: boolean) => void
  setPendingSyncCount: (n: number) => void
  setLastSyncAt: (t: string | null) => void
}

export const useNetworkStore = create<NetworkStore>(set => ({
  serverOnline: false,
  internetOnline: false,
  pendingSyncCount: 0,
  lastSyncAt: null,
  setServerOnline: v => set({ serverOnline: v }),
  setInternetOnline: v => set({ internetOnline: v }),
  setPendingSyncCount: n => set({ pendingSyncCount: n }),
  setLastSyncAt: t => set({ lastSyncAt: t }),
}))
