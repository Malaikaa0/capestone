import cors from 'cors'

// Origins allowed to reach the dashboard API.
// Read lazily inside the callback so dotenv.config() has already run by the
// time we look at FRONTEND_URL (imports are evaluated before it).
function dashboardOrigins(): string[] {
  return [
    process.env.FRONTEND_URL || 'http://localhost:5173',
    'http://localhost:8888', // local test form
    'http://localhost:8080'  // alternative test port
  ]
}

// CORS for dashboard endpoints - only allow our frontend
export const dashboardCors = cors({
  origin(origin, callback) {
    // No Origin header at all (curl, Postman, server-to-server) - allow
    if (!origin || dashboardOrigins().includes(origin)) {
      return callback(null, true)
    }

    // Disallowed origin: omit the CORS headers and let the browser block it.
    // Passing an Error here instead would surface as a 500 from the error
    // handler, which is a server fault for what is a client policy decision.
    callback(null, false)
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  optionsSuccessStatus: 200
})

// CORS for public widget endpoints - allow any origin
// This is necessary because the widget runs on third-party websites
export const publicCors = cors({
  origin: '*',
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type'],
  optionsSuccessStatus: 200
})
