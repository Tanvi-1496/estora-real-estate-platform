import {
  ArrowRight,
  Building2,
  Calendar,
  House,
  KeyRound,
  Leaf,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { ListingType, Property, PropertyType } from '../types'
import { propertyService } from '../services/propertyService'
import { Eyebrow, Heading } from '../components/common/Heading'
import { Photo } from '../components/common/Photo'
import { PropertyCard } from '../components/property/PropertyCard'
import { SearchBar } from '../components/property/SearchBar'
import { PropertyGridSkeleton } from '../components/common/Skeleton'
import { Empty } from '../components/common/Empty'
import { usePageMeta } from '../hooks/usePageMeta'
import { CITIES, ENABLE_AI_HUB, PROPERTY_TYPES, PROPERTY_TYPE_LABELS, ui } from '../utils/constants'
import { extractApiError } from '../utils/formatters'

const typeIcons = [Building2, House, KeyRound, Leaf, Building2]

export function HomePage() {
  usePageMeta(
    'ESTORA — Find a place that feels like yours',
    'Discover curated apartments, villas, independent houses, plots and penthouses across Mumbai, Pune, Bengaluru, Hyderabad and Delhi NCR.'
  )
  const navigate = useNavigate()
  const [properties, setProperties] = useState<Property[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    propertyService
      .list({ limit: 6, sort: 'recommended' })
      .then((res) => {
        if (active) setProperties(res.properties)
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Unable to load properties right now.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  function goExplore(values: {
    search?: string
    city?: string
    propertyType?: '' | PropertyType
    listingType?: '' | ListingType
    maxPrice?: string
  }) {
    const params = new URLSearchParams()
    if (values.search) params.set('search', values.search)
    if (values.city) params.set('city', values.city)
    if (values.propertyType) params.set('propertyType', values.propertyType)
    if (values.listingType) params.set('listingType', values.listingType)
    if (values.maxPrice) params.set('maxPrice', values.maxPrice)
    const qs = params.toString()
    navigate(qs ? `/properties?${qs}` : '/properties')
  }

  return (
    <>
      <section className="relative isolate overflow-hidden bg-deep text-white">
        <Photo
          src="/images/hero.webp"
          alt="Contemporary Indian residence with illuminated glazing and tropical gardens"
          className="!absolute inset-0 -z-20"
          position="center 55%"
        />
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(12,28,22,.91)_0%,rgba(13,29,22,.68)_35%,rgba(12,24,17,.16)_77%),linear-gradient(0deg,rgba(8,23,18,.5),transparent_56%)]" />
        <div className={`${ui.wrap} pt-12 pb-8 sm:pt-[68px] sm:pb-[47px] lg:pt-[71px]`}>
          <Eyebrow light>CURATED REAL ESTATE IN INDIA</Eyebrow>
          <h1 className="mt-4 max-w-[660px] font-editorial text-[clamp(2.65rem,6.1vw,5.3rem)] leading-[1.04] tracking-[-.04em]">
            Find a place that
            <br className="hidden sm:block" />{' '}
            <em className="font-medium text-[#e9ce99]">feels like yours.</em>
          </h1>
          <p className="mt-5 max-w-[475px] text-base leading-7 text-[#f8f4e9]">
            Discover exceptional homes, explore neighborhoods and find your next address with confidence.
          </p>
          <div className="mt-7 sm:mt-8">
            <SearchBar
              initial={{ search: '', propertyType: '', listingType: '', maxPrice: '' }}
              onSearch={(v) => goExplore(v)}
              hero
            />
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-2 text-sm text-[#f8f4e9]">
            <span className="mr-1 font-medium">Popular:</span>
            {CITIES.map((city) => (
              <button
                key={city}
                type="button"
                className="min-h-11"
                onClick={() => goExplore({ city })}
              >
                <span className="rounded-full border border-white/45 bg-deep/40 px-3 py-1.5 transition hover:bg-forest">
                  {city}
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className={`${ui.wrap} pt-12 pb-14 sm:pt-[60px] sm:pb-[72px]`}>
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4 sm:mb-8">
          <Heading
            tag="THE ESTORA COLLECTION"
            title="Spaces worth discovering"
            copy="A considered selection of exceptional homes across India."
          />
          <Link to="/properties" className={ui.secondary}>
            View all properties <ArrowRight className="size-[17px]" />
          </Link>
        </div>

        {loading ? (
          <PropertyGridSkeleton count={6} />
        ) : error ? (
          <Empty
            title="Unable to load listings"
            text={error}
            action={
              <button type="button" className={ui.secondary} onClick={() => window.location.reload()}>
                Try again
              </button>
            }
          />
        ) : properties.length === 0 ? (
          <Empty
            title="No listings published yet"
            text="Be the first to list a property on ESTORA."
            action={
              <Link to="/properties/new" className={ui.primary}>
                List your property
              </Link>
            }
          />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
            {properties.map((p) => (
              <PropertyCard key={p._id} property={p} />
            ))}
          </div>
        )}
      </section>

      <section className="border-y border-line bg-white py-13 sm:py-16">
        <div className={ui.wrap}>
          <Heading tag="MAKE IT YOURS" title="Explore by property type" />
          <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {PROPERTY_TYPES.map((t, i) => {
              const IconComp = typeIcons[i]
              return (
                <button
                  key={t}
                  type="button"
                  className={`${ui.panel} grid justify-items-start gap-3 p-4 text-left text-forest transition hover:bg-ivory sm:p-5`}
                  onClick={() => goExplore({ propertyType: t })}
                >
                  <span className="rounded-full bg-ivory p-3">
                    <IconComp className="size-5" strokeWidth={1.6} />
                  </span>
                  <span className="font-editorial text-xl">{PROPERTY_TYPE_LABELS[t]}</span>
                  <span className="inline-flex items-center gap-2">
                    Explore <ArrowRight className="size-[15px]" />
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      </section>

      <section className={`${ui.wrap} py-14 sm:py-[72px]`}>
        <Heading tag="THE NEIGHBORHOOD EDIT" title="Find your kind of city" />
        <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {CITIES.map((c, i) => (
            <button
              key={c}
              type="button"
              className="relative isolate aspect-[.9] overflow-hidden rounded-lg text-left text-white lg:aspect-[.82]"
              onClick={() => goExplore({ city: c })}
            >
              <Photo src={`/images/city-${i + 1}.webp`} alt="" className="!absolute inset-0 -z-20" />
              <span className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
              <span className="absolute inset-x-3 bottom-4 flex items-center justify-between gap-1 font-editorial text-xl sm:inset-x-4 sm:text-2xl">
                {c}
                <ArrowRight className="size-[17px]" />
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="bg-[#edece3] py-14">
        <div className={ui.wrap}>
          <Heading tag="WHY ESTORA" title="A better way to find home" />
          <div className="mt-8 grid gap-7 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                Icon: ShieldCheck,
                title: 'Verified property information',
                text: 'Clear details help you compare homes with confidence.',
              },
              {
                Icon: Calendar,
                title: 'Easy viewing appointments',
                text: 'Pick a date and request a visit in a few steps.',
              },
              {
                Icon: Sparkles,
                title: 'Personalized discovery',
                text: 'Search around the things that make a home right for you.',
              },
              {
                Icon: KeyRound,
                title: 'Simple property management',
                text: 'Manage listings and viewings from one place.',
              },
            ].map(({ Icon, title, text }) => (
              <div key={title} className="border-t border-gold pt-5">
                <Icon className="size-6 text-forest" strokeWidth={1.6} />
                <h3 className="mt-3 font-editorial text-xl text-forest">{title}</h3>
                <p className="mt-2 leading-6 text-muted">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {ENABLE_AI_HUB && (
        <section className="bg-deep text-white">
          <div className={`${ui.wrap} grid items-center gap-8 py-14 md:grid-cols-2`}>
            <div>
              <Eyebrow light>THE AI PROPERTY HUB</Eyebrow>
              <h2 className="mt-3 font-editorial text-4xl leading-tight sm:text-5xl">
                Your next home, discovered intelligently.
              </h2>
              <p className="my-5 max-w-md leading-7 text-ivory">
                A quiet street, a sunny balcony, or a shorter commute. Describe the details that matter to you.
              </p>
              <Link
                to="/ai"
                className="inline-flex min-h-11 items-center gap-2 rounded-md bg-gold px-4 py-2 font-semibold text-deep transition hover:brightness-95"
              >
                <Sparkles className="size-[18px]" />
                Explore AI Property Hub
              </Link>
            </div>
            <Photo src="/images/home-5.webp" alt="Living room with a view of the Arabian Sea" className="aspect-video rounded-lg" />
          </div>
        </section>
      )}

      <section className={`${ui.wrap} py-14 sm:py-[72px]`}>
        <Heading tag="HOW IT WORKS" title="Four steps closer to home" />
        <ol className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ['Discover', 'Search by neighborhood, budget or the kind of space you need.'],
            ['Compare', 'Save your favorites and see what each home offers.'],
            ['Schedule a visit', 'Choose a date and see the property for yourself.'],
            ['Find your home', 'Make your next move when it feels right.'],
          ].map(([title, desc], i) => (
            <li key={title} className="border-t border-gold pt-4">
              <span className="font-semibold text-[#755a32]">0{i + 1}</span>
              <h3 className="my-2 font-editorial text-2xl text-forest">{title}</h3>
              <p className="leading-6 text-muted">{desc}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-t border-line bg-white py-14">
        <div className={ui.wrap}>
          <Heading tag="HOME STORIES" title="What finding home can feel like" />
          <div className="mt-7 grid gap-5 md:grid-cols-2">
            {[
              [
                '“Having the floor area and neighborhood details in one place made it so much easier to shortlist.”',
                'Ananya M. · Mumbai',
              ],
              [
                '“We knew what to expect before the viewing. It made the whole search feel less overwhelming.”',
                'Rohan & Meera · Pune',
              ],
            ].map(([quoteText, author]) => (
              <blockquote key={author} className="border-l border-gold bg-ivory px-5 py-5">
                <p className="font-editorial text-xl leading-relaxed text-forest">{quoteText}</p>
                <footer className="mt-3 text-muted">{author} · Homeowner story</footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}

export default HomePage
