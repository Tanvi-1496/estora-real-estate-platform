import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import { useAuth } from './AuthContext'
import { userService } from '../services/userService'
import { extractApiError } from '../utils/formatters'

interface FavoritesContextValue {
  favoriteIds: string[]
  isSaved: (propertyId: string) => boolean
  toggleFavorite: (propertyId: string) => Promise<void>
  loading: boolean
}

const FavoritesContext = createContext<FavoritesContextValue | undefined>(undefined)

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const { user, isAuthenticated } = useAuth()
  const [favoriteIds, setFavoriteIds] = useState<string[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (isAuthenticated && user?.favorites) {
      setFavoriteIds(user.favorites.map((id) => String(id)))
    } else if (!isAuthenticated) {
      setFavoriteIds([])
    }
  }, [isAuthenticated, user])

  const isSaved = useCallback((propertyId: string) => favoriteIds.includes(propertyId), [favoriteIds])

  const toggleFavorite = useCallback(
    async (propertyId: string) => {
      if (!isAuthenticated) {
        toast.info('Please sign in to save properties to your account.')
        return
      }
      setLoading(true)
      const currentlySaved = favoriteIds.includes(propertyId)
      try {
        const updated = currentlySaved
          ? await userService.removeFavorite(propertyId)
          : await userService.addFavorite(propertyId)
        setFavoriteIds(updated)
        toast.success(currentlySaved ? 'Removed from saved properties.' : 'Added to saved properties.')
      } catch (error) {
        toast.error(extractApiError(error, 'Could not update saved properties.'))
      } finally {
        setLoading(false)
      }
    },
    [favoriteIds, isAuthenticated]
  )

  return (
    <FavoritesContext.Provider value={{ favoriteIds, isSaved, toggleFavorite, loading }}>
      {children}
    </FavoritesContext.Provider>
  )
}

export function useFavorites() {
  const ctx = useContext(FavoritesContext)
  if (!ctx) {
    throw new Error('useFavorites must be used within a FavoritesProvider')
  }
  return ctx
}
