export type PropertyType = 'Apartment' | 'Villa' | 'Independent House' | 'Plot' | 'Penthouse'
export type ListingType = 'sale' | 'rent'
export type PropertyStatus = 'active' | 'draft' | 'sold' | 'rented'
export type FurnishingType = 'Unfurnished' | 'Semi-furnished' | 'Fully furnished' | 'Not applicable'
export type AppointmentStatus = 'pending' | 'confirmed' | 'cancelled'

export interface PropertyImage {
  url: string
  fileId?: string
}

export interface PropertyLocation {
  city: string
  locality: string
  address: string
  pincode: string
}

export interface OwnerSummary {
  _id: string
  fullName: string
  email: string
  phone?: string
  profileImage?: string
}

export interface Property {
  _id: string
  title: string
  description: string
  propertyType: PropertyType
  listingType: ListingType
  price: number
  maintenance: number
  negotiable: boolean
  location: PropertyLocation
  bedrooms: number
  bathrooms: number
  area: number
  furnishing: FurnishingType
  floor: string
  parking: string
  amenities: string[]
  images: PropertyImage[]
  featured: boolean
  owner: string | OwnerSummary
  status: PropertyStatus
  createdAt: string
  updatedAt: string
}

export interface User {
  _id: string
  fullName: string
  email: string
  phone: string
  profileImage: string
  role: 'user' | 'admin'
  favorites: string[]
  isEmailVerified: boolean
  createdAt: string
  updatedAt: string
}

export interface Appointment {
  _id: string
  property: Property | string | null
  user?: string | null
  guestName: string
  guestEmail: string
  guestPhone: string
  appointmentDate: string
  appointmentTime: string
  notes?: string
  status: AppointmentStatus
  createdAt: string
  updatedAt: string
}

export interface Pagination {
  total: number
  page: number
  limit: number
  totalPages: number
  hasNextPage: boolean
  hasPrevPage: boolean
}

export interface PropertyFilters {
  search: string
  city: string
  locality: string
  listingType: '' | ListingType
  propertyType: '' | PropertyType
  minPrice: string
  maxPrice: string
  bedrooms: string
  bathrooms: string
  minArea: string
  maxArea: string
  sort: 'recommended' | 'newest' | 'price_asc' | 'price_desc'
  page: number
}

export interface DashboardActivity {
  id: string
  type: 'appointment' | 'listing'
  title: string
  subtitle: string
  date: string
}

export interface DashboardSummary {
  stats: {
    totalListings: number
    activeListings: number
    upcomingAppointments: number
    completedAppointments: number
    savedProperties: number
  }
  recentActivity: DashboardActivity[]
  listings: Property[]
  appointments: Appointment[]
  favorites: Property[]
}

export interface AiDiscoveryResult {
  id: string
  title: string
  city: string
  locality: string
  address: string
  price: number
  listingType: ListingType
  propertyType: string
  bedrooms: number
  bathrooms: number
  area: number
  images: string[]
  amenities: string[]
  matchScore: number
  matchReason: string
  source: 'estora-database' | 'web-firecrawl'
  sourceUrl?: string
  sourceLabel: string
  propertyData?: Property
}

export interface AiDiscoveryResponse {
  query: string
  preferences: {
    city?: string
    locality?: string
    maxPrice?: number
    bedrooms?: number
    propertyType?: string
    listingType?: ListingType
    amenities: string[]
  }
  mode: 'live-ai-firecrawl' | 'ai-ranked-database' | 'database-fallback'
  notice?: string
  providers: {
    firecrawlConfigured: boolean
    aiModelConfigured: boolean
    aiProvider: 'gemini' | 'openai' | 'none'
  }
  results: AiDiscoveryResult[]
}
