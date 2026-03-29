import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { FilePlus, QrCode, Users, Activity, Eye, Stethoscope, CreditCard, Settings, BarChart } from 'lucide-react'

import { useStationStore } from '../store/station.store'
import { PageTransition } from '../components/ui/PageTransition'
import { getStation } from '../config/stations'

export function HomePage() {
  const navigate = useNavigate()
  const { setStation } = useStationStore()

  // App-like container grid
  const handleNav = (route: string, stationId?: string | null) => {
    if (stationId) {
      const station = getStation(stationId)
      if (station) setStation(station)
    }
    navigate(route)
  }

  const apps = [
    { label: 'Đăng Ký Mới', icon: FilePlus, color: 'bg-[#1BA870]', route: '/station/registration/new', stationId: 'registration' },
    { label: 'Quét QR', icon: QrCode, color: 'bg-emerald-600', route: '/station/registration', stationId: 'registration' },
    { label: 'Bệnh Nhân', icon: Users, color: 'bg-sky-500', route: '/patients', stationId: null },
    { label: 'Thị Lực', icon: Eye, color: 'bg-[#6B7D93]', route: '/station/vision', stationId: 'vision' },
    { label: 'Khám Kính', icon: Activity, color: 'bg-[#D4920A]', route: '/station/refraction', stationId: 'refraction' },
    { label: 'Tư Vấn', icon: Stethoscope, color: 'bg-[#9055A2]', route: '/station/consultation', stationId: 'consultation' },
    { label: 'Thu Ngân', icon: CreditCard, color: 'bg-[#E06020]', route: '/station/payment', stationId: 'payment' },
    { label: 'Dashboard', icon: BarChart, color: 'bg-slate-700', route: '/dashboard', stationId: null },
    { label: 'Cài Đặt', icon: Settings, color: 'bg-slate-800', route: '/settings', stationId: null },
  ]

  // Time clock layout
  const [time, setTime] = useState(new Date())
  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(t)
  }, [])

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.05
      }
    }
  }

  const itemVariants = {
    hidden: { opacity: 0, y: 30, scale: 0.9 },
    show: { opacity: 1, y: 0, scale: 1, transition: { type: "spring" as const, stiffness: 350, damping: 25 } }
  }

  return (
    <PageTransition className="min-h-[100dvh] bg-[#F0F2F5] relative pb-12 overflow-x-hidden safe-paddings flex flex-col">
      {/* Dynamic Header */}
      <div className="pt-16 pb-12 px-8 flex justify-between items-end max-w-6xl mx-auto w-full">
        <div>
          <h1 className="text-[40px] leading-none font-extrabold text-slate-900 tracking-tight">ALINA EYE CAMP</h1>
          <p className="text-[19px] font-medium text-slate-500 mt-2">Hệ thống quản lý khám lưu động</p>
        </div>
        <div className="text-right pb-1">
          <div className="text-[34px] font-bold text-slate-800 tabular-nums leading-none">
            {time.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
          </div>
          <div className="text-[16px] font-semibold text-slate-500 mt-1">
            {time.toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' })}
          </div>
        </div>
      </div>

      {/* Grid Launcher - iOS iPad Style */}
      <motion.div 
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="px-8 flex-1 w-full max-w-6xl mx-auto"
      >
        <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 gap-x-6 gap-y-12 shrink-0">
          {apps.map((app) => (
            <motion.button
              key={app.label}
              variants={itemVariants}
              onClick={() => handleNav(app.route, app.stationId)}
              className="group flex flex-col items-center gap-4 touch-manipulation focus:outline-none w-full"
            >
              <div className={`
                w-[120px] h-[120px] sm:w-[130px] sm:h-[130px] rounded-[32px] ${app.color} 
                shadow-[0_12px_24px_rgba(0,0,0,0.12)] 
                flex items-center justify-center
                transform transition-all duration-200
                group-active:scale-95 group-active:brightness-90
                group-hover:-translate-y-1 group-hover:shadow-[0_16px_32px_rgba(0,0,0,0.18)]
                border border-white/20
                relative overflow-hidden
              `}>
                <div className="absolute inset-0 bg-gradient-to-tr from-black/10 to-transparent pointer-events-none" />
                <app.icon className="w-[56px] h-[56px] text-white drop-shadow-md z-10" strokeWidth={1.5} />
              </div>
              <span className="text-[17px] font-bold text-slate-700 tracking-tight">
                {app.label}
              </span>
            </motion.button>
          ))}
        </div>
      </motion.div>

    </PageTransition>
  )
}
