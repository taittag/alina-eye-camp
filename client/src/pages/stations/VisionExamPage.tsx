import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../lib/api'
import { addToSyncQueue } from '../../lib/db'
import { PatientCard } from '../../components/shared/PatientCard'
import { StationProgress } from '../../components/shared/StationProgress'
import { useUpdatePatientStation } from '../../hooks/usePatient'

const VA_OPTIONS = ['6/6', '6/9', '6/12', '6/18', '6/24', '6/36', '6/60', 'CF', 'HM', 'PL', 'NPL']

const VA_MAP: Record<string, number> = {
  '6/6': 1.0, '6/9': 0.67, '6/12': 0.5, '6/18': 0.33,
  '6/24': 0.25, '6/36': 0.17, '6/60': 0.1,
  'CF': 0.05, 'HM': 0.02, 'PL': 0.01, 'NPL': 0.0,
}

const GROUP_INFO: Record<number, { label: string; bg: string; text: string; desc: string }> = {
  1: { label: 'Nhóm 1', bg: '#DCFCE7', text: '#166534', desc: 'Thị lực bình thường' },
  2: { label: 'Nhóm 2', bg: '#FEF9C3', text: '#854D0E', desc: 'Cần kính điều chỉnh' },
  3: { label: 'Nhóm 3', bg: '#FEE2E2', text: '#991B1B', desc: 'Cần chuyển viện' },
}

function VAGrid({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <div className="text-sm font-bold text-gray-600 mb-2">{label}</div>
      <div className="grid grid-cols-4 gap-2">
        {VA_OPTIONS.map(v => {
          const selected = value === v
          const score = VA_MAP[v]
          const accent =
            score >= 0.5
              ? { bg: '#DCFCE7', text: '#166534', border: '#86EFAC', sel: '#16A34A' }
              : score >= 0.3
              ? { bg: '#FEF9C3', text: '#854D0E', border: '#FDE047', sel: '#CA8A04' }
              : { bg: '#FEE2E2', text: '#991B1B', border: '#FCA5A5', sel: '#DC2626' }
          return (
            <button key={v} type="button" onClick={() => onChange(selected ? '' : v)}
              className="rounded-2xl font-bold text-sm transition-all active:scale-95"
              style={{
                height: 52,
                background: selected ? accent.sel : accent.bg,
                color: selected ? 'white' : accent.text,
                border: `2px solid ${selected ? accent.sel : accent.border}`,
                boxShadow: selected ? '0 3px 10px rgba(0,0,0,0.20)' : 'none',
              }}>
              {v}
            </button>
          )
        })}
      </div>
      {value && (
        <div className="mt-1.5 text-xs text-gray-500 text-center font-medium">
          Đã chọn: <span className="font-bold text-gray-800">{value}</span>
        </div>
      )}
    </div>
  )
}

const IOP_KEYS: string[] = ['1','2','3','4','5','6','7','8','9','.','0','\u232b']

function IOPInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const [focused, setFocused] = useState(false)
  const append = (k: string) => {
    if (k === '\u232b') { onChange(value.slice(0, -1)); return }
    if (k === '.') { if (value.includes('.')) return; onChange((value || '0') + '.'); return }
    if (value.length >= 5) return
    onChange(value + k)
  }
  const numVal = parseFloat(value)
  const isHigh = !isNaN(numVal) && numVal > 21
  return (
    <div className="flex flex-col gap-2">
      <div className="text-sm font-bold text-gray-600">{label}</div>
      <button type="button" onClick={() => setFocused(v => !v)}
        className="rounded-2xl border-2 font-bold text-center transition-all"
        style={{
          height: 56, fontSize: 22,
          borderColor: focused ? '#2563EB' : isHigh ? '#FCA5A5' : '#E5E7EB',
          background: isHigh ? '#FEE2E2' : focused ? '#EFF6FF' : '#F9FAFB',
          color: isHigh ? '#DC2626' : '#111827',
        }}>
        {value
          ? <span>{value} <span style={{ fontSize: 13, color: '#9CA3AF' }}>mmHg</span></span>
          : <span style={{ color: '#9CA3AF', fontSize: 16 }}>bấm để nhập</span>
        }
      </button>
      {focused && (
        <div className="grid grid-cols-3 gap-1.5">
          {IOP_KEYS.map((k, i) => (
            <button key={i} type="button" onPointerDown={e => { e.preventDefault(); append(k) }}
              className="rounded-xl font-bold transition-all active:scale-95"
              style={{
                height: 48, fontSize: k === '\u232b' ? 20 : 22,
                background: k === '\u232b' ? '#FEE2E2' : 'white',
                color: k === '\u232b' ? '#DC2626' : '#111827',
                border: `2px solid ${k === '\u232b' ? '#FCA5A5' : '#E5E7EB'}`,
                boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
              }}>
              {k}
            </button>
          ))}
        </div>
      )}
      {isHigh && (
        <div className="text-xs text-red-600 font-semibold">
          Nhãn áp cao (>=22 mmHg) - se phan loai Nhóm 3
        </div>
      )}
    </div>
  )
}

