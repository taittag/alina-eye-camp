import { useState, useRef, useEffect, useCallback } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../lib/api'
import { addToSyncQueue } from '../../lib/db'
import { PatientCard } from '../../components/shared/PatientCard'
import { StationProgress } from '../../components/shared/StationProgress'
import { useUpdatePatientStation } from '../../hooks/usePatient'

function generateSteps(min: number, max: number, step: number): string[] {
  const result: string[] = []
  for (let v = min; v <= max + 0.001; v += step) {
    result.push((Math.round(v * 100) / 100).toFixed(2))
  }
  return result
}

const SPH_OPTIONS = ['', ...generateSteps(-20, 20, 0.25)]
const CYL_OPTIONS = ['', ...generateSteps(-6, 0, 0.25)]
const ADD_OPTIONS = ['', ...generateSteps(0, 3.5, 0.25)]

// ── Drum Picker ────────────────────────────────────────────────────────────
const ITEM_H = 44 // px per row

function DrumPicker({
  options,
  value,
  onChange,
  formatLabel,
}: {
  options: string[]
  value: string
  onChange: (v: string) => void
  formatLabel?: (v: string) => string
}) {
  const listRef = useRef<HTMLDivElement>(null)
  const isDragging = useRef(false)
  const startY = useRef(0)
  const startScroll = useRef(0)

  // Sync scroll position when value changes from outside
  useEffect(() => {
    const idx = options.indexOf(value)
    if (idx < 0 || !listRef.current) return
    listRef.current.scrollTop = idx * ITEM_H
  }, [value, options])

  const snapToNearest = useCallback(() => {
    const el = listRef.current
    if (!el) return
    const idx = Math.round(el.scrollTop / ITEM_H)
    const clamped = Math.max(0, Math.min(idx, options.length - 1))
    el.scrollTop = clamped * ITEM_H
    onChange(options[clamped])
  }, [options, onChange])

  const onScroll = useCallback(() => {
    // Debounce snap
    const el = listRef.current
    if (!el) return
    const idx = Math.round(el.scrollTop / ITEM_H)
    const clamped = Math.max(0, Math.min(idx, options.length - 1))
    onChange(options[clamped])
  }, [options, onChange])

  // Touch / mouse drag
  const onPointerDown = (e: React.PointerEvent) => {
    isDragging.current = true
    startY.current = e.clientY
    startScroll.current = listRef.current?.scrollTop ?? 0
    ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
  }
  const onPointerMove = (e: React.PointerEvent) => {
    if (!isDragging.current || !listRef.current) return
    const delta = startY.current - e.clientY
    listRef.current.scrollTop = startScroll.current + delta
  }
  const onPointerUp = () => { isDragging.current = false; snapToNearest() }

  const label = (v: string) => {
    if (!v) return '—'
    if (formatLabel) return formatLabel(v)
    return v
  }

  return (
    <div className="relative w-full" style={{ height: ITEM_H * 3 }}>
      {/* Selection highlight */}
      <div
        className="absolute inset-x-0 pointer-events-none rounded-lg"
        style={{ top: ITEM_H, height: ITEM_H, background: 'rgba(14,165,233,0.12)', border: '1.5px solid rgba(14,165,233,0.3)' }}
      />
      {/* Fade top/bottom */}
      <div className="absolute inset-x-0 top-0 pointer-events-none" style={{ height: ITEM_H, background: 'linear-gradient(to bottom, white, transparent)', zIndex: 2 }} />
      <div className="absolute inset-x-0 bottom-0 pointer-events-none" style={{ height: ITEM_H, background: 'linear-gradient(to top, white, transparent)', zIndex: 2 }} />

      <div
        ref={listRef}
        onScroll={onScroll}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        style={{
          height: '100%',
          overflowY: 'scroll',
          scrollbarWidth: 'none',
          scrollSnapType: 'y mandatory',
          WebkitOverflowScrolling: 'touch',
          cursor: 'grab',
          userSelect: 'none',
        }}
        className="[&::-webkit-scrollbar]:hidden"
      >
        {/* Top padding so first item is centerable */}
        <div style={{ height: ITEM_H }} />
        {options.map((opt) => (
          <div
            key={opt || '__empty__'}
            style={{ height: ITEM_H, scrollSnapAlign: 'center' }}
            className={`flex items-center justify-center text-base font-semibold transition-colors
              ${opt === value ? 'text-sky-600' : 'text-gray-600'}`}
          >
            {label(opt)}
          </div>
        ))}
        {/* Bottom padding */}
        <div style={{ height: ITEM_H }} />
      </div>
    </div>
  )
}

// ── Eye row picker ──────────────────────────────────────────────────────────
interface EyeFields {
  sph: string
  cyl: string
  axis: string
  add: string
}

interface FormState {
  right: EyeFields
  left: EyeFields
  pd: string
  notes: string
}

const EMPTY_EYE: EyeFields = { sph: '', cyl: '', axis: '', add: '' }
const INITIAL: FormState = { right: { ...EMPTY_EYE }, left: { ...EMPTY_EYE }, pd: '', notes: '' }

