import { ChevronDown, ExternalLink, Sparkles } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import type { AiDiscoveryResponse, AiDiscoveryResult } from '../types'
import { aiService } from '../services/aiService'
import { Eyebrow } from '../components/common/Heading'
import { Empty } from '../components/common/Empty'
import { PropertyCard } from '../components/property/PropertyCard'
import { usePageMeta } from '../hooks/usePageMeta'
import { AI_EXAMPLES, CITIES, PROPERTY_TYPES, ui } from '../utils/constants'
import { extractApiError, formatMoney } from '../utils/formatters'

export function AIHubPage() {
  usePageMeta('AI Property Hub', 'Discover Indian properties using natural language search powered by ESTORA.')

  const [query, setQuery] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [city, setCity] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [bedrooms, setBedrooms] = useState('')
  const [propertyType, setPropertyType] = useState('')
  const [amenity, setAmenity] = useState('')

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [statusMode, setStatusMode] = useState<string>('')
  const [response, setResponse] = useState<AiDiscoveryResponse | null>(null)
  const [history, setHistory] = useState<string[]>([])

  useEffect(() => {
    aiService
      .getStatus()
      .then((res) => setStatusMode(res.mode))
      .catch(() => setStatusMode(''))
  }, [])

  async function runSearch(input: string) {
    const trimmed = input.trim()
    setError('')
    if (trimmed.length < 5) {
      setError('Describe what you are looking for in at least 5 characters.')
      return
    }
    setQuery(trimmed)
    setLoading(true)
    setResponse(null)
    setHistory((prev) => [trimmed, ...prev.filter((x) => x !== trimmed)].slice(0, 5))

    try {
      const data = await aiService.discover(trimmed, {
        ...(city ? { city } : {}),
        ...(maxPrice ? { maxPrice: Number(maxPrice) } : {}),
        ...(bedrooms ? { bedrooms: Number(bedrooms) } : {}),
        ...(propertyType ? { propertyType } : {}),
        ...(amenity ? { amenity } : {}),
      })
      setResponse(data)
    } catch (err) {
      setError(extractApiError(err, 'AI discovery is temporarily unavailable.'))
    } finally {
      setLoading(false)
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    void runSearch(query)
  }

  function handleReset() {
    setQuery('')
    setCity('')
    setMaxPrice('')
    setBedrooms('')
    setPropertyType('')
    setAmenity('')
    setError('')
    setResponse(null)
  }

  function renderWebCard(item: AiDiscoveryResult) {
    return (
      <article key={item.id} className={`${ui.panel} grid gap-3 p-5`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded bg-forest px-2.5 py-1 text-xs font-semibold text-white">
            <Sparkles className="size-3.5" />
            {item.matchScore}% match
          </span>
          <span className="rounded bg-[#f2e4c7] px-2 py-0.5 text-xs font-semibold text-deep">
            {item.sourceLabel}
          </span>
        </div>
        <h3 className="font-editorial text-xl text-forest">{item.title}</h3>
        <p className="text-sm text-muted">
          {item.city} {item.price > 0 ? `· ${formatMoney(item.price)}` : ''}
        </p>
        <p className="text-sm leading-6 text-muted">{item.matchReason}</p>
        {item.sourceUrl && (
          <a
            href={item.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-10 items-center gap-1.5 font-semibold text-forest underline"
          >
            View source listing
            <ExternalLink className="size-4" />
          </a>
        )}
      </article>
    )
  }

  return (
    <div className={`${ui.wrap} py-9 sm:py-12`}>
      <div className="rounded-xl bg-deep p-5 text-white sm:p-10 lg:px-14">
        <Eyebrow light>OPTIONAL DISCOVERY TOOL</Eyebrow>
        <h1 className="mt-3 max-w-3xl font-editorial text-[clamp(2.35rem,6vw,4.2rem)] leading-[1.08]">
          Tell us what home feels right to you.
        </h1>
        <p className="mt-4 max-w-xl leading-7 text-ivory">
          Describe your ideal home naturally. ESTORA extracts your preferences and ranks matching properties from our
          live database{statusMode === 'live-ai-firecrawl' ? ' and web sources.' : '.'}
        </p>
        {statusMode && statusMode !== 'live-ai-firecrawl' && (
          <p className="mt-2 text-sm text-[#edcf94]">
            {statusMode === 'ai-ranked-database'
              ? 'AI ranking active on ESTORA MongoDB catalogue (Firecrawl API key not configured).'
              : 'Database discovery mode active on real MongoDB listings. Add GEMINI_API_KEY and FIRECRAWL_API_KEY in backend/.env to enable external web discovery & LLM ranking.'}
          </p>
        )}

        <form className="mt-6 rounded-lg bg-white p-3 text-ink" onSubmit={handleSubmit}>
          <textarea
            className="min-h-24 w-full rounded p-2 text-base placeholder:text-muted focus:outline-none"
            aria-label="Describe your ideal home"
            placeholder="Try: Find a spacious 2BHK apartment in Mumbai under ₹1.5 crore near metro connectivity."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />

          {showFilters && (
            <div className="grid gap-3 border-t border-line p-2 sm:grid-cols-2 lg:grid-cols-5">
              <label className="grid gap-1 text-sm font-medium">
                <span>City</span>
                <select className={ui.field} value={city} onChange={(e) => setCity(e.target.value)}>
                  <option value="">Any</option>
                  {CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1 text-sm font-medium">
                <span>Budget (INR)</span>
                <input
                  type="number"
                  min="0"
                  className={ui.field}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                />
              </label>
              <label className="grid gap-1 text-sm font-medium">
                <span>Bedrooms</span>
                <select className={ui.field} value={bedrooms} onChange={(e) => setBedrooms(e.target.value)}>
                  <option value="">Any</option>
                  {['1', '2', '3', '4'].map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1 text-sm font-medium">
                <span>Property type</span>
                <select className={ui.field} value={propertyType} onChange={(e) => setPropertyType(e.target.value)}>
                  <option value="">Any</option>
                  {PROPERTY_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1 text-sm font-medium">
                <span>Amenity</span>
                <select className={ui.field} value={amenity} onChange={(e) => setAmenity(e.target.value)}>
                  <option value="">Any</option>
                  {['Balcony', 'Covered parking', 'Swimming pool', 'Metro connectivity', 'Near IT parks', 'Private garden'].map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}

          <div className="flex flex-wrap justify-between gap-2">
            <button
              className={ui.secondary}
              type="button"
              aria-expanded={showFilters}
              onClick={() => setShowFilters((v) => !v)}
            >
              {showFilters ? 'Hide optional filters' : 'Optional filters'}
              <ChevronDown className="size-4" />
            </button>
            <div className="flex flex-wrap gap-2">
              <button className={ui.secondary} type="button" onClick={handleReset}>
                Clear search
              </button>
              <button className={ui.primary} type="submit" disabled={loading}>
                <Sparkles className="size-4" />
                {loading ? 'Finding matches…' : 'Find my matches'}
              </button>
            </div>
          </div>

          {error && (
            <p className="mt-2 text-sm text-red-800" role="alert">
              {error}
            </p>
          )}
        </form>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <section>
          <h2 className="font-editorial text-2xl text-forest">Ideas to get you started</h2>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {AI_EXAMPLES.map((example) => (
              <button
                key={example}
                type="button"
                className={`${ui.panel} min-h-11 p-3 text-left leading-6 text-forest transition hover:bg-[#f2eadb]`}
                onClick={() => void runSearch(example)}
              >
                {example}
              </button>
            ))}
          </div>
        </section>

        <section>
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-editorial text-2xl text-forest">Search history</h2>
            {history.length > 0 && (
              <button type="button" className="min-h-11 text-forest underline" onClick={() => setHistory([])}>
                Clear history
              </button>
            )}
          </div>
          {history.length ? (
            <div className="grid">
              {history.map((item) => (
                <button
                  key={item}
                  type="button"
                  className="min-h-11 border-b border-line text-left text-forest hover:underline"
                  onClick={() => void runSearch(item)}
                >
                  {item}
                </button>
              ))}
            </div>
          ) : (
            <p className="mt-3 text-muted">Your recent searches will appear here during this session.</p>
          )}
        </section>
      </div>

      {loading && (
        <div className="mt-8" role="status">
          <p className="mb-3 font-semibold text-forest">Matching your preferences to homes…</p>
          <div className="grid gap-3 sm:grid-cols-3">
            {[0, 1, 2].map((n) => (
              <div key={n} className="h-36 animate-pulse rounded-lg bg-line" />
            ))}
          </div>
        </div>
      )}

      {response && (
        <section className="mt-8">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="font-editorial text-3xl text-forest">Your ranked matches</h2>
              {response.notice && <p className="mt-1 text-sm text-muted">{response.notice}</p>}
            </div>
            <span className="rounded-full bg-[#f2e4c7] px-3 py-1 text-xs font-semibold text-deep">
              {response.results.length} {response.results.length === 1 ? 'result' : 'results'}
            </span>
          </div>

          {response.results.length === 0 ? (
            <Empty
              title="No matches just yet"
              text="Try a nearby city, a wider budget, or fewer requirements."
              action={
                <button type="button" className={ui.secondary} onClick={handleReset}>
                  Clear search
                </button>
              }
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {response.results.map((item) =>
                item.propertyData ? (
                  <PropertyCard
                    key={item.id}
                    property={item.propertyData}
                    match={{
                      score: item.matchScore,
                      reason: item.matchReason,
                      sourceLabel: item.sourceLabel,
                    }}
                  />
                ) : (
                  renderWebCard(item)
                )
              )}
            </div>
          )}
        </section>
      )}
    </div>
  )
}

export default AIHubPage
