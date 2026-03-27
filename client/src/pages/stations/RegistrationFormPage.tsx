import { useState, useRef, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useEventStore } from '../../store/event.store'
import { useCreatePatient } from '../../hooks/usePatient'
import { addToSyncQueue } from '../../lib/db'
import { QRCodeDisplay } from '../../components/shared/QRCodeDisplay'

type Gender = 'M' | 'F'
type Step = 'name' | 'birth' | 'gender' | 'phone' | 'done'

interface FormState {
  full_name: string
  birth_year: number | null
  gender: Gender | null
  phone: string   // 10 digits
}

interface CreatedPatient {
  id: string
  patient_code?: string
  patientCode?: string
  full_name?: string
  fullName?: string
  qr_code?: string
  qrCode?: string
}

const CURRENT_YEAR = new Date().getFullYear()
const YEARS = Array.from({ length: CURRENT_YEAR - 1919 }, (_, i) => CURRENT_YEAR - 4 - i)
// e.g. 2022, 2021, ... 1920 — descending so youngest is first
const ITEM_H = 60  // px per drum item

/* ── Drum year picker ─────────────────────────────────────── */
function YearDrum({ value, onChange }: { value: number | null; onChange: (y: number) => void }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const isScrolling  = useRef(false)

  const scrollToYear = useCallback((year: number, smooth = true) => {
    const idx = YEARS.indexOf(year)
    if (idx < 0 || !containerRef.current) return
    const offset = idx * ITEM_H - (240 / 2 - ITEM_H / 2)
    containerRef.current.scrollTo({ top: Math.max(0, offset), behavior: smooth ? 'smooth' : 'instant' })
  }, [])

  // Init scroll position
  useEffect(() => {
    const year = value ?? 1980
    scrollToYear(year, false)
  }, [value, scrollToYear])

  const handleScroll = () => {
    if (!containerRef.current || isScrolling.current) return
    const scrollTop = containerRef.current.scrollTop
    const idx = Math.round((scrollTop + (240 / 2 - ITEM_H / 2)) / ITEM_H)
    const clamped = Math.max(0, Math.min(YEARS.length - 1, idx))
    const snapped = YEARS[clamped]
    if (snapped !== value) onChange(snapped)
  }

  return (
    <div className="relative select-none" style={{ width: '100%' }}>
      {/* Selection highlight */}
      <div
        className="absolute left-0 right-0 pointer-events-none z-10 rounded-2xl"
        style={{
          top: '50%', transform: 'translateY(-50%)',
          height: ITEM_H,
          background: 'rgba(27, 168, 112, 0.12)',
          border: '2px solid #1BA870',
        }}
      />

      {/* Fade top */}
      <div className="absolute inset-x-0 top-0 h-16 pointer-events-none z-10"
        style={{ background: 'linear-gradient(to bottom, white, transparent)' }} />
      {/* Fade bottom */}
      <div className="absolute inset-x-0 bottom-0 h-16 pointer-events-none z-10"
        style={{ background: 'linear-gradient(to top, white, transparent)' }} />

      <div
        ref={containerRef}
        className="drum-wrap"
        onScroll={handleScroll}
      >
        {/* Padding items */}
        <div style={{ height: 240 / 2 - ITEM_H / 2 }} />

        {YEARS.map(y => (
          <div
            key={y}
            className={`drum-item ${y === value ? 'selected' : ''}`}
            onClick={() => { onChange(y); scrollToYear(y) }}
          >
            {y}
          </div>
        ))}

        <div style={{ height: 240 / 2 - ITEM_H / 2 }} />
      </div>
    </div>
  )
}

/* ── Phone numpad ─────────────────────────────────────────── */
const KEYS: (string | null)[] = ['1','2','3','4','5','6','7','8','9',null,'0','⌫']

