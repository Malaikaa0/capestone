# Capestone Backend

Express + TypeScript API server for Capestone SaaS.

## Features

- 🔐 JWT authentication with Supabase
- 🌍 Geo enrichment with fallback chain (ip-api.com → ipapi.co)
- 🛡️ Honeypot spam detection
- 🔄 Idempotency for duplicate submissions
- ⚡ Rate limiting (10 submissions/15min per IP)
- 🎯 Multi-tenant isolation (query-level enforcement)
- 📧 Background email notifications (fire-and-forget)
- 🚀 Graceful degradation (core save always succeeds)

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create `.env` from example:
```bash
cp .env.example .env
```

3. Add your Supabase credentials to `.env`

4. Run database migrations in Supabase SQL Editor:
```bash
cat database.sql
# Copy and paste into Supabase SQL Editor
```

5. Start development server:
```bash
npm run dev
```

Server runs on `http://localhost:3001`

## API Endpoints

### Public Endpoints (no auth)
- `GET /health` - Health check
- `GET /api/widget/:apiKey` - Fetch widget config (for embed script)
- `POST /api/submit/:apiKey` - Submit form data (rate limited)

### Protected Endpoints (require Bearer token)
- `POST /api/auth/signup` - Create account
- `POST /api/auth/login` - Login
- `POST /api/auth/logout` - Logout
- `GET /api/widgets` - List user's widgets
- `POST /api/widgets` - Create widget
- `GET /api/widgets/:id` - Get widget details
- `DELETE /api/widgets/:id` - Delete widget
- `GET /api/submissions/:widgetId` - List submissions for widget

## Architecture Decisions

### Multi-Tenant Isolation
All queries filter by `req.user.id` from JWT. Never trust user ID from request body.

### Geo Enrichment Fallback Chain
```
Try ip-api.com → Success? Done
                 ↓ Fail
           Try ipapi.co → Success? Done
                          ↓ Fail
              Save with null geo data (never block save)
```

### Honeypot Spam Protection
Hidden field `website` in form. If filled → silently return 200 but don't save.

### Idempotency
Widget generates unique `submissionKey`. Backend checks before save. Duplicate key → skip save, return 200.

### Background Jobs
Email notification uses `setImmediate` to run after response sent. Submission saved first, email failure doesn't affect user.

## Environment Variables

```env
SUPABASE_URL=              # Your Supabase project URL
SUPABASE_ANON_KEY=         # Public anon key
SUPABASE_SERVICE_ROLE_KEY= # Service role key (keep secret!)
FRONTEND_URL=              # CORS allowed origin
PORT=3001                  # Server port
GEO_PROVIDER_A=            # ip-api.com endpoint
GEO_PROVIDER_B=            # ipapi.co endpoint
```

## Testing

```bash
npm test
```

Tests cover:
- CORS preflight
- Invalid payloads
- Oversized payloads
- Rate limiting
- Honeypot detection
- Geo fallback chain
- Email failure graceful degradation
- Idempotency

## Build for Production

```bash
npm run build
npm start
```
