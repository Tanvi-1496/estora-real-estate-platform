import { api } from './api'
import type { AiDiscoveryResponse } from '../types'

export const aiService = {
  async getStatus() {
    const { data } = await api.get<{
      success: boolean
      enabled: boolean
      firecrawlConfigured: boolean
      aiModelConfigured: boolean
      aiProvider: 'gemini' | 'openai' | 'none'
      mode: 'live-ai-firecrawl' | 'ai-ranked-database' | 'database-fallback'
    }>('/ai/status')
    return data
  },

  async discover(
    query: string,
    filters?: {
      city?: string
      maxPrice?: number
      bedrooms?: number
      propertyType?: string
      listingType?: 'sale' | 'rent'
      amenity?: string
    }
  ) {
    const { data } = await api.post<AiDiscoveryResponse & { success: boolean }>('/ai/discover', {
      query,
      filters,
    })
    return data
  },
}
