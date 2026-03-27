import { useState } from 'react'
import { PatientCard } from './PatientCard'

interface Patient {
  id: string
  patientCode: string
  fullName: string
  currentStation: string
  groupClassification?: number
  phone?: string
  dob?: string
}

interface StationQueueProps {
  patients: Patient[]
  onSelectPatient: (patient: Patient) => void
  loading?: boolean
  title?: string
}

export function StationQueue({ patients, onSelectPatient, loading, title = 'Hàng chờ' }: StationQueueProps) {
  const [search, setSearch] = useState('')

  const filtered = patients.filter(p =>
    p.fullName.toLowerCase().includes(search.toLowerCase()) ||
    p.patientCode.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="flex flex-col gap-3">
      {/* Header */}
      <div className="flex items-center gap-3">
        <span className="font-bold text-gray-900" style={{ fontSize: 18 }}>{title}</span>
        <span
          className="font-bold px-2.5 py-0.5 rounded-xl text-white text-sm"
          style={{ background: 'var(--c-reg)' }}
        >
          {patients.length}
        </span>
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
          placeholder="Tìm tên hoặc mã bệnh nhân..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full rounded-2xl border-2 border-gray-300 bg-white pl-11 pr-4 py-3.5 text-base font-medium focus:outline-none focus:border-green-500 transition-colors"
          style={{ height: 56 }}
        />
      </div>

      {/* List */}
      {loading ? (
        <div className="flex flex-col gap-2">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="rounded-2xl animate-pulse bg-gray-200" style={{ height: 64 }} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 gap-3">
          <span style={{ fontSize: 48 }}>🔍</span>
          <span className="text-gray-500 font-medium text-base">
            {search ? 'Không tìm thấy kết quả' : 'Hàng chờ trống'}
          </span>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {filtered.map(p => (
            <PatientCard key={p.id} patient={p} onClick={() => onSelectPatient(p)} compact />
          ))}
        </div>
      )}
    </div>
  )
}
