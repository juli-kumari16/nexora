import Product from '../models/Product.js'
import Category from '../models/Category.js'
import Brand from '../models/Brand.js'
import ApiError from '../utils/ApiError.js'
import asyncHandler from '../utils/asyncHandler.js'
import { isValidObjectId, slugify } from '../utils/sanitize.js'
import { resolveImageList } from '../utils/imgbb.js'

export const findProductByIdentifier = async (identifier) => {
  if (!identifier) return null
  if (isValidObjectId(identifier)) {
    const byId = await Product.findById(identifier)
    if (byId) return byId
  }
  return Product.findOne({
    $or: [{ legacyId: identifier }, { slug: String(identifier).toLowerCase() }],
  })
}

const buildSortStage = (sortKey) => {
  switch (sortKey) {
    case 'popularity':
      return { reviewCount: -1, rating: -1 }
    case 'price-asc':
      return { price: 1 }
    case 'price-desc':
      return { price: -1 }
    case 'newest':
      return { newArrival: -1, createdAt: -1 }
    case 'rating':
      return { rating: -1, reviewCount: -1 }
    case 'discount':
      return { discount: -1 }
    case 'recommended':
    default:
      return { featured: -1, rating: -1, createdAt: 1 }
  }
}

export const getProducts = asyncHandler(async (req, res) => {
  const {
    search,
    category,
    brand,
    minPrice,
    maxPrice,
    inStock,
    featured,
    bestSeller,
    newArrival,
    sort = 'recommended',
    page = '1',
    limit = '100',
  } = req.query

  const filter = { isActive: { $ne: false } }

  if (category && category !== 'all') {
    const cat = String(category).trim().toLowerCase()
    if (cat === 'headphones') {
      filter.category = { $in: ['audio', 'headphones'] }
    } else if (cat === 'wearables') {
      filter.category = { $in: ['smart-watches', 'wearables'] }
    } else {
      filter.category = cat
    }
  }

  if (brand && brand !== 'all') {
    const brands = String(brand)
      .split(',')
      .map((b) => b.trim())
      .filter(Boolean)
    if (brands.length === 1) {
      filter.brand = new RegExp(`^${brands[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i')
    } else if (brands.length > 1) {
      filter.brand = {
        $in: brands.map((b) => new RegExp(`^${b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i')),
      }
    }
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.price = {}
    if (minPrice !== undefined && !Number.isNaN(Number(minPrice))) {
      filter.price.$gte = Number(minPrice)
    }
    if (maxPrice !== undefined && !Number.isNaN(Number(maxPrice))) {
      filter.price.$lte = Number(maxPrice)
    }
  }

  if (inStock === 'true') filter.stock = { $gt: 0 }
  if (featured === 'true') filter.featured = true
  if (bestSeller === 'true') filter.bestSeller = true
  if (newArrival === 'true') filter.newArrival = true

  if (search && String(search).trim()) {
    const regex = new RegExp(
      String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
      'i'
    )
    filter.$or = [
      { name: regex },
      { brand: regex },
      { category: regex },
      { subCategory: regex },
      { description: regex },
    ]
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1)
  const limitNum = Math.min(200, Math.max(1, parseInt(limit, 10) || 100))
  const skip = (pageNum - 1) * limitNum

  const [products, total] = await Promise.all([
    Product.find(filter).sort(buildSortStage(sort)).skip(skip).limit(limitNum),
    Product.countDocuments(filter),
  ])

  res.json({
    success: true,
    count: products.length,
    total,
    page: pageNum,
    pages: Math.ceil(total / limitNum),
    products,
  })
})

export const getProductById = asyncHandler(async (req, res) => {
  const product = await findProductByIdentifier(req.params.id)
  if (!product || product.isActive === false) {
    throw new ApiError(404, 'Product not found.')
  }
  res.json({ success: true, product })
})

export const getProductsByCategory = asyncHandler(async (req, res) => {
  req.query.category = req.params.slug
  return getProducts(req, res)
})

export const getProductsByBrand = asyncHandler(async (req, res) => {
  req.query.brand = req.params.brand
  return getProducts(req, res)
})

export const createProduct = asyncHandler(async (req, res) => {
  const body = req.body
  if (!body.name?.trim() || !body.brand?.trim() || !body.category?.trim() || body.price === undefined) {
    throw new ApiError(400, 'Product name, brand, category, and price are required.')
  }

  const baseSlug = slugify(body.slug || body.name)
  const uniqueSuffix = Date.now().toString(36)
  const existingSlug = await Product.findOne({ slug: baseSlug })
  const finalSlug = existingSlug ? `${baseSlug}-${uniqueSuffix}` : baseSlug

  const categorySlug = String(body.category).trim().toLowerCase()
  const [catDoc, brandDoc] = await Promise.all([
    Category.findOne({ slug: categorySlug }),
    Brand.findOne({ name: new RegExp(`^${String(body.brand).trim()}$`, 'i') }),
  ])

  const price = Math.max(0, Number(body.price))
  const originalPrice = body.originalPrice ? Math.max(price, Number(body.originalPrice)) : price
  const discount =
    body.discount !== undefined
      ? Math.max(0, Math.min(100, Number(body.discount)))
      : originalPrice > price
        ? Math.round(((originalPrice - price) / originalPrice) * 100)
        : 0

  const resolvedImages = Array.isArray(body.images)
    ? await resolveImageList(body.images, baseSlug, req.user?._id)
    : []

  const colors = Array.isArray(body.colors) && body.colors.length > 0
    ? await Promise.all(
        body.colors.map(async (c) => ({
          name: c.name,
          hex: c.hex || c.value || '#101828',
          value: c.value || c.hex || '#101828',
          images: Array.isArray(c.images)
            ? await resolveImageList(c.images, `${baseSlug}-${c.name || 'color'}`, req.user?._id)
            : [],
          ...(c.price !== undefined ? { price: Number(c.price) } : {}),
          ...(c.stock !== undefined ? { stock: Number(c.stock) } : {}),
        }))
      )
    : [{ name: 'Graphite', hex: '#374151', value: '#374151', images: resolvedImages }]

  const product = await Product.create({
    legacyId: body.legacyId || `nx-custom-${uniqueSuffix}`,
    name: String(body.name).trim(),
    slug: finalSlug,
    brand: String(body.brand).trim(),
    brandRef: brandDoc?._id,
    category: categorySlug,
    categoryRef: catDoc?._id,
    subCategory: body.subCategory?.trim() || 'Flagship Series',
    price,
    originalPrice,
    discount,
    stock: Math.max(0, Number(body.stock) || 0),
    badge: body.badge?.trim() || 'New',
    featured: Boolean(body.featured),
    bestSeller: Boolean(body.bestSeller),
    newArrival: body.newArrival !== undefined ? Boolean(body.newArrival) : true,
    description: body.description?.trim() || 'Official NEXORA verified hardware.',
    images: resolvedImages,
    colors,
    variants: Array.isArray(body.variants) && body.variants.length > 0 ? body.variants : ['Standard'],
    variantConfigs: Array.isArray(body.variantConfigs) ? body.variantConfigs : [],
    features:
      Array.isArray(body.features) && body.features.length > 0
        ? body.features
        : ['Official NEXORA verified hardware', '1-Year manufacturer warranty included'],
    specs: body.specs && typeof body.specs === 'object' ? body.specs : {},
  })

  res.status(201).json({
    success: true,
    message: `Added "${product.name}" to catalog.`,
    product,
  })
})

export const updateProduct = asyncHandler(async (req, res) => {
  const product = await findProductByIdentifier(req.params.id)
  if (!product) throw new ApiError(404, 'Product not found.')

  const allowedFields = [
    'name',
    'brand',
    'category',
    'subCategory',
    'price',
    'originalPrice',
    'discount',
    'stock',
    'badge',
    'featured',
    'bestSeller',
    'newArrival',
    'description',
    'images',
    'colors',
    'variants',
    'variantConfigs',
    'features',
    'specs',
    'isActive',
  ]

  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      if (field === 'images' && Array.isArray(req.body.images)) {
        product.images = await resolveImageList(req.body.images, product.slug, req.user?._id)
      } else if (field === 'colors' && Array.isArray(req.body.colors)) {
        product.colors = await Promise.all(
          req.body.colors.map(async (c) => ({
            ...c,
            images: Array.isArray(c.images)
              ? await resolveImageList(c.images, `${product.slug}-${c.name || 'color'}`, req.user?._id)
              : [],
          }))
        )
      } else {
        product[field] = req.body[field]
      }
    }
  }

  if (req.body.category) {
    const catDoc = await Category.findOne({ slug: String(req.body.category).toLowerCase() })
    if (catDoc) product.categoryRef = catDoc._id
  }
  if (req.body.brand) {
    const brandDoc = await Brand.findOne({
      name: new RegExp(`^${String(req.body.brand).trim()}$`, 'i'),
    })
    if (brandDoc) product.brandRef = brandDoc._id
  }

  await product.save()
  res.json({
    success: true,
    message: 'Product updated successfully.',
    product,
  })
})

export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await findProductByIdentifier(req.params.id)
  if (!product) throw new ApiError(404, 'Product not found.')

  await product.deleteOne()
  res.json({ success: true, message: 'Product deleted from catalog.' })
})
