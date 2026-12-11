let razorpayLoadPromise = null

/**
 * Dynamically ensures Razorpay Standard Checkout SDK (`window.Razorpay`) is loaded.
 */
export function loadRazorpayScript() {
  if (typeof window !== 'undefined' && typeof window.Razorpay === 'function') {
    return Promise.resolve(true)
  }

  if (razorpayLoadPromise) {
    return razorpayLoadPromise
  }

  razorpayLoadPromise = new Promise((resolve) => {
    const existing = document.querySelector('script[src*="checkout.razorpay.com/v1/checkout.js"]')
    if (existing) {
      if (typeof window.Razorpay === 'function') {
        resolve(true)
        return
      }
      existing.addEventListener('load', () => resolve(typeof window.Razorpay === 'function'), {
        once: true,
      })
      existing.addEventListener('error', () => {
        razorpayLoadPromise = null
        resolve(false)
      }, { once: true })
      return
    }

    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.async = true
    script.onload = () => resolve(typeof window.Razorpay === 'function')
    script.onerror = () => {
      razorpayLoadPromise = null
      resolve(false)
    }
    document.body.appendChild(script)
  })

  return razorpayLoadPromise
}
