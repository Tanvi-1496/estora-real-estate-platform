import {
  ArrowRight,
  Calendar,
  Check,
  Heart,
  Image as ImageIcon,
  MapPin,
  Share2,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import type { Property } from '../types'
import { propertyService } from '../services/propertyService'
import { useAuth } from '../context/AuthContext'
import { useFavorites } from '../context/FavoritesContext'
import { Heading } from '../components/common/Heading'
import { Photo } from '../components/common/Photo'
import { Modal } from '../components/common/Modal'
import { Empty } from '../components/common/Empty'
import { PropertyCard } from '../components/property/PropertyCard'
import { BookingModal } from '../components/property/BookingModal'
import { usePageMeta } from '../hooks/usePageMeta'
import { ui } from '../utils/constants'
import { extractApiError, formatMoney, formatQuote } from '../utils/formatters'

export function PropertyDetailsPage() {
  const { id = '' } = useParams()
  const { user } = useAuth()
  const { isSaved, toggleFavorite } = useFavorites()

  const [property, setProperty] = useState<Property | null>(null)
  const [similar, setSimilar] = useState<Property[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [activePhoto, setActivePhoto] = useState(0)
  const [lightboxIndex, setLightboxIndex] = useState(-1)
  const [bookingOpen, setBookingOpen] = useState(false)
  const [contact, setContact] = useState({
    name: user?.fullName || '',
    email: user?.email || '',
    phone: user?.phone || '',
  })

  useEffect(() => {
    if (user) {
      setContact((prev) => ({
        name: prev.name || user.fullName,
        email: prev.email || user.email,
        phone: prev.phone || user.phone || '',
      }))
    }
  }, [user])

  usePageMeta(
    property ? property.title : 'Property Details',
    property ? `${property.title} in ${property.location.locality}, ${property.location.city}. ${property.description.slice(0, 120)}` : undefined
  )

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    setActivePhoto(0)
    propertyService
      .getById(id)
      .then((res) => {
        if (active) {
          setProperty(res.property)
          setSimilar(res.similarProperties)
        }
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Property not found.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [id])

  async function handleShare() {
    try {
      await navigator.clipboard.writeText(window.location.href)
      toast.success('Property link copied.')
    } catch {
      toast.info('Copy the property link from your browser address bar.')
    }
  }

  if (loading) {
    return (
      <div className={`${ui.wrap} py-12`}>
        <div className="h-8 w-64 animate-pulse rounded bg-line" />
        <div className="mt-6 h-[380px] animate-pulse rounded-xl bg-line" />
      </div>
    )
  }

  if (error || !property) {
    return (
      <div className={`${ui.wrap} py-12`}>
        <Empty
          title="Property not available"
          text={error || 'This listing may have been removed or the link may be out of date.'}
          action={
            <Link to="/properties" className={ui.primary}>
              Explore properties
            </Link>
          }
        />
      </div>
    )
  }

  const rawImages = property.images?.map((img) => img.url) || []
  const gallery =
    rawImages.length > 1
      ? rawImages
      : [rawImages[0] || '/images/hero.webp', rawImages[0] || '/images/hero.webp', rawImages[0] || '/images/hero.webp']
  const saved = isSaved(property._id)

  return (
    <div className={`${ui.wrap} py-8 sm:py-11`}>
      <nav className="mb-4 flex flex-wrap items-center gap-2 text-muted" aria-label="Breadcrumb">
        <Link to="/" className="underline">
          Home
        </Link>
        {' / '}
        <Link to="/properties" className="underline">
          Explore Properties
        </Link>
        {' / '}
        <span>{property.title}</span>
      </nav>

      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <Heading tag={property.propertyType.toUpperCase()} title={property.title} copy={property.location.address} />
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={ui.secondary}
            onClick={() => void toggleFavorite(property._id)}
            aria-pressed={saved}
          >
            <Heart className="size-[18px]" fill={saved ? 'currentColor' : 'none'} />
            {saved ? 'Saved' : 'Save'}
          </button>
          <button type="button" className={ui.secondary} onClick={() => void handleShare()}>
            <Share2 className="size-[18px]" />
            Share
          </button>
        </div>
      </div>

      <div className="grid gap-2 md:grid-cols-[2fr_1fr]">
        <button
          type="button"
          className="relative overflow-hidden rounded-lg"
          onClick={() => setLightboxIndex(activePhoto)}
          aria-label="Open property photo gallery"
        >
          <Photo
            src={gallery[activePhoto]}
            alt={`${property.title} main view`}
            className="aspect-video md:aspect-[1.95]"
          />
        </button>
        <div className="relative grid grid-cols-2 gap-2 md:grid-cols-1 md:grid-rows-2">
          {gallery.slice(1, 3).map((src, i) => (
            <button
              key={i}
              type="button"
              className="overflow-hidden rounded-lg"
              onClick={() => setActivePhoto(i + 1)}
              aria-label={`Select photo ${i + 2}`}
              aria-pressed={activePhoto === i + 1}
            >
              <Photo
                src={src}
                alt=""
                className={`aspect-[2] md:aspect-auto md:h-full ${
                  rawImages.length <= 1
                    ? i === 0
                      ? '[&_img]:scale-150 [&_img]:origin-left'
                      : '[&_img]:scale-150 [&_img]:origin-right'
                    : ''
                }`}
              />
            </button>
          ))}
          <button
            type="button"
            className={`${ui.secondary} absolute right-2 bottom-2 bg-white hover:!bg-ivory`}
            onClick={() => setLightboxIndex(activePhoto)}
          >
            <ImageIcon className="size-[17px]" />
            View all photos
          </button>
        </div>
      </div>

      <div className="mt-7 grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-7">
          <section className={`${ui.panel} p-5 sm:p-7`}>
            <h2 className="font-editorial text-2xl text-forest">Overview</h2>
            <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
              {[
                ['Bedrooms', property.bedrooms],
                ['Bathrooms', property.bathrooms],
                ['Area', `${property.area.toLocaleString('en-IN')} sq. ft.`],
                ['Property type', property.propertyType],
                ['Furnishing', property.furnishing],
                ['Floor', property.floor],
                ['Parking', property.parking],
                ['Listing purpose', property.listingType === 'rent' ? 'For rent' : 'For sale'],
              ].map(([label, value]) => (
                <div key={String(label)}>
                  <dt className="text-muted">{label}</dt>
                  <dd className="mt-1 font-semibold text-forest">{value}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section>
            <h2 className="font-editorial text-2xl text-forest">Description</h2>
            <p className="mt-3 leading-7 text-muted">{property.description}</p>
          </section>

          <section>
            <h2 className="font-editorial text-2xl text-forest">Key features</h2>
            <p className="mt-3 leading-7 text-muted">
              {property.amenities.length
                ? property.amenities.slice(0, 2).join(' · ')
                : `${property.area.toLocaleString('en-IN')} sq. ft. in ${property.location.locality}`}
              {property.negotiable ? ' · Price negotiable' : ''}
            </p>
          </section>

          <section>
            <h2 className="font-editorial text-2xl text-forest">Amenities</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {property.amenities.length ? (
                property.amenities.map((amenity) => (
                  <span key={amenity} className="flex items-center gap-2 rounded-md bg-white px-3 py-2 text-forest">
                    <Check className="size-4" />
                    {amenity}
                  </span>
                ))
              ) : (
                <p className="text-muted">Ask about amenities during your viewing.</p>
              )}
            </div>
          </section>

          <section className="border-t border-line pt-6">
            <h2 className="font-editorial text-2xl text-forest">Location & neighborhood</h2>
            <p className="mt-3 flex items-center gap-2 text-muted">
              <MapPin className="size-5 shrink-0" />
              {property.location.address}
              {property.location.pincode ? ` · ${property.location.pincode}` : ''}
            </p>
            <a
              className="inline-flex min-h-11 items-center gap-2 font-semibold text-forest hover:underline"
              target="_blank"
              rel="noreferrer"
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(property.location.address)}`}
            >
              Explore the neighborhood <ArrowRight className="size-4" />
            </a>
          </section>
        </div>

        <aside className={`${ui.panel} p-5 shadow-sm lg:sticky lg:top-24`}>
          <p className="text-muted">Asking price</p>
          <p className="mt-1 font-editorial text-3xl text-forest">{formatQuote(property)}</p>
          {property.maintenance > 0 && (
            <p className="mt-1 text-muted">Maintenance: {formatMoney(property.maintenance)} / mo</p>
          )}
          <p className="mt-3 leading-6 text-muted">
            See the property in person. No account is needed to request a viewing.
          </p>
          <div className="mt-4 grid gap-2">
            <label className="grid gap-1 font-medium">
              <span>Name</span>
              <input
                className={ui.field}
                value={contact.name}
                onChange={(e) => setContact({ ...contact, name: e.target.value })}
              />
            </label>
            <label className="grid gap-1 font-medium">
              <span>Email</span>
              <input
                type="email"
                className={ui.field}
                value={contact.email}
                onChange={(e) => setContact({ ...contact, email: e.target.value })}
              />
            </label>
            <label className="grid gap-1 font-medium">
              <span>Phone</span>
              <input
                type="tel"
                className={ui.field}
                value={contact.phone}
                onChange={(e) => setContact({ ...contact, phone: e.target.value })}
              />
            </label>
          </div>
          <button
            type="button"
            className={`${ui.primary} mt-4 w-full`}
            onClick={() => setBookingOpen(true)}
          >
            <Calendar className="size-[18px]" />
            Schedule a Viewing
          </button>
          <a className="mt-2 inline-flex min-h-11 items-center text-forest underline" href="mailto:hello@estora.in">
            Contact ESTORA concierge
          </a>
        </aside>
      </div>

      {similar.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-5 font-editorial text-3xl text-forest">Similar properties</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {similar.map((item) => (
              <PropertyCard key={item._id} property={item} />
            ))}
          </div>
        </section>
      )}

      {lightboxIndex >= 0 && (
        <Modal title={`${property.title} · Gallery`} close={() => setLightboxIndex(-1)} wide>
          <Photo
            src={gallery[lightboxIndex]}
            alt={`${property.title} photo ${lightboxIndex + 1}`}
            className="aspect-video rounded-lg"
          />
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              className={ui.secondary}
              onClick={() => setLightboxIndex((lightboxIndex + gallery.length - 1) % gallery.length)}
            >
              Previous
            </button>
            <span>
              {lightboxIndex + 1} / {gallery.length}
            </span>
            <button
              type="button"
              className={ui.secondary}
              onClick={() => setLightboxIndex((lightboxIndex + 1) % gallery.length)}
            >
              Next
            </button>
          </div>
        </Modal>
      )}

      {bookingOpen && (
        <BookingModal
          property={property}
          initialContact={contact}
          onClose={() => setBookingOpen(false)}
        />
      )}
    </div>
  )
}

export default PropertyDetailsPage
