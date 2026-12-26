import type { FurnishingType, PropertyFilters, PropertyType } from '../types'

export const CITIES = ['Mumbai', 'Pune', 'Bengaluru', 'Hyderabad', 'Delhi NCR'] as const

export const PROPERTY_TYPES: PropertyType[] = [
  'Apartment',
  'Villa',
  'Independent House',
  'Plot',
  'Penthouse',
]

export const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  Apartment: 'Apartments',
  Villa: 'Villas',
  'Independent House': 'Independent Houses',
  Plot: 'Plots',
  Penthouse: 'Penthouses',
}

export const FURNISHING_TYPES: FurnishingType[] = [
  'Unfurnished',
  'Semi-furnished',
  'Fully furnished',
  'Not applicable',
]

export const AMENITIES_OPTIONS = [
  'Balcony',
  'Covered parking',
  'Metro connectivity',
  'Gym',
  'Swimming pool',
  'Private garden',
  'Near IT parks',
  'Sea-facing',
  'Lake views',
  'Gated community',
  'Paved access',
] as const

export const TIME_SLOTS = ['10:00 AM', '11:30 AM', '2:00 PM', '4:30 PM', '6:00 PM'] as const

export const AI_EXAMPLES = [
  'Find a 2 BHK apartment in Mumbai under ₹1.5 Cr near metro connectivity.',
  'I want a spacious family home in Pune with a balcony and parking.',
  'Find a sea-facing apartment in Mumbai with three bedrooms.',
  'Show affordable rental apartments near IT parks in Bengaluru.',
] as const

export const DEFAULT_FILTERS: PropertyFilters = {
  search: '',
  city: '',
  locality: '',
  listingType: '',
  propertyType: '',
  minPrice: '',
  maxPrice: '',
  bedrooms: '',
  bathrooms: '',
  minArea: '',
  maxArea: '',
  sort: 'recommended',
  page: 1,
}

export const ENABLE_AI_HUB = import.meta.env.VITE_ENABLE_AI_HUB !== 'false'

// Shared Figma-exact design utility classes
export const ui = {
  wrap: 'mx-auto w-full max-w-[1440px] px-5 sm:px-9 lg:px-[5.55%]',
  panel: 'rounded-xl border border-line bg-white',
  primary:
    'inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-forest px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-deep disabled:opacity-55',
  secondary:
    'inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-forest px-4 py-2 text-sm font-semibold text-forest transition hover:bg-forest/8 disabled:opacity-55',
  iconButton: 'inline-flex size-11 shrink-0 items-center justify-center rounded-full transition hover:bg-forest/10',
  field:
    'min-h-11 w-full min-w-0 rounded-md border border-line bg-white px-3 py-2.5 text-sm text-ink placeholder:text-muted focus:border-forest focus:outline-none',
} as const
