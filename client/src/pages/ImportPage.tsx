import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { useEventStore } from '../store/event.store'

interface ImportError {
  row: number
  message: string
}

interface ImportResult {
  success_count: number
  error_count: number
  errors: ImportError[]
}

export function ImportPage() {
  const navigate = useNavigate()
  const { activeEvent } = useEventStore()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [result, setResult] = useState<ImportResult | null>(null)
  const [uploadError, setUploadError] = useState<string | null>(null)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setSelectedFile(file)
      setResult(null)
      setUploadError(null)
    }
  }

  const handleUpload = async () => {
    if (!selectedFile) return
    if (!activeEvent) {
      setUploadError('Chưa chọn sự kiện. Vui lòng chọn sự kiện từ trang chủ.')
      return
    }

    setUploading(true)
    setResult(null)
    setUploadError(null)

    const formData = new FormData()
    formData.append('file', selectedFile)

    try {
      const res = await api.post<ImportResult>(
        `/api/import/patients/${activeEvent.id}`,
        formData,
        {
          headers: { 'Content-Type': 'multipart/form-data' },
          timeout: 60000,
        }
      )
      setResult(res.data)
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e)
      setUploadError(`Import thất bại: ${msg}`)
    } finally {
      setUploading(false)
    }
  }

  const handleReset = () => {
    setSelectedFile(null)
    setResult(null)
    setUploadError(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  return (
    <div className="p-4 max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <button
          onClick={() => navigate(-1)}
          className="text-gray-500 hover:text-gray-700 min-h-0 p-1 text-xl"
        >
          ←
        </button>
        <h1 className="text-2xl font-bold text-gray-900">Import Excel</h1>
      </div>

      {!activeEvent && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-amber-700 mb-4">
          Chưa chọn sự kiện. Vui lòng quay lại trang chủ và chọn sự kiện.
        </div>
      )}

      {/* Upload section */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 mb-4">
        <h2 className="font-bold text-gray-800 mb-4">📥 Tải lên file Excel</h2>

        {/* Drop zone */}
        <div
          className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center cursor-pointer hover:border-sky-400 hover:bg-sky-50 transition-colors"
          onClick={() => fileInputRef.current?.click()}
        >
          <div className="text-5xl mb-3">📊</div>
          {selectedFile ? (
            <div>
              <div className="font-semibold text-gray-800">{selectedFile.name}</div>
              <div className="text-sm text-gray-500 mt-1">
                {(selectedFile.size / 1024).toFixed(1)} KB
              </div>
            </div>
          ) : (
            <div>
              <div className="font-medium text-gray-600">
                Nhấn để chọn file Excel (.xlsx)
              </div>
              <div className="text-sm text-gray-400 mt-1">
                Hỗ trợ định dạng .xlsx
              </div>
            </div>
          )}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx,.xls"
          onChange={handleFileChange}
          className="hidden"
        />

        {/* Action buttons */}
        <div className="flex gap-2 mt-4">
          <button
            onClick={handleUpload}
            disabled={!selectedFile || uploading || !activeEvent}
            className="flex-1 bg-sky-600 hover:bg-sky-700 disabled:opacity-40 text-white py-3 rounded-lg font-medium"
          >
            {uploading ? '⏳ Đang xử lý...' : '📤 Import dữ liệu'}
          </button>
          {selectedFile && (
            <button
              onClick={handleReset}
              className="px-4 py-3 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-lg font-medium"
            >
              Xóa
            </button>
          )}
        </div>

        {/* Instructions */}
        <div className="mt-4 p-3 bg-gray-50 rounded-lg text-xs text-gray-500">
          <div className="font-medium mb-1 text-gray-600">Định dạng cột yêu cầu:</div>
          <div>Họ tên · Ngày sinh · Giới tính · Địa chỉ · Số điện thoại</div>
        </div>
      </div>

      {/* Error */}
      {uploadError && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-600 mb-4">
          ❌ {uploadError}
        </div>
      )}

      {/* Result */}
      {result && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5">
          <h2 className="font-bold text-gray-800 mb-4">📋 Kết quả import</h2>

          <div className="grid grid-cols-2 gap-3 mb-4">
            <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-center">
              <div className="text-3xl font-bold text-green-600">{result.success_count}</div>
              <div className="text-sm text-green-700 mt-1">Thành công</div>
            </div>
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-center">
              <div className="text-3xl font-bold text-red-600">{result.error_count}</div>
              <div className="text-sm text-red-700 mt-1">Lỗi</div>
            </div>
          </div>

          {result.errors.length > 0 && (
            <div>
              <div className="font-medium text-gray-700 mb-2">Chi tiết lỗi:</div>
              <div className="max-h-48 overflow-y-auto flex flex-col gap-1.5">
                {result.errors.map((err, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-3 p-2 bg-red-50 rounded-lg text-sm"
                  >
                    <span className="font-mono text-red-500 shrink-0">
                      Hàng {err.row}
                    </span>
                    <span className="text-red-700">{err.message}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {result.success_count > 0 && (
            <div className="mt-4 p-3 bg-green-50 rounded-lg text-sm text-green-700 font-medium">
              ✅ Import thành công {result.success_count} bệnh nhân vào sự kiện &quot;
              {activeEvent?.name}&quot;
            </div>
          )}
        </div>
      )}
    </div>
  )
}
