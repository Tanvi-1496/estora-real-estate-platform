import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { SearchBar } from '../components/property/SearchBar'
import { PropertyCard } from '../components/property/PropertyCard'
import { FavoritesProvider } from '../context/FavoritesContext'
import { AuthProvider } from '../context/AuthContext'
import type { Property } from '../types'

const sampleProperty: Property = {
  _id: '507f1f77bcf86cd799439011',
  title: 'The Bandra Residence',
  description: 'A refined 3BHK home in Bandra West with sunlit rooms.',
  propertyType: 'Apartment',
  listingType: 'sale',
  price: 48500000,
  maintenance: 8500,
  negotiable: true,
  location: {
    city: 'Mumbai',
    locality: 'Bandra West',
    address: '18, Pali Hill Road, Bandra West, Mumbai',
    pincode: '400050',
  },
  bedrooms: 3,
  bathrooms: 3,
  area: 1850,
  furnishing: 'Semi-furnished',
  floor: '8 of 16',
  parking: '1 covered space',
  amenities: ['Balcony', 'Covered parking'],
  images: [{ url: '/images/home-1.webp' }],
  featured: true,
  owner: 'owner-1',
  status: 'active',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
}

describe('ESTORA Frontend Components', () => {
  it('submits search criteria from SearchBar', async () => {
    const onSearch = vi.fn()
    render(
      <MemoryRouter>
        <SearchBar
          initial={{ search: '', propertyType: '', listingType: '', maxPrice: '' }}
          onSearch={onSearch}
        />
      </MemoryRouter>
    )

    const locationInput = screen.getByPlaceholderText(/city or locality/i)
    await userEvent.type(locationInput, 'Mumbai')
    await userEvent.click(screen.getByRole('button', { name: /search/i }))

    expect(onSearch).toHaveBeenCalledWith({
      search: 'Mumbai',
      propertyType: '',
      listingType: '',
      maxPrice: '',
    })
  })

  it('renders PropertyCard with formatted INR price and property details', () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <FavoritesProvider>
            <PropertyCard property={sampleProperty} />
          </FavoritesProvider>
        </AuthProvider>
      </MemoryRouter>
    )

    expect(screen.getByText('The Bandra Residence')).toBeInTheDocument()
    expect(screen.getByText('Bandra West, Mumbai')).toBeInTheDocument()
    expect(screen.getByText('₹4.85 Cr')).toBeInTheDocument()
    expect(screen.getByText('3 Beds')).toBeInTheDocument()
    expect(screen.getByText('Featured')).toBeInTheDocument()
  })
})
