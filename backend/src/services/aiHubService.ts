import axios from 'axios'
import { Property, type IProperty } from '../models/Property.js'
import { env, isAiModelConfigured, isFirecrawlConfigured } from '../config/env.js'
import { retryWithBackoff } from '../utils/retry.js'

const KNOWN_CITIES = ['Mumbai', 'Pune', 'Bengaluru', 'Hyderabad', 'Delhi NCR']
const KNOWN_TYPES = ['Penthouse', 'Independent House', 'Apartment', 'Villa', 'Plot']
const AMENITY_TERMS: Array<[string, string]> = [
  ['sea-facing', 'Sea-facing'],
  ['sea facing', 'Sea-facing'],
  ['seafront', 'Sea-facing'],
  ['balcony', 'Balcony'],
  ['parking', 'Covered parking'],
  ['metro', 'Metro connectivity'],
  ['it park', 'Near IT parks'],
  ['garden', 'Private garden'],
  ['pool', 'Swimming pool'],
  ['gym', 'Gym'],
  ['lake', 'Lake views'],
  ['gated', 'Gated community'],
]

export interface ExtractedPreferences {
  city?: string
  locality?: string
  maxPrice?: number
  minPrice?: number
  bedrooms?: number
  propertyType?: string
  listingType?: 'sale' | 'rent'
  amenities: string[]
}

export interface DiscoveryResultItem {
  id: string
  title: string
  city: string
  locality: string
  address: string
  price: number
  listingType: 'sale' | 'rent'
  propertyType: string
  bedrooms: number
  bathrooms: number
  area: number
  images: string[]
  amenities: string[]
  matchScore: number
  matchReason: string
  source: 'estora-database' | 'web-firecrawl'
  sourceUrl?: string
  sourceLabel: string
  propertyData?: IProperty
}

export interface AiDiscoveryResponse {
  query: string
  preferences: ExtractedPreferences
  mode: 'live-ai-firecrawl' | 'ai-ranked-database' | 'database-fallback'
  notice?: string
  providers: {
    firecrawlConfigured: boolean
    aiModelConfigured: boolean
    aiProvider: 'gemini' | 'openai' | 'none'
  }
  results: DiscoveryResultItem[]
}

export function extractPreferencesHeuristic(
  rawQuery: string,
  overrides?: Partial<ExtractedPreferences> & { amenity?: string }
): ExtractedPreferences {
  const q = rawQuery.toLowerCase()

  const detectedCity =
    overrides?.city ||
    KNOWN_CITIES.find((c) => q.includes(c.toLowerCase())) ||
    (q.includes('bangalore') ? 'Bengaluru' : undefined) ||
    (q.includes('delhi') || q.includes('gurgaon') || q.includes('noida') ? 'Delhi NCR' : undefined)

  const bedMatch = q.match(/(\d+)\s*(?:bhk|bed(?:room)?s?)/)
  const wordBeds = q.includes('three bedroom') ? 3 : q.includes('two bedroom') ? 2 : q.includes('four bedroom') ? 4 : undefined
  const bedrooms = overrides?.bedrooms ?? (bedMatch ? Number(bedMatch[1]) : wordBeds)

  const propertyType =
    overrides?.propertyType ||
    KNOWN_TYPES.find((t) => q.includes(t.toLowerCase())) ||
    (q.includes('flat') ? 'Apartment' : undefined)

  const priceMatch = q.match(/(?:under|below|max|upto|up to|budget)?\s*₹?\s*(\d+(?:\.\d+)?)\s*(cr|crore|crores|lakh|lakhs|lac|l\b|k\b)/)
  let maxPrice = overrides?.maxPrice
  if (!maxPrice && priceMatch) {
    const num = Number(priceMatch[1])
    const unit = priceMatch[2]
    maxPrice = unit.startsWith('cr') ? num * 1e7 : unit === 'k' ? num * 1e3 : num * 1e5
  }

  let listingType: 'sale' | 'rent' | undefined = overrides?.listingType
  if (!listingType) {
    if (/\b(rent|rental|renting|lease|tenant)\b/.test(q)) listingType = 'rent'
    else if (/\b(buy|purchase|sale|own)\b/.test(q)) listingType = 'sale'
  }

  const amenities = new Set<string>()
  for (const [term, canonical] of AMENITY_TERMS) {
    if (q.includes(term)) amenities.add(canonical)
  }
  if (overrides?.amenity) amenities.add(overrides.amenity)

  return {
    city: detectedCity,
    maxPrice,
    bedrooms,
    propertyType,
    listingType,
    amenities: Array.from(amenities),
  }
}

