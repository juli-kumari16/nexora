import mongoose from 'mongoose'

const cartItemSchema = new mongoose.Schema(
  {
    itemKey: { type: String, required: true },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    productCode: { type: String, required: true },
    color: { type: String, trim: true, default: 'Standard' },
    variant: { type: String, trim: true, default: 'Standard' },
    quantity: {
      type: Number,
      required: true,
      min: [1, 'Quantity must be at least 1'],
      max: [99, 'Quantity cannot exceed 99 per item'],
    },
  },
  { _id: false }
)

const cartSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    items: [cartItemSchema],
    appliedCouponCode: {
      type: String,
      uppercase: true,
      trim: true,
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

const Cart = mongoose.model('Cart', cartSchema)
export default Cart
