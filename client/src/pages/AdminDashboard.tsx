import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'
import { useEventStore } from '../store/event.store'
import { STATIONS } from '../config/stations'

interface StationStat {
  station: string
  count: number
}

interface GroupStat {
  group: number
  count: number
}

interface DashboardStats {
  total_patients: number
  by_station: StationStat[]
  by_group: GroupStat[]
  completed: number
}

const GROUP_LABELS: Record<number, string> = {
  1: 'Nhóm 1 — Nhẹ',
  2: 'Nhóm 2 — Trung bình',
  3: 'Nhóm 3 — Nặng',
}

const GROUP_COLORS: Record<number, string> = {
  1: 'bg-green-100 text-green-700 border-green-300',
  2: 'bg-yellow-100 text-yellow-700 border-yellow-300',
  3: 'bg-red-100 text-red-700 border-red-300',
}

export function AdminDashboard() {
  const navigate = useNavigate()
  const { activeEvent } = useEventStore()

  const { data: stats, isLoading, error, refetch } = useQuery<DashboardStats>({
    queryKey: ['dashboard', activeEvent?.id],
    queryFn: () =>
      api.get(`/api/events/${activeEvent!.id}/stats`).then(r => r.data),
    enabled: !!activeEvent?.id,
    refetchInterval: 20000,
  })

  return (
    <div className="p-4 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="w-10 h-10 rounded-xl flex items-center justify-center text-gray-500 hover:bg-gray-100 transition-colors min-h-0"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 18 9 12 15 6"/>
            </svg>
          </button>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        </div>
        <button
          onClick={() => refetch()}
          className="text-sm text-sky-600 hover:text-sky-800 min-h-0 py-1"
        >
          🔄 Làm mới
        </button>
      </div>

      {!activeEvent && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-amber-700 mb-4">
          Chưa chọn sự kiện. Vui lòng chọn sự kiện từ trang chủ.
        </div>
      )}

      {isLoading && (
        <div className="text-center text-gray-400 py-16 text-lg">Đang tải thống kê...</div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-600 mb-4">
          Không thể tải thống kê. Kiểm tra kết nối server.
        </div>
      )}

      {stats && (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6">
            <div className="bg-white rounded-xl border border-sky-200 shadow-sm p-4 col-span-2 sm:col-span-1">
              <div className="text-xs text-gray-500 mb-1">Tổng bệnh nhân</div>
              <div className="text-4xl font-bold text-sky-600">{stats.total_patients}</div>
            </div>
            <div className="bg-white rounded-xl border border-green-200 shadow-sm p-4">
              <div className="text-xs text-gray-500 mb-1">Hoàn thành</div>
              <div className="text-4xl font-bold text-green-600">{stats.completed}</div>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
              <div className="text-xs text-gray-500 mb-1">Đang xử lý</div>
              <div className="text-4xl font-bold text-amber-600">
                {stats.total_patients - stats.completed}
              </div>
            </div>
          </div>

          {/* By station */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 mb-4">
            <h2 className="font-bold text-gray-800 mb-4">Phân bổ theo bàn</h2>
            <div className="flex flex-col gap-2">
              {STATIONS.map(station => {
                const stat = stats.by_station.find(s => s.station === station.id)
                const count = stat?.count ?? 0
                const pct =
                  stats.total_patients > 0
                    ? Math.round((count / stats.total_patients) * 100)
                    : 0
                return (
                  <div key={station.id}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-gray-700">
                        {station.icon} {station.label}
                      </span>
                      <span className="text-sm font-bold text-gray-900">{count}</span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-sky-400 rounded-full transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* By group */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
            <h2 className="font-bold text-gray-800 mb-4">Phân loại nhóm</h2>
            <div className="grid grid-cols-3 gap-3">
              {[1, 2, 3].map(group => {
                const stat = stats.by_group.find(g => g.group === group)
                const count = stat?.count ?? 0
                return (
                  <div
                    key={group}
                    className={`rounded-xl border p-4 text-center ${GROUP_COLORS[group]}`}
                  >
                    <div className="text-3xl font-bold">{count}</div>
                    <div className="text-xs mt-1 font-medium">{GROUP_LABELS[group]}</div>
                  </div>
                )
              })}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
