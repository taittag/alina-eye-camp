import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../lib/api'
import { addToSyncQueue } from '../../lib/db'
import { PatientCard } from '../../components/shared/PatientCard'
import { StationProgress } from '../../components/shared/StationProgress'
import { useUpdatePatientStation } from '../../hooks/usePatient'
import { useNetworkStore } from '../../store/network.store'

type PaymentMethod = 'cash' | 'ipos' | 'transfer'

const PAYMENT_METHODS: { value: PaymentMethod; label: string; icon: string }[] = [
  { value: 'cash', label: 'Tiền mặt', icon: '💵' },
  { value: 'ipos', label: 'iPOS', icon: '💳' },
  { value: 'transfer', label: 'Chuyển khoản', icon: '🏦' },
]

// Default product catalog — in production this would come from /api/products
const DEFAULT_PRODUCTS = [
  { id: 'glasses-basic', name: 'Kính đơn tròng (mắt kính + gọng)', price: 150000 },
  { id: 'glasses-multi', name: 'Kính đa tròng', price: 350000 },
  { id: 'vitamin-a', name: 'Vitamin A (30 viên)', price: 30000 },
  { id: 'lutein', name: 'Lutein + Zeaxanthin (30 viên)', price: 80000 },
  { id: 'exam-fee', name: 'Phí khám mắt', price: 50000 },
]

interface OrderItem {
  product_id: string
  name: string
  unit_price: number
  quantity: number
}

interface AppointmentForm {
  enabled: boolean
  appointment_type: 'glasses_delivery' | 'hospital_referral' | 'followup'
  scheduled_date: string
  location: string
  notes: string
}

interface FormState {
  payment_method: PaymentMethod
  items: OrderItem[]
  order_notes: string
  appointment: AppointmentForm
}

const INITIAL: FormState = {
  payment_method: 'cash',
  items: [],
  order_notes: '',
  appointment: {
    enabled: false,
    appointment_type: 'glasses_delivery',
    scheduled_date: '',
    location: '',
    notes: '',
  },
}

