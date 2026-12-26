import { ArrowRight, Bath, BedDouble, Heart, MapPin, Maximize2, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Property } from '../../types'
import { useFavorites } from '../../context/FavoritesContext'
import { Photo } from '../common/Photo'
import { ui } from '../../utils/constants'
import { formatLocation, formatQuote } from '../../utils/formatters'

interface PropertyCardProps {
  property: Property
  list?: boolean
  match?: {
    score: number
    reason: string
    sourceLabel?: string
  }
}

export function PropertyCard({ property, list = false, match }: PropertyCardProps) {
  const { isSaved, toggleFavorite } = useFavorites()
  const saved = isSaved(property._id)
  const imageSrc = property.images?.[0]?.url || '/images/hero.webp'
  const detailPath = `/properties/${property._id}`

  return (
    <article
      className={`${ui.panel} group overflow-hidden transition hover:shadow-lg ${
        list ? 'sm:grid sm:grid-cols-[minmax(190px,35%)_1fr]' : ''
      }`}
    >
      <div className="relative">
        <Link to={detailPath} aria-label={`View ${property.title}`}>
          <Photo
            src={imageSrc}
            alt={property.title}
            className={`${list ? 'min-h-48 sm:h-full' : 'aspect-[1.69]'} transition group-hover:brightness-105`}
          />
        </Link>

        {(match || property.featured) && (
          <span
            className={`absolute top-3.5 left-3.5 inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 text-xs font-semibold ${
              match ? 'bg-forest text-white' : 'bg-[#f2e4c7] text-deep'
            }`}
          >
            {match && <Sparkles className="size-3.5" aria-hidden="true" />}
            {match ? `${match.score}% match` : 'Featured'}
          </span>
        )}

        <button
          type="button"
          className={`${ui.iconButton} absolute right-3 top-3 bg-white text-forest shadow-sm hover:bg-ivory`}
          onClick={() => void toggleFavorite(property._id)}
          aria-label={`${saved ? 'Remove' : 'Save'} ${property.title}`}
          aria-pressed={saved}
        >
          <Heart className="size-[19px]" fill={saved ? 'currentColor' : 'none'} strokeWidth={1.65} />
        </button>
      </div>

      <div className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
          <span className="text-xs font-semibold tracking-[.09em] text-muted uppercase">
            {property.propertyType} · For {property.listingType === 'rent' ? 'rent' : 'sale'}
          </span>
          <span className="font-semibold text-forest">{formatQuote(property)}</span>
        </div>

        <h3 className="mt-1.5 font-editorial text-[23px] leading-tight text-forest">
          <Link to={detailPath} className="hover:underline">
            {property.title}
          </Link>
        </h3>

        <p className="mt-2 flex items-center gap-1.5 text-muted">
          <MapPin className="size-[15px] shrink-0" aria-hidden="true" />
          {formatLocation(property)}
        </p>

        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 border-y border-line py-3 text-muted">
          {property.bedrooms > 0 && (
            <span className="flex items-center gap-1.5">
              <BedDouble className="size-4" aria-hidden="true" />
              {property.bedrooms} Beds
            </span>
          )}
          {property.bathrooms > 0 && (
            <span className="flex items-center gap-1.5">
              <Bath className="size-4" aria-hidden="true" />
              {property.bathrooms} Baths
            </span>
          )}
          <span className="flex items-center gap-1.5">
            <Maximize2 className="size-3.5" aria-hidden="true" />
            {property.area.toLocaleString('en-IN')} sq. ft.
          </span>
        </div>

        {match && (
          <p className="mt-3 leading-6 text-muted">
            <strong className="text-forest">{match.sourceLabel || 'ESTORA Catalogue'}</strong> · {match.reason}
          </p>
        )}

        <Link
          className="mt-1 inline-flex min-h-11 items-center gap-2 font-semibold text-forest hover:underline"
          to={detailPath}
        >
          {match ? 'View Property' : 'View Details'}
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
    </article>
  )
}

export default PropertyCard
