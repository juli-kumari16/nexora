import dotenv from 'dotenv'
import app from './app.js'
import connectDB from './config/db.js'

dotenv.config({ path: new URL('./.env', import.meta.url) })

const PORT = Number(process.env.PORT) || 5001

const startServer = async () => {
  try {
    await connectDB()
  } catch (err) {
    console.warn(
      `\n[NEXORA Backend Notice] Could not connect to MongoDB yet: ${err.message}`
    )
    console.warn(
      'Update MONGODB_URI in backend/.env and restart the server cleanly.\n'
    )
  }

  app.listen(PORT, () => {
    console.log(`NEXORA backend server listening on http://localhost:${PORT}`)
  })
}

startServer()
