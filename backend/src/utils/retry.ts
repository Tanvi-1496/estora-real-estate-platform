export interface RetryOptions {
  retries?: number
  initialDelayMs?: number
  backoffFactor?: number
  shouldRetry?: (error: unknown) => boolean
}

export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const retries = options.retries ?? 3
  const initialDelayMs = options.initialDelayMs ?? 400
  const backoffFactor = options.backoffFactor ?? 2
  const shouldRetry =
    options.shouldRetry ??
    ((err: unknown) => {
      const status = (err as { response?: { status?: number } })?.response?.status
      if (typeof status === 'number') {
        return status === 429 || status >= 500
      }
      return true
    })

  let lastError: unknown
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn()
    } catch (error) {
      lastError = error
      if (attempt === retries || !shouldRetry(error)) {
        throw error
      }
      const jitter = Math.floor(Math.random() * 150)
      const delay = initialDelayMs * Math.pow(backoffFactor, attempt) + jitter
      await new Promise((resolve) => setTimeout(resolve, delay))
    }
  }
  throw lastError
}
