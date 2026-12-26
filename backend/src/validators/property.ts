import { z } from 'zod'
import { FURNISHING_TYPES, LISTING_TYPES, PROPERTY_STATUSES, PROPERTY_TYPES } from '../models/Property.js'

const stringToBoolean = z
  .union([z.boolean(), z.string()])
  .optional()
  .transform((v) => v === true || v === 'true' || v === '1')

const stringToStringArray = z
  .union([z.array(z.string()), z.string()])
  .optional()
  .transform((val): string[] => {
    if (!val) return []
    if (Array.isArray(val)) return val.map((s) => s.trim()).filter(Boolean)
    const trimmed = val.trim()
    if (!trimmed) return []
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed)
        if (Array.isArray(parsed)) return parsed.map((x) => String(x).trim()).filter(Boolean)
      } catch {
        // Fallback to comma-separated parsing
      }
    }
    return trimmed
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  })

const existingImagesSchema = z
  .union([
    z.array(z.object({ url: z.string().min(1), fileId: z.string().optional() })),
    z.string(),
  ])
  .optional()
  .transform((val) => {
    if (!val) return undefined
    if (Array.isArray(val)) return val
    try {
      const parsed = JSON.parse(val)
      if (Array.isArray(parsed)) {
        return parsed
          .filter((item): item is { url: string; fileId?: string } => Boolean(item && typeof item.url === 'string'))
          .map((item) => ({ url: item.url, ...(item.fileId ? { fileId: String(item.fileId) } : {}) }))
      }
    } catch {
      return undefined
    }
    return undefined
  })

export const createPropertySchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(120),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(3000),
  propertyType: z.enum(PROPERTY_TYPES),
  listingType: z.enum(LISTING_TYPES),
  price: z.coerce.number().positive('Price must be greater than zero'),
  maintenance: z.coerce.number().min(0).optional().default(0),
  negotiable: stringToBoolean,
  city: z.string().trim().min(2, 'City is required').max(60),
  locality: z.string().trim().min(2, 'Locality is required').max(80),
  address: z.string().trim().min(4, 'Address is required').max(200),
  pincode: z.string().trim().regex(/^[1-9]\d{5}$/, 'Enter a valid 6-digit Indian PIN code'),
  bedrooms: z.coerce.number().int().min(0).max(25).optional().default(0),
  bathrooms: z.coerce.number().int().min(0).max(25).optional().default(0),
  area: z.coerce.number().positive('Area must be greater than zero'),
  furnishing: z.enum(FURNISHING_TYPES).optional().default('Semi-furnished'),
  floor: z.string().trim().max(60).optional().default('Not applicable'),
  parking: z.string().trim().max(60).optional().default('None'),
  amenities: stringToStringArray,
  featured: stringToBoolean,
  status: z.enum(PROPERTY_STATUSES).optional().default('active'),
  imageUrls: existingImagesSchema,
})

export const updatePropertySchema = createPropertySchema.partial().extend({
  keepImages: existingImagesSchema,
  removeFileIds: stringToStringArray,
})
