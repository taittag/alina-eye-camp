// eslint-disable-next-line @typescript-eslint/no-explicit-any
type PatientLike = any

interface PatientCardProps {
  patient: PatientLike
  onClick?: () => void
  compact?: boolean
}

const GROUP: Record<number, { bg: string; color: string; label: string }> = {
  1: { bg: '#DCFCE7', color: '#166534', label: 'Nhóm 1' },
  2: { bg: '#FEF9C3', color: '#854D0E', label: 'Nhóm 2' },
  3: { bg: '#FEE2E2', color: '#991B1B', label: 'Nhóm 3' },
}

export function PatientCard({ patient, onClick, compact }: PatientCardProps) {
  // Accept both snake_case (API) and camelCase (normalized)
  const patientCode = patient.patientCode ?? patient.patient_code ?? ''
  const fullName = patient.fullName ?? patient.full_name ?? ''
  const groupClassification = patient.groupClassification ?? patient.group_classification ?? null
  const phone = patient.phone ?? null
  const group = groupClassification ? GROUP[groupClassification as number] : null

  return (
    <div
      onClick={onClick}
      className="bg-white rounded-2xl flex items-center gap-3 transition-all duration-100"
      style={{
        padding: compact ? '12px 16px' : '16px',
        boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
        cursor: onClick ? 'pointer' : 'default',
        border: '2px solid transparent',
      }}
      onPointerDown={e => onClick && ((e.currentTarget as HTMLDivElement).style.transform = 'scale(0.99)')}
      onPointerUp={e   => ((e.currentTarget as HTMLDivElement).style.transform = 'scale(1)')}
      onMouseEnter={e  => onClick && ((e.currentTarget as HTMLDivElement).style.borderColor = '#1BA870')}
      onMouseLeave={e  => ((e.currentTarget as HTMLDivElement).style.borderColor = 'transparent')}
    >
      {/* Avatar */}
      <div
        className="rounded-xl flex items-center justify-center font-bold text-white flex-shrink-0"
        style={{
          width: compact ? 40 : 48,
          height: compact ? 40 : 48,
          background: 'var(--c-reg)',
          fontSize: compact ? 16 : 18,
        }}
      >
        {fullName.charAt(0).toUpperCase()}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-mono text-xs text-gray-400 font-medium">{patientCode}</span>
          {group && (
            <span
              className="text-xs font-bold px-2 py-0.5 rounded-lg"
              style={{ background: group.bg, color: group.color }}
            >
              {group.label}
            </span>
          )}
        </div>
        <div className="font-bold text-gray-900 truncate" style={{ fontSize: compact ? 15 : 17 }}>
          {fullName}
        </div>
        {!compact && phone && (
          <div className="text-sm text-gray-500 mt-0.5">{phone}</div>
        )}
      </div>

      {/* Arrow */}
      {onClick && (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF"
          strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0">
          <polyline points="9 18 15 12 9 6"/>
        </svg>
      )}
    </div>
  )
}
