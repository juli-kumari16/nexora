import mongoose from 'mongoose'

const colorVariantSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    hex: { type: String, trim: true, default: '#101828' },
    value: { type: String, trim: true, default: '#101828' },
    images: [{ type: String, trim: true }],
    price: { type: Number, min: 0 },
    stock: { type: Number, min: 0 },
  },
  { _id: false }
)

const storageVariantSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    price: { type: Number, min: 0, required: true },
    originalPrice: { type: Number, min: 0 },
    stock: { type: Number, min: 0 },
    sku: { type: String, trim: true },
  },
  { _id: false }
)

const productSchema = new mongoose.Schema(
  {
    legacyId: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
    },
    slug: {
      type: String,
      required: [true, 'Product slug is required'],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    brand: {
      type: String,
      required: [true, 'Product brand is required'],
      trim: true,
      index: true,
    },
    brandRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Brand',
    },
    category: {
      type: String,
      required: [true, 'Product category slug is required'],
      lowercase: true,
      trim: true,
      index: true,
    },
    categoryRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
    },
    subCategory: {
      type: String,
      trim: true,
      default: 'Flagship Series',
    },
    price: {
      type: Number,
      required: [true, 'Product price is required'],
      min: [0, 'Price cannot be negative'],
    },
    originalPrice: {
      type: Number,
      min: [0, 'Original price cannot be negative'],
    },
    discount: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    rating: {
      type: Number,
      min: 0,
      max: 5,
      default: 4.5,
    },
    reviewCount: {
      type: Number,
      min: 0,
      default: 0,
    },
    stock: {
      type: Number,
      required: true,
      min: [0, 'Stock cannot be negative'],
      default: 0,
    },
    badge: {
      type: String,
      trim: true,
      default: '',
    },
    featured: { type: Boolean, default: false, index: true },
    bestSeller: { type: Boolean, default: false, index: true },
    newArrival: { type: Boolean, default: false, index: true },
    description: {
      type: String,
      required: [true, 'Product description is required'],
      trim: true,
    },
    images: [{ type: String, trim: true }],
    colors: [colorVariantSchema],
    variants: [{ type: String, trim: true }],
    variantConfigs: [storageVariantSchema],
    features: [{ type: String, trim: true }],
    specs: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret.legacyId || ret._id.toString()
        ret.mongoId = ret._id.toString()
        delete ret.__v
        return ret
      },
    },
  }
)

productSchema.index({ name: 'text', brand: 'text', category: 'text', description: 'text' })

const Product = mongoose.model('Product', productSchema)
export default Product
