import type { Request, Response } from 'express'
import { env, isAiModelConfigured, isFirecrawlConfigured } from '../config/env.js'
import { AppError } from '../utils/AppError.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { discoverProperties } from '../services/aiHubService.js'

export const getAiStatus = asyncHandler(async (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    enabled: env.ai.enabled,
    firecrawlConfigured: isFirecrawlConfigured(),
    aiModelConfigured: isAiModelConfigured(),
    aiProvider: env.ai.geminiApiKey ? 'gemini' : env.ai.openaiApiKey ? 'openai' : 'none',
    mode:
      isFirecrawlConfigured() && isAiModelConfigured()
        ? 'live-ai-firecrawl'
        : isAiModelConfigured()
          ? 'ai-ranked-database'
          : 'database-fallback',
  })
})

export const discover = asyncHandler(async (req: Request, res: Response) => {
  if (!env.ai.enabled) {
    throw new AppError('AI Property Hub is currently disabled.', 403)
  }

  const { query, filters } = req.body as {
    query: string
    filters?: {
      city?: string
      maxPrice?: number
      bedrooms?: number
      propertyType?: string
      listingType?: 'sale' | 'rent'
      amenity?: string
    }
  }

  const result = await discoverProperties(query, filters)

  res.status(200).json({
    success: true,
    ...result,
  })
})
