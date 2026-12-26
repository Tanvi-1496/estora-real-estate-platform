import { api } from './api'
import type { Pagination, Property, PropertyFilters } from '../types'

export const propertyService = {
  async list(filters: Partial<PropertyFilters> & { limit?: number; featured?: boolean }) {
    const params: Record<string, string | number | boolean> = {}
    if (filters.search) params.search = filters.search
    if (filters.city) params.city = filters.city
    if (filters.locality) params.locality = filters.locality
    if (filters.listingType) params.listingType = filters.listingType
    if (filters.propertyType) params.propertyType = filters.propertyType
    if (filters.minPrice) params.minPrice = filters.minPrice
    if (filters.maxPrice) params.maxPrice = filters.maxPrice
    if (filters.bedrooms) params.bedrooms = filters.bedrooms
    if (filters.bathrooms) params.bathrooms = filters.bathrooms
    if (filters.minArea) params.minArea = filters.minArea
    if (filters.maxArea) params.maxArea = filters.maxArea
    if (filters.sort) params.sort = filters.sort
    if (filters.page) params.page = filters.page
    if (filters.limit) params.limit = filters.limit
    if (filters.featured) params.featured = true

    const { data } = await api.get<{
      success: boolean
      properties: Property[]
      pagination: Pagination
    }>('/properties', { params })
    return data
  },

  async getById(id: string) {
    const { data } = await api.get<{
      success: boolean
      property: Property
      similarProperties: Property[]
    }>(`/properties/${id}`)
    return data
  },

  async getMine() {
    const { data } = await api.get<{ success: boolean; properties: Property[] }>('/properties/mine')
    return data.properties
  },

  async create(formData: FormData) {
    const { data } = await api.post<{ success: boolean; message: string; property: Property }>(
      '/properties',
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    )
    return data
  },

  async update(id: string, formData: FormData) {
    const { data } = await api.put<{ success: boolean; message: string; property: Property }>(
      `/properties/${id}`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    )
    return data
  },

  async remove(id: string) {
    const { data } = await api.delete<{ success: boolean; message: string }>(`/properties/${id}`)
    return data
  },
}
