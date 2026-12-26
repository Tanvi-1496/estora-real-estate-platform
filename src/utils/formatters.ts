import type { Property } from '../types'

const API_ORIGIN = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/api\/?$/, '').replace(/\/$/, '')

export function resolveImageUrl(url?: string): string {
  if (!url) return '/images/hero.webp'
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:') || url.startsWith('blob:')) {
    return url
  }
  if (url.startsWith('/uploads/') && API_ORIGIN) {
    return `${API_ORIGIN}${url}`
  }
  return url
}

export function formatMoney(amount: number): string {
  if (amount >= 10000000) return `₹${+(amount / 10000000).toFixed(2)} Cr`
  if (amount >= 100000) return `₹${+(amount / 100000).toFixed(2)} L`
  return `₹${amount.toLocaleString('en-IN')}`
}

export function formatQuote(property: Pick<Property, 'price' | 'listingType'>): string {
  return formatMoney(property.price) + (property.listingType === 'rent' ? ' / mo' : '')
}

export function formatLocation(property: Pick<Property, 'location'>): string {
  return `${property.location.locality}, ${property.location.city}`
}

export function getDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function formatDisplayDate(dateStr: string): string {
  const safe = dateStr.includes('T') ? dateStr : `${dateStr}T12:00:00`
  const d = new Date(safe)
  if (Number.isNaN(d.getTime())) return dateStr
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
}

export function getTomorrowDateKey(): string {
  const d = new Date()
  d.setDate(d.getDate() + 1)
  return getDateKey(d)
}

export function extractApiError(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (error && typeof error === 'object') {
    const axiosErr = error as { response?: { data?: { message?: string } }; message?: string }
    if (axiosErr.response?.data?.message) return axiosErr.response.data.message
    if (axiosErr.message) return axiosErr.message
  }
  return fallback
}
