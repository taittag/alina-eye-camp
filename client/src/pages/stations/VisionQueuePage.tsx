import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { StationQueue } from '../../components/shared/StationQueue'
import { QRScanner } from '../../components/shared/QRScanner'
import { useEventPatients, usePatientByQR } from '../../hooks/usePatient'
import { useEventStore } from '../../store/event.store'
import { uiColor } from '../../theme/uiTokens'

export function VisionQueuePage() {
  const navigate = useNavigate()
  const { activeEvent } = useEventStore()
  const [showScanner, setShowScanner] = useState(false)
  const [scannedQR, setScannedQR] = useState<string | null>(null)

  const { data: patients = [], isLoading } = useEventPatients(
    activeEvent?.id ?? '',
    'vision'
  )

  const { data: scannedPatient } = usePatientByQR(scannedQR)

  const handleScan = (result: string) => {
    setScannedQR(result)
    setShowScanner(false)
  }

  // Auto-navigate when scanned patient found
  useEffect(() => {
    if (scannedPatient?.id) {
      navigate(`/station/vision/${scannedPatient.id}`)
    }
  }, [scannedPatient, navigate])

  return (
    <div className="flex flex-col min-h-full" style={{ background: uiColor.pageBg }}>

      {/* ── Station color band ── */}
      <div
        className="px-4 py-4 flex items-center justify-between"
        style={{ background: uiColor.stationVision, flexShrink: 0 }}
      >
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/')}
            className="w-10 h-10 rounded-xl flex items-center justify-center text-white/80 hover:bg-white/15 min-h-0 transition-colors"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 18 9 12 15 6"/>
            </svg>
          </button>
          <h1 className="text-white font-bold text-lg">👁️ Tiền khám</h1>
        </div>
        <button
          onClick={() => setShowScanner(v => !v)}
          className="px-4 py-2.5 rounded-xl text-sm font-bold text-white border border-white/30 hover:bg-white/15 transition-colors min-h-[48px]"
        >
          {showScanner ? '✕ Đóng' : '📷 Quét QR'}
        </button>
      </div>

      {/* ── Content ── */}
      <div className="p-4 max-w-2xl mx-auto w-full flex flex-col gap-3">
        {!activeEvent && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-amber-700">
            Chưa chọn sự kiện.
          </div>
        )}

        {showScanner && (
          <div className="animate-fade-in">
            <QRScanner onScan={handleScan} />
          </div>
        )}

        <StationQueue
          patients={patients}
          loading={isLoading}
          onSelectPatient={p => navigate(`/station/vision/${p.id}`)}
          title="Hàng chờ tiền khám"
        />
      </div>
    </div>
  )
}
