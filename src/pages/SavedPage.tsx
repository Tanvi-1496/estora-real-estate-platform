import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Property } from '../types'
import { useAuth } from '../context/AuthContext'
import { useFavorites } from '../context/FavoritesContext'
import { userService } from '../services/userService'
import { Heading } from '../components/common/Heading'
import { PropertyCard } from '../components/property/PropertyCard'
import { PropertyGridSkeleton } from '../components/common/Skeleton'
import { Empty } from '../components/common/Empty'
import { usePageMeta } from '../hooks/usePageMeta'
import { ui } from '../utils/constants'

export function SavedPage() {
  usePageMeta('Saved Properties', 'Review the homes you shortlisted on ESTORA.')
  const { isAuthenticated } = useAuth()
  const { favoriteIds } = useFavorites()
  const [properties, setProperties] = useState<Property[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!isAuthenticated) {
      setProperties([])
      return
    }
    let active = true
    setLoading(true)
    userService
      .getFavorites()
      .then((items) => {
        if (active) setProperties(items)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [isAuthenticated, favoriteIds])

  return (
    <div className={`${ui.wrap} py-12`}>
      <div className="mb-6">
        <Heading tag="YOUR SHORTLIST" title="Saved properties" />
      </div>

      {!isAuthenticated ? (
        <Empty
          title="Sign in to view your shortlist"
          text="Your saved homes are synced securely to your ESTORA account across devices."
          action={
            <Link to="/login" className={ui.primary}>
              Sign In
            </Link>
          }
        />
      ) : loading ? (
        <PropertyGridSkeleton count={3} />
      ) : properties.length === 0 ? (
        <Empty
          title="Your shortlist starts here"
          text="Save a home using the heart icon and it will appear here."
          action={
            <Link to="/properties" className={ui.secondary}>
              Explore properties
            </Link>
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {properties.map((p) => (
            <PropertyCard key={p._id} property={p} />
          ))}
        </div>
      )}
    </div>
  )
}

export default SavedPage
