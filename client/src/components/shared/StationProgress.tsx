const STEPS = [
  { id: 'registration', label: 'Đăng ký' },
  { id: 'vision',       label: 'Tiền khám' },
  { id: 'refraction',   label: 'Khám kính' },
  { id: 'consultation', label: 'Tư vấn' },
  { id: 'payment',      label: 'Thu ngân' },
]

const ORDER = ['registration', 'vision', 'refraction', 'consultation', 'payment', 'done']

const STEP_COLORS = ['#1BA870','#6B7D93','#D4920A','#9055A2','#E06020']

interface StationProgressProps {
  currentStation: string
}

export function StationProgress({ currentStation }: StationProgressProps) {
  const currentIdx = ORDER.indexOf(currentStation)

  return (
    <div className="flex items-center gap-1">
      {STEPS.map((step, idx) => {
        const stepIdx = ORDER.indexOf(step.id)
        const done   = currentIdx > stepIdx
        const active = currentStation === step.id
        const color  = STEP_COLORS[idx]

        return (
          <div key={step.id} className="flex items-center gap-1">
            <div
              title={step.label}
              className="flex items-center justify-center font-bold text-xs rounded-xl transition-all"
              style={{
                width: active ? 72 : 32,
                height: 32,
                background: done || active ? color : '#E5E7EB',
                color: done || active ? 'white' : '#9CA3AF',
                fontWeight: 700,
                fontSize: active ? 11 : 12,
                gap: 4,
                overflow: 'hidden',
                whiteSpace: 'nowrap',
                paddingLeft: active ? 8 : 0,
                paddingRight: active ? 8 : 0,
              }}
            >
              {done ? (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white"
                  strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
              ) : active ? (
                step.label
              ) : (
                idx + 1
              )}
            </div>

            {idx < STEPS.length - 1 && (
              <div
                className="transition-all"
                style={{
                  width: 12, height: 3, borderRadius: 2,
                  background: done ? color : '#E5E7EB',
                }}
              />
            )}
          </div>
        )
      })}
    </div>
  )
}
