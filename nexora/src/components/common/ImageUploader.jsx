import { useRef, useState } from 'react'
import { Upload, Loader2, CheckCircle2, Image as ImageIcon } from 'lucide-react'
import { adminApi, uploadApi } from '../../services/api'
import { useToast } from '../../context/ToastContext'

export default function ImageUploader({
  label = 'Image',
  value = '',
  onChange,
  context = 'admin',
  mode = 'admin',
  placeholder = 'Upload an image or paste ImgBB URL',
}) {
  const inputRef = useRef(null)
  const { showToast } = useToast()
  const [uploading, setUploading] = useState(false)

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file (PNG, JPG, WEBP, GIF).', 'error')
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      showToast('Image size must be 10MB or less.', 'error')
      return
    }

    setUploading(true)
    try {
      const uploader = mode === 'admin' ? adminApi.uploadImage : uploadApi.uploadImage
      const res = await uploader({ file, context })
      if (res?.url) {
        onChange(res.url)
        showToast('Image uploaded to ImgBB cleanly', 'success')
      }
    } catch (err) {
      showToast(err.message || 'Image upload failed', 'error')
    } finally {
      setUploading(false)
    }
  }

  const isImgbbUrl = typeof value === 'string' && /ibb\.co/i.test(value)

  return (
    <div className="space-y-2">
      {label && (
        <div className="flex items-center justify-between gap-2">
          <label className="block text-xs font-semibold text-[#101828]">
            {label}
          </label>
          {isImgbbUrl && (
            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#16A34A]">
              <CheckCircle2 className="h-3 w-3" />
              ImgBB Hosted
            </span>
          )}
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E5E7EB] bg-[#F5F7FA]">
          {value ? (
            <img src={value} alt={label} className="h-full w-full object-contain p-1" />
          ) : (
            <ImageIcon className="h-5 w-5 text-[#98A2B3]" />
          )}
        </div>

        <input
          type="text"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="flex-1 rounded-xl border border-[#E5E7EB] bg-[#F5F7FA] px-3.5 py-2.5 text-sm outline-none focus:border-[#2563EB] focus:bg-white"
        />

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />

        <button
          type="button"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#2563EB]/30 bg-blue-50/70 px-3.5 py-2.5 text-xs font-semibold text-[#2563EB] hover:bg-blue-100/70 disabled:opacity-60 transition-colors"
        >
          {uploading ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Uploading...</span>
            </>
          ) : (
            <>
              <Upload className="h-3.5 w-3.5" />
              <span>Upload Image</span>
            </>
          )}
        </button>
      </div>
    </div>
  )
}
