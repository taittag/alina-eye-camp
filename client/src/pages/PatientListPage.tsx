import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'
import { useEventStore } from '../store/event.store'
import { STATIONS } from '../config/stations'
import { uiColor, uiShadow } from '../theme/uiTokens'

/* ── Types ───────────────────────────────────────────────── */
interface ApiPatient {
  id: string
  patient_code: string
  full_name: string
  current_station: string
  group_classification?: number | null
  phone?: string | null
  dob?: string | null
  gender?: string | null
  created_at?: string
}

const STATION_LABELS: Record<string, string> = {
  registration: 'Đăng ký',
  vision: 'Tiền khám',
  refraction: 'Khám kính',
  consultation: 'Tư vấn',
  payment: 'Thu ngân',
  done: 'Hoàn thành',
}

const STATION_COLORS: Record<string, { bg: string; text: string }> = {
  registration: { bg: '#EDFAF5', text: '#147366' },
  vision:       { bg: '#FEF9C3', text: '#854D0E' },
  refraction:   { bg: '#FFF7ED', text: '#92400E' },
  consultation: { bg: '#F5F3FF', text: '#5B21B6' },
  payment:      { bg: '#EFF6FF', text: '#1D4ED8' },
  done:         { bg: '#F0FDF4', text: '#166534' },
}

const GROUP_COLORS: Record<number, { bg: string; text: string; label: string }> = {
  1: { bg: '#DCFCE7', text: '#166534', label: 'Nhóm 1' },
  2: { bg: '#FEF9C3', text: '#854D0E', label: 'Nhóm 2' },
  3: { bg: '#FEE2E2', text: '#991B1B', label: 'Nhóm 3' },
}

/* ── Row ─────────────────────────────────────────────────── */
function PatientRow({ patient, onClick }: { patient: ApiPatient; onClick: () => void }) {
  const stationColor = STATION_COLORS[patient.current_station] ?? { bg: '#F3F4F6', text: '#374151' }
  const group = patient.group_classification ? GROUP_COLORS[patient.group_classification] : null

  const dobYear = patient.dob ? new Date(patient.dob).getFullYear() : null

  return (
    <button
      onClick={onClick}
      className="w-full text-left bg-white rounded-2xl flex items-center gap-3 px-4 py-3.5 transition-all active:scale-[0.99] min-h-[72px]"
      style={{ boxShadow: uiShadow.card, border: '2px solid transparent' }}
      onMouseEnter={e => (e.currentTarget.style.borderColor = uiColor.primary)}
      onMouseLeave={e => (e.currentTarget.style.borderColor = 'transparent')}
    >
      {/* Avatar */}
      <div
        className="rounded-xl flex items-center justify-center font-bold text-white flex-shrink-0"
        style={{ width: 44, height: 44, background: uiColor.primary, fontSize: 18 }}
      >
        {patient.full_name.charAt(0).toUpperCase()}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap mb-0.5">
          <span className="font-mono text-xs text-gray-400 font-semibold">{patient.patient_code}</span>
          {group && (
            <span
              className="text-xs font-bold px-2 py-0.5 rounded-lg"
              style={{ background: group.bg, color: group.text }}
            >
              {group.label}
            </span>
          )}
        </div>
        <div className="font-bold text-gray-900 truncate" style={{ fontSize: 16 }}>
          {patient.full_name}
        </div>
        <div className="text-sm text-gray-400 mt-0.5 flex items-center gap-2">
          {patient.phone && <span>{patient.phone}</span>}
          {dobYear && <span>· {dobYear}</span>}
          {patient.gender && (
            <span>{patient.gender === 'M' ? '♂' : patient.gender === 'F' ? '♀' : '·'}</span>
          )}
        </div>
      </div>

      {/* Station badge */}
      <div className="flex-shrink-0 flex flex-col items-end gap-1">
        <span
          className="text-xs font-bold px-2.5 py-1 rounded-xl"
          style={{ background: stationColor.bg, color: stationColor.text }}
        >
          {STATION_LABELS[patient.current_station] ?? patient.current_station}
        </span>
      </div>

      {/* Arrow */}
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF"
        strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0 ml-1">
        <polyline points="9 18 15 12 9 6"/>
      </svg>
    </button>
  )
}

