import Product from '../models/Product.js'
import Coupon from '../models/Coupon.js'
import Order from '../models/Order.js'

const HUMAN_REQUEST_REGEX =
  /\b(human|agent|representative|executive|real person|live person|support team|talk to someone|speak to someone|customer care|call me)\b/i

export const wantsHumanAgent = (text = '') => HUMAN_REQUEST_REGEX.test(text)

const formatINR = (amount) => `₹${Number(amount || 0).toLocaleString('en-IN')}`

export const generateAiReply = async ({ message, user }) => {
  const q = String(message || '').trim()
  const lower = q.toLowerCase()

  // 1. Order tracking / status inquiry
  const orderIdMatch = q.match(/\bNX-\d{4,8}\b/i)
  if (orderIdMatch || /\b(order|track|tracking|delivery|shipped|status|dispatch)\b/i.test(lower)) {
    if (orderIdMatch && user?._id) {
      const targetOrder = await Order.findOne({
        orderId: new RegExp(`^${orderIdMatch[0]}$`, 'i'),
        user: user._id,
      })
      if (targetOrder) {
        return {
          text: `Your order **${targetOrder.orderId}** (Total: ${formatINR(targetOrder.total)}) is currently **${targetOrder.status}**. Payment status: ${targetOrder.paymentStatus} (${targetOrder.paymentMethod}).`,
          suggestions: ['Track another order', 'Return & warranty policy', 'Talk to Human Agent'],
        }
      }
    }

    if (user?._id) {
      const recentOrders = await Order.find({ user: user._id }).sort({ createdAt: -1 }).limit(2)
      if (recentOrders.length > 0) {
        const list = recentOrders
          .map((o) => `• ${o.orderId}: ${o.status} (${formatINR(o.total)})`)
          .join('\n')
        return {
          text: `Here are your latest orders:\n${list}\nYou can view live delivery milestones anytime on the Track Order page.`,
          suggestions: ['Active promo codes', 'Shipping charges', 'Talk to Human Agent'],
        }
      }
      return {
        text: 'You have not placed an order on this account yet. Once you checkout, your live Order ID and delivery milestones will appear in My Orders and Track Order.',
        suggestions: ['Best smartphones', 'Active promo codes', 'Talk to Human Agent'],
      }
    }

    return {
      text: 'To check your personal order status, please sign in to your account or enter your Order ID (like NX-12345) on the Track Order page.',
      suggestions: ['Active promo codes', 'Shipping & delivery time', 'Talk to Human Agent'],
    }
  }

  // 2. Coupons / discounts
  if (/\b(coupon|promo|discount|code|offer|deal)\b/i.test(lower)) {
    const activeCoupons = await Coupon.find({ isActive: true }).limit(4)
    if (activeCoupons.length > 0) {
      const list = activeCoupons
        .map(
          (c) =>
            `• **${c.code}** — ${
              c.type === 'percent' ? `${c.value}% OFF` : `${formatINR(c.value)} OFF`
            } (min order ${formatINR(c.minOrder || 0)})`
        )
        .join('\n')
      return {
        text: `Here are the active NEXORA promo codes you can apply in your Cart:\n${list}`,
        suggestions: ['Best laptops under ₹1,00,000', 'Shipping charges', 'Talk to Human Agent'],
      }
    }
  }

  // 3. Shipping / returns / warranty / payment
  if (/\b(ship|shipping|delivery|free delivery|express)\b/i.test(lower)) {
    return {
      text: 'We offer **FREE Express Shipping** on orders above ₹999 (₹149 flat shipping below ₹999). Most metro orders arrive within 24–48 hours with tamper-sealed packaging.',
      suggestions: ['Return & warranty policy', 'Payment methods', 'Talk to Human Agent'],
    }
  }

  if (/\b(return|refund|replace|warranty|guarantee|exchange|cancel)\b/i.test(lower)) {
    return {
      text: 'All NEXORA electronics include a **7-day replacement guarantee** for manufacturing defects and **1-year official brand warranty**. You can also cancel eligible orders before shipment from My Orders.',
      suggestions: ['Track my order', 'Active promo codes', 'Talk to Human Agent'],
    }
  }

  if (/\b(pay|payment|upi|card|cod|cash on delivery|emi)\b/i.test(lower)) {
    return {
      text: 'NEXORA supports **UPI** (GPay, PhonePe, Paytm), **Debit/Credit Cards** (Visa, Mastercard, RuPay), and **Cash on Delivery (COD)** at checkout.',
      suggestions: ['Active promo codes', 'Shipping & warranty', 'Talk to Human Agent'],
    }
  }

  // 4. Product search / recommendations from live MongoDB catalog
  const categoryKeywords = [
    { match: /\b(phone|iphone|samsung|galaxy|smartphone|mobile|5g)\b/i, category: 'smartphones', label: 'Smartphones' },
    { match: /\b(laptop|macbook|dell|xps|hp|spectre|rog|notebook)\b/i, category: 'laptops', label: 'Laptops' },
    { match: /\b(headphone|earbud|airpod|sony|speaker|jbl|audio|anc)\b/i, category: 'audio', label: 'Audio' },
    { match: /\b(watch|smartwatch|wearable|fitness)\b/i, category: 'wearables', label: 'Wearables' },
    { match: /\b(gaming|ps5|controller|keyboard|mouse|dualsense)\b/i, category: 'gaming', label: 'Gaming' },
    { match: /\b(tablet|ipad|tab)\b/i, category: 'tablets', label: 'Tablets' },
    { match: /\b(charger|cable|hub|magsafe|accessory|accessories)\b/i, category: 'accessories', label: 'Accessories' },
  ]

  const matchedCat = categoryKeywords.find((c) => c.match.test(lower))
  const searchTerms = q
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !['the', 'and', 'for', 'with', 'best', 'price', 'show', 'need', 'want', 'under'].includes(w.toLowerCase()))

  let matchedProducts = []
  if (searchTerms.length > 0) {
    const regexList = searchTerms.slice(0, 3).map((t) => new RegExp(t, 'i'))
    matchedProducts = await Product.find({
      isActive: { $ne: false },
      $or: [
        { name: { $in: regexList } },
        { brand: { $in: regexList } },
        ...(matchedCat ? [{ category: matchedCat.category }] : []),
      ],
    })
      .sort({ isBestSeller: -1, rating: -1 })
      .limit(3)
  } else if (matchedCat) {
    matchedProducts = await Product.find({
      isActive: { $ne: false },
      category: matchedCat.category,
    })
      .sort({ isBestSeller: -1, rating: -1 })
      .limit(3)
  }

  if (matchedProducts.length > 0) {
    const summary = matchedProducts
      .map(
        (p) =>
          `• **${p.name}** — ${formatINR(p.price)} (${
            p.stock > 0 ? `${p.stock} in stock` : 'Out of stock'
          })`
      )
      .join('\n')
    return {
      text: `Here are top matching products from our live catalog:\n${summary}\nYou can select your preferred color & variant directly on the product page.`,
      suggestions: ['Active promo codes', 'Shipping charges', 'Talk to Human Agent'],
    }
  }

  // 5. Greeting or general assistance
  if (/^(hi|hello|hey|namaste|good morning|good evening)\b/i.test(lower)) {
    return {
      text: `Hello${user?.name ? ` ${user.name.split(' ')[0]}` : ''}! Welcome to NEXORA Support. I am your AI assistant — ask me about products, prices, promo codes, shipping, or your order status, or switch to a live Human Agent anytime.`,
      suggestions: ['Track my order', 'Active promo codes', 'Recommend a smartphone', 'Talk to Human Agent'],
    }
  }

  return {
    text: 'I can help you with product recommendations, stock availability, active promo codes, order tracking, shipping, and warranty details. Want to speak with a specialist instead?',
    suggestions: ['Track my order', 'Active promo codes', 'Return & warranty policy', 'Talk to Human Agent'],
  }
}
