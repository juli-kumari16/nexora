import dotenv from 'dotenv'
import fs from 'fs'
import path from 'path'
import vm from 'vm'
import { fileURLToPath } from 'url'

dotenv.config({ path: new URL('../.env', import.meta.url) })

import connectDB from '../config/db.js'
import { ensureInitialAdmin } from './createAdmin.js'
import User from '../models/User.js'
import Address from '../models/Address.js'
import Category from '../models/Category.js'
import Brand from '../models/Brand.js'
import Product from '../models/Product.js'
import Coupon from '../models/Coupon.js'
import Order from '../models/Order.js'
import Review from '../models/Review.js'
import StoreConfig from '../models/StoreConfig.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const FRONTEND_DATA_DIR = path.resolve(__dirname, '../../nexora/src/data')

const makeKeyProxy = () =>
  new Proxy(
    {},
    {
      get(_target, prop) {
        return typeof prop === 'string' ? prop : ''
      },
    }
  )

const slugify = (text = '') =>
  String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')

const evaluateFrontendDataModule = (filename, extraScope = {}) => {
  const raw = fs.readFileSync(path.join(FRONTEND_DATA_DIR, filename), 'utf8')
  const stripped = raw
    .replace(/^import\s+.*?from\s+['"][^'"]+['"]\s*$/gm, '')
    .replace(/\bexport\s+const\s+/g, 'const ')

  const moduleExports = {}
  const exportedNames = [...stripped.matchAll(/^const\s+([A-Z0-9_]+)\s*=/gm)].map((m) => m[1])
  const footer = `\nmodule.exports = { ${exportedNames.join(', ')} };`

  const sandbox = {
    module: { exports: moduleExports },
    PRODUCT_IMAGES: makeKeyProxy(),
    BANNER_IMAGES: makeKeyProxy(),
    CATEGORY_IMAGES: makeKeyProxy(),
    ...extraScope,
  }
  vm.runInNewContext(stripped + footer, sandbox)
  return sandbox.module.exports
}

