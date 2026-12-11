import mongoose from 'mongoose'

const brandSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      required: [true, 'Brand slug is required'],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Brand name is required'],
      unique: true,
      trim: true,
    },
    tagline: {
      type: String,
      trim: true,
      default: 'Authorized Partner',
    },
    established: {
      type: String,
      trim: true,
      default: 'Official Store',
    },
    monogram: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: 4,
      default: '',
    },
    logo: {
      type: String,
      trim: true,
      default: '',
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
        ret.id = ret.slug || ret._id.toString()
        delete ret.__v
        return ret
      },
    },
  }
)

const Brand = mongoose.model('Brand', brandSchema)
export default Brand
