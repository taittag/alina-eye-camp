import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Station } from '../config/stations'

interface StationStore {
  currentStation: Station | null
  setStation: (station: Station | null) => void
}

export const useStationStore = create<StationStore>()(
  persist(
    set => ({
      currentStation: null,
      setStation: station => set({ currentStation: station }),
    }),
    { name: 'station-store' }
  )
)