const seedDatabase = async () => {
  await connectDB()

  const { BRANDS } = evaluateFrontendDataModule('brands.js')
  const { CATEGORIES, CATEGORY_DETAILS } = evaluateFrontendDataModule('categories.js')
  const { INITIAL_PRODUCTS, INITIAL_BANNERS, INITIAL_REVIEWS } =
    evaluateFrontendDataModule('products.js')

  console.log('Clearing existing seed collections...')
  await Promise.all([
    User.deleteMany({}),
    Address.deleteMany({}),
    Category.deleteMany({}),
    Brand.deleteMany({}),
    Product.deleteMany({}),
    Coupon.deleteMany({}),
    Order.deleteMany({}),
    Review.deleteMany({}),
    StoreConfig.deleteMany({}),
  ])

  const adminUser = await ensureInitialAdmin()
  const customerUser = await User.create({
    name: 'Arjun Mehta',
    email: 'arjun.mehta@nexora.tech',
    password: 'Customer@123',
    phone: '+91 98204 51290',
    role: 'customer',
    tier: 'NEXORA Plus Member',
    joinedAt: '2025-06-14',
  })

  await Address.create([
    {
      user: customerUser._id,
      label: 'Home',
      name: 'Arjun Mehta',
      phone: '+91 98204 51290',
      addressLine: '402 Horizon Residency, Indiranagar 100 Feet Road',
      city: 'Bengaluru',
      state: 'Karnataka',
      pinCode: '560038',
      isDefault: true,
    },
    {
      user: customerUser._id,
      label: 'Studio Office',
      name: 'Arjun Mehta',
      phone: '+91 98204 51290',
      addressLine: '9th Floor, Orion Tech Park, Outer Ring Road',
      city: 'Bengaluru',
      state: 'Karnataka',
      pinCode: '560103',
      isDefault: false,
    },
  ])

  const brandDocs = await Brand.insertMany(
    BRANDS.map((b) => ({
      slug: b.id,
      name: b.name,
      tagline: b.tagline,
      established: b.established,
      monogram: b.monogram,
    }))
  )
  const brandMap = new Map(brandDocs.map((b) => [b.name.toLowerCase(), b._id]))

  const categoryDocs = await Category.insertMany(
    CATEGORIES.map((c) => ({
      slug: c.slug,
      name: c.name,
      shortName: c.shortName,
      description: c.description,
      bannerTag: c.bannerTag,
      accent: CATEGORY_DETAILS[c.slug]?.accent || '',
      image: c.image,
      countLabel: c.countLabel,
    }))
  )
  const catMap = new Map(categoryDocs.map((c) => [c.slug.toLowerCase(), c._id]))

  const productDocs = await Product.insertMany(
    INITIAL_PRODUCTS.map((p) => ({
      legacyId: p.id,
      name: p.name,
      slug: `${slugify(p.name)}-${p.id}`,
      brand: p.brand,
      brandRef: brandMap.get(p.brand.toLowerCase()),
      category: p.category,
      categoryRef: catMap.get(p.category.toLowerCase()),
      subCategory: p.subCategory,
      price: p.price,
      originalPrice: p.originalPrice,
      discount: p.discount,
      rating: p.rating,
      reviewCount: p.reviewCount,
      stock: p.stock,
      badge: p.badge,
      featured: p.featured,
      bestSeller: p.bestSeller,
      newArrival: p.newArrival,
      description: p.description,
      images: p.images,
      colors: p.colors,
      variants: p.variants,
      features: p.features,
      specs: p.specs,
    }))
  )
  const productMap = new Map(productDocs.map((p) => [p.legacyId, p]))

  await Coupon.insertMany([
    {
      code: 'NEXORA10',
      type: 'percent',
      value: 10,
      maxDiscount: 15000,
      minOrder: 1000,
      label: '10% off (up to ₹15,000)',
    },
    {
      code: 'TECH500',
      type: 'flat',
      value: 500,
      minOrder: 4999,
      label: '₹500 off orders above ₹4,999',
    },
    {
      code: 'WELCOME15',
      type: 'percent',
      value: 15,
      maxDiscount: 5000,
      minOrder: 2000,
      label: '15% off first order (up to ₹5,000)',
    },
  ])

  const pAudio01 = productMap.get('nx-audio-01')
  const pPhone01 = productMap.get('nx-phone-01')
  const pAcc01 = productMap.get('nx-acc-01')
  const pWatch01 = productMap.get('nx-watch-01')

  await Order.insertMany([
    {
      orderId: 'NX-84921',
      user: customerUser._id,
      customerName: 'Arjun Mehta',
      email: 'arjun.mehta@nexora.tech',
      phone: '+91 98204 51290',
      status: 'Out for Delivery',
      paymentMethod: 'UPI',
      paymentStatus: 'Paid',
      subtotal: 26990,
      discount: 2699,
      shipping: 0,
      total: 24291,
      date: '2026-11-28',
      address: {
        name: 'Arjun Mehta',
        phone: '+91 98204 51290',
        addressLine: '402 Horizon Residency, Indiranagar 100 Feet Road',
        city: 'Bengaluru',
        state: 'Karnataka',
        pinCode: '560038',
      },
      statusHistory: [
        { status: 'Order Placed', note: 'Order received' },
        { status: 'Confirmed', note: 'Confirmed' },
        { status: 'Shipped', note: 'Dispatched from hub' },
        { status: 'Out for Delivery', note: 'Out for local delivery' },
      ],
      items: [
        {
          product: pAudio01._id,
          productId: 'nx-audio-01',
          name: pAudio01.name,
          brand: pAudio01.brand,
          image: 'sonyWh1000xm5Black',
          color: 'Midnight Black',
          variant: 'Standard Edition',
          price: 26990,
          quantity: 1,
          lineTotal: 26990,
        },
      ],
    },
    {
      orderId: 'NX-84710',
      user: customerUser._id,
      customerName: 'Arjun Mehta',
      email: 'arjun.mehta@nexora.tech',
      phone: '+91 98204 51290',
      status: 'Delivered',
      paymentMethod: 'Debit / Credit Card',
      paymentStatus: 'Paid',
      subtotal: 129399,
      discount: 0,
      shipping: 0,
      total: 129399,
      date: '2026-11-14',
      address: {
        name: 'Arjun Mehta',
        phone: '+91 98204 51290',
        addressLine: '9th Floor, Orion Tech Park, Outer Ring Road',
        city: 'Bengaluru',
        state: 'Karnataka',
        pinCode: '560103',
      },
      statusHistory: [
        { status: 'Order Placed', note: 'Order received' },
        { status: 'Delivered', note: 'Delivered to recipient' },
      ],
      items: [
        {
          product: pPhone01._id,
          productId: 'nx-phone-01',
          name: pPhone01.name,
          brand: pPhone01.brand,
          image: 'iphone16ProDesertTitanium',
          color: 'Desert Titanium',
          variant: '256GB',
          price: 119900,
          quantity: 1,
          lineTotal: 119900,
        },
        {
          product: pAcc01._id,
          productId: 'nx-acc-01',
          name: pAcc01.name,
          brand: pAcc01.brand,
          image: 'keychronK2Pro',
          color: 'Carbon Slate',
          variant: 'Brown Tactile',
          price: 9499,
          quantity: 1,
          lineTotal: 9499,
        },
      ],
    },
    {
      orderId: 'NX-84502',
      customerName: 'Riya Kapoor',
      email: 'riya.kapoor@example.com',
      phone: '+91 98112 34098',
      status: 'Processing',
      paymentMethod: 'UPI',
      paymentStatus: 'Paid',
      subtotal: 44900,
      discount: 500,
      shipping: 0,
      total: 44400,
      date: '2026-10-22',
      address: {
        name: 'Riya Kapoor',
        phone: '+91 98112 34098',
        addressLine: '21B Golf Links, Lodhi Road',
        city: 'New Delhi',
        state: 'Delhi',
        pinCode: '110003',
      },
      statusHistory: [
        { status: 'Order Placed', note: 'Order received' },
        { status: 'Processing', note: 'Packing order' },
      ],
      items: [
        {
          product: pWatch01._id,
          productId: 'nx-watch-01',
          name: pWatch01.name,
          brand: pWatch01.brand,
          image: 'appleWatchS10JetBlack',
          color: 'Jet Black',
          variant: '46mm GPS',
          price: 44900,
          quantity: 1,
          lineTotal: 44900,
        },
      ],
    },
  ])

  const reviewDocs = INITIAL_REVIEWS.map((rev) => {
    const prod = productMap.get(rev.productId)
    return {
      product: prod._id,
      productId: rev.productId,
      productName: rev.productName,
      customerName: rev.customerName,
      role: rev.role,
      rating: rev.rating,
      comment: rev.comment,
      date: rev.date,
      verified: rev.verified,
    }
  })
  await Review.insertMany(reviewDocs)

  await StoreConfig.create({
    key: 'default',
    announcement: INITIAL_BANNERS.announcement,
    heroSlides: INITIAL_BANNERS.heroSlides,
    promoBanner: INITIAL_BANNERS.promoBanner,
  })

  console.log(
    `Seeded cleanly: ${brandDocs.length} brands, ${categoryDocs.length} categories, ${productDocs.length} products, 2 users (admin: ${adminUser.email}, customer: ${customerUser.email}), 3 coupons, 3 orders, ${reviewDocs.length} reviews.`
  )
  process.exit(0)
}

seedDatabase().catch((err) => {
  console.error('Seed failed:', err.message)
  process.exit(1)
})
