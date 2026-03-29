import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  getServerUrl,
  setServerUrl,
  getDeviceName,
  setDeviceName,
} from '../config/server'
import { useStationStore } from '../store/station.store'
import { useNetworkStore } from '../store/network.store'
import { api } from '../lib/api'
import { STATIONS } from '../config/stations'
import { useSync } from '../hooks/useSync'
import { format } from 'date-fns'

export function SettingsPage() {
  const navigate = useNavigate()
  const { currentStation, setStation } = useStationStore()
  const { serverOnline } = useNetworkStore()
  const { pendingSyncCount, lastSyncAt, triggerSync } = useSync()

  const [serverInput, setServerInput] = useState(getServerUrl())
  const [deviceNameInput, setDeviceNameInput] = useState(getDeviceName())
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<{ ok: boolean; latency?: number; message: string } | null>(null)
  const [discovering, setDiscovering] = useState(false)
  const [discoverResult, setDiscoverResult] = useState<string | null>(null)
  const [syncing, setSyncing] = useState(false)
  const [saved, setSaved] = useState(false)

  const handleSave = () => {
    setServerUrl(serverInput.trim())
    setDeviceName(deviceNameInput.trim())
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const handleTestConnection = async () => {
    setTesting(true)
    setTestResult(null)
    const start = Date.now()
    try {
      await api.get('/api/health', {
        baseURL: serverInput.trim(),
        timeout: 5000,
      })
      const latency = Date.now() - start
      setTestResult({ ok: true, latency, message: `Kết nối thành công (${latency}ms)` })
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e)
      setTestResult({ ok: false, message: `Lỗi: ${msg}` })
    } finally {
      setTesting(false)
    }
  }

  const handleAutoDiscover = async () => {
    setDiscovering(true)
    setDiscoverResult(null)
    try {
      const res = await api.post('/api/network/discover', {}, { timeout: 8000 })
      const discovered: string = res.data.server_url || res.data.url || ''
      if (discovered) {
        setServerInput(discovered)
        setDiscoverResult(`Tìm thấy: ${discovered}`)
      } else {
        setDiscoverResult('Không tìm thấy server nào trong mạng')
      }
    } catch {
      setDiscoverResult('Không tìm thấy server nào (lỗi kết nối)')
    } finally {
      setDiscovering(false)
    }
  }

  const handleSyncNow = async () => {
    setSyncing(true)
    await triggerSync()
    setSyncing(false)
  }

  return (
    <div className="p-4 max-w-2xl mx-auto">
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
        <h1 className="text-2xl font-bold text-gray-900">Cài đặt</h1>
      </div>

      {/* Network Configuration */}
      <section className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 mb-4">
        <h2 className="font-bold text-gray-800 mb-4">🌐 Cấu hình mạng</h2>

        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Địa chỉ Server
          </label>
          <input
            type="url"
            value={serverInput}
            onChange={e => setServerInput(e.target.value)}
            placeholder="http://192.168.1.100:8000"
            className="w-full border border-gray-300 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400"
          />
          <div className="text-xs text-gray-400 mt-1">
            Ví dụ: http://192.168.1.100:8000
          </div>
        </div>

        <div className="flex gap-2 flex-wrap">
          <button
            onClick={handleTestConnection}
            disabled={testing}
            className="flex-1 bg-sky-500 hover:bg-sky-600 disabled:opacity-50 text-white py-3 rounded-lg font-medium text-sm min-w-[120px]"
          >
            {testing ? 'Đang kiểm tra...' : '🔌 Kiểm tra kết nối'}
          </button>
          <button
            onClick={handleAutoDiscover}
            disabled={discovering}
            className="flex-1 bg-gray-100 hover:bg-gray-200 disabled:opacity-50 text-gray-700 py-3 rounded-lg font-medium text-sm min-w-[120px]"
          >
            {discovering ? 'Đang tìm...' : '🔍 Tự động tìm'}
          </button>
        </div>

        {testResult && (
          <div
            className={`mt-3 p-3 rounded-lg text-sm font-medium ${
              testResult.ok
                ? 'bg-green-50 text-green-700 border border-green-200'
                : 'bg-red-50 text-red-700 border border-red-200'
            }`}
          >
            {testResult.ok ? '✅' : '❌'} {testResult.message}
          </div>
        )}

        {discoverResult && (
          <div className="mt-3 p-3 rounded-lg text-sm bg-blue-50 text-blue-700 border border-blue-200">
            🔍 {discoverResult}
          </div>
        )}

        <div className="mt-4 flex items-center gap-2 text-sm">
          <span
            className={`w-2.5 h-2.5 rounded-full ${serverOnline ? 'bg-green-500' : 'bg-red-500'}`}
          />
          <span className={serverOnline ? 'text-green-700' : 'text-red-600'}>
            {serverOnline ? 'Server đang kết nối' : 'Không kết nối được server'}
          </span>
        </div>
      </section>

      {/* Sync */}
      <section className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 mb-4">
        <h2 className="font-bold text-gray-800 mb-4">🔄 Đồng bộ dữ liệu</h2>

        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="bg-gray-50 rounded-xl p-3">
            <div className="text-xs text-gray-500 mb-0.5">Chờ đồng bộ</div>
            <div className="text-2xl font-bold text-amber-600">{pendingSyncCount}</div>
          </div>
          <div className="bg-gray-50 rounded-xl p-3">
            <div className="text-xs text-gray-500 mb-0.5">Lần cuối sync</div>
            <div className="text-sm font-semibold text-gray-700">
              {lastSyncAt
                ? format(new Date(lastSyncAt), 'HH:mm dd/MM')
                : 'Chưa sync'}
            </div>
          </div>
        </div>

        <button
          onClick={handleSyncNow}
          disabled={syncing}
          className="w-full bg-green-500 hover:bg-green-600 disabled:opacity-50 text-white py-3 rounded-lg font-medium"
        >
          {syncing ? '⏳ Đang đồng bộ...' : '🔄 Đồng bộ ngay'}
        </button>
      </section>

      {/* Device */}
      <section className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 mb-4">
        <h2 className="font-bold text-gray-800 mb-4">📱 Thiết bị</h2>

        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Tên thiết bị
          </label>
          <input
            type="text"
            value={deviceNameInput}
            onChange={e => setDeviceNameInput(e.target.value)}
            placeholder="Tablet-01"
            className="w-full border border-gray-300 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400"
          />
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Bàn làm việc hiện tại
          </label>
          <select
            value={currentStation?.id ?? ''}
            onChange={e => {
              const found = STATIONS.find(s => s.id === e.target.value)
              setStation(found ?? null)
            }}
            className="w-full border border-gray-300 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400 bg-white"
          >
            <option value="">— Chưa chọn bàn —</option>
            {STATIONS.map(s => (
              <option key={s.id} value={s.id}>
                {s.icon} {s.label}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Save */}
      <button
        onClick={handleSave}
        className="w-full bg-sky-600 hover:bg-sky-700 text-white py-4 rounded-xl font-bold text-base"
      >
        {saved ? '✅ Đã lưu!' : '💾 Lưu cài đặt'}
      </button>
    </div>
  )
}
