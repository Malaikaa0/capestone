import rateLimit from 'express-rate-limit'

// Strict rate limiter for public submit endpoint
// 10 submissions per IP per 15 minutes to prevent spam
export const submitLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // 10 requests per window
  message: { success: false, error: 'Too many submissions. Please try again later.' },
  standardHeaders: true,
  legacyHeaders: false
})

// Relaxed rate limiter for authenticated dashboard API
// 200 requests per 15 minutes for normal usage
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: { success: false, error: 'Too many requests. Please slow down.' },
  standardHeaders: true,
  legacyHeaders: false
})
