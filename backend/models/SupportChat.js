import mongoose from 'mongoose'

const chatMessageSchema = new mongoose.Schema(
  {
    sender: {
      type: String,
      enum: ['customer', 'ai', 'human', 'system'],
      required: true,
    },
    senderName: {
      type: String,
      trim: true,
      default: 'NEXORA Support',
    },
    text: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    suggestions: {
      type: [String],
      default: [],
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

const supportChatSchema = new mongoose.Schema(
  {
    sessionId: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    customerName: {
      type: String,
      trim: true,
      default: 'Guest Visitor',
    },
    customerEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
    },
    mode: {
      type: String,
      enum: ['ai', 'human'],
      default: 'ai',
    },
    status: {
      type: String,
      enum: ['open', 'waiting_human', 'active_human', 'resolved'],
      default: 'open',
    },
    assignedAdmin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    assignedAdminName: {
      type: String,
      trim: true,
      default: '',
    },
    messages: {
      type: [chatMessageSchema],
      default: [],
    },
    lastActivityAt: {
      type: Date,
      default: Date.now,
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

const SupportChat = mongoose.model('SupportChat', supportChatSchema)
export default SupportChat
