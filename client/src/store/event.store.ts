import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface EventInfo {
  id: string
  name: string
  location: string
  campDate: string
}

interface EventStore {
  activeEvent: EventInfo | null
  setActiveEvent: (event: EventInfo | null) => void
}

export const useEventStore = create<EventStore>()(
  persist(
    set => ({
      activeEvent: null,
      setActiveEvent: event => set({ activeEvent: event }),
    }),
    { name: 'event-store' }
  )
)
