import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useEventStore } from '../store/event.store'
import { useStationStore } from '../store/station.store'
import { getStation } from '../config/stations'
import { api } from '../lib/api'
import { format } from 'date-fns'

interface EventOption {
  id: string
  name: string
  location: string
  campDate: string
}

/* ── Tile definitions with solid colors ── */
const TILES = [
  { id: 'registration', label: 'Registration', icon: '📋', color: '#1BA870', route: '/station/registration' },
  { id: 'vision',       label: 'Pre-Screening', icon: '👁',  color: '#6B7D93', route: '/station/vision' },
  { id: 'refraction',   label: 'Examination',   icon: '🔭',  color: '#D4920A', route: '/station/refraction' },
  { id: 'consultation', label: 'Consultation',  icon: '🩺',  color: '#9055A2', route: '/station/consultation' },
  { id: 'payment',      label: 'Dispense',      icon: '💳',  color: '#E06020', route: '/station/payment' },
  { id: 'participants', label: 'Participants',  icon: '👥',  color: '#1BA870', route: '/patients' },
  { id: 'dashboard',    label: 'Dashboard',     icon: '📊',  color: '#6B7D93', route: '/dashboard' },
  { id: 'import',       label: 'Summary',       icon: '📑',  color: '#D4920A', route: '/import' },
]

/* White SVG icon wrapper */
function TileIcon({ emoji, size = 56 }: { emoji: string; size?: number }) {
  return (
    <div
      className="flex items-center justify-center rounded-full"
      style={{
        width: size, height: size,
        background: 'rgba(255,255,255,0.20)',
        fontSize: size * 0.52,
        lineHeight: 1,
      }}
    >
      {emoji}
    </div>
  )
}

