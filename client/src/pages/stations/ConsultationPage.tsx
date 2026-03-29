import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../lib/api'
import { addToSyncQueue } from '../../lib/db'
import { PatientCard } from '../../components/shared/PatientCard'
import { StationProgress } from '../../components/shared/StationProgress'
import { useUpdatePatientStation } from '../../hooks/usePatient'

type GroupNumber = 1 | 2 | 3

const GROUP_OPTIONS: { value: GroupNumber; label: string; desc: string; color: string }[] = [
  {
    value: 1,
    label: 'Nhóm 1',
    desc: 'Thị lực bình thường, không cần can thiệp',
    color: 'border-green-400 bg-green-50 text-green-800',
  },
  {
    value: 2,
    label: 'Nhóm 2',
    desc: 'Cần kính điều chỉnh thị lực',
    color: 'border-yellow-400 bg-yellow-50 text-yellow-800',
  },
  {
    value: 3,
    label: 'Nhóm 3',
    desc: 'Bệnh lý nghiêm trọng, cần chuyển viện',
    color: 'border-red-400 bg-red-50 text-red-800',
  },
]

interface FormState {
  group_number: GroupNumber | null
  recommendation: string
  referral_hospital: string
  referral_date: string
  notes: string
}

const INITIAL: FormState = {
  group_number: null,
  recommendation: '',
  referral_hospital: '',
  referral_date: '',
  notes: '',
}

export function ConsultationPage() {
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!patient) return
    if (!form.group_number) {
      setError('Vui lòng chọn phân loại nhóm')
      return
    }

    setSubmitting(true)
    setError(null)

    const payload = {
      patient_id: patient.id,
      group_number: form.group_number,
      recommendation: form.recommendation.trim() || null,
      referral_hospital: form.referral_hospital.trim() || null,
      referral_date: form.referral_date || null,
      notes: form.notes.trim() || null,
    }

    try {
      await api.post(`/api/patients/${patient.id}/consultation`, payload)
      qc.invalidateQueries({ queryKey: ['patient', patient.id] })
      setSubmitted(true)
    } catch {
      try {
        await addToSyncQueue(`/api/patients/${patient.id}/consultation`, 'POST', payload)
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
    await advanceStation.mutateAsync({ patientId: patient.id, station: 'payment' })
    navigate('/station/payment')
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
          onClick={() => navigate('/station/consultation')}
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
          onClick={() => navigate('/station/consultation')}
          className="w-10 h-10 rounded-xl flex items-center justify-center text-gray-500 hover:bg-gray-100 transition-colors min-h-0"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6"/>
          </svg>
        </button>
        <h1 className="text-2xl font-bold text-gray-900">💬 Tư vấn</h1>
      </div>

      <PatientCard patient={patient} />

      <div className="bg-white rounded-xl border border-gray-200 p-3 shadow-sm overflow-x-auto my-3">
        <StationProgress currentStation={patient.currentStation ?? patient.current_station ?? ''} />
      </div>

      {submitted ? (
        <div className="bg-green-50 border border-green-200 rounded-xl p-4 space-y-3">
          <div className="font-semibold text-green-800">
            Đã lưu kết quả tư vấn!{' '}
            {form.group_number && `Phân loại: Nhóm ${form.group_number}`}
          </div>
          <button
            onClick={handleAdvance}
            disabled={advanceStation.isPending}
            className="btn-solid"
            style={{ background: 'var(--c-cons)' }}
          >
            {advanceStation.isPending ? '⏳ Đang chuyển...' : 'Chuyển sang Thu ngân →'}
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-700">
              ❌ {error}
            </div>
          )}

          {/* Group classification */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Phân loại nhóm <span className="text-red-500">*</span>
            </label>
            <div className="flex flex-col gap-2">
              {GROUP_OPTIONS.map(opt => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() =>
                    setForm(prev => ({ ...prev, group_number: opt.value }))
                  }
                  className={`text-left p-4 rounded-xl border-2 transition-all ${
                    form.group_number === opt.value
                      ? opt.color + ' border-opacity-100'
                      : 'border-gray-200 bg-white hover:border-gray-300'
                  }`}
                >
                  <div className="font-bold">{opt.label}</div>
                  <div className="text-sm opacity-80 mt-0.5">{opt.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Referral fields — only show for Group 3 */}
          {form.group_number === 3 && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex flex-col gap-3">
              <div className="text-sm font-semibold text-red-700">Thông tin chuyển viện</div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Tên bệnh viện</label>
                <input
                  type="text"
                  value={form.referral_hospital}
                  onChange={e => setForm(prev => ({ ...prev, referral_hospital: e.target.value }))}
                  placeholder="Bệnh viện Mắt..."
                  className="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Ngày hẹn</label>
                <input
                  type="date"
                  value={form.referral_date}
                  onChange={e => setForm(prev => ({ ...prev, referral_date: e.target.value }))}
                  className="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-400"
                />
              </div>
            </div>
          )}

          {/* Recommendation */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">
              Khuyến nghị
            </label>
            <textarea
              value={form.recommendation}
              onChange={e => setForm(prev => ({ ...prev, recommendation: e.target.value }))}
              rows={3}
              placeholder="Nhập khuyến nghị cho bệnh nhân..."
              className="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400 resize-none"
            />
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Ghi chú</label>
            <textarea
              value={form.notes}
              onChange={e => setForm(prev => ({ ...prev, notes: e.target.value }))}
              rows={2}
              placeholder="Ghi chú thêm..."
              className="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400 resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || !form.group_number}
            className="btn-solid"
            style={{ background: 'var(--c-cons)' }}
          >
            {submitting ? '⏳ Đang lưu...' : '💾 Lưu kết quả tư vấn'}
          </button>
        </form>
      )}
    </div>
  )
}
