import mongoose from 'mongoose'

const mediaAssetSchema = new mongoose.Schema(
  {
    imgbbId: { type: String, trim: true, default: '' },
    url: { type: String, required: true, trim: true },
    displayUrl: { type: String, trim: true, default: '' },
    thumbUrl: { type: String, trim: true, default: '' },
    deleteUrl: { type: String, trim: true, default: '' },
    filename: { type: String, trim: true, default: 'nexora-upload' },
    context: { type: String, trim: true, default: 'admin' },
    size: { type: Number, default: 0 },
    width: { type: Number, default: 0 },
    height: { type: Number, default: 0 },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString()
        delete ret.__v
        return ret
      },
    },
  }
)

const MediaAsset = mongoose.model('MediaAsset', mediaAssetSchema)
export default MediaAsset
