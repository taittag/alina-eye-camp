import { useState, useCallback, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { QRScanner } from '../../components/shared/QRScanner'
import { PatientCard } from '../../components/shared/PatientCard'
import { StationQueue } from '../../components/shared/StationQueue'
import { useEventPatients, useUpdatePatientStation } from '../../hooks/usePatient'
import { useEventStore } from '../../store/event.store'
import { api } from '../../lib/api'
import { useQueryClient } from '@tanstack/react-query'

type Tab = 'scanner' | 'queue'

export function RegistrationHub() {
  const navigate = useNavigate()
  const { activeEvent } = useEventStore()
  const [tab, setTab] = useState<Tab>('scanner')
  const [showScanner, setShowScanner] = useState(false)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [scannedPatient, setScannedPatient] = useState<any | null>(null)
  const [lookupLoading, setLookupLoading] = useState(false)
  const [lookupError, setLookupError] = useState<string | null>(null)

  const qc = useQueryClient()
  const { data: patients = [], isLoading } = useEventPatients(
    activeEvent?.id ?? '',
    'registration'
  )
  const advanceStation = useUpdatePatientStation()

  const handleScan = useCallback(async (result: string) => {
    setShowScanner(false)
    setLookupLoading(true)
    setLookupError(null)
    setScannedPatient(null)
    try {
      // QR format: eyecamp://{event_id}/{patient_id}
      const parts = result.replace('eyecamp://', '').split('/')
      const patientId = parts[parts.length - 1]
      if (!patientId) throw new Error('QR code không hợp lệ')
      const res = await api.get(`/api/patients/${patientId}`)
      setScannedPatient(res.data)
    } catch {
      setLookupError('Không tìm thấy bệnh nhân với QR này')
    } finally {
      setLookupLoading(false)
    }
  }, [])

  const handleReset = () => { setScannedPatient(null); setLookupError(null) }

  const handleAdvance = async () => {
    if (!scannedPatient) return
    await advanceStation.mutateAsync({ patientId: scannedPatient.id, station: 'vision' })
    qc.invalidateQueries({ queryKey: ['patients'] })
    navigate(`/station/vision/${scannedPatient.id}`)
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const handleSelectFromQueue = (p: any) => {
    navigate(`/station/vision/${p.id}`)
  }

  // Auto-hide scanner on scan success
  useEffect(() => {
    if (scannedPatient) setShowScanner(false)
  }, [scannedPatient])

  return (
    <div className="p-4 max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/')}
            className="w-10 h-10 rounded-xl flex items-center justify-center text-gray-500 hover:bg-gray-100 transition-colors min-h-0">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 18 9 12 15 6"/>
            </svg>
          </button>
          <h1 className="text-2xl font-bold text-gray-900">📝 Đăng ký</h1>
        </div>
        <button
          onClick={() => navigate('/station/registration/new')}
          className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-3 rounded-xl font-semibold text-sm min-h-[48px]">
          ➕ Bệnh nhân mới
        </button>
      </div>

      {!activeEvent && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-amber-700 mb-4">
          Chưa chọn sự kiện.
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 rounded-xl p-1 mb-4">
        <button onClick={() => setTab('scanner')}
          className={`flex-1 py-2.5 rounded-lg font-semibold text-sm transition-colors min-h-[44px] ${tab === 'scanner' ? 'bg-white text-green-600 shadow-sm' : 'text-gray-500'}`}>
          📷 Quét QR
        </button>
        <button onClick={() => setTab('queue')}
          className={`flex-1 py-2.5 rounded-lg font-semibold text-sm transition-colors min-h-[44px] ${tab === 'queue' ? 'bg-white text-green-600 shadow-sm' : 'text-gray-500'}`}>
          👥 Hàng chờ {patients.length > 0 ? `(${patients.length})` : ''}
        </button>
      </div>

      {/* Scanner tab */}
      {tab === 'scanner' && (
        <div className="flex flex-col gap-4">
          {!showScanner && !scannedPatient && !lookupLoading && !lookupError && (
            <button onClick={() => setShowScanner(true)}
              className="flex flex-col items-center justify-center gap-2 bg-green-50 hover:bg-green-100 border-2 border-green-300 border-dashed rounded-2xl py-10 transition-colors">
              <span className="text-4xl">📷</span>
              <span className="font-semibold text-green-700">Bấm để quét QR</span>
            </button>
          )}
          {showScanner && <QRScanner onScan={handleScan} />}
          {lookupLoading && (
            <div className="text-center text-gray-400 py-8">⏳ Đang tìm bệnh nhân...</div>
          )}
          {lookupError && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4">
              <div className="text-red-700 font-medium mb-2">❌ {lookupError}</div>
              <button onClick={handleReset} className="text-sm text-sky-600 underline">Quét lại</button>
            </div>
          )}
          {scannedPatient && (
            <div className="flex flex-col gap-3">
              <PatientCard patient={scannedPatient} compact={false} />
              <div className="flex gap-2">
                <button onClick={handleReset}
                  className="flex-1 py-3 rounded-xl border border-gray-300 text-gray-700 font-semibold text-sm min-h-[48px] hover:bg-gray-50">
                  Quét lại
                </button>
                <button onClick={handleAdvance} disabled={advanceStation.isPending}
                  className="flex-1 py-3 rounded-xl bg-green-600 hover:bg-green-700 text-white font-semibold text-sm min-h-[48px] disabled:opacity-60">
                  {advanceStation.isPending ? '⏳' : '→ Tiền khám'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Queue tab */}
      {tab === 'queue' && (
        <StationQueue
          patients={patients}
          loading={isLoading}
          onSelectPatient={handleSelectFromQueue}
          title="Hàng chờ đăng ký"
        />
      )}
    </div>
  )
}


