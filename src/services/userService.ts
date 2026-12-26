import { api, setStoredToken } from './api'
import type { DashboardSummary, Property, User } from '../types'

export const userService = {
  async getMe() {
    const { data } = await api.get<{ success: boolean; user: User }>('/users/me')
    return data.user
  },

  async updateProfile(formData: FormData) {
    const { data } = await api.put<{ success: boolean; message: string; user: User }>(
      '/users/profile',
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } }
    )
    return data
  },

  async changePassword(currentPassword: string, newPassword: string) {
    const { data } = await api.put<{ success: boolean; message: string; token: string }>(
      '/users/change-password',
      { currentPassword, newPassword }
    )
    if (data.token) setStoredToken(data.token)
    return data
  },

  async getFavorites() {
    const { data } = await api.get<{ success: boolean; favorites: Property[] }>('/users/favorites')
    return data.favorites
  },

  async addFavorite(propertyId: string) {
    const { data } = await api.post<{ success: boolean; favoriteIds: string[] }>(
      `/users/favorites/${propertyId}`
    )
    return data.favoriteIds
  },

  async removeFavorite(propertyId: string) {
    const { data } = await api.delete<{ success: boolean; favoriteIds: string[] }>(
      `/users/favorites/${propertyId}`
    )
    return data.favoriteIds
  },

  async getDashboard() {
    const { data } = await api.get<DashboardSummary & { success: boolean }>('/users/dashboard')
    return data
  },
}
