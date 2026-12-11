import mongoose from 'mongoose'

let listenersAttached = false

const sanitizeErrorMessage = (message = '') =>
  String(message).replace(/mongodb(\+srv)?:\/\/[^\s]+/gi, '[REDACTED_URI]')

export const getDbStatus = () => {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  }
  return states[mongoose.connection.readyState] || 'unknown'
}

export const isDbConnected = () => mongoose.connection.readyState === 1

const attachConnectionListeners = () => {
  if (listenersAttached) return
  listenersAttached = true

  mongoose.connection.on('reconnected', () => {
    console.log('MongoDB reconnected cleanly.')
  })

  mongoose.connection.on('disconnected', () => {
    console.warn('MongoDB disconnected.')
  })

  mongoose.connection.on('error', (err) => {
    console.error('MongoDB runtime connection error:', sanitizeErrorMessage(err?.message))
  })
}

const connectDB = async () => {
  const uri = process.env.MONGODB_URI

  if (!uri || uri === 'YOUR_MONGODB_CONNECTION_STRING' || !uri.trim()) {
    const err = new Error(
      'MONGODB_URI is missing or still set to placeholder in backend/.env. Please provide a valid MongoDB connection string.'
    )
    console.error('MongoDB initial connection failed:', err.message)
    throw err
  }

  attachConnectionListeners()

  try {
    mongoose.set('strictQuery', true)
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
    })
    console.log(`MongoDB connected cleanly: ${conn.connection.host}`)
    return conn
  } catch (error) {
    console.error('MongoDB initial connection failed:', sanitizeErrorMessage(error?.message))
    throw error
  }
}

export default connectDB
