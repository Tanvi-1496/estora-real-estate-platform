import { ChevronDown, LayoutGrid, List, X } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { ListingType, Pagination, Property, PropertyFilters, PropertyType } from '../types'
import { propertyService } from '../services/propertyService'
import { Heading } from '../components/common/Heading'
import { PropertyCard } from '../components/property/PropertyCard'
import { SearchBar } from '../components/property/SearchBar'
import { PropertyGridSkeleton } from '../components/common/Skeleton'
import { Empty } from '../components/common/Empty'
import { usePageMeta } from '../hooks/usePageMeta'
import { CITIES, DEFAULT_FILTERS, PROPERTY_TYPES, ui } from '../utils/constants'
import { extractApiError, formatMoney } from '../utils/formatters'

const FILTER_LABELS: Partial<Record<keyof PropertyFilters, string>> = {
  search: 'Search',
  city: 'City',
  locality: 'Locality',
  listingType: 'Purpose',
  propertyType: 'Property type',
  minPrice: 'Min price',
  maxPrice: 'Max price',
  bedrooms: 'Bedrooms',
  bathrooms: 'Bathrooms',
  minArea: 'Min area',
  maxArea: 'Max area',
}

function parseParamsToFilters(sp: URLSearchParams): PropertyFilters {
  return {
    search: sp.get('search') || '',
    city: sp.get('city') || '',
    locality: sp.get('locality') || '',
    listingType: (sp.get('listingType') as '' | ListingType) || '',
    propertyType: (sp.get('propertyType') as '' | PropertyType) || '',
    minPrice: sp.get('minPrice') || '',
    maxPrice: sp.get('maxPrice') || '',
    bedrooms: sp.get('bedrooms') || '',
    bathrooms: sp.get('bathrooms') || '',
    minArea: sp.get('minArea') || '',
    maxArea: sp.get('maxArea') || '',
    sort: (sp.get('sort') as PropertyFilters['sort']) || 'recommended',
    page: Math.max(1, Number(sp.get('page')) || 1),
  }
}

