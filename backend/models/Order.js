import mongoose from 'mongoose'

export const ORDER_STATUSES = [
  'Order Placed',
  'Confirmed',
  'Processing',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
]

export const PAYMENT_STATUSES = ['Pending', 'Paid', 'Failed', 'Refunded']

const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    productId: { type: String, required: true },
    name: { type: String, required: true },
    brand: { type: String, default: '' },
    image: { type: String, default: '' },
    color: { type: String, default: 'Standard' },
    variant: { type: String, default: 'Standard' },
    price: { type: Number, required: true, min: 0 },
    originalPrice: { type: Number, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
    lineTotal: { type: Number, required: true, min: 0 },
  },
  { _id: false }
)

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, enum: ORDER_STATUSES, required: true },
    note: { type: String, default: '' },
    updatedAt: { type: Date, default: Date.now },
  },
  { _id: false }
)

const orderSchema = new mongoose.Schema(
  {
    orderId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    customerName: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, required: true, trim: true },
    address: {
      name: { type: String, required: true },
      phone: { type: String, default: '' },
      addressLine: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      pinCode: { type: String, required: true },
    },
    items: {
      type: [orderItemSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'Order must contain at least one item',
      },
    },
    paymentMethod: {
      type: String,
      required: true,
      trim: true,
      default: 'Online Payment',
    },
    paymentGateway: {
      type: String,
      enum: ['razorpay', 'upi', 'cod'],
      default: 'cod',
      index: true,
    },
    upiId: {
      type: String,
      trim: true,
    },
    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: 'Pending',
    },
    paymentVerified: {
      type: Boolean,
      default: false,
      index: true,
    },
    razorpayOrderId: {
      type: String,
      trim: true,
      index: true,
      sparse: true,
    },
    razorpayPaymentId: {
      type: String,
      trim: true,
      index: true,
      sparse: true,
    },
    razorpaySignature: {
      type: String,
      trim: true,
      select: false,
    },
    paidAt: { type: Date },
    failedAt: { type: Date },
    failureReason: { type: String, trim: true },
    webhookEvents: [
      {
        event: { type: String, trim: true },
        paymentId: { type: String, trim: true },
        receivedAt: { type: Date, default: Date.now },
      },
    ],
    status: {
      type: String,
      enum: ORDER_STATUSES,
      default: 'Order Placed',
      index: true,
    },
    statusHistory: [statusHistorySchema],
    couponCode: { type: String, uppercase: true, default: null },
    subtotal: { type: Number, required: true, min: 0 },
    discount: { type: Number, default: 0, min: 0 },
    shipping: { type: Number, default: 0, min: 0 },
    total: { type: Number, required: true, min: 0 },
    date: {
      type: String,
      default: () => new Date().toISOString().split('T')[0],
    },
    cancelledAt: { type: Date },
    cancelReason: { type: String, trim: true },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret.orderId
        ret.mongoId = ret._id.toString()
        delete ret.__v
        return ret
      },
    },
  }
)

const Order = mongoose.model('Order', orderSchema)
export default Order