/* ── Filter chip ──────────────────────────────────────────── */
function Chip({
  active,
  label,
  count,
  onClick,
  color,
}: {
  active: boolean
  label: string
  count?: number
  onClick: () => void
  color?: string
}) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-1.5 px-3 py-2 rounded-xl border-2 text-sm font-semibold flex-shrink-0 transition-all"
      style={{
        background: active ? (color ?? uiColor.primary) : uiColor.surface,
        borderColor: active ? (color ?? uiColor.primary) : uiColor.borderSubtle,
        color: active ? 'white' : '#374151',
        minHeight: 40,
      }}
    >
      {label}
      {count !== undefined && (
        <span
          className="rounded-lg px-1.5 text-xs font-bold"
          style={{
            background: active ? 'rgba(255,255,255,0.25)' : '#F3F4F6',
            color: active ? 'white' : '#6B7280',
          }}
        >
          {count}
        </span>
      )}
    </button>
  )
}

/* ── Detail modal ─────────────────────────────────────────── */
function PatientDetailModal({
  patient,
  onClose,
}: {
  patient: ApiPatient
  onClose: () => void
}) {
  const navigate = useNavigate()
  const group = patient.group_classification ? GROUP_COLORS[patient.group_classification] : null
  const stationColor = STATION_COLORS[patient.current_station] ?? { bg: '#F3F4F6', text: '#374151' }

  const goToStation = () => {
    const stationRoute: Record<string, string> = {
      registration: `/station/registration`,
      vision:       `/station/vision/${patient.id}`,
      refraction:   `/station/refraction/${patient.id}`,
      consultation: `/station/consultation/${patient.id}`,
      payment:      `/station/payment/${patient.id}`,
    }
    const route = stationRoute[patient.current_station]
    if (route) { onClose(); navigate(route) }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center p-4 animate-fade-in"
      style={{ background: uiColor.overlay }}
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div
        className="bg-white w-full max-w-md rounded-2xl overflow-hidden animate-slide-up shadow-2xl"
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-5 py-4"
          style={{ background: 'var(--navy)' }}
        >
          <div className="flex items-center gap-3">
            <div
              className="rounded-xl flex items-center justify-center font-bold text-white"
              style={{ width: 44, height: 44, background: uiColor.primary, fontSize: 20 }}
            >
              {patient.full_name.charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="text-white font-bold" style={{ fontSize: 16 }}>{patient.full_name}</div>
              <div className="text-white/60 font-mono text-sm">{patient.patient_code}</div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-white/70 hover:bg-white/10 min-h-0 text-2xl"
          >
            ×
          </button>
        </div>

        {/* Body */}
        <div className="p-5 flex flex-col gap-3">
          {/* Station + Group */}
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className="text-sm font-bold px-3 py-1.5 rounded-xl"
              style={{ background: stationColor.bg, color: stationColor.text }}
            >
              📍 {STATION_LABELS[patient.current_station] ?? patient.current_station}
            </span>
            {group && (
              <span
                className="text-sm font-bold px-3 py-1.5 rounded-xl"
                style={{ background: group.bg, color: group.text }}
              >
                {group.label}
              </span>
            )}
          </div>

          {/* Info grid */}
          <div className="bg-gray-50 rounded-xl p-4 grid grid-cols-2 gap-y-3">
            {patient.dob && (
              <>
                <div className="text-xs text-gray-500 font-medium">Năm sinh</div>
                <div className="text-sm font-semibold text-gray-800">
                  {new Date(patient.dob).getFullYear()}
                </div>
              </>
            )}
            {patient.gender && (
              <>
                <div className="text-xs text-gray-500 font-medium">Giới tính</div>
                <div className="text-sm font-semibold text-gray-800">
                  {patient.gender === 'M' ? 'Nam' : patient.gender === 'F' ? 'Nữ' : 'Khác'}
                </div>
              </>
            )}
            {patient.phone && (
              <>
                <div className="text-xs text-gray-500 font-medium">Điện thoại</div>
                <div className="text-sm font-semibold text-gray-800">{patient.phone}</div>
              </>
            )}
          </div>

          {/* Actions */}
          <div className="flex gap-2 mt-1">
            {patient.current_station !== 'done' && (
              <button
                onClick={goToStation}
                className="btn-solid flex-1 text-base"
                style={{ background: uiColor.primary, height: 52 }}
              >
                Đến bàn khám →
              </button>
            )}
            <button
              onClick={onClose}
              className="btn-outline flex-shrink-0 border-gray-300 text-gray-600"
              style={{ width: 100, height: 52 }}
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ── Main page ────────────────────────────────────────────── */
export function PatientListPage() {
  const navigate = useNavigate()
  const { activeEvent } = useEventStore()

  const [search, setSearch] = useState('')
  const [stationFilter, setStationFilter] = useState<string>('all')
  const [selected, setSelected] = useState<ApiPatient | null>(null)

  const { data: rawData, isLoading, error, refetch } = useQuery<ApiPatient[]>({
    queryKey: ['patients-all', activeEvent?.id],
    queryFn: () =>
      api
        .get(`/api/events/${activeEvent!.id}/patients`, { params: { limit: 500 } })
        .then(r => (Array.isArray(r.data) ? r.data : r.data?.items ?? [])),
    enabled: !!activeEvent?.id,
    refetchInterval: 15000,
  })

  const patients = rawData ?? []

  /* Station counts */
  const stationCounts = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const p of patients) {
      counts[p.current_station] = (counts[p.current_station] ?? 0) + 1
    }
    return counts
  }, [patients])

  /* Filter + search */
  const filtered = useMemo(() => {
    let list = patients
    if (stationFilter !== 'all') {
      list = list.filter(p => p.current_station === stationFilter)
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase()
      list = list.filter(
        p =>
          p.full_name.toLowerCase().includes(q) ||
          p.patient_code.toLowerCase().includes(q) ||
          (p.phone && p.phone.includes(q))
      )
    }
    return list
  }, [patients, stationFilter, search])

  const allStations = [
    { id: 'all', label: 'Tất cả', color: 'var(--navy)' },
    ...STATIONS.map(s => ({ id: s.id, label: s.label, color: s.accentColor })),
    { id: 'done', label: 'Xong', color: '#16A34A' },
  ]

  return (
    <div className="min-h-full" style={{ background: uiColor.pageBg }}>
      {/* Header */}
      <div className="sticky top-0 z-10 bg-white border-b border-gray-200 px-4 pt-4 pb-3 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/')}
              className="w-10 h-10 rounded-xl flex items-center justify-center text-gray-500 hover:bg-gray-100 min-h-0"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="15 18 9 12 15 6"/>
              </svg>
            </button>
            <h1 className="font-bold text-gray-900" style={{ fontSize: 20 }}>👥 Bệnh nhân</h1>
            <span
              className="font-bold px-2.5 py-0.5 rounded-xl text-white text-sm"
              style={{ background: uiColor.primary }}
            >
              {patients.length}
            </span>
          </div>
          <button
            onClick={() => refetch()}
            className="text-sm text-sky-600 hover:text-sky-800 min-h-0 py-1 font-semibold"
          >
            🔄
          </button>
        </div>

        {/* Search */}
        <div className="relative">
          <svg
            className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
            width="18" height="18" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
          >
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input
            type="search"
            placeholder="Tìm tên, mã BN, số điện thoại..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full rounded-2xl border-2 border-gray-200 bg-gray-50 pl-11 pr-4 py-3 text-base font-medium focus:outline-none focus:border-green-500 transition-colors"
            style={{ height: 52 }}
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 min-h-0 text-xl"
            >
              ×
            </button>
          )}
        </div>

        {/* Station filter chips */}
        <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1" style={{ scrollbarWidth: 'none' }}>
          {allStations.map(s => (
            <Chip
              key={s.id}
              active={stationFilter === s.id}
              label={s.label}
              count={s.id === 'all' ? patients.length : stationCounts[s.id] ?? 0}
              onClick={() => setStationFilter(s.id)}
              color={s.color}
            />
          ))}
        </div>
      </div>

      {/* No event */}
      {!activeEvent && (
        <div className="p-4">
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-amber-700">
            Chưa chọn sự kiện. Vui lòng chọn sự kiện từ trang chủ.
          </div>
        </div>
      )}

      {/* Content */}
      <div className="p-4 flex flex-col gap-2">
        {isLoading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-20 rounded-2xl animate-pulse bg-gray-200" />
          ))
        ) : error ? (
          <div className="text-center py-16">
            <div className="text-red-500 text-sm mb-3">Không thể tải danh sách bệnh nhân</div>
            <button
              onClick={() => refetch()}
              className="btn-solid px-6 text-base"
              style={{ background: uiColor.primary, width: 'auto', height: 48 }}
            >
              Thử lại
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <span style={{ fontSize: 48 }}>🔍</span>
            <span className="text-gray-500 font-medium text-base">
              {search ? 'Không tìm thấy kết quả' : 'Chưa có bệnh nhân'}
            </span>
          </div>
        ) : (
          filtered.map(p => (
            <PatientRow
              key={p.id}
              patient={p}
              onClick={() => setSelected(p)}
            />
          ))
        )}
      </div>

      {/* Detail modal */}
      {selected && (
        <PatientDetailModal
          patient={selected}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  )
}