export function PaymentPage() {
  const { patientId } = useParams<{ patientId: string }>()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const { serverOnline } = useNetworkStore()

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

  const total = form.items.reduce((sum, item) => sum + item.unit_price * item.quantity, 0)

  const addProduct = (product: typeof DEFAULT_PRODUCTS[0]) => {
    setForm(prev => {
      const existing = prev.items.find(i => i.product_id === product.id)
      if (existing) {
        return {
          ...prev,
          items: prev.items.map(i =>
            i.product_id === product.id ? { ...i, quantity: i.quantity + 1 } : i
          ),
        }
      }
      return {
        ...prev,
        items: [
          ...prev.items,
          { product_id: product.id, name: product.name, unit_price: product.price, quantity: 1 },
        ],
      }
    })
  }

  const removeItem = (productId: string) => {
    setForm(prev => ({ ...prev, items: prev.items.filter(i => i.product_id !== productId) }))
  }

  const changeQty = (productId: string, delta: number) => {
    setForm(prev => ({
      ...prev,
      items: prev.items
        .map(i => i.product_id === productId ? { ...i, quantity: Math.max(1, i.quantity + delta) } : i)
        .filter(i => i.quantity > 0),
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!patient) return
    setSubmitting(true)
    setError(null)

    const orderPayload = {
      patient_id: patient.id,
      items: form.items.map(i => ({
        product_id: i.product_id,
        quantity: i.quantity,
        unit_price: i.unit_price,
      })),
      payment_method: form.payment_method,
      notes: form.order_notes.trim() || null,
    }

    try {
      if (form.items.length > 0) {
        await api.post(`/api/patients/${patient.id}/orders`, orderPayload)
      }
      // Create appointment if enabled
      if (form.appointment.enabled && form.appointment.scheduled_date) {
        const apptPayload = {
          patient_id: patient.id,
          appointment_type: form.appointment.appointment_type,
          scheduled_date: new Date(form.appointment.scheduled_date).toISOString(),
          location: form.appointment.location.trim() || null,
          notes: form.appointment.notes.trim() || null,
        }
        await api.post(`/api/patients/${patient.id}/appointments`, apptPayload)
      }
      qc.invalidateQueries({ queryKey: ['patient', patient.id] })
      setSubmitted(true)
    } catch {
      try {
        if (form.items.length > 0) {
          await addToSyncQueue(`/api/patients/${patient.id}/orders`, 'POST', orderPayload)
        }
        setSubmitted(true)
      } catch {
        setError('Lưu thất bại. Vui lòng thử lại.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleComplete = async () => {
    if (!patient) return
    await advanceStation.mutateAsync({ patientId: patient.id, station: 'done' })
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
          onClick={() => navigate('/station/payment')}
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
          onClick={() => navigate('/station/payment')}
          className="w-10 h-10 rounded-xl flex items-center justify-center text-gray-500 hover:bg-gray-100 transition-colors min-h-0"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6"/>
          </svg>
        </button>
        <h1 className="text-2xl font-bold text-gray-900">💰 Thu ngân</h1>
      </div>

      <PatientCard patient={patient} />

      <div className="bg-white rounded-xl border border-gray-200 p-3 shadow-sm overflow-x-auto my-3">
        <StationProgress currentStation={patient.currentStation ?? patient.current_station ?? ''} />
      </div>

      {/* Group badge */}
      {(patient.groupClassification ?? patient.group_classification) && (
        <div
          className={`mb-3 px-4 py-2 rounded-xl border text-sm font-semibold inline-flex items-center gap-2 ${
            (patient.groupClassification ?? patient.group_classification) === 1
              ? 'bg-green-50 border-green-300 text-green-800'
              : (patient.groupClassification ?? patient.group_classification) === 2
              ? 'bg-yellow-50 border-yellow-300 text-yellow-800'
              : 'bg-red-50 border-red-300 text-red-800'
          }`}
        >
          Nhóm {patient.groupClassification ?? patient.group_classification}
          {(patient.groupClassification ?? patient.group_classification) === 2 &&
            ' — Cần kính'}
          {(patient.groupClassification ?? patient.group_classification) === 3 &&
            ' — Cần chuyển viện'}
        </div>
      )}

      {submitted ? (
        <div className="bg-green-50 border border-green-200 rounded-xl p-4 space-y-3">
          <div className="text-2xl text-center">🎉</div>
          <div className="font-semibold text-green-800 text-center">Hoàn tất thanh toán!</div>
          <div className="text-sm text-green-700 text-center">
            {total.toLocaleString('vi-VN')} VNĐ —{' '}
            {form.payment_method === 'cash'
              ? 'Tiền mặt'
              : form.payment_method === 'ipos'
              ? 'iPOS'
              : 'Chuyển khoản'}
          </div>
          <button
            onClick={handleComplete}
            disabled={advanceStation.isPending}
            className="w-full bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white py-3 rounded-xl font-bold text-base"
          >
            {advanceStation.isPending ? '⏳ Đang hoàn tất...' : '✅ Hoàn tất — Bệnh nhân xong'}
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-700">
              ❌ {error}
            </div>
          )}

          {/* Order items */}
          <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
            <h3 className="font-semibold text-gray-700 text-sm mb-3">🛍️ Sản phẩm / dịch vụ</h3>
            <div className="flex flex-col gap-2 mb-3">
              {DEFAULT_PRODUCTS.map(prod => (
                <button
                  key={prod.id}
                  type="button"
                  onClick={() => addProduct(prod)}
                  className="flex items-center justify-between text-left px-3 py-2.5 rounded-xl border border-gray-100 hover:border-sky-300 hover:bg-sky-50 transition-colors"
                >
                  <span className="text-sm text-gray-700">{prod.name}</span>
                  <span className="text-sm font-semibold text-sky-600">
                    + {prod.price.toLocaleString('vi-VN')}₫
                  </span>
                </button>
              ))}
            </div>
            {form.items.length > 0 && (
              <div className="border-t border-gray-100 pt-3 flex flex-col gap-2">
                {form.items.map(item => (
                  <div key={item.product_id} className="flex items-center gap-2">
                    <span className="flex-1 text-sm text-gray-800 truncate">{item.name}</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => changeQty(item.product_id, -1)}
                        className="w-7 h-7 rounded-full bg-gray-100 hover:bg-gray-200 text-sm font-bold flex items-center justify-center"
                      >
                        −
                      </button>
                      <span className="w-6 text-center text-sm font-semibold">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => changeQty(item.product_id, 1)}
                        className="w-7 h-7 rounded-full bg-gray-100 hover:bg-gray-200 text-sm font-bold flex items-center justify-center"
                      >
                        +
                      </button>
                    </div>
                    <span className="text-sm font-semibold text-gray-700 w-20 text-right">
                      {(item.unit_price * item.quantity).toLocaleString('vi-VN')}₫
                    </span>
                    <button
                      type="button"
                      onClick={() => removeItem(item.product_id)}
                      className="text-red-400 hover:text-red-600 text-lg leading-none ml-1"
                    >
                      ×
                    </button>
                  </div>
                ))}
                <div className="border-t border-gray-100 pt-2 flex justify-between">
                  <span className="font-bold text-gray-800">Tổng cộng</span>
                  <span className="font-bold text-sky-600 text-lg">
                    {total.toLocaleString('vi-VN')}₫
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Payment method */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Hình thức thanh toán
            </label>
            <div className="flex gap-2">
              {PAYMENT_METHODS.map(pm => (
                <button
                  key={pm.value}
                  type="button"
                  onClick={() => setForm(prev => ({ ...prev, payment_method: pm.value }))}
                  className={`flex-1 flex flex-col items-center gap-1 py-3 rounded-xl border-2 font-medium text-sm transition-all min-h-[64px] ${
                    form.payment_method === pm.value
                      ? 'border-sky-500 bg-sky-50 text-sky-700'
                      : 'border-gray-200 bg-white text-gray-600 hover:border-sky-300'
                  }`}
                >
                  <span className="text-xl">{pm.icon}</span>
                  <span className="text-xs">{pm.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* iPOS webhook status */}
          {form.payment_method === 'ipos' && (
            <div
              className={`flex items-center gap-3 px-4 py-3 rounded-xl border text-sm font-medium ${
                serverOnline
                  ? 'bg-green-50 border-green-200 text-green-700'
                  : 'bg-yellow-50 border-yellow-200 text-yellow-700'
              }`}
            >
              <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${serverOnline ? 'bg-green-500' : 'bg-yellow-500'}`} />
              {serverOnline
                ? 'iPOS webhook đang hoạt động — chờ xác nhận từ máy POS'
                : 'Server offline — thanh toán sẽ được ghi lại thủ công'}
            </div>
          )}

          {/* Appointment scheduler */}
          <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
            <label className="flex items-center gap-3 cursor-pointer mb-3">
              <input
                type="checkbox"
                checked={form.appointment.enabled}
                onChange={e =>
                  setForm(prev => ({
                    ...prev,
                    appointment: { ...prev.appointment, enabled: e.target.checked },
                  }))
                }
                className="w-5 h-5 rounded accent-sky-500"
              />
              <span className="font-semibold text-gray-700">📅 Đặt lịch hẹn</span>
            </label>

            {form.appointment.enabled && (
              <div className="flex flex-col gap-3 pl-8">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Loại hẹn</label>
                  <select
                    value={form.appointment.appointment_type}
                    onChange={e =>
                      setForm(prev => ({
                        ...prev,
                        appointment: {
                          ...prev.appointment,
                          appointment_type: e.target.value as AppointmentForm['appointment_type'],
                        },
                      }))
                    }
                    className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400 min-h-[48px]"
                  >
                    <option value="glasses_delivery">Nhận kính</option>
                    <option value="hospital_referral">Chuyển viện</option>
                    <option value="followup">Tái khám</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Ngày giờ hẹn</label>
                  <input
                    type="datetime-local"
                    value={form.appointment.scheduled_date}
                    onChange={e =>
                      setForm(prev => ({
                        ...prev,
                        appointment: { ...prev.appointment, scheduled_date: e.target.value },
                      }))
                    }
                    className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400 min-h-[48px]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Địa điểm</label>
                  <input
                    type="text"
                    value={form.appointment.location}
                    onChange={e =>
                      setForm(prev => ({
                        ...prev,
                        appointment: { ...prev.appointment, location: e.target.value },
                      }))
                    }
                    placeholder="Địa điểm hoặc địa chỉ"
                    className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400 min-h-[48px]"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Ghi chú</label>
            <textarea
              value={form.order_notes}
              onChange={e => setForm(prev => ({ ...prev, order_notes: e.target.value }))}
              rows={2}
              placeholder="Ghi chú thêm..."
              className="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400 resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn-solid"
            style={{ background: 'var(--c-pay)' }}
          >
            {submitting ? '⏳ Đang lưu...' : '💾 Xác nhận thanh toán'}
          </button>
        </form>
      )}
    </div>
  )
}
