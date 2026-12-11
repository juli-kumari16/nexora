import MediaAsset from '../models/MediaAsset.js'
import ApiError from './ApiError.js'

const IMGBB_UPLOAD_ENDPOINT = 'https://api.imgbb.com/1/upload'

export const getImgbbApiKey = () => {
  const key = process.env.IMGBB_API_KEY?.trim()
  if (!key || key === 'YOUR_IMGBB_API_KEY') {
    throw new ApiError(500, 'IMGBB_API_KEY is not configured in backend/.env.')
  }
  return key
}

const stripDataUrlPrefix = (raw = '') => {
  const str = String(raw).trim()
  const match = str.match(/^data:([^;]+);base64,(.+)$/s)
  if (match) {
    return { mimeType: match[1], base64: match[2].replace(/\s/g, '') }
  }
  return { mimeType: '', base64: str }
}

export const uploadToImgbb = async ({ image, name = 'nexora-image' }) => {
  const apiKey = getImgbbApiKey()
  if (!image || !String(image).trim()) {
    throw new ApiError(400, 'Image payload is required for ImgBB upload.')
  }

  const raw = String(image).trim()
  const isRemoteUrl = /^https?:\/\//i.test(raw)
  const payloadValue = isRemoteUrl ? raw : stripDataUrlPrefix(raw).base64

  if (!payloadValue) {
    throw new ApiError(400, 'Invalid image data provided.')
  }

  const form = new FormData()
  form.append('image', payloadValue)
  if (name && String(name).trim()) {
    form.append('name', String(name).trim().slice(0, 80))
  }

  const response = await fetch(`${IMGBB_UPLOAD_ENDPOINT}?key=${encodeURIComponent(apiKey)}`, {
    method: 'POST',
    body: form,
  })

  let result
  try {
    result = await response.json()
  } catch {
    result = null
  }

  if (!response.ok || !result?.success || !result?.data?.url) {
    const errMsg =
      result?.error?.message || `ImgBB upload failed with status ${response.status}`
    throw new ApiError(502, errMsg)
  }

  return {
    imgbbId: result.data.id || '',
    url: result.data.display_url || result.data.url,
    directUrl: result.data.url,
    thumbUrl: result.data.thumb?.url || result.data.display_url || result.data.url,
    deleteUrl: result.data.delete_url || '',
    width: Number(result.data.width) || 0,
    height: Number(result.data.height) || 0,
    size: Number(result.data.size) || 0,
  }
}

export const uploadAndSaveMedia = async ({
  image,
  name = 'nexora-upload',
  context = 'admin',
  userId = null,
}) => {
  const uploaded = await uploadToImgbb({ image, name })
  const media = await MediaAsset.create({
    imgbbId: uploaded.imgbbId,
    url: uploaded.url,
    displayUrl: uploaded.directUrl,
    thumbUrl: uploaded.thumbUrl,
    deleteUrl: uploaded.deleteUrl,
    filename: String(name || 'nexora-upload').trim(),
    context,
    size: uploaded.size,
    width: uploaded.width,
    height: uploaded.height,
    uploadedBy: userId || null,
  })
  return { uploaded, media }
}

// Automatically uploads any raw data:image/... base64 URI to ImgBB before persisting in MongoDB
export const resolveImageUrl = async (value, nameHint = 'nexora-asset', userId = null) => {
  if (!value || typeof value !== 'string') return value
  const trimmed = value.trim()
  if (/^data:image\/[a-z0-9.+-]+;base64,/i.test(trimmed)) {
    const { uploaded } = await uploadAndSaveMedia({
      image: trimmed,
      name: nameHint,
      context: 'auto-resolve',
      userId,
    })
    return uploaded.url
  }
  return trimmed
}

export const resolveImageList = async (list, nameHint = 'nexora-asset', userId = null) => {
  if (!Array.isArray(list)) return []
  return Promise.all(list.map((item, i) => resolveImageUrl(item, `${nameHint}-${i + 1}`, userId)))
}
