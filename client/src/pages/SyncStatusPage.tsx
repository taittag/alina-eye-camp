import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSync } from '../hooks/useSync'
import { useNetworkStore } from '../store/network.store'
import { format } from 'date-fns'

export function SyncStatusPage() {
  const navigate = useNavigate()
  const { pendingSyncCount, lastSyncAt, triggerSync } = useSync()
  const { serverOnline } = useNetworkStore()
  const [syncing, setSyncing] = useState(false)
  const [syncMessage, setSyncMessage] = useState<string | null>(null)

  const handleSync = async () => {
    setSyncing(true)
    setSyncMessage(null)
    try {
      await triggerSync()
      setSyncMessage('Đã gửi yêu cầu đồng bộ thành công.')
    } catch {
      setSyncMessage('Không thể đồng bộ. Kiểm tra kết nối server.')
    } finally {
      setSyncing(false)
    }
  }

  return (
    <div className="p-4 max-w-xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <button
          onClick={() => navigate(-1)}
          className="w-10 h-10 rounded-xl flex items-center justify-center text-gray-500 hover:bg-gray-100 transition-colors min-h-0"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6"/>
          </svg>
        </button>
        <h1 className="text-2xl font-bold text-gray-900">Trạng thái đồng bộ</h1>
      </div>

      {/* Status cards */}
      <div className="grid grid-cols-2 gap-3 mb-6">
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
          <div className="text-sm text-gray-500 mb-1">Chờ đồng bộ</div>
          <div
            className={`text-4xl font-bold ${
              pendingSyncCount > 0 ? 'text-amber-500' : 'text-green-500'
            }`}
          >
            {pendingSyncCount}
          </div>
          <div className="text-xs text-gray-400 mt-1">
            {pendingSyncCount === 0 ? 'Tất cả đã sync' : 'thao tác đang chờ'}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
          <div className="text-sm text-gray-500 mb-1">Lần cuối sync</div>
          <div className="text-lg font-bold text-gray-800">
            {lastSyncAt ? format(new Date(lastSyncAt), 'HH:mm') : '—'}
          </div>
          <div className="text-xs text-gray-400 mt-1">
            {lastSyncAt ? format(new Date(lastSyncAt), 'dd/MM/yyyy') : 'Chưa có lần sync nào'}
          </div>
        </div>
      </div>

      {/* Server status */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 mb-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="font-semibold text-gray-800">Kết nối Server</div>
            <div className="text-sm text-gray-500">Cập nhật mỗi 15 giây</div>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`w-3 h-3 rounded-full ${
                serverOnline ? 'bg-green-500' : 'bg-red-500'
              }`}
            />
            <span
              className={`font-medium ${
                serverOnline ? 'text-green-700' : 'text-red-600'
              }`}
            >
              {serverOnline ? 'Online' : 'Offline'}
            </span>
          </div>
        </div>
      </div>

      {/* Sync now */}
      <button
        onClick={handleSync}
        disabled={syncing || !serverOnline}
        className="w-full bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white py-4 rounded-xl font-bold text-base mb-3"
      >
        {syncing ? '⏳ Đang đồng bộ...' : '🔄 Đồng bộ ngay'}
      </button>

      {syncMessage && (
        <div
          className={`p-3 rounded-lg text-sm font-medium mb-4 ${
            syncMessage.includes('thành công')
              ? 'bg-green-50 text-green-700 border border-green-200'
              : 'bg-red-50 text-red-700 border border-red-200'
          }`}
        >
          {syncMessage}
        </div>
      )}

      {/* Network diag link */}
      <button
        onClick={() => navigate('/network')}
        className="w-full border border-gray-200 bg-white hover:bg-gray-50 text-gray-600 py-3 rounded-xl font-medium text-sm"
      >
        🌐 Chẩn đoán mạng
      </button>

      {pendingSyncCount > 0 && (
        <div className="mt-4 p-4 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-700">
          <div className="font-semibold mb-1">ℹ️ Thông tin</div>
          Có {pendingSyncCount} thao tác chưa được đồng bộ lên server. Dữ liệu đã được lưu an
          toàn trên thiết bị và sẽ tự động sync khi có kết nối.
        </div>
      )}
    </div>
  )
}
