import dotenv from 'dotenv'
import mongoose from 'mongoose'
import { fileURLToPath } from 'url'
import path from 'path'
import connectDB from '../config/db.js'
import User from '../models/User.js'

dotenv.config({ path: new URL('../.env', import.meta.url) })

export const ensureInitialAdmin = async () => {
  const email = process.env.INITIAL_ADMIN_EMAIL?.trim().toLowerCase()
  const password = process.env.INITIAL_ADMIN_PASSWORD
  const name = process.env.INITIAL_ADMIN_NAME?.trim() || 'NEXORA Admin'

  if (!email || !password || password === 'CHANGE_ME_STRONG_PASSWORD') {
    throw new Error(
      'INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD must be configured in backend/.env before creating the admin user.'
    )
  }

  let admin = await User.findOne({ email }).select('+password')
  if (!admin) {
    admin = await User.create({
      name,
      email,
      password,
      phone: '+91 98200 00001',
      role: 'admin',
      tier: 'Store Administrator',
      joinedAt: '2025-01-01',
      isActive: true,
    })
    console.log(`Initial admin account created cleanly: ${admin.email}`)
    return admin
  }

  if (admin.role !== 'admin') {
    admin.role = 'admin'
    await admin.save()
  }
  console.log(`Initial admin account verified: ${admin.email}`)
  return admin
}

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)

if (isDirectExecution) {
  connectDB()
    .then(async () => {
      await ensureInitialAdmin()
      await mongoose.disconnect()
      process.exit(0)
    })
    .catch(async (err) => {
      console.error('Admin seed failed:', err.message)
      try {
        await mongoose.disconnect()
      } catch {
        // Ignore disconnect error
      }
      process.exit(1)
    })
}
