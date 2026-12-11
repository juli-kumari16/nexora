import fs from 'fs'
import path from 'path'

// Sanity check that backend Express app boots cleanly & /api/health returns 200
// and protected / DB-backed endpoints guard cleanly when MONGODB_URI is unconfigured.
import app from '../app.js'

const server = app.listen(0, async () => {
  const { port } = server.address()
  const baseUrl = `http://127.0.0.1:${port}`
  try {
    const healthRes = await fetch(`${baseUrl}/api/health`)
    const healthJson = await healthRes.json()
    console.log('GET /api/health =>', healthRes.status, healthJson)

    const prodRes = await fetch(`${baseUrl}/api/products`)
    const prodJson = await prodRes.json()
    console.log('GET /api/products (without DB URI) =>', prodRes.status, prodJson)

    const notFoundRes = await fetch(`${baseUrl}/api/non-existent-route`)
    const notFoundJson = await notFoundRes.json()
    console.log('GET /api/non-existent-route =>', notFoundRes.status, notFoundJson)

    const ok =
      healthRes.status === 200 &&
      healthJson.success === true &&
      healthJson.server === 'running' &&
      healthJson.database === 'disconnected' &&
      prodRes.status === 503 &&
      notFoundRes.status === 404

    server.close(() => {
      process.exit(ok ? 0 : 1)
    })
  } catch (err) {
    console.error('Smoke test failed:', err)
    server.close(() => process.exit(1))
  }
})
