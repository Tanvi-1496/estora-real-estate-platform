import mongoose from 'mongoose'
import type { Request, Response } from 'express'
import {
  Property,
  type FurnishingType,
  type IPropertyImage,
  type PropertyStatus,
  type PropertyType,
} from '../models/Property.js'
import type { AuthenticatedRequest } from '../middleware/auth.js'
import { AppError } from '../utils/AppError.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { deleteImage, uploadImages } from '../services/imageService.js'

function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export const listProperties = asyncHandler(async (req: Request, res: Response) => {
  const q = req.query as Record<string, string | undefined>
  const filter: Record<string, unknown> = { status: q.status || 'active' }

  const search = (q.search || q.q || '').trim()
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i')
    filter.$or = [
      { title: rx },
      { 'location.city': rx },
      { 'location.locality': rx },
      { 'location.address': rx },
      { description: rx },
    ]
  }

  if (q.city && q.city.trim()) {
    filter['location.city'] = new RegExp(escapeRegex(q.city.trim()), 'i')
  }
  if (q.locality && q.locality.trim()) {
    filter['location.locality'] = new RegExp(escapeRegex(q.locality.trim()), 'i')
  }

  if (q.listingType && ['sale', 'rent'].includes(q.listingType.toLowerCase())) {
    filter.listingType = q.listingType.toLowerCase()
  }

  if (q.propertyType && q.propertyType.trim()) {
    filter.propertyType = q.propertyType.trim()
  }

  if (q.featured === 'true') {
    filter.featured = true
  }

  const minPrice = q.minPrice ? Number(q.minPrice) : NaN
  const maxPrice = q.maxPrice ? Number(q.maxPrice) : NaN
  if (!Number.isNaN(minPrice) || !Number.isNaN(maxPrice)) {
    const priceRange: Record<string, number> = {}
    if (!Number.isNaN(minPrice) && minPrice >= 0) priceRange.$gte = minPrice
    if (!Number.isNaN(maxPrice) && maxPrice > 0) priceRange.$lte = maxPrice
    if (Object.keys(priceRange).length) filter.price = priceRange
  }

  const bedrooms = q.bedrooms ? Number(q.bedrooms) : NaN
  if (!Number.isNaN(bedrooms) && bedrooms >= 0) {
    filter.bedrooms = { $gte: bedrooms }
  }

  const bathrooms = q.bathrooms ? Number(q.bathrooms) : NaN
  if (!Number.isNaN(bathrooms) && bathrooms >= 0) {
    filter.bathrooms = { $gte: bathrooms }
  }

  const minArea = q.minArea ? Number(q.minArea) : NaN
  const maxArea = q.maxArea ? Number(q.maxArea) : NaN
  if (!Number.isNaN(minArea) || !Number.isNaN(maxArea)) {
    const areaRange: Record<string, number> = {}
    if (!Number.isNaN(minArea) && minArea >= 0) areaRange.$gte = minArea
    if (!Number.isNaN(maxArea) && maxArea > 0) areaRange.$lte = maxArea
    if (Object.keys(areaRange).length) filter.area = areaRange
  }

  const page = Math.max(1, Number(q.page) || 1)
  const limit = Math.min(50, Math.max(1, Number(q.limit) || 9))
  const skip = (page - 1) * limit

  let sortOption: Record<string, 1 | -1> = { featured: -1, createdAt: -1 }
  switch ((q.sort || 'recommended').toLowerCase()) {
    case 'newest':
      sortOption = { createdAt: -1 }
      break
    case 'price_asc':
    case 'price-low':
      sortOption = { price: 1 }
      break
    case 'price_desc':
    case 'price-high':
      sortOption = { price: -1 }
      break
    default:
      sortOption = { featured: -1, createdAt: -1 }
  }

  const [properties, total] = await Promise.all([
    Property.find(filter)
      .sort(sortOption)
      .skip(skip)
      .limit(limit)
      .populate('owner', 'fullName email phone profileImage'),
    Property.countDocuments(filter),
  ])

  res.status(200).json({
    success: true,
    properties,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      hasNextPage: page * limit < total,
      hasPrevPage: page > 1,
    },
  })
})

export const getMyProperties = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const properties = await Property.find({ owner: req.user!._id }).sort({ createdAt: -1 })
  res.status(200).json({
    success: true,
    properties,
  })
})

export const getPropertyById = asyncHandler(async (req: Request, res: Response) => {
  const id = String(req.params.id)
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid property ID.', 400)
  }

  const property = await Property.findById(id).populate('owner', 'fullName email phone profileImage')
  if (!property) {
    throw new AppError('Property not found.', 404)
  }

  const similarProperties = await Property.find({
    _id: { $ne: property._id },
    status: 'active',
    $or: [
      { 'location.city': property.location.city },
      { propertyType: property.propertyType },
    ],
  })
    .sort({ featured: -1, createdAt: -1 })
    .limit(3)

  res.status(200).json({
    success: true,
    property,
    similarProperties,
  })
})

