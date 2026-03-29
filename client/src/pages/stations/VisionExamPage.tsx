import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { Eye, Check, ChevronLeft } from 'lucide-react'

import { api } from '../../lib/api'
import { addToSyncQueue } from '../../lib/db'
import { usePatient, useUpdatePatientStation } from '../../hooks/usePatient'

import { PageTransition } from '../../components/ui/PageTransition'
import { Button } from '../../components/ui/Button'
import { Card, CardContent } from '../../components/ui/Card'
import { TouchNumpad } from '../../components/ui/TouchNumpad'
import { PatientCard } from '../../components/shared/PatientCard'
import { StationProgress } from '../../components/shared/StationProgress'

const VA_OPTIONS = ['6/6', '6/9', '6/12', '6/18', '6/24', '6/36', '6/60', 'CF', 'HM', 'PL', 'NPL']

const VA_MAP: Record<string, number> = {
  '6/6': 1.0, '6/9': 0.67, '6/12': 0.5, '6/18': 0.33,
  '6/24': 0.25, '6/36': 0.17, '6/60': 0.1,
  'CF': 0.05, 'HM': 0.02, 'PL': 0.01, 'NPL': 0.0,
}

// Sub-components
function VAGrid({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="text-sm font-bold uppercase tracking-wider text-slate-500">{label}</div>
      <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
        {VA_OPTIONS.map(v => {
          const selected = value === v
          const score = VA_MAP[v]
          let colorClass = score >= 0.5 ? "text-emerald-700 bg-emerald-50 border-emerald-200" :
                           score >= 0.3 ? "text-amber-700 bg-amber-50 border-amber-200" :
                           "text-red-700 bg-red-50 border-red-200"
          
          if (selected) {
            colorClass = score >= 0.5 ? "bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-600/30" :
                         score >= 0.3 ? "bg-amber-600 text-white border-amber-600 shadow-md shadow-amber-600/30" :
                         "bg-red-600 text-white border-red-600 shadow-md shadow-red-600/30"
          }

          return (
            <button 
              key={v} 
              type="button" 
              onClick={() => onChange(selected ? '' : v)}
              className={`h-[56px] rounded-2xl border-2 font-bold text-[15px] transition-all touch-manipulation active:scale-95 ${colorClass}`}
            >
              {v}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function computeGroup(va_r: string, va_l: string, iop_r: string, iop_l: string): number | null {
  const vaR = VA_MAP[va_r]; const vaL = VA_MAP[va_l]
  const vaVals = [vaR, vaL].filter(v => v !== undefined)
  const vaWorse = vaVals.length ? Math.min(...vaVals) : null
  const iopR = iop_r ? parseFloat(iop_r) : null
  const iopL = iop_l ? parseFloat(iop_l) : null
  
  if (iopR !== null && iopR > 21) return 3
  if (iopL !== null && iopL > 21) return 3
  
  if (vaWorse !== null) {
    if (vaWorse >= 0.5) return 1
    if (vaWorse >= 0.3) return 2
    return 3
  }
  return null
}

export function VisionExamPage() {
  const { patientId } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  
  const { data: patient, isLoading: loadingPatient } = usePatient(patientId)
  const mutateStation = useUpdatePatientStation()

  const [form, setForm] = useState({ va_right: '', va_left: '', iop_right: '', iop_left: '', notes: '' })
  const [activeIop, setActiveIop] = useState<'right' | 'left' | null>(null)
  const [saving, setSaving] = useState(false)

  // Sync existing data
  useEffect(() => {
    if (patientId && navigator.onLine) {
      api.get(`/api/exams/${patientId}`).then(res => {
        const d = res.data
        if (d) setForm(prev => ({ ...prev, ...d, notes: d.notes || '' }))
      }).catch(() => {})
    }
  }, [patientId])

  const predictedGroup = computeGroup(form.va_right, form.va_left, form.iop_right, form.iop_left)

  const handleSave = async (autoForward = false) => {
    if (!patientId || !patient) return
    setSaving(true)
    
    // Assign group correctly
    let nextStation = 'refraction' // Default
    if (autoForward && predictedGroup) {
      if (predictedGroup === 1) nextStation = 'consultation' // skip refraction if perfect
      if (predictedGroup === 3) nextStation = 'consultation' // refer to top doctor immediately
    }

    const payload = {
      patient_id: patientId,
      va_right: form.va_right,
      va_left: form.va_left,
      iop_right: form.iop_right ? parseFloat(form.iop_right) : null,
      iop_left: form.iop_left ? parseFloat(form.iop_left) : null,
      notes: form.notes,
      station: 'vision',
      is_completed: autoForward,
      suggestedGroup: predictedGroup
    }
    
    try {
      if (navigator.onLine) {
        await api.post('/api/exams', payload)
        if (autoForward) {
          if (predictedGroup) await api.put(`/api/patients/${patientId}/group`, { groupClassification: predictedGroup })
          await mutateStation.mutateAsync({ patientId, station: nextStation })
        }
      } else {
        await addToSyncQueue('/api/exams', 'POST', payload)
        if (autoForward) {
           if (predictedGroup) await addToSyncQueue(`/api/patients/${patientId}/group`, 'PUT', { groupClassification: predictedGroup })
           await addToSyncQueue(`/api/patients/${patientId}/station`, 'PUT', { station: nextStation })
        }
      }
      queryClient.invalidateQueries({ queryKey: ['exams', patientId] })
      if (autoForward) navigate('/station/vision')
    } catch (e) {
      alert('Lỗi lưu dữ liệu')
    } finally {
      setSaving(false)
    }
  }

  if (loadingPatient) return <div className="p-8 text-center text-slate-500 font-medium">Đang tải hồ sơ...</div>
  if (!patient) return <div className="p-8 text-center text-red-500 font-medium font-bold">Không tìm thấy bệnh nhân</div>

  const isComplete = form.va_right && form.va_left && form.iop_right && form.iop_left

  if (activeIop) {
    return (
      <PageTransition className="fixed inset-0 z-50 bg-slate-100 flex flex-col pt-safe pb-safe">
        <div className="flex bg-white items-center justify-between px-6 py-4 shadow-sm border-b">
          <Button variant="ghost" onClick={() => setActiveIop(null)} className="-ml-3">
             <ChevronLeft /> Quay lại
          </Button>
          <div className="font-bold text-lg text-slate-800">
            Nhãn Áp Mắt {activeIop === 'right' ? 'Phải (P)' : 'Trái (T)'}
          </div>
          <div className="w-20" />
        </div>
        <div className="flex-1 overflow-auto flex flex-col items-center justify-center p-6 gap-8">
           <div className="text-[64px] font-black text-slate-900 h-24 flex items-center justify-center border-b-4 border-slate-200 min-w-[200px]">
              {form[`iop_${activeIop}`]}<span className="text-2xl text-slate-400 ml-2">mmHg</span>
           </div>
           <TouchNumpad 
             value={form[`iop_${activeIop}`]} 
             onChange={(v) => {
               if (v.length > 4) return
               setForm(p => ({ ...p, [`iop_${activeIop}`]: v }))
             }}
             onSubmit={() => setActiveIop(null)}
           />
        </div>
      </PageTransition>
    )
  }

  return (
    <PageTransition className="flex flex-col min-h-screen bg-slate-50 safe-paddings">
      {/* HEADER */}
      <div className="bg-[#6B7D93] text-white px-5 py-4 flex items-center gap-4 sticky top-0 z-10 shadow-sm">
        <Button size="icon" className="bg-white/20 hover:bg-white/30 text-white rounded-xl" onClick={() => navigate('/station/vision')}>
           <ChevronLeft size={28} />
        </Button>
        <div>
          <h1 className="font-bold text-xl">Khám Thị Lực (Tiền Khám)</h1>
          <p className="text-white/80 text-sm font-medium">Nhập VA & Nhãn Áp</p>
        </div>
      </div>

      <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto w-full flex flex-col gap-6 pb-32">
        <PatientCard patient={patient} />
        <StationProgress currentStation="vision" />

        {/* VA Section */}
        <Card className="rounded-[32px] overflow-hidden border-0 shadow-[0_8px_30px_rgba(0,0,0,0.04)]">
          <CardContent className="p-6 sm:p-8 flex flex-col gap-8 pt-8">
            <div className="flex items-center gap-3 border-b pb-4">
              <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center">
                <Eye size={24} />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-slate-800">Thị lực không kính (VA)</h2>
                <p className="text-slate-500 font-medium">Đo bằng bảng Snellen</p>
              </div>
            </div>

            <VAGrid label="Mắt Phải (Right/OD)" value={form.va_right} onChange={v => setForm(p => ({...p, va_right: v}))} />
            <VAGrid label="Mắt Trái (Left/OS)" value={form.va_left} onChange={v => setForm(p => ({...p, va_left: v}))} />
          </CardContent>
        </Card>

        {/* IOP Section */}
        <Card className="rounded-[32px] overflow-hidden border-0 shadow-[0_8px_30px_rgba(0,0,0,0.04)]">
           <CardContent className="p-6 sm:p-8 flex flex-col gap-6 pt-8">
              <div className="flex items-center gap-3 border-b pb-4 mb-2">
                <div className="w-12 h-12 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-black text-xl">
                  mmHg
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-slate-800">Nhãn Áp (IOP)</h2>
                  <p className="text-slate-500 font-medium">Sử dụng tonometer</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                 {[ 
                   { key: 'right', label: 'Mắt Phải (OD)' }, 
                   { key: 'left', label: 'Mắt Trái (OS)' } 
                 ].map(eye => {
                   const val = form[`iop_${eye.key}` as keyof typeof form]
                   const numVal = parseFloat(val)
                   const isHigh = !isNaN(numVal) && numVal > 21
                   
                   return (
                     <div key={eye.key} className="flex flex-col gap-2">
                       <div className="text-sm font-bold uppercase tracking-wider text-slate-500">{eye.label}</div>
                       <button
                         onClick={() => setActiveIop(eye.key as any)}
                         className={`
                           h-[80px] rounded-[20px] border-2 font-bold text-[28px] transition-all touch-manipulation active:scale-[0.97] flex items-center justify-center
                           ${val 
                              ? isHigh ? 'bg-red-50 border-red-200 text-red-600' : 'bg-blue-50 border-blue-200 text-blue-700'
                              : 'bg-slate-50 border-slate-200 text-slate-400 border-dashed'
                           }
                         `}
                       >
                         {val ? <>{val} <span className="text-sm ml-1 opacity-70">mmHg</span></> : 'Nhập số'}
                       </button>
                       {isHigh && <div className="text-xs text-red-600 font-bold mt-1 text-center">⚠ Cao (&gt; 21)</div>}
                     </div>
                   )
                 })}
              </div>
           </CardContent>
        </Card>

      </div>

      {/* FIXED BOTTOM BAR */}
      <div className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-xl border-t p-4 sm:p-6 pb-safe flex justify-between items-center gap-4 z-40">
         <div className="flex flex-col">
            {predictedGroup ? (
               <div className="flex flex-col font-medium">
                 <span className="text-xs text-slate-500 uppercase tracking-widest font-bold">Dự Kiến:</span>
                 <span className={`text-lg font-black ${
                   predictedGroup === 1 ? 'text-emerald-600' : predictedGroup === 2 ? 'text-amber-600' : 'text-red-600'
                 }`}>Nhóm {predictedGroup}</span>
               </div>
            ) : <span className="text-slate-400 font-medium text-sm">Chưa đủ dữ liệu nhóm</span>}
         </div>

         <div className="flex gap-3">
           <Button size="lg" variant="secondary" onClick={() => handleSave(false)} disabled={saving} className="h-16 rounded-2xl px-6 text-[17px]">
             Lưu nháp
           </Button>
           <Button size="lg" className="h-16 rounded-2xl px-8 text-[17px] bg-[#6B7D93] hover:bg-[#5A697B] active:bg-[#4B5867]" 
                   disabled={!isComplete || saving} onClick={() => handleSave(true)}>
             <Check className="mr-2" size={24} /> Hoàn tất
           </Button>
         </div>
      </div>
    </PageTransition>
  )
}