function deduplicateResults(items: DiscoveryResultItem[]): DiscoveryResultItem[] {
  const seen = new Set<string>()
  const output: DiscoveryResultItem[] = []
  for (const item of items) {
    const key = (item.sourceUrl || `${item.title}-${item.city}-${item.price}`).toLowerCase().trim()
    if (!seen.has(key)) {
      seen.add(key)
      output.push(item)
    }
  }
  return output
}

function scoreProperty(p: IProperty, prefs: ExtractedPreferences): { score: number; reason: string } {
  let score = 62
  const reasons: string[] = []

  if (prefs.city && p.location.city.toLowerCase().includes(prefs.city.toLowerCase())) {
    score += 12
    reasons.push(`in ${p.location.city}`)
  }
  if (prefs.listingType && p.listingType === prefs.listingType) {
    score += 6
    reasons.push(p.listingType === 'rent' ? 'available for rent' : 'available to buy')
  }
  if (prefs.propertyType && p.propertyType.toLowerCase() === prefs.propertyType.toLowerCase()) {
    score += 6
    reasons.push(p.propertyType.toLowerCase())
  }
  if (prefs.bedrooms && p.bedrooms === prefs.bedrooms) {
    score += 8
    reasons.push(`${p.bedrooms} BHK`)
  }
  if (prefs.maxPrice && p.price <= prefs.maxPrice) {
    score += 8
    reasons.push('within your budget')
  }

  const matchedAmenities = prefs.amenities.filter((a) =>
    p.amenities.some((pa) => pa.toLowerCase().includes(a.toLowerCase()))
  )
  if (matchedAmenities.length > 0) {
    score += Math.min(12, matchedAmenities.length * 4)
    reasons.push(`offers ${matchedAmenities.join(', ').toLowerCase()}`)
  }

  const clamped = Math.min(99, Math.max(55, score))
  const reason = reasons.length
    ? `Matches ${reasons.join(', ')}.`
    : `${p.propertyType} in ${p.location.locality}, ${p.location.city} matching your search criteria.`

  return { score: clamped, reason }
}

async function searchWithFirecrawl(query: string, prefs: ExtractedPreferences): Promise<DiscoveryResultItem[]> {
  if (!isFirecrawlConfigured()) return []

  const searchQuery = [
    prefs.bedrooms ? `${prefs.bedrooms} BHK` : '',
    prefs.propertyType || 'property',
    prefs.listingType === 'rent' ? 'for rent' : 'for sale',
    prefs.city ? `in ${prefs.city}` : 'in India',
    query,
  ]
    .filter(Boolean)
    .join(' ')

  const response = await retryWithBackoff(
    () =>
      axios.post(
        `${env.ai.firecrawlBaseUrl}/search`,
        {
          query: searchQuery,
          limit: 6,
          scrapeOptions: { formats: ['markdown'] },
        },
        {
          headers: {
            Authorization: `Bearer ${env.ai.firecrawlApiKey}`,
            'Content-Type': 'application/json',
          },
          timeout: 15000,
        }
      ),
    { retries: 2, initialDelayMs: 600 }
  )

  const rawItems: Array<{ url?: string; title?: string; description?: string; markdown?: string }> =
    Array.isArray(response.data?.data) ? response.data.data : []

  const normalized: DiscoveryResultItem[] = []
  for (const item of rawItems) {
    if (!item.url || !item.title) continue
    const textBlob = `${item.title} ${item.description || ''} ${(item.markdown || '').slice(0, 600)}`.toLowerCase()

    // Filter out rentals if user explicitly asked to buy
    const looksRental = /\b(for rent|per month|\/mo|monthly rent)\b/.test(textBlob)
    if (prefs.listingType === 'sale' && looksRental) continue
    if (prefs.listingType === 'rent' && !looksRental) continue

    const priceExtract = textBlob.match(/₹\s*(\d+(?:\.\d+)?)\s*(cr|crore|lakh|lac)/i)
    const estimatedPrice = priceExtract
      ? Number(priceExtract[1]) * (priceExtract[2].toLowerCase().startsWith('cr') ? 1e7 : 1e5)
      : 0

    if (prefs.maxPrice && estimatedPrice > prefs.maxPrice * 1.15) continue

    normalized.push({
      id: `web-${Buffer.from(item.url).toString('base64url').slice(0, 16)}`,
      title: item.title.trim().slice(0, 120),
      city: prefs.city || 'India',
      locality: 'External listing',
      address: item.description?.slice(0, 160) || item.url,
      price: estimatedPrice,
      listingType: looksRental ? 'rent' : 'sale',
      propertyType: prefs.propertyType || 'Property',
      bedrooms: prefs.bedrooms || 0,
      bathrooms: 0,
      area: 0,
      images: [],
      amenities: [],
      matchScore: 76,
      matchReason: 'Discovered via live Firecrawl search matching your requirements.',
      source: 'web-firecrawl',
      sourceUrl: item.url,
      sourceLabel: 'Web discovery (Firecrawl)',
    })
  }

  return normalized
}

