import { api, setStoredToken } from './api'
import type { User } from '../types'

interface AuthResponse {
  success: boolean
  message: string
  token: string
  user: User
}

export const authService = {
  async register(payload: { fullName: string; email: string; phone?: string; password: string }): Promise<AuthResponse> {
    const { data } = await api.post<AuthResponse>('/auth/register', payload)
    if (data.token) setStoredToken(data.token)
    return data
  },

  async login(payload: { email: string; password: string }): Promise<AuthResponse> {
    const { data } = await api.post<AuthResponse>('/auth/login', payload)
    if (data.token) setStoredToken(data.token)
    return data
  },

  async logout(): Promise<void> {
    try {
      await api.post('/auth/logout')
    } finally {
      setStoredToken(null)
    }
  },

  async forgotPassword(email: string): Promise<{ success: boolean; message: string; emailSent: boolean; devResetToken?: string }> {
    const { data } = await api.post('/auth/forgot-password', { email })
    return data
  },

  async resetPassword(token: string, password: string): Promise<AuthResponse> {
    const { data } = await api.post<AuthResponse>('/auth/reset-password', { token, password })
    if (data.token) setStoredToken(data.token)
    return data
  },
}
