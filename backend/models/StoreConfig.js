import mongoose from 'mongoose'

const storeConfigSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: 'default',
    },
    storeName: { type: String, default: 'NEXORA' },
    supportEmail: { type: String, default: 'support@nexora.tech' },
    announcement: {
      type: String,
      default:
        'Free Express Shipping on orders above ₹999 · Use code NEXORA10 for 10% OFF · 100% Genuine Tech Warranty',
    },
    heroSlides: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
    promoBanner: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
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

const StoreConfig = mongoose.model('StoreConfig', storeConfigSchema)
export default StoreConfig