function PhoneNumpad({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const append = (d: string) => { if (value.length < 10) onChange(value + d) }
  const del    = () => onChange(value.slice(0, -1))

  return (
    <div className="flex flex-col gap-3">
      {/* Digit display */}
      <div className="flex gap-2 justify-center">
        {Array.from({ length: 10 }).map((_, i) => (
          <div
            key={i}
            className="flex-1 flex items-center justify-center rounded-xl border-2 font-bold"
            style={{
              height: 52,
              fontSize: 22,
              borderColor: i < value.length ? 'var(--c-reg)' : '#D1D5DB',
              background:  i < value.length ? '#EDFAF5' : '#F9FAFB',
              color: '#111827',
              maxWidth: 44,
            }}
          >
            {value[i] ?? ''}
          </div>
        ))}
      </div>

      {/* Number grid */}
      <div className="grid grid-cols-3 gap-2.5">
        {KEYS.map((k, i) => {
          if (k === null) return <div key={i} />
          if (k === '⌫') {
            return (
              <button
                key={i}
                onPointerDown={e => { e.preventDefault(); del() }}
                className="numkey text-3xl"
                style={{ background: '#FEF2F2', borderColor: '#FECACA', color: '#DC2626' }}
              >
                ⌫
              </button>
            )
          }
          return (
            <button
              key={i}
              onPointerDown={e => { e.preventDefault(); append(k) }}
              className="numkey"
              style={{ fontSize: 28 }}
            >
              {k}
            </button>
          )
        })}
      </div>

      {/* Clear */}
      {value.length > 0 && (
        <button
          onClick={() => onChange('')}
          className="text-sm text-gray-400 hover:text-red-500 transition-colors min-h-0 py-1 text-center"
        >
          Xóa hết
        </button>
      )}
    </div>
  )
}

/* ── Step header ──────────────────────────────────────────── */
function StepDots({ step }: { step: Step }) {
  const steps: Step[] = ['name','birth','gender','phone']
  const idx = steps.indexOf(step)
  return (
    <div className="flex gap-2 justify-center">
      {steps.map((s, i) => (
        <div
          key={s}
          className="rounded-full transition-all"
          style={{
            width:  i === idx ? 24 : 8,
            height: 8,
            background: i <= idx ? 'var(--c-reg)' : '#D1D5DB',
          }}
        />
      ))}
    </div>
  )
}

/* ── Main page ────────────────────────────────────────────── */
export function RegistrationFormPage() {
  const navigate = useNavigate()
  const { activeEvent } = useEventStore()
  const createPatient = useCreatePatient(activeEvent?.id ?? '')

  const [step, setStep]     = useState<Step>('name')
  const [form, setForm]     = useState<FormState>({ full_name: '', birth_year: 1980, gender: null, phone: '' })
  const [error, setError]   = useState<string | null>(null)
  const [created, setCreated] = useState<CreatedPatient | null>(null)

  const next = () => {
    if (step === 'name') {
      if (!form.full_name.trim()) { setError('Vui lòng nhập họ tên'); return }
      setError(null); setStep('birth')
    } else if (step === 'birth') {
      setStep('gender')
    } else if (step === 'gender') {
      setStep('phone')
    }
  }

  const submit = async () => {
    if (!activeEvent) { setError('Chưa chọn sự kiện'); return }
    setError(null)

    const dob = form.birth_year ? `${form.birth_year}-01-01` : null
    const payload = {
      event_id:  activeEvent.id,
      full_name: form.full_name.trim(),
      dob,
      gender:    form.gender,
      phone:     form.phone || null,
      address:   null,
    }

    try {
      const res = await createPatient.mutateAsync(payload)
      setCreated(res as CreatedPatient)
      setStep('done')
    } catch {
      try {
        await addToSyncQueue(`/api/events/${activeEvent.id}/patients`, 'POST', payload)
        setError('Không thể kết nối server — đã lưu vào hàng chờ đồng bộ.')
      } catch {
        setError('Đăng ký thất bại. Thử lại.')
      }
    }
  }

  const reset = () => {
    setForm({ full_name: '', birth_year: 1980, gender: null, phone: '' })
    setCreated(null); setError(null); setStep('name')
  }

  /* ── SUCCESS screen ────────────────────────────────── */
  if (step === 'done' && created) {
    const code = created.patient_code ?? created.patientCode ?? ''
    const name = created.full_name ?? created.fullName ?? form.full_name
    return (
      <div className="p-4 max-w-lg mx-auto flex flex-col gap-4 animate-fade-in">
        <div className="rounded-2xl p-5 flex items-center gap-4"
          style={{ background: '#EDFAF5', border: '2px solid #1BA870' }}>
          <span className="text-4xl">✅</span>
          <div>
            <div className="font-bold text-green-800 text-lg">Đăng ký thành công!</div>
            <div className="text-green-700 font-semibold">{name}</div>
            {code && <div className="text-green-600 text-sm font-mono mt-0.5">Mã: {code}</div>}
          </div>
        </div>

        {created.id && (
          <QRCodeDisplay
            patientId={created.id}
            patientCode={code}
            fullName={name}
          />
        )}

        <div className="flex gap-3">
          <button
            onClick={reset}
            className="btn-solid flex-1"
            style={{ background: 'var(--c-reg)' }}
          >
            + Đăng ký tiếp
          </button>
          <button
            onClick={() => navigate('/station/registration')}
            className="btn-outline flex-1 border-gray-300 text-gray-700"
          >
            Về bàn đăng ký
          </button>
        </div>
      </div>
    )
  }

  /* ── FORM screens ──────────────────────────────────── */
  return (
    <div className="flex flex-col min-h-full" style={{ background: 'var(--bg)' }}>

      {/* Top bar */}
      <div
        className="px-4 py-4 flex items-center justify-between"
        style={{ background: 'var(--c-reg)' }}
      >
        <button
          onClick={() => step === 'name' ? navigate('/station/registration') : setStep(prev =>
            prev === 'phone' ? 'gender' : prev === 'gender' ? 'birth' : 'name'
          )}
          className="w-10 h-10 rounded-xl flex items-center justify-center text-white/80 hover:bg-white/15 min-h-0"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6"/>
          </svg>
        </button>
        <div className="text-center">
          <div className="text-white font-bold text-base">Đăng ký bệnh nhân mới</div>
          <StepDots step={step} />
        </div>
        <div className="w-10" />
      </div>

      {/* Content */}
      <div className="flex-1 p-4 max-w-lg mx-auto w-full flex flex-col gap-4 animate-fade-in">

        {error && (
          <div className="rounded-xl p-3.5 text-sm font-medium flex items-center gap-2"
            style={{ background: '#FEF2F2', color: '#B91C1C', border: '2px solid #FECACA' }}>
            ❌ {error}
          </div>
        )}

        {/* ── Step: Họ tên ── */}
        {step === 'name' && (
          <div className="flex flex-col gap-4 flex-1">
            <div>
              <label className="field-label">
                Họ và tên <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={form.full_name}
                onChange={e => setForm(p => ({ ...p, full_name: e.target.value }))}
                onKeyDown={e => e.key === 'Enter' && next()}
                placeholder="Nguyễn Văn A"
                className="field"
                autoFocus
                style={{ fontSize: 20 }}
              />
              <div className="text-xs text-gray-400 mt-1.5">Nhập đầy đủ họ tên để tạo thẻ bệnh nhân</div>
            </div>

            <div className="flex-1" />

            <button onClick={next} className="btn-solid" style={{ background: 'var(--c-reg)' }}>
              Tiếp theo →
            </button>
          </div>
        )}

        {/* ── Step: Năm sinh ── */}
        {step === 'birth' && (
          <div className="flex flex-col gap-4 flex-1">
            <div>
              <label className="field-label">Năm sinh</label>
              <div className="text-sm text-gray-500 mb-3">Lăn để chọn năm</div>
            </div>

            <div
              className="rounded-2xl overflow-hidden bg-white"
              style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.08)', border: '2px solid #E5E7EB' }}
            >
              <YearDrum
                value={form.birth_year}
                onChange={y => setForm(p => ({ ...p, birth_year: y }))}
              />
            </div>

            {form.birth_year && (
              <div className="text-center">
                <span
                  className="text-3xl font-bold px-6 py-2 rounded-2xl inline-block"
                  style={{ background: '#EDFAF5', color: 'var(--c-reg)' }}
                >
                  {form.birth_year}
                </span>
              </div>
            )}

            <div className="flex-1" />

            <div className="flex gap-3">
              <button
                onClick={() => { setForm(p => ({ ...p, birth_year: null })); setStep('gender') }}
                className="btn-outline border-gray-300 text-gray-600"
                style={{ flex: 1 }}
              >
                Bỏ qua
              </button>
              <button onClick={next} className="btn-solid" style={{ background: 'var(--c-reg)', flex: 2 }}>
                Tiếp theo →
              </button>
            </div>
          </div>
        )}

        {/* ── Step: Giới tính ── */}
        {step === 'gender' && (
          <div className="flex flex-col gap-4 flex-1">
            <label className="field-label">Giới tính</label>

            <div className="flex flex-col gap-3 flex-1">
              {/* Nam */}
              <button
                onClick={() => setForm(p => ({ ...p, gender: p.gender === 'M' ? null : 'M' }))}
                className="flex items-center gap-4 rounded-2xl transition-all active:scale-[0.98]"
                style={{
                  height: 88,
                  padding: '0 24px',
                  background: form.gender === 'M' ? '#1E40AF' : 'white',
                  border: `3px solid ${form.gender === 'M' ? '#1E40AF' : '#D1D5DB'}`,
                  boxShadow: form.gender === 'M' ? '0 6px 20px rgba(30,64,175,0.30)' : '0 2px 6px rgba(0,0,0,0.08)',
                }}
              >
                <span style={{ fontSize: 44 }}>👨</span>
                <span
                  className="font-bold"
                  style={{ fontSize: 26, color: form.gender === 'M' ? 'white' : '#1F2937' }}
                >
                  Nam
                </span>
                {form.gender === 'M' && (
                  <span className="ml-auto text-white text-3xl">✓</span>
                )}
              </button>

              {/* Nữ */}
              <button
                onClick={() => setForm(p => ({ ...p, gender: p.gender === 'F' ? null : 'F' }))}
                className="flex items-center gap-4 rounded-2xl transition-all active:scale-[0.98]"
                style={{
                  height: 88,
                  padding: '0 24px',
                  background: form.gender === 'F' ? '#BE185D' : 'white',
                  border: `3px solid ${form.gender === 'F' ? '#BE185D' : '#D1D5DB'}`,
                  boxShadow: form.gender === 'F' ? '0 6px 20px rgba(190,24,93,0.30)' : '0 2px 6px rgba(0,0,0,0.08)',
                }}
              >
                <span style={{ fontSize: 44 }}>👩</span>
                <span
                  className="font-bold"
                  style={{ fontSize: 26, color: form.gender === 'F' ? 'white' : '#1F2937' }}
                >
                  Nữ
                </span>
                {form.gender === 'F' && (
                  <span className="ml-auto text-white text-3xl">✓</span>
                )}
              </button>
            </div>

            <div className="flex gap-3 mt-auto">
              <button
                onClick={() => { setForm(p => ({ ...p, gender: null })); setStep('phone') }}
                className="btn-outline border-gray-300 text-gray-600"
                style={{ flex: 1 }}
              >
                Bỏ qua
              </button>
              <button onClick={next} className="btn-solid" style={{ background: 'var(--c-reg)', flex: 2 }}>
                Tiếp theo →
              </button>
            </div>
          </div>
        )}

        {/* ── Step: Số điện thoại ── */}
        {step === 'phone' && (
          <div className="flex flex-col gap-4 flex-1">
            <div>
              <label className="field-label">Số điện thoại</label>
              <div className="text-sm text-gray-500">Nhấn các phím để nhập ({form.phone.length}/10)</div>
            </div>

            <PhoneNumpad
              value={form.phone}
              onChange={phone => setForm(p => ({ ...p, phone }))}
            />

            <div className="flex gap-3 mt-auto">
              <button
                onClick={() => { setForm(p => ({ ...p, phone: '' })); submit() }}
                className="btn-outline border-gray-300 text-gray-600"
                style={{ flex: 1 }}
                disabled={createPatient.isPending}
              >
                Bỏ qua
              </button>
              <button
                onClick={submit}
                disabled={createPatient.isPending}
                className="btn-solid"
                style={{ background: 'var(--c-reg)', flex: 2 }}
              >
                {createPatient.isPending ? '⏳ Đang lưu...' : '✅ Hoàn thành'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
