import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft, ChevronRight, User, Phone, CheckCircle, CalendarDays } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

import { useEventStore } from '../../store/event.store'
import { useCreatePatient } from '../../hooks/usePatient'
import { addToSyncQueue } from '../../lib/db'
import { api } from '../../lib/api'

import { PageTransition } from '../../components/ui/PageTransition'
import { Button } from '../../components/ui/Button'
import { Card, CardContent } from '../../components/ui/Card'
import { Input } from '../../components/ui/Input'
import { Label } from '../../components/ui/Label'
import { TouchNumpad } from '../../components/ui/TouchNumpad'

type Gender = 'M' | 'F'
type Step = 'name' | 'gender' | 'birth' | 'phone' | 'done'

interface FormState {
  full_name: string
  birth_year: string
  gender: Gender | null
  phone: string
}

interface CreatedPatient {
  id: string
  patientCode?: string
  patient_code?: string
  fullName?: string
  full_name?: string
  qrCode?: string
  qr_code?: string
}

export function RegistrationFormPage() {
  const navigate = useNavigate()
  const { activeEvent } = useEventStore()
  const createPatient = useCreatePatient(activeEvent?.id ?? '')

  const [step, setStep] = useState<Step>('name')
  const [form, setForm] = useState<FormState>({ full_name: '', birth_year: '', gender: null, phone: '' })
  const [created, setCreated] = useState<CreatedPatient | null>(null)
  const [saving, setSaving] = useState(false)

  const stepsOrder: Step[] = ['name', 'gender', 'birth', 'phone', 'done']

  const nextStep = async () => {
    const idx = stepsOrder.indexOf(step)
    if (idx === stepsOrder.length - 2) {
      await save()
    } else {
      setStep(stepsOrder[idx + 1])
    }
  }

  const prevStep = () => {
    const idx = stepsOrder.indexOf(step)
    if (idx > 0) setStep(stepsOrder[idx - 1])
  }

  const save = async () => {
    if (!activeEvent) { alert('Chưa chọn sự kiện'); return }
    setSaving(true)
    const payload = {
      full_name: form.full_name,
      dob: `${form.birth_year}-01-01`, // simplified DOB handling
      gender: form.gender,
      phone: form.phone || undefined,
    }

    try {
      if (navigator.onLine) {
        const res = await api.post(`/api/events/${activeEvent.id}/patients`, payload)
        setCreated(res.data)
      } else {
        const fakeId = `temp-${Date.now()}`
        const code = 'OFFLINE'
        await addToSyncQueue(`/api/events/${activeEvent.id}/patients`, 'POST', payload)
        setCreated({ id: fakeId, patientCode: code, fullName: form.full_name, qrCode: `eyecamp://${activeEvent.id}/${fakeId}` })
      }
      setStep('done')
    } catch {
      alert('Đã xảy ra lỗi đăng ký')
    } finally {
      setSaving(false)
    }
  }

  const slideVariants = {
    enter: { x: 50, opacity: 0 },
    center: { x: 0, opacity: 1 },
    exit: { x: -50, opacity: 0 }
  }

  return (
    <PageTransition className="min-h-screen bg-slate-50 flex flex-col safe-paddings">
      <div className="bg-[#1BA870] text-white px-5 py-4 flex items-center gap-4 sticky top-0 z-10 shadow-sm">
        <Button size="icon" className="bg-white/20 hover:bg-white/30 text-white rounded-xl" onClick={() => navigate('/station/registration')}>
           <ChevronLeft size={28} />
        </Button>
        <div>
          <h1 className="font-bold text-xl">Đăng Ký Hồ Sơ Mới</h1>
          <p className="text-white/80 text-sm font-medium">Trạm Ghi Danh</p>
        </div>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center p-6 w-full max-w-2xl mx-auto overflow-hidden">
        <div className="w-full flex items-center justify-between mb-8 px-4">
           {stepsOrder.slice(0, 4).map((s, i) => {
              const active = stepsOrder.indexOf(step) === i
              const passed = stepsOrder.indexOf(step) > i
              return (
                 <div key={s} className="flex flex-col items-center gap-2">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg transition-colors z-10 
                       ${active ? 'bg-[#1BA870] text-white shadow-lg ring-4 ring-[#1BA870]/20' : 
                         passed ? 'bg-emerald-100 text-[#1BA870]' : 'bg-slate-200 text-slate-400'}`}>
                       {passed ? <CheckCircle size={20} /> : i + 1}
                    </div>
                 </div>
              )
           })}
        </div>

        <AnimatePresence mode="wait">
          {step === 'name' && (
            <motion.div key="name" variants={slideVariants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.3 }} className="w-full flex-1 flex flex-col justify-center">
               <Card className="rounded-[32px] p-8 shadow-xl border-0 shadow-slate-200/50">
                 <div className="flex justify-center mb-6">
                    <div className="w-20 h-20 rounded-full bg-emerald-100 text-[#1BA870] flex items-center justify-center">
                       <User size={36} />
                    </div>
                 </div>
                 <h2 className="text-3xl font-extrabold text-center text-slate-800 mb-2">Họ & Tên Bệnh Nhân</h2>
                 <p className="text-center text-slate-500 font-medium mb-10 text-lg">Viết hoa chữ cái đầu cho đúng chuẩn</p>
                 <Input 
                   autoFocus
                   placeholder="Vd: Nguyễn Văn A..." 
                   className="text-center text-2xl h-20 placeholder:text-slate-300"
                   value={form.full_name}
                   onChange={e => setForm(p => ({...p, full_name: e.target.value}))}
                 />
                 <Button className="w-full h-16 mt-10 text-lg rounded-2xl bg-[#1BA870] hover:bg-[#158C5D] active:bg-[#127A51]" disabled={form.full_name.length < 3} onClick={nextStep}>
                   Tiếp tục <ChevronRight className="ml-2" />
                 </Button>
               </Card>
            </motion.div>
          )}

          {step === 'gender' && (
            <motion.div key="gender" variants={slideVariants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.3 }} className="w-full flex-1 flex flex-col justify-center">
               <Card className="rounded-[32px] p-8 shadow-xl border-0 shadow-slate-200/50">
                 <h2 className="text-3xl font-extrabold text-center text-slate-800 mb-8">Giới tính</h2>
                 <div className="grid grid-cols-2 gap-4 h-40">
                   <button onClick={() => { setForm(p => ({...p, gender: 'M'})); setTimeout(nextStep, 150) }} 
                           className={`rounded-3xl border-[3px] text-2xl font-bold flex flex-col items-center justify-center transition-all active:scale-95 ${form.gender === 'M' ? 'border-blue-500 bg-blue-50 text-blue-700 shadow-xl shadow-blue-500/20' : 'border-slate-200 text-slate-500 bg-white'}`}>
                     <span className="text-5xl mb-2">👨</span> Nam
                   </button>
                   <button onClick={() => { setForm(p => ({...p, gender: 'F'})); setTimeout(nextStep, 150) }} 
                           className={`rounded-3xl border-[3px] text-2xl font-bold flex flex-col items-center justify-center transition-all active:scale-95 ${form.gender === 'F' ? 'border-pink-500 bg-pink-50 text-pink-700 shadow-xl shadow-pink-500/20' : 'border-slate-200 text-slate-500 bg-white'}`}>
                     <span className="text-5xl mb-2">👩</span> Nữ
                   </button>
                 </div>
                 <Button variant="ghost" className="w-full h-16 mt-6 text-lg text-slate-500" onClick={prevStep}>
                   <ChevronLeft className="mr-2" /> Quay lại
                 </Button>
               </Card>
            </motion.div>
          )}

          {step === 'birth' && (
            <motion.div key="birth" variants={slideVariants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.3 }} className="w-full flex-1 flex flex-col justify-center">
               <Card className="rounded-[32px] p-8 shadow-xl border-0 shadow-slate-200/50">
                 <div className="flex justify-center mb-6">
                    <div className="w-20 h-20 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center">
                       <CalendarDays size={36} />
                    </div>
                 </div>
                 <h2 className="text-3xl font-extrabold text-center text-slate-800 mb-10">Năm sinh</h2>
                 
                 <div className="text-[54px] font-black text-center h-24 mb-6 text-[#1BA870] border-b-2 border-slate-100">
                    {form.birth_year || <span className="text-slate-300">YYYY</span>}
                 </div>

                 <TouchNumpad
                    value={form.birth_year}
                    onChange={(v) => {
                       if (v.length > 4) return
                       setForm(p => ({ ...p, birth_year: v }))
                    }}
                    onSubmit={form.birth_year.length === 4 ? nextStep : undefined}
                 />

                 <Button variant="ghost" className="w-full h-16 mt-2 text-lg text-slate-500" onClick={prevStep}>
                   <ChevronLeft className="mr-2" /> Quay lại
                 </Button>
               </Card>
            </motion.div>
          )}

          {step === 'phone' && (
            <motion.div key="phone" variants={slideVariants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.3 }} className="w-full flex-1 flex flex-col justify-center">
               <Card className="rounded-[32px] p-8 shadow-xl border-0 shadow-slate-200/50">
                 <div className="flex justify-center mb-6">
                    <div className="w-20 h-20 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center">
                       <Phone size={36} />
                    </div>
                 </div>
                 <h2 className="text-3xl font-extrabold text-center text-slate-800 mb-2">Số điện thoại</h2>
                 <p className="text-center text-slate-500 text-lg mb-8">Không bắt buộc, có thể bỏ qua</p>
                 
                 <div className="text-[44px] font-black text-center h-20 mb-6 tracking-widest text-[#1BA870] border-b-2 border-slate-100">
                    {form.phone || <span className="text-slate-300">..........</span>}
                 </div>

                 <TouchNumpad
                    value={form.phone}
                    maxLength={10}
                    onChange={(v) => setForm(p => ({ ...p, phone: v }))}
                 />

                 <div className="flex gap-4 mt-6">
                    <Button variant="ghost" className="flex-1 h-16 text-lg text-slate-500" onClick={prevStep}>
                      <ChevronLeft /> Lùi
                    </Button>
                    <Button 
                      className="flex-[2] h-16 text-lg rounded-2xl bg-[#1BA870] shadow-lg shadow-emerald-500/30" 
                      onClick={nextStep} 
                      disabled={saving}
                    >
                      {saving ? "Đang xử lý..." : "Hoàn Tất"} <CheckCircle className="ml-2" />
                    </Button>
                 </div>
               </Card>
            </motion.div>
          )}

          {step === 'done' && created && (
            <motion.div key="done" initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="w-full flex flex-col gap-6 justify-center">
               <Card className="rounded-[32px] p-10 shadow-2xl border-0 bg-emerald-600 text-white flex flex-col items-center">
                  <div className="w-24 h-24 rounded-full bg-white/20 flex items-center justify-center mb-6">
                     <CheckCircle size={48} className="text-white" />
                  </div>
                  <h2 className="text-3xl font-extrabold text-center mb-4">Đăng Ký Thành Công</h2>
                  <div className="bg-white/10 rounded-2xl px-8 py-6 flex flex-col items-center w-full mb-6">
                     <span className="text-emerald-100 text-lg uppercase tracking-wider font-bold mb-1">Họ & Tên</span>
                     <span className="text-3xl font-black">{created.fullName || created.full_name}</span>
                     <span className="text-emerald-100 text-sm mt-3 uppercase tracking-wider font-bold mb-1">Mã BN</span>
                     <span className="text-2xl font-black bg-white text-emerald-800 px-4 py-1 rounded-lg">{created.patientCode || created.patient_code || '---'}</span>
                  </div>

                  <div className="flex w-full gap-4">
                     <Button variant="secondary" className="flex-1 h-16 text-lg font-bold text-emerald-800 rounded-2xl bg-emerald-100 hover:bg-emerald-50 shadow-none border-0" onClick={() => navigate('/station/registration')}>
                        Về Menu Ghi Danh
                     </Button>
                     <Button className="flex-1 h-16 text-lg font-bold bg-white text-emerald-700 hover:bg-slate-50 shadow-lg rounded-2xl" onClick={() => {
                        setForm({ full_name: '', birth_year: '', gender: null, phone: '' })
                        setCreated(null)
                        setStep('name')
                     }}>
                        <User className="mr-2" /> Đk Người Tiếp Theo
                     </Button>
                  </div>
               </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </PageTransition>
  )
}
