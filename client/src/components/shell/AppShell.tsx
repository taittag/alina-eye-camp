import React from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useStationStore } from '../../store/station.store'
import { useNetworkStore } from '../../store/network.store'
import { useEventStore } from '../../store/event.store'
import { useNetwork } from '../../hooks/useNetwork'
import { NetworkBanner } from './NetworkBanner'
import { SyncBadge } from './SyncBadge'

interface AppShellProps { children: React.ReactNode }

function BackIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="15 18 9 12 15 6"/>
    </svg>
  )
}

export function AppShell({ children }: AppShellProps) {
  const { currentStation, setStation } = useStationStore()
  const { serverOnline, pendingSyncCount } = useNetworkStore()
  const { activeEvent } = useEventStore()
  const navigate = useNavigate()
  const location = useLocation()
  useNetwork()

  const isHome = location.pathname === '/'
  const isStationRoute = location.pathname.startsWith('/station/')

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'var(--bg)', paddingBottom: 'var(--safe-bot)' }}>

      {/* ── Header bar (dark navy like DigitEYES) ────────── */}
      {!isStationRoute && (
        <header
          className="flex items-center justify-between px-4 gap-3"
          style={{
            background: 'var(--navy)',
            height: 56,
            paddingTop: 'var(--safe-top)',
            flexShrink: 0,
          }}
        >
          {/* Left */}
          <div className="flex items-center gap-2 min-w-0">
            {!isHome && (
              <button
                onClick={() => navigate(-1)}
                className="w-10 h-10 rounded-xl flex items-center justify-center text-white/70 hover:bg-white/10 transition-colors min-h-0"
              >
                <BackIcon />
              </button>
            )}
            <button
              onClick={() => navigate('/')}
              className="flex items-center gap-2.5 min-h-0"
            >
              <span
                className="text-xl w-8 h-8 rounded-lg flex items-center justify-center font-bold text-white"
                style={{ background: 'var(--c-reg)' }}
              >
                👁
              </span>
              <span className="text-white font-bold text-base tracking-wide">Alina Eye Camp</span>
            </button>

            {currentStation && (
              <span
                className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold text-white/90"
                style={{ background: 'rgba(255,255,255,0.12)' }}
              >
                {currentStation.label}
              </span>
            )}
          </div>

          {/* Right */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <SyncBadge count={pendingSyncCount} />

            {/* Station Server status pill */}
            <div
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg"
              style={{ background: 'rgba(255,255,255,0.10)' }}
            >
              <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${serverOnline ? 'bg-green-400' : 'bg-red-400 animate-pulse'}`} />
              <span className={`text-xs font-bold hidden sm:block ${serverOnline ? 'text-green-300' : 'text-red-300'}`}>
                Station Server: {serverOnline ? 'OK' : 'FAILED'}
              </span>
            </div>

            {currentStation && (
              <button
                onClick={() => { setStation(null); navigate('/') }}
                className="px-3 h-9 rounded-xl text-xs font-bold text-white/80 border border-white/20 hover:bg-white/10 transition-colors min-h-0"
              >
                Đổi bàn
              </button>
            )}

            <button
              onClick={() => navigate('/settings')}
              className="w-10 h-10 rounded-xl flex items-center justify-center text-white/70 hover:bg-white/10 transition-colors text-xl min-h-0"
            >
              ⚙
            </button>
          </div>
        </header>
      )}

      <NetworkBanner />

      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
  )
}
