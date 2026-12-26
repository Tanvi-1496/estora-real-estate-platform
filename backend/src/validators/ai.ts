import { z } from 'zod'

export const aiDiscoverSchema = z.object({
  query: z.string().trim().min(5, 'Describe what you are looking for in at least 5 characters.').max(500),
  filters: z
    .object({
      city: z.string().trim().optional(),
      maxPrice: z.coerce.number().positive().optional(),
      bedrooms: z.coerce.number().int().min(0).max(20).optional(),
      propertyType: z.string().trim().optional(),
      listingType: z.enum(['sale', 'rent']).optional(),
      amenity: z.string().trim().optional(),
    })
    .optional(),
})