async function rerankWithAiModel(
  query: string,
  candidates: DiscoveryResultItem[]
): Promise<DiscoveryResultItem[] | null> {
  if (!candidates.length || !isAiModelConfigured()) return null

  const summary = candidates.map((c, idx) => ({
    index: idx,
    title: c.title,
    city: c.city,
    locality: c.locality,
    price: c.price,
    listingType: c.listingType,
    propertyType: c.propertyType,
    bedrooms: c.bedrooms,
    amenities: c.amenities,
    source: c.sourceLabel,
  }))

  const prompt = [
    'You are an Indian real estate ranking assistant for ESTORA.',
    `User query: "${query}"`,
    'Rank the candidate properties below and explain concisely why each matches.',
    'Return ONLY valid JSON array of objects: [{"index": number, "score": number (50-99), "reason": string}].',
    JSON.stringify(summary),
  ].join('\n\n')

  try {
    let rawText = ''
    if (env.ai.geminiApiKey) {
      const res = await retryWithBackoff(
        () =>
          axios.post(
            `https://generativelanguage.googleapis.com/v1beta/models/${env.ai.geminiModel}:generateContent?key=${env.ai.geminiApiKey}`,
            {
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { responseMimeType: 'application/json', temperature: 0.2 },
            },
            { timeout: 12000 }
          ),
        { retries: 2, initialDelayMs: 500 }
      )
      rawText = res.data?.candidates?.[0]?.content?.parts?.[0]?.text || ''
    } else if (env.ai.openaiApiKey) {
      const res = await retryWithBackoff(
        () =>
          axios.post(
            'https://api.openai.com/v1/chat/completions',
            {
              model: env.ai.openaiModel,
              messages: [{ role: 'user', content: prompt }],
              temperature: 0.2,
            },
            {
              headers: {
                Authorization: `Bearer ${env.ai.openaiApiKey}`,
                'Content-Type': 'application/json',
              },
              timeout: 12000,
            }
          ),
        { retries: 2, initialDelayMs: 500 }
      )
      rawText = res.data?.choices?.[0]?.message?.content || ''
    }

    const cleaned = rawText.replace(/```json|```/g, '').trim()
    const rankings = JSON.parse(cleaned) as Array<{ index: number; score: number; reason: string }>
    if (!Array.isArray(rankings)) return null

    const ranked: DiscoveryResultItem[] = []
    for (const r of rankings) {
      const item = candidates[r.index]
      if (!item) continue
      ranked.push({
        ...item,
        matchScore: Math.min(99, Math.max(50, Math.round(Number(r.score) || item.matchScore))),
        matchReason: typeof r.reason === 'string' && r.reason.trim() ? r.reason.trim() : item.matchReason,
      })
    }
    return ranked.length ? ranked : null
  } catch (error) {
    console.warn('[ai-hub] AI reranking failed, using deterministic scoring:', (error as Error).message)
    return null
  }
}

