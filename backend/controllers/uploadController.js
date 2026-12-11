import MediaAsset from '../models/MediaAsset.js'
import ApiError from '../utils/ApiError.js'
import asyncHandler from '../utils/asyncHandler.js'
import { uploadAndSaveMedia } from '../utils/imgbb.js'

export const uploadImage = asyncHandler(async (req, res) => {
  const { image, imageBase64, dataUrl, imageUrl, name, context } = req.body
  const payload = image || imageBase64 || dataUrl || imageUrl

  if (!payload || !String(payload).trim()) {
    throw new ApiError(400, 'Please select an image file or provide an image payload.')
  }

  const { uploaded, media } = await uploadAndSaveMedia({
    image: payload,
    name: name || 'nexora-upload',
    context: context || (req.user?.role === 'admin' ? 'admin' : 'user'),
    userId: req.user?._id || null,
  })

  res.status(201).json({
    success: true,
    message: 'Image uploaded to ImgBB and saved in MongoDB.',
    url: uploaded.url,
    thumbUrl: uploaded.thumbUrl,
    deleteUrl: uploaded.deleteUrl,
    media,
  })
})

export const getMediaAssets = asyncHandler(async (_req, res) => {
  const media = await MediaAsset.find().sort({ createdAt: -1 }).limit(60)
  res.json({ success: true, media })
})
