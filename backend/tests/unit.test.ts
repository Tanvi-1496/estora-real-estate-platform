import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { createResetToken, hashResetToken, signToken, verifyToken } from '../src/utils/jwt.js'
import { extractPreferencesHeuristic } from '../src/services/aiHubService.js'
import { createPropertySchema } from '../src/validators/property.js'

process.env.NODE_ENV = 'test'

describe('ESTORA Backend Unit Tests', () => {
  it('signs and verifies JWT access tokens', () => {
    const token = signToken('user-123', 'user')
    const payload = verifyToken(token)
    expect(payload.sub).toBe('user-123')
    expect(payload.role).toBe('user')
  })

  it('creates deterministic SHA-256 hashes for single-use reset tokens', () => {
    const { rawToken, hashedToken, expiresAt } = createResetToken()
    expect(rawToken.length).toBeGreaterThanOrEqual(64)
    expect(hashedToken).toBe(hashResetToken(rawToken))
    expect(expiresAt.getTime()).toBeGreaterThan(Date.now())
  })

  it('extracts structured Indian real estate preferences from natural language', () => {
    const prefs = extractPreferencesHeuristic(
      'Find a spacious 2BHK apartment in Mumbai under ₹1.5 crore near metro connectivity.'
    )
    expect(prefs.city).toBe('Mumbai')
    expect(prefs.bedrooms).toBe(2)
    expect(prefs.propertyType).toBe('Apartment')
    expect(prefs.maxPrice).toBe(15000000)
    expect(prefs.amenities).toContain('Metro connectivity')
  })

  it('validates Indian 6-digit PIN codes in property schema', () => {
    const invalid = createPropertySchema.safeParse({
      title: 'Test Home',
      description: 'A spacious home in Mumbai with parking.',
      propertyType: 'Apartment',
      listingType: 'sale',
      price: 12000000,
      city: 'Mumbai',
      locality: 'Powai',
      address: '10 Main Street',
      pincode: '123',
      area: 1000,
    })
    expect(invalid.success).toBe(false)

    const valid = createPropertySchema.safeParse({
      title: 'Test Home',
      description: 'A spacious home in Mumbai with parking.',
      propertyType: 'Apartment',
      listingType: 'sale',
      price: 12000000,
      city: 'Mumbai',
      locality: 'Powai',
      address: '10 Main Street',
      pincode: '400076',
      area: 1000,
    })
    expect(valid.success).toBe(true)
  })

  it('returns 401 for unauthenticated protected endpoints and 404 for unknown routes', async () => {
    const app = createApp()
    const health = await request(app).get('/api/health')
    expect(health.status).toBe(200)
    expect(health.body.service).toBe('ESTORA API')

    const protectedRes = await request(app).get('/api/users/me')
    expect(protectedRes.status).toBe(401)

    const missing = await request(app).get('/api/does-not-exist')
    expect(missing.status).toBe(404)
  })
})
