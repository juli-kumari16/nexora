import Razorpay from 'razorpay'
import ApiError from '../utils/ApiError.js'

const PLACEHOLDER_VALUES = new Set([
  '',
  'your_test_key_id',
  'your_new_test_key_secret',
  'your_key_secret',
  'your_webhook_secret',
  'change_me',
])

const cleanEnv = (value) => String(value || '').trim()

const isPlaceholder = (value) => {
  const normalized = cleanEnv(value).toLowerCase()
  return !normalized || PLACEHOLDER_VALUES.has(normalized)
}

/**
 * Returns normalized Razorpay credentials from environment variables.
 */
export function getRazorpayConfig() {
  return {
    keyId: cleanEnv(process.env.RAZORPAY_KEY_ID),
    keySecret: cleanEnv(process.env.RAZORPAY_KEY_SECRET),
    webhookSecret: cleanEnv(process.env.RAZORPAY_WEBHOOK_SECRET),
  }
}

/**
 * Checks whether Razorpay API key ID and secret are configured with non-placeholder values.
 */
export function isRazorpayConfigured() {
  const { keyId, keySecret } = getRazorpayConfig()
  return !isPlaceholder(keyId) && !isPlaceholder(keySecret)
}

/**
 * Checks whether Razorpay webhook secret is configured with a non-placeholder value.
 */
export function isRazorpayWebhookConfigured() {
  const { webhookSecret } = getRazorpayConfig()
  return !isPlaceholder(webhookSecret)
}

let cachedClient = null
let cachedKeyPair = ''

/**
 * Returns an initialized Razorpay SDK client or throws 503 if keys are missing/placeholder.
 */
export function getRazorpayClient() {
  const { keyId, keySecret } = getRazorpayConfig()
  if (isPlaceholder(keyId) || isPlaceholder(keySecret)) {
    throw new ApiError(
      503,
      'Razorpay payment gateway is not configured on the server yet. Please set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in backend/.env.'
    )
  }

  const nextPair = `${keyId}:${keySecret}`
  if (!cachedClient || cachedKeyPair !== nextPair) {
    cachedClient = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    })
    cachedKeyPair = nextPair
  }

  return cachedClient
}
