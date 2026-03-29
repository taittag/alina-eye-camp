export const uiColor = {
  pageBg: 'var(--bg)',
  surface: '#FFFFFF',
  borderSubtle: '#E5E7EB',
  borderMuted: '#D1D5DB',
  textPrimary: '#111827',
  textMuted: '#6B7280',

  primary: 'var(--c-reg)',
  stationVision: 'var(--c-vis)',
  stationRefraction: 'var(--c-refr)',
  stationConsultation: 'var(--c-cons)',
  stationPayment: 'var(--c-pay)',

  successBg: '#EDFAF5',
  dangerBg: '#FEF2F2',
  dangerBorder: '#FECACA',
  dangerText: '#B91C1C',

  overlay: 'rgba(0,0,0,0.50)',
} as const

export const uiGradient = {
  hero: 'linear-gradient(135deg, #1E2B4A 0%, #2C3E62 100%)',
  registrationHeader: 'linear-gradient(135deg, #1BA870 0%, #13916A 100%)',
} as const

export const uiRadius = {
  card: 16,
  control: 12,
  pill: 999,
} as const

export const uiShadow = {
  card: '0 2px 8px rgba(0,0,0,0.06)',
  cardSoft: '0 2px 6px rgba(0,0,0,0.08)',
  tile: '0 3px 10px rgba(0,0,0,0.12)',
} as const

export const uiBorder = {
  card: `1px solid ${uiColor.borderSubtle}`,
  danger: `2px solid ${uiColor.dangerBorder}`,
} as const
