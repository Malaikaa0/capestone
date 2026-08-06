import express from 'express'
import dotenv from 'dotenv'
import path from 'path'
import { apiLimiter } from './middleware/rateLimiter'
import { dashboardCors, publicCors } from './middleware/corsHandler'
import authRoutes from './routes/auth'
import widgetsRoutes from './routes/widgets'
import submissionsRoutes from './routes/submissions'
import publicRoutes from './routes/public'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 3001

// CORS is applied per-route, never globally.
// The widget endpoints must accept every origin - the widget runs on
// third-party sites we do not control - while the dashboard endpoints stay
// locked to our own frontend. A single global allowlist would reject exactly
// the cross-origin traffic this product exists to serve.
// See ./middleware/corsHandler.ts

// Add detailed request logging
app.use((req, res, next) => {
  console.log(`[REQUEST] ${req.method} ${req.path}`)
  next()
})

// Middleware
app.use(express.json({ limit: '1mb' })) // Limit payload size
app.use(express.urlencoded({ extended: true, limit: '1mb' }))

// Root endpoint
app.get('/', (req, res) => {
  res.json({ 
    message: 'Capestone API Server',
    status: 'running',
    version: '1.0.0',
    frontend: process.env.FRONTEND_URL || 'http://localhost:5173'
  })
})

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// Serve widget script with long cache headers (versioned filename)
app.get('/widget.v1.js', publicCors, (req, res) => {
  // Widget JS file changes rarely - cache for 1 year
  res.set('Cache-Control', 'public, max-age=31536000, immutable')
  res.sendFile(path.join(__dirname, '../../widget/capestone-widget.js'))
})

// Public routes (widget config, form submission)
app.use('/api', publicRoutes)
app.use('/api', submissionsRoutes)

// Protected dashboard routes - locked to the frontend origin, rate limited
app.use('/api/auth', dashboardCors, apiLimiter, authRoutes)
app.use('/api/widgets', dashboardCors, (req, res, next) => {
  console.log(`[ROUTER MOUNT] widgets router accessed - Path: ${req.path}, Method: ${req.method}`)
  next()
}, apiLimiter, widgetsRoutes)

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found'
  })
})

// Error handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('[ERROR]:', err.message)

  if (err.type === 'entity.too.large' || err.message?.includes('too large')) {
    return res.status(413).json({
      success: false,
      error: 'Payload too large'
    })
  }

  if (err.type === 'entity.parse.failed' || err.status === 400 || err.name === 'SyntaxError') {
    return res.status(400).json({
      success: false,
      error: 'Invalid JSON payload'
    })
  }

  res.status(500).json({
    success: false,
    error: 'Internal server error'
  })
})

app.listen(PORT, () => {
  console.log(`🚀 Capestone backend running on http://localhost:${PORT}`)
})