export async function discoverProperties(
  query: string,
  filterOverrides?: {
    city?: string
    maxPrice?: number
    bedrooms?: number
    propertyType?: string
    listingType?: 'sale' | 'rent'
    amenity?: string
  }
): Promise<AiDiscoveryResponse> {
  const prefs = extractPreferencesHeuristic(query, filterOverrides)

  // 1. Query actual ESTORA MongoDB catalogue
  const mongoQuery: Record<string, unknown> = { status: 'active' }
  if (prefs.city) {
    mongoQuery['location.city'] = new RegExp(prefs.city.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
  }
  if (prefs.propertyType) {
    mongoQuery.propertyType = prefs.propertyType
  }
  if (prefs.listingType) {
    mongoQuery.listingType = prefs.listingType
  }
  if (prefs.bedrooms !== undefined && prefs.bedrooms > 0) {
    mongoQuery.bedrooms = prefs.bedrooms
  }
  if (prefs.maxPrice && prefs.maxPrice > 0) {
    mongoQuery.price = { $lte: prefs.maxPrice }
  }
  if (filterOverrides?.amenity) {
    mongoQuery.amenities = new RegExp(filterOverrides.amenity.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
  }

  let dbProperties = await Property.find(mongoQuery).limit(20).exec()

  // Soften sea-facing/amenity query if exact match returns empty
  if (dbProperties.length === 0 && prefs.city) {
    const fallbackQuery: Record<string, unknown> = {
      status: 'active',
      'location.city': mongoQuery['location.city'],
      ...(prefs.listingType ? { listingType: prefs.listingType } : {}),
    }
    dbProperties = await Property.find(fallbackQuery).limit(10).exec()
  }

  // Filter strictly for explicit sea-facing request on DB results if any exist
  const dbResults: DiscoveryResultItem[] = dbProperties
    .filter((p) => {
      if (prefs.amenities.includes('Sea-facing')) {
        return p.amenities.some((a) => a.toLowerCase().includes('sea')) ||
          p.description.toLowerCase().includes('sea')
      }
      return true
    })
    .map((p) => {
      const { score, reason } = scoreProperty(p, prefs)
      return {
        id: p._id.toString(),
        title: p.title,
        city: p.location.city,
        locality: p.location.locality,
        address: p.location.address,
        price: p.price,
        listingType: p.listingType,
        propertyType: p.propertyType,
        bedrooms: p.bedrooms,
        bathrooms: p.bathrooms,
        area: p.area,
        images: p.images.map((img) => img.url),
        amenities: p.amenities,
        matchScore: score,
        matchReason: reason,
        source: 'estora-database',
        sourceLabel: 'ESTORA Catalogue',
        propertyData: p,
      }
    })

  // 2. Optionally discover external listings via Firecrawl
  let webResults: DiscoveryResultItem[] = []
  if (isFirecrawlConfigured()) {
    try {
      webResults = await searchWithFirecrawl(query, prefs)
    } catch (error) {
      console.warn('[ai-hub] Firecrawl search failed:', (error as Error).message)
    }
  }

  const combined = deduplicateResults([...dbResults, ...webResults])
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, 9)

  // 3. Optionally rerank with configured AI model
  const aiRanked = await rerankWithAiModel(query, combined)
  const finalResults = (aiRanked || combined).slice(0, 6)

  const firecrawlConfigured = isFirecrawlConfigured()
  const aiModelConfigured = isAiModelConfigured()
  const aiProvider: 'gemini' | 'openai' | 'none' = env.ai.geminiApiKey
    ? 'gemini'
    : env.ai.openaiApiKey
      ? 'openai'
      : 'none'

  let mode: AiDiscoveryResponse['mode'] = 'database-fallback'
  let notice: string | undefined

  if (firecrawlConfigured && aiModelConfigured) {
    mode = 'live-ai-firecrawl'
  } else if (aiModelConfigured) {
    mode = 'ai-ranked-database'
    notice = 'AI ranking is active on ESTORA database listings. Configure FIRECRAWL_API_KEY to enable live web discovery.'
  } else {
    notice =
      'Running in database discovery mode using actual MongoDB listings. Configure GEMINI_API_KEY (or OPENAI_API_KEY) and FIRECRAWL_API_KEY in backend/.env to enable external web scraping and LLM ranking.'
  }

  return {
    query,
    preferences: prefs,
    mode,
    notice,
    providers: {
      firecrawlConfigured,
      aiModelConfigured,
      aiProvider,
    },
    results: finalResults,
  }
}
