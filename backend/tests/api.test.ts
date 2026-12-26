import request from 'supertest'
import mongoose from 'mongoose'
import { MongoMemoryServer } from 'mongodb-memory-server'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { User } from '../src/models/User.js'
import { Property } from '../src/models/Property.js'
import { Appointment } from '../src/models/Appointment.js'

process.env.NODE_ENV = 'test'

const app = createApp()
let mongoServer: MongoMemoryServer

function futureDateKey(daysAhead = 5): string {
  const d = new Date()
  d.setDate(d.getDate() + daysAhead)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

async function registerUser(email: string, fullName = 'Test Owner', password = 'Password123!') {
  const res = await request(app).post('/api/auth/register').send({
    fullName,
    email,
    phone: '+91 98200 12345',
    password,
  })
  return { res, token: res.body.token as string, user: res.body.user }
}

describe('ESTORA API Integration Tests', () => {
  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create()
    await mongoose.connect(mongoServer.getUri())
  })

  beforeEach(async () => {
    await Promise.all([User.deleteMany({}), Property.deleteMany({}), Appointment.deleteMany({})])
  })

  afterAll(async () => {
    await mongoose.disconnect()
    if (mongoServer) {
      await mongoServer.stop()
    }
  })

  it('reports healthy API and database connection', async () => {
    const res = await request(app).get('/api/health')
    expect(res.status).toBe(200)
    expect(res.body.success).toBe(true)
    expect(res.body.database).toBe('connected')
  })

  describe('Authentication & Password Reset', () => {
    it('registers a user, hides password hash, and rejects duplicate emails', async () => {
      const { res, token } = await registerUser('ananya@estora.test', 'Ananya Mehta')
      expect(res.status).toBe(201)
      expect(token).toBeTruthy()
      expect(res.body.user.email).toBe('ananya@estora.test')
      expect(res.body.user.password).toBeUndefined()

      const dup = await request(app).post('/api/auth/register').send({
        fullName: 'Duplicate User',
        email: 'ananya@estora.test',
        password: 'Password123!',
      })
      expect(dup.status).toBe(409)
    })

    it('logs in with valid credentials and rejects invalid credentials', async () => {
      await registerUser('rohan@estora.test', 'Rohan Kapoor')

      const bad = await request(app).post('/api/auth/login').send({
        email: 'rohan@estora.test',
        password: 'WrongPassword!',
      })
      expect(bad.status).toBe(401)

      const ok = await request(app).post('/api/auth/login').send({
        email: 'rohan@estora.test',
        password: 'Password123!',
      })
      expect(ok.status).toBe(200)
      expect(ok.body.token).toBeTruthy()
    })

    it('protects /api/users/me from unauthenticated requests', async () => {
      const unauth = await request(app).get('/api/users/me')
      expect(unauth.status).toBe(401)

      const { token } = await registerUser('me@estora.test', 'Me User')
      const authRes = await request(app).get('/api/users/me').set('Authorization', `Bearer ${token}`)
      expect(authRes.status).toBe(200)
      expect(authRes.body.user.email).toBe('me@estora.test')
    })

    it('supports forgot-password and single-use reset-password token flow', async () => {
      await registerUser('reset@estora.test', 'Reset User')

      const forgot = await request(app)
        .post('/api/auth/forgot-password')
        .send({ email: 'reset@estora.test' })
      expect(forgot.status).toBe(200)
      expect(forgot.body.devResetToken).toBeTruthy()

      const resetToken = forgot.body.devResetToken as string
      const reset = await request(app)
        .post('/api/auth/reset-password')
        .send({ token: resetToken, password: 'NewPassword99!' })
      expect(reset.status).toBe(200)

      // Token cannot be reused
      const reuse = await request(app)
        .post('/api/auth/reset-password')
        .send({ token: resetToken, password: 'AnotherPassword99!' })
      expect(reuse.status).toBe(400)

      // New password works for login
      const loginNew = await request(app)
        .post('/api/auth/login')
        .send({ email: 'reset@estora.test', password: 'NewPassword99!' })
      expect(loginNew.status).toBe(200)
    })
  })

  describe('Properties CRUD, Ownership, Filters & Favorites', () => {
    it('creates, updates, filters, sorts, favorites, and deletes properties with ownership checks', async () => {
      const owner = await registerUser('owner@estora.test', 'Owner User')
      const other = await registerUser('other@estora.test', 'Other User')

      // Unauthenticated create fails
      const unauthCreate = await request(app).post('/api/properties').send({})
      expect(unauthCreate.status).toBe(401)

      // Owner creates 2 properties
      const create1 = await request(app)
        .post('/api/properties')
        .set('Authorization', `Bearer ${owner.token}`)
        .field('title', 'Bandra Seafront Suite')
        .field('description', 'Spacious sea-facing apartment with sunset balcony and parking.')
        .field('propertyType', 'Apartment')
        .field('listingType', 'sale')
        .field('price', '14500000')
        .field('city', 'Mumbai')
        .field('locality', 'Bandra West')
        .field('address', '18 Pali Hill, Bandra West, Mumbai')
        .field('pincode', '400050')
        .field('bedrooms', '2')
        .field('bathrooms', '2')
        .field('area', '1050')
        .field('amenities', JSON.stringify(['Sea-facing', 'Balcony', 'Metro connectivity']))
        .field('imageUrls', JSON.stringify([{ url: '/images/home-1.webp' }]))
      expect(create1.status).toBe(201)
      const propId = create1.body.property._id as string

      const create2 = await request(app)
        .post('/api/properties')
        .set('Authorization', `Bearer ${owner.token}`)
        .field('title', 'Brookefield Rental Loft')
        .field('description', 'Modern furnished rental apartment close to Bengaluru IT parks.')
        .field('propertyType', 'Apartment')
        .field('listingType', 'rent')
        .field('price', '45000')
        .field('city', 'Bengaluru')
        .field('locality', 'Brookefield')
        .field('address', '5 Kundalahalli Gate, Brookefield, Bengaluru')
        .field('pincode', '560037')
        .field('bedrooms', '2')
        .field('bathrooms', '2')
        .field('area', '1120')
      expect(create2.status).toBe(201)

      // Filter by city & listingType
      const filtered = await request(app).get('/api/properties?city=Mumbai&listingType=sale&maxPrice=15000000')
      expect(filtered.status).toBe(200)
      expect(filtered.body.properties).toHaveLength(1)
      expect(filtered.body.properties[0].title).toBe('Bandra Seafront Suite')

      // Sort price ascending
      const sorted = await request(app).get('/api/properties?sort=price_asc')
      expect(sorted.status).toBe(200)
      expect(sorted.body.properties[0].title).toBe('Brookefield Rental Loft')

      // Other user cannot update or delete owner's property
      const forbiddenUpdate = await request(app)
        .put(`/api/properties/${propId}`)
        .set('Authorization', `Bearer ${other.token}`)
        .field('title', 'Hacked Title')
      expect(forbiddenUpdate.status).toBe(403)

      const forbiddenDelete = await request(app)
        .delete(`/api/properties/${propId}`)
        .set('Authorization', `Bearer ${other.token}`)
      expect(forbiddenDelete.status).toBe(403)

      // Owner can update
      const updated = await request(app)
        .put(`/api/properties/${propId}`)
        .set('Authorization', `Bearer ${owner.token}`)
        .field('title', 'Bandra Seafront Luxury Suite')
      expect(updated.status).toBe(200)
      expect(updated.body.property.title).toBe('Bandra Seafront Luxury Suite')

      // Favorites persist in MongoDB
      const addFav = await request(app)
        .post(`/api/users/favorites/${propId}`)
        .set('Authorization', `Bearer ${other.token}`)
      expect(addFav.status).toBe(200)
      expect(addFav.body.favoriteIds).toContain(propId)

      const listFav = await request(app)
        .get('/api/users/favorites')
        .set('Authorization', `Bearer ${other.token}`)
      expect(listFav.body.favorites).toHaveLength(1)

      // Invalid ID returns 400
      const invalidId = await request(app).get('/api/properties/not-an-object-id')
      expect(invalidId.status).toBe(400)

      // Owner deletes property
      const del = await request(app)
        .delete(`/api/properties/${propId}`)
        .set('Authorization', `Bearer ${owner.token}`)
      expect(del.status).toBe(200)
    })
  })

  describe('Appointments (Guest & Authenticated) + AI Discovery', () => {
    it('supports guest booking, authenticated booking, authorization, cancellation, and AI hub', async () => {
      const owner = await registerUser('host@estora.test', 'Host User')
      const visitor = await registerUser('visitor@estora.test', 'Visitor User')
      const stranger = await registerUser('stranger@estora.test', 'Stranger User')

      const propRes = await request(app)
        .post('/api/properties')
        .set('Authorization', `Bearer ${owner.token}`)
        .field('title', 'Metro Garden Apartment')
        .field('description', 'Bright 2BHK home in Mumbai near metro connectivity with balcony.')
        .field('propertyType', 'Apartment')
        .field('listingType', 'sale')
        .field('price', '14200000')
        .field('city', 'Mumbai')
        .field('locality', 'Andheri West')
        .field('address', '18 Veera Desai Road, Andheri West, Mumbai')
        .field('pincode', '400053')
        .field('bedrooms', '2')
        .field('bathrooms', '2')
        .field('area', '940')
        .field('amenities', JSON.stringify(['Metro connectivity', 'Balcony']))
      const propertyId = propRes.body.property._id as string

      // Guest booking (no auth)
      const guestApt = await request(app).post('/api/appointments/guest').send({
        propertyId,
        guestName: 'Guest Viewer',
        guestEmail: 'guest@example.com',
        guestPhone: '+91 98111 22334',
        appointmentDate: futureDateKey(4),
        appointmentTime: '10:00 AM',
      })
      expect(guestApt.status).toBe(201)
      expect(guestApt.body.appointment.status).toBe('pending')

      // Authenticated booking
      const authApt = await request(app)
        .post('/api/appointments')
        .set('Authorization', `Bearer ${visitor.token}`)
        .send({
          propertyId,
          guestName: 'Visitor User',
          guestEmail: 'visitor@estora.test',
          guestPhone: '+91 98200 55667',
          appointmentDate: futureDateKey(6),
          appointmentTime: '2:00 PM',
        })
      expect(authApt.status).toBe(201)
      const aptId = authApt.body.appointment._id as string

      // Stranger cannot view or cancel visitor's appointment
      const strangerView = await request(app)
        .get(`/api/appointments/${aptId}`)
        .set('Authorization', `Bearer ${stranger.token}`)
      expect(strangerView.status).toBe(403)

      const strangerCancel = await request(app)
        .patch(`/api/appointments/${aptId}/cancel`)
        .set('Authorization', `Bearer ${stranger.token}`)
      expect(strangerCancel.status).toBe(403)

      // Visitor sees and cancels their own appointment
      const myApts = await request(app)
        .get('/api/appointments/my')
        .set('Authorization', `Bearer ${visitor.token}`)
      expect(myApts.status).toBe(200)
      expect(myApts.body.appointments).toHaveLength(1)

      const cancelled = await request(app)
        .patch(`/api/appointments/${aptId}/cancel`)
        .set('Authorization', `Bearer ${visitor.token}`)
      expect(cancelled.status).toBe(200)
      expect(cancelled.body.appointment.status).toBe('cancelled')

      // Dashboard summary aggregates real DB state
      const dash = await request(app)
        .get('/api/users/dashboard')
        .set('Authorization', `Bearer ${owner.token}`)
      expect(dash.status).toBe(200)
      expect(dash.body.stats.totalListings).toBe(1)

      // AI Hub discovery endpoint returns ranked real MongoDB listings
      const aiRes = await request(app).post('/api/ai/discover').send({
        query: 'Find a 2BHK apartment in Mumbai under ₹1.5 crore near metro connectivity.',
      })
      expect(aiRes.status).toBe(200)
      expect(aiRes.body.results.length).toBeGreaterThanOrEqual(1)
      expect(aiRes.body.results[0].title).toBe('Metro Garden Apartment')
    })
  })
})
