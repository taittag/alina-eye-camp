import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { StationQueue } from '../../components/shared/StationQueue'
import { QRScanner } from '../../components/shared/QRScanner'
import { useEventPatients, usePatientByQR } from '../../hooks/usePatient'
import { useEventStore } from '../../store/event.store'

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
    <div className="p-4 max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/')}
            className="text-gray-500 hover:text-gray-700 min-h-0 p-1 text-xl">←</button>
          <h1 className="text-2xl font-bold text-gray-900">👁️ Tiền khám</h1>
          <span className="bg-yellow-100 text-yellow-700 border border-yellow-300 text-xs font-semibold px-2.5 py-1 rounded-full">
            Vision
          </span>
        </div>
        <button
          onClick={() => setShowScanner(v => !v)}
          className="bg-yellow-500 hover:bg-yellow-600 text-white px-4 py-2.5 rounded-xl text-sm font-semibold min-h-[48px]">
          {showScanner ? '✕ Đóng' : '📷 Quét QR'}
        </button>
      </div>

      {!activeEvent && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-amber-700 mb-4">
          Chưa chọn sự kiện.
        </div>
      )}

      {showScanner && (
        <div className="mb-4">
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
  )
}