function computeGroup(va_r: string, va_l: string, iop_r: string, iop_l: string): number | null {
  const vaR = VA_MAP[va_r]; const vaL = VA_MAP[va_l]
  const vaVals = [vaR, vaL].filter(v => v !== undefined)
  const vaWorse = vaVals.length ? Math.min(...vaVals) : null
  const iopR = iop_r ? parseFloat(iop_r) : null
  const iopL = iop_l ? parseFloat(iop_l) : null
  const iopVals = [iopR, iopL].filter((v): v is number => v !== null && !isNaN(v))
  const iopMax = iopVals.length ? Math.max(...iopVals) : null
  if (vaWorse === null && iopMax === null) return null
  if ((iopMax !== null && iopMax > 21) || (vaWorse !== null && vaWorse < 0.3)) return 3
  if (vaWorse !== null && vaWorse < 0.5) return 2
  return 1
}

interface FormState {
  va_right: string; va_left: string
  iop_right: string; iop_left: string
  notes: string
}
const INITIAL: FormState = { va_right: '', va_left: '', iop_right: '', iop_left: '', notes: '' }

export function VisionExamPage() {
  const { patientId } = useParams<{ patientId: string }>()
  const navigate = useNavigate()
  const qc = useQueryClient()

  const { data: patient, isLoading, error: fetchError } = useQuery({
    queryKey: ['patient', patientId],
    queryFn: () => api.get(`/api/patients/${patientId}`).then(r => r.data),
    enabled: !!patientId,
  })

  const [form, setForm] = useState<FormState>(INITIAL)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const advanceStation = useUpdatePatientStation()

  const previewGroup = computeGroup(form.va_right, form.va_left, form.iop_right, form.iop_left)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!patient) return
    setSubmitting(true); setError(null)
    const payload = {
      patient_id: patient.id,
      va_right: form.va_right || null,
      va_left: form.va_left || null,
      iop_right: form.iop_right ? parseFloat(form.iop_right) : null,
      iop_left: form.iop_left ? parseFloat(form.iop_left) : null,
      notes: form.notes.trim() || null,
    }
    try {
      await api.post(`/api/patients/${patient.id}/vision`, payload)
      qc.invalidateQueries({ queryKey: ['patient', patient.id] })
      setSubmitted(true)
    } catch {
      try {
        await addToSyncQueue(`/api/patients/${patient.id}/vision`, 'POST', payload)
        setSubmitted(true)
      } catch { setError('Lưu thất bại. Vui lòng thử lại.') }
    } finally { setSubmitting(false) }
  }

  const handleAdvance = async () => {
    if (!patient) return
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const raw = patient as any
    const grp = raw.group_classification ?? raw.groupClassification
    const next = grp === 1 ? 'consultation' : 'refraction'
    const nextRoute = grp === 1 ? '/station/consultation' : '/station/refraction'
    await advanceStation.mutateAsync({ patientId: patient.id, station: next })
    navigate(nextRoute)
  }

  if (isLoading) return (
    <div className="flex items-center justify-center min-h-[40vh]">
      <div className="w-10 h-10 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin" />
    </div>
  )

  if (fetchError || !patient) return (
    <div className="p-4 max-w-xl mx-auto text-center py-16">
      <div className="text-gray-400 text-lg mb-4">Không tìm thấy bệnh nhân</div>
      <button onClick={() => navigate('/station/vision')}
        className="bg-yellow-500 text-white px-6 py-3 rounded-xl font-semibold">
        Về hàng chờ
      </button>
    </div>
  )

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const raw = patient as any
  const normalizedPatient = {
    id: raw.id,
    patientCode: raw.patient_code ?? raw.patientCode ?? '',
    fullName: raw.full_name ?? raw.fullName ?? '',
    currentStation: raw.current_station ?? raw.currentStation ?? '',
    groupClassification: raw.group_classification ?? raw.groupClassification,
    phone: raw.phone ?? undefined,
    dob: raw.dob ?? undefined,
  }

  const gi = previewGroup ? GROUP_INFO[previewGroup] : null

  return (
    <div className="p-4 max-w-xl mx-auto pb-8">
      <div className="flex items-center gap-3 mb-4">
        <button onClick={() => navigate('/station/vision')}
          className="w-10 h-10 rounded-xl flex items-center justify-center text-gray-500 hover:bg-gray-100 min-h-0">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6"/>
          </svg>
        </button>
        <h1 className="font-bold text-gray-900" style={{ fontSize: 22 }}>Tiền khám</h1>
      </div>

      <PatientCard patient={normalizedPatient} />

      <div className="bg-white rounded-xl border border-gray-200 p-3 shadow-sm overflow-x-auto my-3">
        <StationProgress currentStation={normalizedPatient.currentStation} />
      </div>

      {submitted ? (
        <div className="rounded-2xl p-5 flex flex-col gap-4"
          style={{ background: '#F0FDF4', border: '2px solid #86EFAC' }}>
          <div className="flex items-center gap-3">
            <span style={{ fontSize: 32 }}>✅</span>
            <div>
              <div className="font-bold text-green-800 text-lg">Đã lưu kết quả tiền khám!!</div>
              {gi && (
                <div className="inline-flex items-center gap-1.5 mt-1 px-3 py-1 rounded-xl text-sm font-bold"
                  style={{ background: gi.bg, color: gi.text }}>
                  {gi.label} - {gi.desc}
                </div>
              )}
            </div>
          </div>
          <div className="bg-white rounded-xl p-3 grid grid-cols-2 gap-2 text-sm">
            {form.va_right && <div>Thị lực phải: <span className="font-bold">{form.va_right}</span></div>}
            {form.va_left && <div>Thị lực trái: <span className="font-bold">{form.va_left}</span></div>}
            {form.iop_right && <div>IOP phải: <span className="font-bold">{form.iop_right} mmHg</span></div>}
            {form.iop_left && <div>IOP trái: <span className="font-bold">{form.iop_left} mmHg</span></div>}
          </div>
          {previewGroup === 1 && (
            <div className="text-xs text-green-700 bg-green-50 rounded-xl p-3">
              Nhóm 1 - bo qua kham kinh, chuyển thẳng sang Tư vấn
            </div>
          )}
          <button onClick={handleAdvance} disabled={advanceStation.isPending}
            className="btn-solid" style={{ background: '#CA8A04' }}>
            {advanceStation.isPending ? 'Đang chuyển...'
              : previewGroup === 1 ? 'Chuyển sang Tư vấn' : 'Chuyển sang Khám kính'}
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-700 font-medium">
              {error}
            </div>
          )}
          {gi && (
            <div className="flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-bold"
              style={{ background: gi.bg, color: gi.text }}>
              Dự đoán: {gi.label} - {gi.desc}
            </div>
          )}

          <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-sm flex flex-col gap-4">
            <h3 className="font-bold text-gray-800 text-base">
              Thị lực (VA)
            </h3>
            <VAGrid label="Mắt phải (OD)" value={form.va_right}
              onChange={v => setForm(p => ({ ...p, va_right: v }))} />
            <div className="border-t border-gray-100" />
            <VAGrid label="Mắt trái (OS)" value={form.va_left}
              onChange={v => setForm(p => ({ ...p, va_left: v }))} />
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-sm flex flex-col gap-4">
            <h3 className="font-bold text-gray-800 text-base">Nhãn áp (IOP)</h3>
            <div className="grid grid-cols-2 gap-4">
              <IOPInput label="Mắt phải (OD)" value={form.iop_right}
                onChange={v => setForm(p => ({ ...p, iop_right: v }))} />
              <IOPInput label="Mắt trái (OS)" value={form.iop_left}
                onChange={v => setForm(p => ({ ...p, iop_left: v }))} />
            </div>
          </div>

          <div>
            <label className="field-label">Ghi chú (tùy chọn)</label>
            <textarea value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))}
              rows={2} placeholder="Ghi chú thêm..."
              className="w-full border-2 border-gray-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:border-yellow-400 resize-none bg-white" />
          </div>

          <button type="submit"
            disabled={submitting || (!form.va_right && !form.va_left && !form.iop_right && !form.iop_left)}
            className="btn-solid" style={{ background: '#CA8A04' }}>
            {submitting ? 'Đang lưu...' : 'Lưu kết quả tiền khám'}
          </button>
        </form>
      )}
    </div>
  )
}
