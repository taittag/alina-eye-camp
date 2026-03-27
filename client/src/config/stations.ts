export interface Station {
  id: string
  label: string
  icon: string
  accentColor: string     // hex for inline styles
  accentBg: string        // tailwind bg class
  accentText: string      // tailwind text class
  accentBorder: string    // tailwind border class
  // Legacy compat
  color: string
  bgColor: string
  route: string
  description: string
}

export const STATIONS: Station[] = [
  {
    id: 'registration',
    label: 'Đăng ký',
    icon: '🪪',
    accentColor: '#147366',
    accentBg: 'bg-reg-50',
    accentText: 'text-reg-700',
    accentBorder: 'border-reg-200',
    color: 'text-reg-700',
    bgColor: 'bg-reg-50 border-reg-200',
    route: '/station/registration',
    description: 'Đăng ký bệnh nhân & cấp thẻ QR',
  },
  {
    id: 'vision',
    label: 'Tiền khám',
    icon: '👁',
    accentColor: '#CA8A04',
    accentBg: 'bg-vis-50',
    accentText: 'text-vis-700',
    accentBorder: 'border-vis-200',
    color: 'text-vis-700',
    bgColor: 'bg-vis-50 border-vis-200',
    route: '/station/vision',
    description: 'Kiểm tra thị lực & nhãn áp',
  },
  {
    id: 'refraction',
    label: 'Khám kính',
    icon: '🔭',
    accentColor: '#D97706',
    accentBg: 'bg-refr-50',
    accentText: 'text-refr-700',
    accentBorder: 'border-refr-200',
    color: 'text-refr-700',
    bgColor: 'bg-refr-50 border-refr-200',
    route: '/station/refraction',
    description: 'Đo khúc xạ SPH / CYL / AXIS',
  },
  {
    id: 'consultation',
    label: 'Tư vấn',
    icon: '🩺',
    accentColor: '#7C3AED',
    accentBg: 'bg-cons-50',
    accentText: 'text-cons-700',
    accentBorder: 'border-cons-200',
    color: 'text-cons-700',
    bgColor: 'bg-cons-50 border-cons-200',
    route: '/station/consultation',
    description: 'Tư vấn & phân loại nhóm',
  },
  {
    id: 'payment',
    label: 'Thu ngân',
    icon: '💳',
    accentColor: '#2563EB',
    accentBg: 'bg-pay-50',
    accentText: 'text-pay-700',
    accentBorder: 'border-pay-200',
    color: 'text-pay-700',
    bgColor: 'bg-pay-50 border-pay-200',
    route: '/station/payment',
    description: 'Thanh toán & nhận kính',
  },
]

export const HOME_TILES = [
  ...STATIONS,
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: '📊',
    accentColor: '#5C5650',
    accentBg: 'bg-sand-50',
    accentText: 'text-sand-700',
    accentBorder: 'border-sand-200',
    color: 'text-sand-700',
    bgColor: 'bg-sand-100 border-sand-200',
    route: '/dashboard',
    description: 'Thống kê tổng quan',
  },
  {
    id: 'participants',
    label: 'Bệnh nhân',
    icon: '👥',
    accentColor: '#5C5650',
    accentBg: 'bg-sand-50',
    accentText: 'text-sand-700',
    accentBorder: 'border-sand-200',
    color: 'text-sand-700',
    bgColor: 'bg-sand-100 border-sand-200',
    route: '/patients',
    description: 'Danh sách bệnh nhân',
  },
  {
    id: 'import',
    label: 'Import',
    icon: '📥',
    accentColor: '#5C5650',
    accentBg: 'bg-sand-50',
    accentText: 'text-sand-700',
    accentBorder: 'border-sand-200',
    color: 'text-sand-700',
    bgColor: 'bg-sand-100 border-sand-200',
    route: '/import',
    description: 'Nhập danh sách Excel',
  },
]

export function getStation(id: string): Station | undefined {
  return STATIONS.find(s => s.id === id)
}
