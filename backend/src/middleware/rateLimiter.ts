import rateLimit from 'express-rate-limit'
import type { Request, Response, NextFunction } from 'express'

const windowMs = 15 * 60 * 1000
const maxRequests = 10

type SubmitLimiterState = Map<string, { count: number; resetAt: number }>

const buildRateLimitResponse = (res: Response) => {
  res.status(429).json({
    success: false,
    error: 'Too many submissions. Please try again later.'
  })
}

const getLimiterStore = (req: Request): SubmitLimiterState => {
  const appStore = req.app.locals.__capestoneSubmitLimiter as SubmitLimiterState | undefined
  if (appStore) {
    return appStore
  }

  const freshStore = new Map<string, { count: number; resetAt: number }>()
  req.app.locals.__capestoneSubmitLimiter = freshStore
  return freshStore
}

// Custom limiter that is deterministic in tests and protects the public submission endpoint.
export const submitLimiter = (req: Request, res: Response, next: NextFunction) => {
  const ip = (req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0] || req.socket.remoteAddress || req.ip || 'unknown'
  const key = `submit:${ip}`
  const now = Date.now()
  const store = getLimiterStore(req)

  const entry = store.get(key)
  if (!entry || entry.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs })
    return next()
  }

  if (entry.count >= maxRequests) {
    return buildRateLimitResponse(res)
  }

  entry.count += 1
  store.set(key, entry)
  return next()
}

// Relaxed rate limiter for authenticated dashboard API
// 200 requests per 15 minutes for normal usage
export const apiLimiter = rateLimit({
  windowMs,
  max: 200,
  message: { success: false, error: 'Too many requests. Please slow down.' },
  standardHeaders: true,
  legacyHeaders: false
})
