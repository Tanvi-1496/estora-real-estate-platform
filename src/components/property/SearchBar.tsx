import { Building2, KeyRound, MapPin, Search, Wallet } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import type { ListingType, PropertyFilters, PropertyType } from '../../types'
import { PROPERTY_TYPES, ui } from '../../utils/constants'
import { formatMoney } from '../../utils/formatters'

interface SearchBarProps {
  initial: Pick<PropertyFilters, 'search' | 'propertyType' | 'listingType' | 'maxPrice'>
  onSearch: (values: {
    search: string
    propertyType: '' | PropertyType
    listingType: '' | ListingType
    maxPrice: string
  }) => void
  hero?: boolean
}

export function SearchBar({ initial, onSearch, hero = false }: SearchBarProps) {
  const [search, setSearch] = useState(initial.search)
  const [propertyType, setPropertyType] = useState<'' | PropertyType>(initial.propertyType)
  const [listingType, setListingType] = useState<'' | ListingType>(initial.listingType)
  const [maxPrice, setMaxPrice] = useState(initial.maxPrice)

  useEffect(() => {
    setSearch(initial.search)
    setPropertyType(initial.propertyType)
    setListingType(initial.listingType)
    setMaxPrice(initial.maxPrice)
  }, [initial.search, initial.propertyType, initial.listingType, initial.maxPrice])

  const budgetOptions =
    listingType === 'rent'
      ? ['30000', '50000', '100000', '150000']
      : ['10000000', '15000000', '25000000', '50000000']

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    onSearch({ search, propertyType, listingType, maxPrice })
  }

  return (
    <form
      className={`grid grid-cols-2 gap-y-1 rounded-xl border border-line bg-white p-2 text-ink ${
        hero ? 'max-w-[1020px] shadow-xl' : ''
      } md:grid-cols-[1.23fr_1.05fr_.87fr_.96fr_auto] md:items-center`}
      onSubmit={handleSubmit}
    >
      <label className="flex min-w-0 items-center gap-2.5 px-2 py-1.5 md:border-r md:border-line md:px-3.5">
        <MapPin className="hidden size-[19px] shrink-0 text-forest sm:block" strokeWidth={1.6} />
        <span className="grid min-w-0 flex-1">
          <span className="font-semibold">Location</span>
          <input
            className="min-h-9 min-w-0 bg-transparent placeholder:text-muted focus:outline-none"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="City or locality"
          />
        </span>
      </label>

      <label className="flex min-w-0 items-center gap-2.5 px-2 py-1.5 md:border-r md:border-line md:px-3.5">
        <Building2 className="hidden size-[19px] shrink-0 text-forest sm:block" strokeWidth={1.6} />
        <span className="grid min-w-0 flex-1">
          <span className="font-semibold">Property type</span>
          <select
            className="min-h-9 min-w-0 bg-transparent text-muted focus:outline-none"
            value={propertyType}
            onChange={(e) => setPropertyType(e.target.value as '' | PropertyType)}
          >
            <option value="">All property types</option>
            {PROPERTY_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </span>
      </label>

      <label className="flex min-w-0 items-center gap-2.5 px-2 py-1.5 md:border-r md:border-line md:px-3.5">
        <KeyRound className="hidden size-[19px] shrink-0 text-forest sm:block" strokeWidth={1.6} />
        <span className="grid min-w-0 flex-1">
          <span className="font-semibold">Buy / Rent</span>
          <select
            className="min-h-9 min-w-0 bg-transparent text-muted focus:outline-none"
            value={listingType}
            onChange={(e) => {
              setListingType(e.target.value as '' | ListingType)
              setMaxPrice('')
            }}
          >
            <option value="">Buy or rent</option>
            <option value="sale">Buy</option>
            <option value="rent">Rent</option>
          </select>
        </span>
      </label>

      <label className="flex min-w-0 items-center gap-2.5 px-2 py-1.5 md:border-r md:border-line md:px-3.5">
        <Wallet className="hidden size-[19px] shrink-0 text-forest sm:block" strokeWidth={1.6} />
        <span className="grid min-w-0 flex-1">
          <span className="font-semibold">Budget</span>
          <select
            className="min-h-9 min-w-0 bg-transparent text-muted focus:outline-none"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
          >
            <option value="">Any budget</option>
            {maxPrice && !budgetOptions.includes(maxPrice) && (
              <option value={maxPrice}>Up to {formatMoney(Number(maxPrice))}</option>
            )}
            {budgetOptions.map((val) => (
              <option key={val} value={val}>
                Up to {formatMoney(Number(val))}
              </option>
            ))}
          </select>
        </span>
      </label>

      <button type="submit" className={`${ui.primary} col-span-2 md:col-span-1 md:ml-2 md:min-h-[53px]`}>
        <Search className="size-[18px]" />
        Search
      </button>
    </form>
  )
}

export default SearchBar
