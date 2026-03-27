import { getServerUrl } from '../../config/server'

interface QRCodeDisplayProps {
  patientId: string
  patientCode: string
  fullName: string
}

export function QRCodeDisplay({ patientId, patientCode, fullName }: QRCodeDisplayProps) {
  const imgSrc = `${getServerUrl()}/api/qr/${patientId}`

  return (
    <div className="flex flex-col items-center gap-3 p-4 bg-white rounded-xl border border-gray-200">
      <img
        src={imgSrc}
        alt={`QR Code for ${patientCode}`}
        className="w-48 h-48 object-contain"
      />
      <div className="text-center">
        <div className="font-mono text-sm font-bold">{patientCode}</div>
        <div className="text-gray-600 text-sm">{fullName}</div>
      </div>
      <button
        onClick={() => window.print()}
        className="w-full bg-sky-500 hover:bg-sky-600 text-white py-3 rounded-lg font-medium"
      >
        🖨️ In thẻ
      </button>
    </div>
  )
}
