import Category from '../models/Category.js'
import Brand from '../models/Brand.js'
import StoreConfig from '../models/StoreConfig.js'
import ApiError from '../utils/ApiError.js'
import asyncHandler from '../utils/asyncHandler.js'
import { isValidObjectId, slugify } from '../utils/sanitize.js'
import { resolveImageUrl } from '../utils/imgbb.js'

const findCategory = async (identifier) => {
  if (isValidObjectId(identifier)) {
    const byId = await Category.findById(identifier)
    if (byId) return byId
  }
  return Category.findOne({ slug: String(identifier).toLowerCase() })
}

const findBrand = async (identifier) => {
  if (isValidObjectId(identifier)) {
    const byId = await Brand.findById(identifier)
    if (byId) return byId
  }
  return Brand.findOne({ slug: String(identifier).toLowerCase() })
}

export const getCategories = asyncHandler(async (_req, res) => {
  const categories = await Category.find({ isActive: { $ne: false } }).sort({ createdAt: 1 })
  res.json({ success: true, categories })
})

export const createCategory = asyncHandler(async (req, res) => {
  const { name, shortName, slug, description, bannerTag, accent, image, countLabel } = req.body
  if (!name?.trim()) throw new ApiError(400, 'Category name is required.')

  const finalSlug = slugify(slug || name)
  const exists = await Category.findOne({ slug: finalSlug })
  if (exists) throw new ApiError(409, 'Category with this slug already exists.')

  const resolvedImage = await resolveImageUrl(image?.trim() || '', finalSlug, req.user?._id)

  const category = await Category.create({
    slug: finalSlug,
    name: name.trim(),
    shortName: shortName?.trim() || name.trim(),
    description: description?.trim() || 'Curated electronics category.',
    bannerTag: bannerTag?.trim() || '',
    accent: accent?.trim() || '',
    image: resolvedImage,
    countLabel: countLabel?.trim() || 'New Collection',
  })

  res.status(201).json({
    success: true,
    message: `Category "${category.name}" created.`,
    category,
  })
})

export const updateCategory = asyncHandler(async (req, res) => {
  const category = await findCategory(req.params.id)
  if (!category) throw new ApiError(404, 'Category not found.')

  const fields = [
    'name',
    'shortName',
    'description',
    'bannerTag',
    'accent',
    'image',
    'countLabel',
    'isActive',
  ]
  fields.forEach((f) => {
    if (req.body[f] !== undefined) category[f] = req.body[f]
  })
  await category.save()
  res.json({ success: true, message: 'Category updated.', category })
})

export const deleteCategory = asyncHandler(async (req, res) => {
  const category = await findCategory(req.params.id)
  if (!category) throw new ApiError(404, 'Category not found.')
  await category.deleteOne()
  res.json({ success: true, message: 'Category deleted.' })
})

export const getBrands = asyncHandler(async (_req, res) => {
  const brands = await Brand.find({ isActive: { $ne: false } }).sort({ createdAt: 1 })
  res.json({ success: true, brands })
})

export const createBrand = asyncHandler(async (req, res) => {
  const { name, tagline, established, monogram, logo, slug } = req.body
  if (!name?.trim()) throw new ApiError(400, 'Brand name is required.')

  const finalSlug = slugify(slug || name)
  const exists = await Brand.findOne({ $or: [{ slug: finalSlug }, { name: name.trim() }] })
  if (exists) throw new ApiError(409, 'Brand already exists.')

  const resolvedLogo = await resolveImageUrl(logo?.trim() || '', finalSlug, req.user?._id)

  const brand = await Brand.create({
    slug: finalSlug,
    name: name.trim(),
    tagline: tagline?.trim() || 'Authorized Partner',
    established: established?.trim() || 'Official Store',
    monogram: (monogram || name.trim().slice(0, 2)).toUpperCase(),
    logo: resolvedLogo,
  })

  res.status(201).json({
    success: true,
    message: `Brand "${brand.name}" added.`,
    brand,
  })
})

export const updateBrand = asyncHandler(async (req, res) => {
  const brand = await findBrand(req.params.id)
  if (!brand) throw new ApiError(404, 'Brand not found.')

  const fields = ['name', 'tagline', 'established', 'monogram', 'logo', 'isActive']
  fields.forEach((f) => {
    if (req.body[f] !== undefined) brand[f] = req.body[f]
  })
  await brand.save()
  res.json({ success: true, message: 'Brand updated.', brand })
})

export const deleteBrand = asyncHandler(async (req, res) => {
  const brand = await findBrand(req.params.id)
  if (!brand) throw new ApiError(404, 'Brand not found.')
  await brand.deleteOne()
  res.json({ success: true, message: 'Brand deleted.' })
})

export const getStoreConfig = asyncHandler(async (_req, res) => {
  let config = await StoreConfig.findOne({ key: 'default' })
  if (!config) {
    config = await StoreConfig.create({ key: 'default' })
  }
  res.json({ success: true, config })
})

export const updateStoreConfig = asyncHandler(async (req, res) => {
  let config = await StoreConfig.findOne({ key: 'default' })
  if (!config) config = new StoreConfig({ key: 'default' })

  const fields = ['storeName', 'supportEmail', 'announcement', 'heroSlides', 'promoBanner']
  for (const f of fields) {
    if (req.body[f] === undefined) continue
    if (f === 'heroSlides' && Array.isArray(req.body.heroSlides)) {
      config.heroSlides = await Promise.all(
        req.body.heroSlides.map(async (slide, idx) => ({
          ...slide,
          image: await resolveImageUrl(slide.image, `hero-slide-${idx + 1}`, req.user?._id),
        }))
      )
    } else if (f === 'promoBanner' && req.body.promoBanner) {
      config.promoBanner = {
        ...req.body.promoBanner,
        image: await resolveImageUrl(req.body.promoBanner.image, 'promo-banner', req.user?._id),
      }
    } else {
      config[f] = req.body[f]
    }
  }
  await config.save()
  res.json({ success: true, message: 'Store configuration updated.', config })
})