export function ExplorePage() {
  usePageMeta('Explore Properties', 'Browse verified apartments, villas, houses, plots and penthouses across India.')
  const [searchParams, setSearchParams] = useSearchParams()
  const [filters, setFilters] = useState<PropertyFilters>(() => parseParamsToFilters(searchParams))
  const [draft, setDraft] = useState<PropertyFilters>(filters)
  const [properties, setProperties] = useState<Property[]>([])
  const [pagination, setPagination] = useState<Pagination>({
    total: 0,
    page: 1,
    limit: 9,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [listView, setListView] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)

  useEffect(() => {
    const parsed = parseParamsToFilters(searchParams)
    setFilters(parsed)
    setDraft(parsed)
  }, [searchParams])

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    propertyService
      .list({ ...filters, limit: 9 })
      .then((res) => {
        if (active) {
          setProperties(res.properties)
          setPagination(res.pagination)
        }
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Could not fetch properties.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [filters])

  function applyFilters(next: PropertyFilters) {
    const params = new URLSearchParams()
    const keys = Object.keys(next) as (keyof PropertyFilters)[]
    keys.forEach((key) => {
      const val = next[key]
      if (val && !(key === 'page' && val === 1) && !(key === 'sort' && val === 'recommended')) {
        params.set(key, String(val))
      }
    })
    setSearchParams(params)
    setDrawerOpen(false)
  }

  function handleSidebarSubmit(e: FormEvent) {
    e.preventDefault()
    applyFilters({ ...draft, page: 1 })
  }

  const activeChipKeys = (Object.keys(FILTER_LABELS) as (keyof PropertyFilters)[]).filter(
    (k) => Boolean(filters[k])
  )

  return (
    <div className={`${ui.wrap} py-9 sm:py-12`}>
      <Heading
        tag="PROPERTY DISCOVERY"
        title="Find your perfect space."
        copy="Explore homes across India and narrow your shortlist to what matters most."
      />

      <div className="mt-6">
        <SearchBar
          initial={filters}
          onSearch={(values) => applyFilters({ ...filters, ...values, page: 1 })}
        />
      </div>

      <button
        type="button"
        className={`${ui.secondary} mt-4 lg:hidden`}
        aria-expanded={drawerOpen}
        onClick={() => setDrawerOpen((v) => !v)}
      >
        {drawerOpen ? 'Hide filters' : 'Show filters'}
        <ChevronDown className="size-4" />
      </button>

      <div className="mt-5 grid items-start gap-6 lg:grid-cols-[250px_minmax(0,1fr)]">
        <form
          className={`${ui.panel} ${drawerOpen ? 'block' : 'hidden'} space-y-3.5 p-4 lg:block`}
          onSubmit={handleSidebarSubmit}
        >
          <div className="flex items-center justify-between">
            <h2 className="font-editorial text-xl text-forest">Filters</h2>
            <button
              type="button"
              className="min-h-11 font-semibold text-forest underline"
              onClick={() => applyFilters(DEFAULT_FILTERS)}
            >
              Clear all
            </button>
          </div>

          <label className="grid gap-1 font-medium">
            <span>City</span>
            <select
              className={ui.field}
              value={draft.city}
              onChange={(e) => setDraft({ ...draft, city: e.target.value })}
            >
              <option value="">All cities</option>
              {CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>

          <label className="grid gap-1 font-medium">
            <span>Locality</span>
            <input
              className={ui.field}
              value={draft.locality}
              onChange={(e) => setDraft({ ...draft, locality: e.target.value })}
              placeholder="e.g. Bandra West"
            />
          </label>

          <label className="grid gap-1 font-medium">
            <span>Listing purpose</span>
            <select
              className={ui.field}
              value={draft.listingType}
              onChange={(e) => setDraft({ ...draft, listingType: e.target.value as '' | ListingType })}
            >
              <option value="">Buy or rent</option>
              <option value="sale">Buy</option>
              <option value="rent">Rent</option>
            </select>
          </label>

          <label className="grid gap-1 font-medium">
            <span>Property type</span>
            <select
              className={ui.field}
              value={draft.propertyType}
              onChange={(e) => setDraft({ ...draft, propertyType: e.target.value as '' | PropertyType })}
            >
              <option value="">All types</option>
              {PROPERTY_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-2 gap-2">
            <label className="grid gap-1 font-medium">
              <span>Min price</span>
              <input
                className={ui.field}
                type="number"
                min="0"
                placeholder="INR"
                value={draft.minPrice}
                onChange={(e) => setDraft({ ...draft, minPrice: e.target.value })}
              />
            </label>
            <label className="grid gap-1 font-medium">
              <span>Max price</span>
              <input
                className={ui.field}
                type="number"
                min="0"
                placeholder="INR"
                value={draft.maxPrice}
                onChange={(e) => setDraft({ ...draft, maxPrice: e.target.value })}
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="grid gap-1 font-medium">
              <span>Bedrooms</span>
              <input
                className={ui.field}
                type="number"
                min="0"
                placeholder="Any"
                value={draft.bedrooms}
                onChange={(e) => setDraft({ ...draft, bedrooms: e.target.value })}
              />
            </label>
            <label className="grid gap-1 font-medium">
              <span>Bathrooms</span>
              <input
                className={ui.field}
                type="number"
                min="0"
                placeholder="Any"
                value={draft.bathrooms}
                onChange={(e) => setDraft({ ...draft, bathrooms: e.target.value })}
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="grid gap-1 font-medium">
              <span>Min area</span>
              <input
                className={ui.field}
                type="number"
                min="0"
                placeholder="sq. ft."
                value={draft.minArea}
                onChange={(e) => setDraft({ ...draft, minArea: e.target.value })}
              />
            </label>
            <label className="grid gap-1 font-medium">
              <span>Max area</span>
              <input
                className={ui.field}
                type="number"
                min="0"
                placeholder="sq. ft."
                value={draft.maxArea}
                onChange={(e) => setDraft({ ...draft, maxArea: e.target.value })}
              />
            </label>
          </div>

          <button type="submit" className={`${ui.primary} w-full`}>
            Apply filters
          </button>
        </form>

        <div className="min-w-0">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="font-semibold text-forest" aria-live="polite">
              {loading ? 'Loading properties…' : `${pagination.total} ${pagination.total === 1 ? 'property' : 'properties'} found`}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Sort properties"
                className={`${ui.field} w-auto`}
                value={filters.sort}
                onChange={(e) => applyFilters({ ...filters, sort: e.target.value as PropertyFilters['sort'], page: 1 })}
              >
                <option value="recommended">Recommended</option>
                <option value="newest">Newest</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>

              <button
                type="button"
                className={`${ui.iconButton} ${!listView ? 'bg-forest !text-white hover:!bg-deep' : 'bg-white text-forest'}`}
                aria-label="grid view"
                aria-pressed={!listView}
                onClick={() => setListView(false)}
              >
                <LayoutGrid className="size-[18px]" />
              </button>
              <button
                type="button"
                className={`${ui.iconButton} ${listView ? 'bg-forest !text-white hover:!bg-deep' : 'bg-white text-forest'}`}
                aria-label="list view"
                aria-pressed={listView}
                onClick={() => setListView(true)}
              >
                <List className="size-[18px]" />
              </button>
            </div>
          </div>

          {activeChipKeys.length > 0 && (
            <div className="mb-4 flex flex-wrap gap-2">
              {activeChipKeys.map((key) => {
                const rawVal = String(filters[key])
                const formatted =
                  key === 'minPrice' || key === 'maxPrice'
                    ? formatMoney(Number(rawVal))
                    : key === 'listingType'
                      ? rawVal === 'rent'
                        ? 'Rent'
                        : 'Buy'
                      : rawVal
                return (
                  <button
                    key={key}
                    type="button"
                    className="inline-flex min-h-10 items-center gap-2 rounded-full border border-line bg-white px-3 text-forest hover:bg-ivory"
                    onClick={() => applyFilters({ ...filters, [key]: '', page: 1 })}
                  >
                    {FILTER_LABELS[key]}: {formatted}
                    <X className="size-3.5" />
                  </button>
                )
              })}
            </div>
          )}

          {loading ? (
            <PropertyGridSkeleton count={6} />
          ) : error ? (
            <Empty
              title="Could not load properties"
              text={error}
              action={
                <button type="button" className={ui.secondary} onClick={() => applyFilters(filters)}>
                  Retry
                </button>
              }
            />
          ) : properties.length === 0 ? (
            <Empty
              title="No homes match these filters"
              text="Try a wider budget or a nearby locality."
              action={
                <button type="button" className={ui.secondary} onClick={() => applyFilters(DEFAULT_FILTERS)}>
                  Clear filters
                </button>
              }
            />
          ) : (
            <div className={`grid gap-4 ${listView ? '' : 'sm:grid-cols-2 xl:grid-cols-3'}`}>
              {properties.map((p) => (
                <PropertyCard key={p._id} property={p} list={listView} />
              ))}
            </div>
          )}

          {pagination.totalPages > 1 && (
            <nav aria-label="Property results pages" className="mt-7 flex flex-wrap justify-center gap-2">
              {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((pageNum) => (
                <button
                  key={pageNum}
                  type="button"
                  className={pageNum === pagination.page ? ui.primary : ui.secondary}
                  aria-current={pageNum === pagination.page ? 'page' : undefined}
                  onClick={() => applyFilters({ ...filters, page: pageNum })}
                >
                  {pageNum}
                </button>
              ))}
            </nav>
          )}
        </div>
      </div>
    </div>
  )
}

export default ExplorePage
