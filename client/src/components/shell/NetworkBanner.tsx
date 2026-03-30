import { useNetworkStore } from '../../store/network.store'

export function NetworkBanner() {
  const { serverOnline } = useNetworkStore()

  // Only show banner when local station server is unreachable.
  // Internet connectivity is NOT required for this app to function —
  // GCP cloud sync is optional and runs silently in the background.
  if (!serverOnline) {
    return (
      <div
        className="flex items-center justify-center gap-2 py-1.5 px-4 text-xs font-medium animate-fade-in"
        style={{ background: '#FEF2F2', color: '#991B1B', borderBottom: '1px solid #FECACA' }}
      >
        <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse flex-shrink-0" />
        Mất kết nối server cục bộ. Dữ liệu đang lưu offline tạm thời.
      </div>
    )
  }

  return null
}
