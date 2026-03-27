import { useEffect, useRef, useState } from 'react'
import { Html5Qrcode } from 'html5-qrcode'

interface QRScannerProps {
  onScan: (result: string) => void
  onError?: (error: string) => void
}

export function QRScanner({ onScan, onError }: QRScannerProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const scannerRef = useRef<Html5Qrcode | null>(null)
  const [scanning, setScanning] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const scannerId = 'qr-scanner-container'
    if (!containerRef.current) return

    const scanner = new Html5Qrcode(scannerId)
    scannerRef.current = scanner

    scanner
      .start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        (decodedText) => {
          onScan(decodedText)
        },
        () => {
          // Per-frame decode errors are expected; suppress them
        }
      )
      .then(() => setScanning(true))
      .catch(err => {
        const msg = 'Không thể mở camera: ' + String(err)
        setError(msg)
        onError?.(msg)
      })

    return () => {
      const s = scannerRef.current
      if (s && s.isScanning) {
        s.stop().catch(() => {})
      }
    }
  }, [onScan, onError])

  return (
    <div className="relative">
      <div
        id="qr-scanner-container"
        ref={containerRef}
        className="w-full rounded-xl overflow-hidden"
      />
      {error && (
        <div className="text-red-500 text-sm mt-2 p-3 bg-red-50 rounded-lg">{error}</div>
      )}
      {!scanning && !error && (
        <div className="flex items-center justify-center h-64 bg-gray-100 rounded-xl">
          <span className="text-gray-500">Đang khởi động camera...</span>
        </div>
      )}
    </div>
  )
}
