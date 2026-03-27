import type { Config } from 'tailwindcss'

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Noto Sans"', '"DM Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        /* ── Station solid colors (DigitEYES style) ── */
        reg:  '#1BA870',   // solid green
        vis:  '#6B7D93',   // solid slate-gray
        refr: '#D4920A',   // solid amber
        cons: '#9055A2',   // solid purple
        pay:  '#E06020',   // solid orange
        done: '#4A8C5C',   // muted green

        /* ── UI palette ── */
        navy:   '#1E2B4A',
        'navy-light': '#2C3E62',
      },
      fontSize: {
        'tile': ['22px', { lineHeight: '1.2', fontWeight: '700' }],
      },
      animation: {
        'fade-in': 'fadeIn 0.15s ease-out',
        'slide-up': 'slideUp 0.2s ease-out',
        'press': 'press 0.1s ease-out',
      },
      keyframes: {
        fadeIn:  { from: { opacity: '0' }, to: { opacity: '1' } },
        slideUp: { from: { opacity: '0', transform: 'translateY(8px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        press:   { '0%,100%': { transform: 'scale(1)' }, '50%': { transform: 'scale(0.95)' } },
      },
    },
  },
  plugins: [],
} satisfies Config