function EyeFieldGroup({
  side,
  label,
  values,
  onChange,
}: {
  side: 'right' | 'left'
  label: string
  values: EyeFields
  onChange: (side: 'right' | 'left', field: keyof EyeFields, value: string) => void
}) {
  return (
    <div>
      <h3 className="font-semibold text-gray-700 text-sm mb-3">👁 {label}</h3>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1 text-center">SPH (Cầu)</label>
          <div className="border border-gray-200 rounded-xl overflow-hidden bg-white">
            <DrumPicker
              options={SPH_OPTIONS}
              value={values.sph}
              onChange={v => onChange(side, 'sph', v)}
              formatLabel={v => parseFloat(v) >= 0 ? `+${v}` : v}
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1 text-center">CYL (Trụ)</label>
          <div className="border border-gray-200 rounded-xl overflow-hidden bg-white">
            <DrumPicker
              options={CYL_OPTIONS}
              value={values.cyl}
              onChange={v => onChange(side, 'cyl', v)}
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">AXIS (Trục °)</label>
          <input
            type="number"
            value={values.axis}
            onChange={e => onChange(side, 'axis', e.target.value)}
            min={1}
            max={180}
            inputMode="numeric"
            placeholder="1–180"
            className="w-full px-3 py-3 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-sky-300 min-h-[48px]"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1 text-center">ADD</label>
          <div className="border border-gray-200 rounded-xl overflow-hidden bg-white">
            <DrumPicker
              options={ADD_OPTIONS}
              value={values.add}
              onChange={v => onChange(side, 'add', v)}
              formatLabel={v => v ? `+${v}` : '—'}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

export function RefractionExamPage() {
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

  const handleEyeChange = (side: 'right' | 'left', field: keyof EyeFields, value: string) => {
    setForm(prev => ({ ...prev, [side]: { ...prev[side], [field]: value } }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!patient) return
    setSubmitting(true)
    setError(null)

    const payload = {
      patient_id: patient.id,
      sph_right: form.right.sph ? parseFloat(form.right.sph) : null,
      cyl_right: form.right.cyl ? parseFloat(form.right.cyl) : null,
      axis_right: form.right.axis ? parseInt(form.right.axis, 10) : null,
      sph_left: form.left.sph ? parseFloat(form.left.sph) : null,
      cyl_left: form.left.cyl ? parseFloat(form.left.cyl) : null,
      axis_left: form.left.axis ? parseInt(form.left.axis, 10) : null,
      pd: form.pd ? parseFloat(form.pd) : null,
      add_right: form.right.add ? parseFloat(form.right.add) : null,
      add_left: form.left.add ? parseFloat(form.left.add) : null,
      notes: form.notes.trim() || null,
    }

    try {
      await api.post(`/api/patients/${patient.id}/refraction`, payload)
      qc.invalidateQueries({ queryKey: ['patient', patient.id] })
      setSubmitted(true)
    } catch {
      try {
        await addToSyncQueue(`/api/patients/${patient.id}/refraction`, 'POST', payload)
        setSubmitted(true)
      } catch {
        setError('Lưu thất bại. Vui lòng thử lại.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleAdvance = async () => {
    if (!patient) return
    await advanceStation.mutateAsync({ patientId: patient.id, station: 'consultation' })
    navigate('/station/consultation')
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <div className="w-10 h-10 border-4 border-sky-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (fetchError || !patient) {
    return (
      <div className="p-4 max-w-xl mx-auto text-center py-16">
        <div className="text-gray-400 text-lg mb-4">Không tìm thấy bệnh nhân</div>
        <button
          onClick={() => navigate('/station/refraction')}
          className="bg-sky-500 text-white px-6 py-3 rounded-xl font-semibold"
        >
          Về hàng chờ
        </button>
      </div>
    )
  }

  return (
    <div className="p-4 max-w-xl mx-auto">
      <div className="flex items-center gap-3 mb-4">
        <button
          onClick={() => navigate('/station/refraction')}
          className="w-10 h-10 rounded-xl flex items-center justify-center text-gray-500 hover:bg-gray-100 transition-colors min-h-0"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6"/>
          </svg>
        </button>
        <h1 className="text-2xl font-bold text-gray-900">🔬 Khám kính</h1>
      </div>

      <PatientCard patient={patient} />

      <div className="bg-white rounded-xl border border-gray-200 p-3 shadow-sm overflow-x-auto my-3">
        <StationProgress currentStation={patient.currentStation ?? patient.current_station ?? ''} />
      </div>

      {submitted ? (
        <div className="bg-green-50 border border-green-200 rounded-xl p-4 space-y-3">
          <div className="font-semibold text-green-800">Đã lưu kết quả khám kính!</div>
          <button
            onClick={handleAdvance}
            disabled={advanceStation.isPending}
            className="btn-solid"
            style={{ background: 'var(--c-refr)' }}
          >
            {advanceStation.isPending ? '⏳ Đang chuyển...' : 'Chuyển sang Tư vấn →'}
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-700">
              ❌ {error}
            </div>
          )}

          <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm flex flex-col gap-4">
            <EyeFieldGroup side="right" label="Mắt phải" values={form.right} onChange={handleEyeChange} />
            <hr className="border-gray-100" />
            <EyeFieldGroup side="left" label="Mắt trái" values={form.left} onChange={handleEyeChange} />
            <hr className="border-gray-100" />
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">
                PD — Khoảng cách đồng tử (mm)
              </label>
              <input
                type="number"
                value={form.pd}
                onChange={e => setForm(prev => ({ ...prev, pd: e.target.value }))}
                min={40}
                max={80}
                step={0.5}
                placeholder="63"
                className="w-full px-3 py-3 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-sky-300 min-h-[48px]"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Ghi chú</label>
            <textarea
              value={form.notes}
              onChange={e => setForm(prev => ({ ...prev, notes: e.target.value }))}
              rows={3}
              placeholder="Ghi chú thêm..."
              className="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400 resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn-solid"
            style={{ background: 'var(--c-refr)' }}
          >
            {submitting ? '⏳ Đang lưu...' : '💾 Lưu kết quả'}
          </button>
        </form>
      )}
    </div>
  )
}
