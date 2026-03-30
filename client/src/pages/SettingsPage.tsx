import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getServerUrl, setServerUrl } from '../config/server'
import { useNetworkStore } from '../store/network.store'
import { api } from '../lib/api'
import { useSync } from '../hooks/useSync'
import { format } from 'date-fns'

interface ServerInfo {
  ip: string
  port: number
  name: string
  version: string
  latency: number
}

// Try WebRTC ICE to detect local LAN IP of this device (works in real browsers)
async function getLocalIp(): Promise<string> {
  return new Promise(resolve => {
    try {
      const pc = new RTCPeerConnection({ iceServers: [] })
      pc.createDataChannel('')
      pc.createOffer().then(o => pc.setLocalDescription(o)).catch(() => resolve('—'))
      const t = setTimeout(() => { pc.close(); resolve('—') }, 3000)
      pc.onicecandidate = e => {
        if (!e.candidate) return
        const m = e.candidate.candidate.match(/([0-9]{1,3}(?:\.[0-9]{1,3}){3})/)
        if (m && !m[1].startsWith('127.')) {
          clearTimeout(t); pc.close(); resolve(m[1])
        }
      }
    } catch { resolve('—') }
  })
}

async function fetchServerInfo(baseUrl?: string): Promise<ServerInfo | null> {
  const start = Date.now()
  try {
    const res = await api.get('/api/network/discover', { baseURL: baseUrl, timeout: 5000 })
    return { ...res.data, latency: Date.now() - start }
  } catch { return null }
}

