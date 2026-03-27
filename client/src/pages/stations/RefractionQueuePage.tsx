import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { StationQueue } from '../../components/shared/StationQueue'
import { QRScanner } from '../../components/shared/QRScanner'
import { useEventPatients } from '../../hooks/usePatient'
import { useEventStore } from '../../store/event.store'

interface Patient {
  id: string
  patientCode: string
  fullName: string
  currentStation: string
  groupClassification?: number
  phone?: string
}

export function RefractionQueuePage() {
  const navigate = useNavigate()
  const { activeEvent } = useEventStore()
  const [showScanner, setShowScanner] = useState(false)

  const { data: patientsData, isLoading } = useEventPatients(
    activeEvent?.id ?? '',
    'refraction'
  )

  const handleScan = (result: string) => {
    setShowScanner(false)
    try {
      const parts = result.replace('eyecamp://', '').split('/')
      const patientId = parts[parts.length - 1]
      if (patientId) navigate(`/station/refraction/${patientId}`)
    } catch {
      // Ignore invalid QR
    }
  }

  const handleSelectPatient = (patient: Patient) => {
    navigate(`/station/refraction/${patient.id}`)
  }

  const patients: Patient[] = Array.isArray(patientsData)
    ? patientsData
    : (patientsData as { items?: Patient[] } | undefined)?.items ?? []

  return (
    <div className="p-4 max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/')}
            className="text-gray-500 hover:text-gray-700 min-h-0 p-1 text-xl"
          >
            ←
          </button>
          <h1 className="text-2xl font-bold text-gray-900">🔬 Khám kính</h1>
          <span className="bg-orange-100 text-orange-700 border border-orange-300 text-xs font-semibold px-2.5 py-1 rounded-full">
            Refraction
          </span>
        </div>
        <button
          onClick={() => setShowScanner(v => !v)}
          className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2.5 rounded-xl text-sm font-semibold min-h-[48px]"
        >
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
        onSelectPatient={handleSelectPatient}
        title="Hàng chờ khám kính"
      />
    </div>
  )
}
