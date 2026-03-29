import { useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { getServerUrl } from '../config/server'

type CheckStatus = 'idle' | 'running' | 'ok' | 'fail'

interface DiagCheck {
  id: string
  label: string
  description: string
  status: CheckStatus
  detail: string
}

const INITIAL_CHECKS: DiagCheck[] = [
  {
    id: 'server_ping',
    label: 'Server Ping',
    description: 'Kiểm tra kết nối đến API server',
    status: 'idle',
    detail: '',
  },
  {
    id: 'server_health',
    label: 'Server Health',
    description: 'Kiểm tra trạng thái server /api/health',
    status: 'idle',
    detail: '',
  },
  {
    id: 'internet',
    label: 'Internet',
    description: 'Kiểm tra kết nối internet (dns.google)',
    status: 'idle',
    detail: '',
  },
  {
    id: 'firestore',
    label: 'Firestore',
    description: 'Kiểm tra khả năng kết nối Firestore',
    status: 'idle',
    detail: '',
  },
]

function StatusIcon({ status }: { status: CheckStatus }) {
  if (status === 'idle') return <span className="text-gray-300 text-xl">○</span>
  if (status === 'running') return <span className="text-sky-500 text-xl animate-spin">⟳</span>
  if (status === 'ok') return <span className="text-green-500 text-xl">✅</span>
  return <span className="text-red-500 text-xl">❌</span>
}

export function NetworkDiagPage() {
  const navigate = useNavigate()
  const [checks, setChecks] = useState<DiagCheck[]>(INITIAL_CHECKS)
  const [logs, setLogs] = useState<string[]>([])
  const [running, setRunning] = useState(false)

  const addLog = useCallback((msg: string) => {
    const ts = new Date().toISOString().slice(11, 23)
    setLogs(prev => [...prev, `[${ts}] ${msg}`])
  }, [])

  const updateCheck = useCallback(
    (id: string, status: CheckStatus, detail: string) => {
      setChecks(prev =>
        prev.map(c => (c.id === id ? { ...c, status, detail } : c))
      )
    },
    []
  )

  const runDiagnostics = useCallback(async () => {
    setRunning(true)
    setLogs([])
    setChecks(INITIAL_CHECKS)
    addLog('Bắt đầu chẩn đoán mạng...')

    const serverUrl = getServerUrl()
    addLog(`Server URL: ${serverUrl}`)

    // 1. Server ping
    updateCheck('server_ping', 'running', '')
    addLog('Đang ping server...')
    const pingStart = Date.now()
    try {
      const res = await fetch(`${serverUrl}/api/health`, {
        signal: AbortSignal.timeout(4000),
        cache: 'no-store',
      })
      const latency = Date.now() - pingStart
      if (res.ok) {
        updateCheck('server_ping', 'ok', `${latency}ms`)
        addLog(`✅ Server ping OK (${latency}ms)`)
      } else {
        updateCheck('server_ping', 'fail', `HTTP ${res.status}`)
        addLog(`❌ Server ping: HTTP ${res.status}`)
      }
    } catch (e) {
      const latency = Date.now() - pingStart
      updateCheck('server_ping', 'fail', String(e))
      addLog(`❌ Server ping thất bại sau ${latency}ms: ${e}`)
    }

    // 2. Server health detail
    updateCheck('server_health', 'running', '')
    addLog('Đang kiểm tra server health...')
    try {
      const res = await fetch(`${serverUrl}/api/health`, {
        signal: AbortSignal.timeout(5000),
      })
      const data = await res.json()
      const detail = data.status || 'ok'
      updateCheck('server_health', 'ok', detail)
      addLog(`✅ Server health: ${JSON.stringify(data)}`)
    } catch (e) {
      updateCheck('server_health', 'fail', String(e))
      addLog(`❌ Server health: ${e}`)
    }

    // 3. Internet check
    updateCheck('internet', 'running', '')
    addLog('Đang kiểm tra internet...')
    try {
      const res = await fetch('https://dns.google/resolve?name=google.com&type=A', {
        signal: AbortSignal.timeout(5000),
        cache: 'no-store',
      })
      if (res.ok) {
        updateCheck('internet', 'ok', 'DNS resolves')
        addLog('✅ Internet: DNS Google phản hồi OK')
      } else {
        updateCheck('internet', 'fail', `HTTP ${res.status}`)
        addLog(`❌ Internet: HTTP ${res.status}`)
      }
    } catch (e) {
      updateCheck('internet', 'fail', 'Không có internet')
      addLog(`❌ Internet không có: ${e}`)
    }

    // 4. Firestore reachability
    updateCheck('firestore', 'running', '')
    addLog('Đang kiểm tra Firestore...')
    try {
      const res = await fetch(
        'https://firestore.googleapis.com/v1/projects',
        {
          signal: AbortSignal.timeout(5000),
          cache: 'no-store',
        }
      )
      // 400 is expected (no auth) but means network is reachable
      if (res.status === 400 || res.ok) {
        updateCheck('firestore', 'ok', 'Reachable')
        addLog('✅ Firestore: endpoint có thể truy cập')
      } else {
        updateCheck('firestore', 'fail', `HTTP ${res.status}`)
        addLog(`⚠️ Firestore: HTTP ${res.status}`)
      }
    } catch (e) {
      updateCheck('firestore', 'fail', 'Không thể kết nối')
      addLog(`❌ Firestore: ${e}`)
    }

    addLog('Chẩn đoán hoàn tất.')
    setRunning(false)
  }, [addLog, updateCheck])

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
        <h1 className="text-2xl font-bold text-gray-900">Chẩn đoán mạng</h1>
      </div>

      {/* Check list */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm mb-4 divide-y divide-gray-100">
        {checks.map(check => (
          <div key={check.id} className="flex items-center gap-4 p-4">
            <StatusIcon status={check.status} />
            <div className="flex-1 min-w-0">
              <div className="font-semibold text-gray-800">{check.label}</div>
              <div className="text-sm text-gray-500">{check.description}</div>
              {check.detail && (
                <div
                  className={`text-xs mt-0.5 font-mono ${
                    check.status === 'ok' ? 'text-green-600' : 'text-red-500'
                  }`}
                >
                  {check.detail}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Run button */}
      <button
        onClick={runDiagnostics}
        disabled={running}
        className="w-full bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white py-4 rounded-xl font-bold text-base mb-4"
      >
        {running ? '⏳ Đang chạy kiểm tra...' : '▶ Chạy kiểm tra'}
      </button>

      {/* Log output */}
      {logs.length > 0 && (
        <div className="bg-gray-900 text-green-400 rounded-xl p-4 font-mono text-xs leading-relaxed max-h-64 overflow-y-auto">
          {logs.map((line, i) => (
            <div key={i}>{line}</div>
          ))}
        </div>
      )}
    </div>
  )
}