export function SettingsPage() {
  const navigate = useNavigate()
  const { serverOnline } = useNetworkStore()
  const { pendingSyncCount, lastSyncAt, triggerSync } = useSync()

  const [serverInput, setServerInput] = useState(getServerUrl())
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<{ ok: boolean; latency?: number; message: string } | null>(null)
  const [discovering, setDiscovering] = useState(false)
  const [discoverResult, setDiscoverResult] = useState<string | null>(null)
  const [syncing, setSyncing] = useState(false)
  const [saved, setSaved] = useState(false)
  const [serverInfo, setServerInfo] = useState<ServerInfo | null>(null)
  const [tabletIp, setTabletIp] = useState<string>('...')
  const [refreshingInfo, setRefreshingInfo] = useState(false)

  // On mount: get tablet LAN IP + server discover info
  useEffect(() => {
    getLocalIp().then(setTabletIp)
    fetchServerInfo().then(info => setServerInfo(info))
  }, [])

  const handleRefreshInfo = async () => {
    setRefreshingInfo(true)
    setServerInfo(null)
    const [ip, info] = await Promise.all([getLocalIp(), fetchServerInfo()])
    setTabletIp(ip)
    setServerInfo(info)
    setRefreshingInfo(false)
  }

  const handleSave = () => {
    setServerUrl(serverInput.trim())
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const handleTestConnection = async () => {
    setTesting(true)
    setTestResult(null)
    const start = Date.now()
    try {
      await api.get('/api/health', { baseURL: serverInput.trim(), timeout: 5000 })
      const latency = Date.now() - start
      setTestResult({ ok: true, latency, message: `Kết nối thành công (${latency}ms)` })
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e)
      setTestResult({ ok: false, message: `Lỗi: ${msg}` })
    } finally {
      setTesting(false)
    }
  }

  // "Xác nhận & lấy IP" — GET /api/network/discover at the typed URL,
  // then update serverInput to canonical http://{ip}:{port} form
  const handleAutoDiscover = async () => {
    setDiscovering(true)
    setDiscoverResult(null)
    try {
      const info = await fetchServerInfo(serverInput.trim())
      if (info) {
        const url = `http://${info.ip}:${info.port}`
        setServerInput(url)
        setServerInfo(info)
        setDiscoverResult(`✅ Xác nhận OK: ${url} (${info.latency}ms)`)
      } else {
        setDiscoverResult('❌ Không kết nối được server tại địa chỉ đã nhập')
      }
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
    <div className="p-4 max-w-2xl mx-auto pb-10">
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

      {/* ── 1. Connection Info ─────────────────────────── */}
      <section className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 mb-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-bold text-gray-800">📡 Thông tin kết nối</h2>
          <button
            onClick={handleRefreshInfo}
            disabled={refreshingInfo}
            className="text-xs text-sky-600 font-semibold px-3 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 disabled:opacity-50 transition-colors"
          >
            {refreshingInfo ? '...' : '↻ Làm mới'}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-2 text-sm">
          <InfoRow
            label="📱 IP Tablet này"
            value={tabletIp === '—' ? 'Không xác định (sandbox)' : tabletIp}
            mono
            dimValue={tabletIp === '—' || tabletIp === '...'}
          />
          <InfoRow label="🔗 Server URL đang dùng" value={getServerUrl()} mono />

          <div className="flex items-center justify-between bg-gray-50 rounded-xl px-4 py-3">
            <span className="text-gray-500 font-medium">🖥️ Station Server</span>
            {serverOnline ? (
              <span className="flex items-center gap-1.5 font-bold text-green-600">
                <span className="w-2 h-2 rounded-full bg-green-500" />OK
              </span>
            ) : (
              <span className="flex items-center gap-1.5 font-bold text-red-600">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />FAILED
              </span>
            )}
          </div>

          {serverInfo ? (
            <>
              <InfoRow label="🌐 IP Server thực tế" value={serverInfo.ip} mono highlight />
              <InfoRow
                label="⚡ Latency"
                value={`${serverInfo.latency} ms`}
                valueClass={serverInfo.latency < 50 ? 'text-green-600 font-bold' : serverInfo.latency < 200 ? 'text-yellow-600 font-bold' : 'text-red-600 font-bold'}
              />
              <InfoRow label="🏷️ Phiên bản" value={`${serverInfo.name} v${serverInfo.version}`} mono />
              <div className="bg-sky-50 border border-sky-200 rounded-xl px-4 py-3 text-xs text-sky-700 leading-relaxed">
                <p className="font-semibold mb-1">💡 Để tablet khác kết nối vào server này:</p>
                <p>Vào <strong>Cài đặt → Địa chỉ Server</strong> và nhập:</p>
                <p className="font-mono font-bold text-sky-800 text-sm mt-1">
                  http://{serverInfo.ip}:{serverInfo.port}
                </p>
              </div>
            </>
          ) : serverOnline ? (
            <div className="text-center text-gray-400 text-xs py-3 animate-pulse">Đang tải thông tin server...</div>
          ) : (
            <div className="bg-red-50 rounded-xl px-4 py-3 text-sm text-red-600">
              ⚠️ Không kết nối được server — kiểm tra địa chỉ bên dưới
            </div>
          )}
        </div>
      </section>

      {/* ── 2. Server URL Config ───────────────────────── */}
      <section className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 mb-4">
        <h2 className="font-bold text-gray-800 mb-4">🌐 Địa chỉ Server</h2>

        <div className="mb-4">
          <input
            type="url"
            value={serverInput}
            onChange={e => setServerInput(e.target.value)}
            placeholder="http://192.168.137.1:8000"
            className="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-sky-400"
          />
          <div className="text-xs text-gray-400 mt-1.5">
            IP của mini-PC trên mạng LAN — ví dụ: http://192.168.137.1:8000
          </div>
        </div>

        <div className="flex gap-2">
          <button onClick={handleTestConnection} disabled={testing}
            className="flex-1 bg-sky-500 hover:bg-sky-600 disabled:opacity-50 text-white py-3 rounded-xl font-semibold text-sm">
            {testing ? '⏳ Đang kiểm tra...' : '🔌 Kiểm tra kết nối'}
          </button>
          <button onClick={handleAutoDiscover} disabled={discovering}
            className="flex-1 bg-gray-100 hover:bg-gray-200 disabled:opacity-50 text-gray-700 py-3 rounded-xl font-semibold text-sm">
            {discovering ? '🔍 Đang kiểm tra...' : '🔍 Xác nhận & lấy IP'}
          </button>
        </div>

        {testResult && (
          <div className={`mt-3 p-3 rounded-xl text-sm font-medium ${testResult.ok ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
            {testResult.ok ? '✅' : '❌'} {testResult.message}
          </div>
        )}
        {discoverResult && (
          <div className="mt-3 p-3 rounded-xl text-sm bg-blue-50 text-blue-700 border border-blue-200">
            {discoverResult}
          </div>
        )}
      </section>

      {/* ── 3. Sync ─────────────────────────────────────── */}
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
              {lastSyncAt ? format(new Date(lastSyncAt), 'HH:mm dd/MM') : 'Chưa sync'}
            </div>
          </div>
        </div>
        <button onClick={handleSyncNow} disabled={syncing}
          className="w-full bg-green-500 hover:bg-green-600 disabled:opacity-50 text-white py-3 rounded-xl font-semibold">
          {syncing ? '⏳ Đang đồng bộ...' : '🔄 Đồng bộ ngay'}
        </button>
      </section>

      {/* ── Save ─────────────────────────────────────────── */}
      <button onClick={handleSave}
        className="w-full bg-sky-600 hover:bg-sky-700 text-white py-4 rounded-xl font-bold text-base">
        {saved ? '✅ Đã lưu!' : '💾 Lưu địa chỉ Server'}
      </button>
    </div>
  )
}

// ── Reusable info row ─────────────────────────────────
function InfoRow({ label, value, mono, highlight, dimValue, valueClass }: {
  label: string; value: string; mono?: boolean
  highlight?: boolean; dimValue?: boolean; valueClass?: string
}) {
  return (
    <div className="flex items-center justify-between bg-gray-50 rounded-xl px-4 py-3">
      <span className="text-gray-500 font-medium text-sm">{label}</span>
      <span className={[
        'text-sm break-all text-right max-w-[55%]',
        mono ? 'font-mono' : '',
        highlight ? 'font-bold text-sky-700 text-base' : 'font-semibold',
        dimValue ? 'text-gray-400 italic' : 'text-gray-800',
        valueClass ?? '',
      ].filter(Boolean).join(' ')}>
        {value}
      </span>
    </div>
  )
}
