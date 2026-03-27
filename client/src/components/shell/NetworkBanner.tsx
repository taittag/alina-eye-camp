import { useNetworkStore } from '../../store/network.store'

export function NetworkBanner() {
  const { serverOnline, internetOnline } = useNetworkStore()

  if (!serverOnline) {
    return (
      <div
        className="flex items-center justify-center gap-2 py-2 px-4 text-xs font-medium animate-fade-in"
        style={{ background: '#FEF2F2', color: '#991B1B', borderBottom: '1px solid #FECACA' }}
      >
        <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse-dot flex-shrink-0" />
        Mất kết nối server — Dữ liệu lưu offline, tự đồng bộ khi kết nối lại
      </div>
    )
  }

  if (!internetOnline) {
    return (
      <div
        className="flex items-center justify-center gap-2 py-2 px-4 text-xs font-medium animate-fade-in"
        style={{ background: '#FFFBEB', color: '#92400E', borderBottom: '1px solid #FDE68A' }}
      >
        <span className="w-1.5 h-1.5 rounded-full bg-yellow-500 flex-shrink-0" />
        Không có internet — Chỉ hoạt động trong mạng nội bộ, cloud sync tạm dừng
      </div>
    )
  }

  return null
}