export function HomePage() {
  const navigate = useNavigate()
  const { activeEvent, setActiveEvent } = useEventStore()
  const { setStation } = useStationStore()

  const [showSelector, setShowSelector] = useState(false)
  const [events, setEvents]           = useState<EventOption[]>([])
  const [loading, setLoading]         = useState(false)
  const [err, setErr]                 = useState<string | null>(null)

  const fetchEvents = async () => {
    setLoading(true); setErr(null)
    try {
      const res = await api.get('/api/events')
      const raw = Array.isArray(res.data) ? res.data : (res.data?.items ?? [])
      setEvents(raw.map((e: Record<string, unknown>) => ({
        id:       e.id as string,
        name:     e.name as string,
        location: e.location as string,
        campDate: (e.camp_date ?? e.campDate ?? '') as string,
      })))
    } catch { setErr('Không thể tải danh sách. Kiểm tra kết nối server.') }
    finally { setLoading(false) }
  }

  const handleTile = (tile: typeof TILES[0]) => {
    const station = getStation(tile.id)
    if (station) setStation(station)
    navigate(tile.route)
  }

  return (
    <div className="min-h-full" style={{ background: 'var(--bg)' }}>

      {/* ── Camp info panel ─────────────────────────────── */}
      <div className="bg-white border-b border-gray-200 px-5 py-4">
        {activeEvent ? (
          <div className="flex items-start justify-between gap-3 max-w-5xl mx-auto">
            <div>
              <div className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-1">
                Camp Cluster Currently Running
              </div>
              <div className="font-bold text-gray-900" style={{ fontSize: 17 }}>{activeEvent.name}</div>
              <div className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-sm text-gray-600">
                {activeEvent.campDate && (
                  <span>📅 {format(new Date(activeEvent.campDate), 'dd/MM/yyyy')}</span>
                )}
                <span>📍 {activeEvent.location}</span>
              </div>
            </div>
            <button
              onClick={() => { setShowSelector(true); fetchEvents() }}
              className="text-xs font-bold text-blue-600 hover:text-blue-800 underline min-h-0 py-1 flex-shrink-0"
            >
              Đổi
            </button>
          </div>
        ) : (
          <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
            <div>
              <div className="font-bold text-amber-800" style={{ fontSize: 15 }}>Chưa chọn sự kiện</div>
              <div className="text-sm text-amber-600">Chọn camp để bắt đầu làm việc</div>
            </div>
            <button
              onClick={() => { setShowSelector(true); fetchEvents() }}
              className="btn-solid px-6 text-base"
              style={{ background: 'var(--c-reg)', width: 'auto', height: 48, fontSize: 15 }}
            >
              Chọn sự kiện
            </button>
          </div>
        )}
      </div>

      {/* ── Station grid ────────────────────────────────── */}
      <div className="p-4 max-w-5xl mx-auto">
        <div className="grid grid-cols-4 gap-3">
          {TILES.map((tile, i) => (
            <button
              key={tile.id}
              onClick={() => handleTile(tile)}
              className="tile"
              style={{
                background: tile.color,
                animationDelay: `${i * 0.05}s`,
              }}
            >
              <TileIcon emoji={tile.icon} size={60} />
              <span className="text-white font-bold leading-tight" style={{ fontSize: 16 }}>
                {tile.label}
              </span>
            </button>
          ))}
        </div>

        {/* ── Footer ─────────────────────────────────────── */}
        <div className="mt-6 flex items-center justify-between text-sm text-gray-400">
          <div className="flex gap-4">
            <button onClick={() => navigate('/settings')} className="hover:text-gray-700 min-h-0 py-1 transition-colors">⚙ Cài đặt</button>
            <button onClick={() => navigate('/network')}  className="hover:text-gray-700 min-h-0 py-1 transition-colors">🌐 Mạng</button>
            <button onClick={() => navigate('/sync')}     className="hover:text-gray-700 min-h-0 py-1 transition-colors">🔄 Sync</button>
          </div>
          <span className="text-xs">Alina Eye Camp v1.0</span>
        </div>
      </div>

      {/* ── Event selector modal ─────────────────────────── */}
      {showSelector && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in"
          style={{ background: 'rgba(0,0,0,0.50)' }}
          onClick={e => e.target === e.currentTarget && setShowSelector(false)}
        >
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden animate-slide-up shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200"
              style={{ background: 'var(--navy)' }}>
              <span className="text-white font-bold text-lg">Chọn sự kiện</span>
              <button onClick={() => setShowSelector(false)}
                className="w-9 h-9 rounded-xl flex items-center justify-center text-white/70 hover:bg-white/10 min-h-0 text-2xl">
                ×
              </button>
            </div>
            <div className="p-4 max-h-[60vh] overflow-y-auto">
              {loading ? (
                <div className="flex flex-col gap-2">
                  {[1,2,3].map(i => <div key={i} className="h-16 rounded-xl animate-pulse bg-gray-100" />)}
                </div>
              ) : err ? (
                <div className="py-8 text-center">
                  <div className="text-red-600 text-sm mb-3">{err}</div>
                  <button onClick={fetchEvents}
                    className="btn-solid px-6 text-base"
                    style={{ background: 'var(--c-reg)', width: 'auto', height: 48 }}>
                    Thử lại
                  </button>
                </div>
              ) : events.length === 0 ? (
                <div className="py-10 text-center text-gray-400">
                  <div className="text-4xl mb-3">📋</div>
                  <div className="text-sm">Chưa có sự kiện nào</div>
                  <div className="text-xs mt-1 text-gray-300">Tạo event qua script setup_event.py</div>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {events.map(ev => (
                    <button key={ev.id}
                      onClick={() => { setActiveEvent(ev); setShowSelector(false) }}
                      className="text-left p-4 rounded-xl border-2 transition-all w-full min-h-0"
                      style={{
                        borderColor: activeEvent?.id === ev.id ? 'var(--c-reg)' : '#E5E7EB',
                        background:  activeEvent?.id === ev.id ? '#EDFAF5' : '#fff',
                      }}>
                      <div className="font-bold text-gray-900">{ev.name}</div>
                      <div className="text-sm text-gray-500 mt-0.5">
                        📍 {ev.location}
                        {ev.campDate && <> · 📅 {format(new Date(ev.campDate), 'dd/MM/yyyy')}</>}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