export const createProperty = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const body = req.body as {
    title: string
    description: string
    propertyType: PropertyType
    listingType: 'sale' | 'rent'
    price: number
    maintenance?: number
    negotiable?: boolean
    city: string
    locality: string
    address: string
    pincode: string
    bedrooms?: number
    bathrooms?: number
    area: number
    furnishing?: FurnishingType
    floor?: string
    parking?: string
    amenities?: string[]
    featured?: boolean
    status?: PropertyStatus
    imageUrls?: IPropertyImage[]
  }

  const files = (req.files as Express.Multer.File[] | undefined) || []
  const preExisting = body.imageUrls || []

  if (files.length + preExisting.length > 4) {
    throw new AppError('A property can have a maximum of 4 images.', 400)
  }

  const uploaded = files.length ? await uploadImages(files, 'estora/properties') : []
  const images: IPropertyImage[] = [...preExisting, ...uploaded].slice(0, 4)

  try {
    const property = await Property.create({
      title: body.title,
      description: body.description,
      propertyType: body.propertyType,
      listingType: body.listingType,
      price: body.price,
      maintenance: body.maintenance || 0,
      negotiable: Boolean(body.negotiable),
      location: {
        city: body.city,
        locality: body.locality,
        address: body.address,
        pincode: body.pincode,
      },
      bedrooms: body.bedrooms ?? 0,
      bathrooms: body.bathrooms ?? 0,
      area: body.area,
      furnishing: body.furnishing || 'Semi-furnished',
      floor: body.floor || 'Not applicable',
      parking: body.parking || 'None',
      amenities: body.amenities || [],
      images,
      featured: Boolean(body.featured && req.user!.role === 'admin'),
      status: body.status || 'active',
      owner: req.user!._id,
    })

    res.status(201).json({
      success: true,
      message: 'Property listed successfully.',
      property,
    })
  } catch (error) {
    // Clean up orphaned uploads if DB save fails
    await Promise.allSettled(uploaded.map((img) => deleteImage(img.fileId)))
    throw error
  }
})

export const updateProperty = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const id = String(req.params.id)
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid property ID.', 400)
  }

  const property = await Property.findById(id)
  if (!property) {
    throw new AppError('Property not found.', 404)
  }

  const isOwner = property.owner.toString() === req.user!._id.toString()
  if (!isOwner && req.user!.role !== 'admin') {
    throw new AppError('You do not have permission to edit this property.', 403)
  }

  const body = req.body as Record<string, unknown> & {
    keepImages?: IPropertyImage[]
    removeFileIds?: string[]
  }

  const files = (req.files as Express.Multer.File[] | undefined) || []
  const currentImages = property.images.map((img) => ({ url: img.url, fileId: img.fileId }))

  let retainedImages: IPropertyImage[]
  if (Array.isArray(body.keepImages)) {
    retainedImages = body.keepImages
  } else if (Array.isArray(body.removeFileIds) && body.removeFileIds.length > 0) {
    const removeSet = new Set(body.removeFileIds)
    retainedImages = currentImages.filter((img) => !img.fileId || !removeSet.has(img.fileId))
  } else {
    retainedImages = currentImages
  }

  if (retainedImages.length + files.length > 4) {
    throw new AppError('A property can have a maximum of 4 images.', 400)
  }

  const uploaded = files.length ? await uploadImages(files, 'estora/properties') : []
  const removedImages = currentImages.filter(
    (orig) => !retainedImages.some((kept) => kept.url === orig.url)
  )

  const scalarFields = [
    'title',
    'description',
    'propertyType',
    'listingType',
    'price',
    'maintenance',
    'negotiable',
    'bedrooms',
    'bathrooms',
    'area',
    'furnishing',
    'floor',
    'parking',
    'amenities',
    'status',
  ] as const

  for (const key of scalarFields) {
    if (body[key] !== undefined) {
      property.set(key, body[key])
    }
  }

  if (body.city !== undefined) property.location.city = String(body.city)
  if (body.locality !== undefined) property.location.locality = String(body.locality)
  if (body.address !== undefined) property.location.address = String(body.address)
  if (body.pincode !== undefined) property.location.pincode = String(body.pincode)

  property.images = [...retainedImages, ...uploaded].slice(0, 4)

  try {
    await property.save()
  } catch (error) {
    await Promise.allSettled(uploaded.map((img) => deleteImage(img.fileId)))
    throw error
  }

  if (removedImages.length > 0) {
    await Promise.allSettled(removedImages.map((img) => deleteImage(img.fileId)))
  }

  res.status(200).json({
    success: true,
    message: 'Property updated successfully.',
    property,
  })
})

export const deleteProperty = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const id = String(req.params.id)
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid property ID.', 400)
  }

  const property = await Property.findById(id)
  if (!property) {
    throw new AppError('Property not found.', 404)
  }

  const isOwner = property.owner.toString() === req.user!._id.toString()
  if (!isOwner && req.user!.role !== 'admin') {
    throw new AppError('You do not have permission to delete this property.', 403)
  }

  const imageFileIds = property.images.map((img) => img.fileId).filter(Boolean) as string[]
  await property.deleteOne()

  if (imageFileIds.length > 0) {
    await Promise.allSettled(imageFileIds.map((fileId) => deleteImage(fileId)))
  }

  res.status(200).json({
    success: true,
    message: 'Property deleted successfully.',
  })
})
