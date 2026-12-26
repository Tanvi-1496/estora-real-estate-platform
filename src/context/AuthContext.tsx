import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import type { User } from '../types'
import { authService } from '../services/authService'
import { userService } from '../services/userService'
import { setStoredToken } from '../services/api'

interface AuthContextValue {
  user: User | null
  loading: boolean
  isAuthenticated: boolean
  login: (email: string, password: string) => Promise<User>
  register: (payload: { fullName: string; email: string; phone?: string; password: string }) => Promise<User>
  logout: () => Promise<void>
  refreshUser: () => Promise<void>
  setUser: (user: User | null) => void
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  const refreshUser = useCallback(async () => {
    try {
      const current = await userService.getMe()
      setUser(current)
    } catch {
      setUser(null)
      setStoredToken(null)
    }
  }, [])

  useEffect(() => {
    let active = true
    userService
      .getMe()
      .then((current) => {
        if (active) setUser(current)
      })
      .catch(() => {
        if (active) {
          setUser(null)
          setStoredToken(null)
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const res = await authService.login({ email, password })
    setUser(res.user)
    return res.user
  }, [])

  const register = useCallback(
    async (payload: { fullName: string; email: string; phone?: string; password: string }) => {
      const res = await authService.register(payload)
      setUser(res.user)
      return res.user
    },
    []
  )

  const logout = useCallback(async () => {
    await authService.logout()
    setUser(null)
    toast.success('Signed out successfully.')
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        refreshUser,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return ctx
}
