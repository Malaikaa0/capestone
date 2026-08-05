# Capestone

> Embeddable forms made easy. Create forms, get a script tag, capture submissions from any website.

## Overview

Capestone is a SaaS tool that allows businesses to create embeddable popup forms (like newsletter signups) and embed them on any website using a simple `<script>` tag. All submissions are captured and displayed in a business dashboard.

## Tech Stack

- **Backend:** Node.js + Express + TypeScript
- **Database & Auth:** Supabase (PostgreSQL)
- **Frontend:** React + TypeScript + Vite + Tailwind CSS
- **Widget:** Vanilla JavaScript
- **Hosting:** Render (backend) + Vercel (frontend)

## Project Structure

```
capestone/
├── backend/          # Express API server
├── frontend/         # React dashboard
├── widget/           # Embeddable vanilla JS widget
├── Information/      # Project documentation
└── README.md
```

## Setup Instructions

### Prerequisites

- Node.js 18+ and npm
- Supabase account (free tier)

### Backend Setup

1. Navigate to backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env` file from example:
```bash
cp .env.example .env
```

4. Add your Supabase credentials to `.env`:
   - Get these from your Supabase project dashboard
   - `SUPABASE_URL`: Your project URL
   - `SUPABASE_ANON_KEY`: Public anon key
   - `SUPABASE_SERVICE_ROLE_KEY`: Service role key (keep secret!)

5. Run development server:
```bash
npm run dev
```

Backend should be running on `http://localhost:3001`

### Frontend Setup

1. Navigate to frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env` file from example:
```bash
cp .env.example .env
```

4. Add your environment variables to `.env`:
   - Same Supabase credentials as backend
   - `VITE_BACKEND_URL=http://localhost:3001`

5. Run development server:
```bash
npm run dev
```

Frontend should be running on `http://localhost:5173`

### Database Setup

The full schema lives in [`backend/database.sql`](backend/database.sql). Open your
Supabase project → SQL Editor → paste the contents of that file → Run.

It creates two tables:

| Table | Purpose |
|---|---|
| `widgets` | Form definitions, one row per widget, owned by an `auth.users` row |
| `submissions` | Captured form data, plus origin, hashed IP, idempotency key and geo columns |

Businesses themselves are not stored — Supabase Auth owns them via `auth.users`.

Verify afterwards that both tables exist and that `submissions` has the
`submission_key`, `geo_country`, `geo_city` and `geo_provider` columns; the
submit endpoint writes to all four.

## Development Milestones

- [x] **M0:** Project Setup
- [ ] **M1:** Authentication (Signup/Login)
- [ ] **M2:** Widget Builder (Create forms)
- [ ] **M3:** Embeddable Widget (Vanilla JS)
- [ ] **M4:** Submission Handling (Capture data)
- [ ] **M5:** Dashboard (View submissions)
- [ ] **M6:** Tests & Deployment

## Key Features

- 🔐 Secure authentication with Supabase
- 🎨 Custom form builder with drag-and-drop fields
- 📦 One-line embed code for any website
- 🛡️ Rate limiting and spam protection (honeypot)
- 📊 Real-time submission dashboard with geo enrichment
- 🌐 CORS-enabled for cross-origin embedding
- 🔄 Idempotency to prevent duplicate submissions
- 🏢 Multi-tenant isolation with query-level enforcement

## Security Features

- JWT-based authentication
- Rate limiting (10 submissions per 15 min per IP)
- Input validation with Zod
- CORS properly configured
- Graceful degradation (core saves always work)
- IP hashing for privacy
- Honeypot spam detection
- Multi-tenant data isolation

## Limitations

### By Design
- **No file uploads**: Only text-based form fields (text, email, textarea, number)
- **No payment processing**: Out of scope for v1
- **No custom domains**: Widgets served from main domain only
- **No analytics/charts**: Simple submission list only (no graphs/metrics)
- **No multi-user teams**: One business account = one user

### Technical Constraints
- **Geo enrichment rate limits**: Subject to free tier limits of ip-api.com (45 req/min) and ipapi.co (1000/day)
- **Email notifications**: Currently stubbed (console.log only) - requires SendGrid/Mailgun integration in production
- **No real-time updates**: Dashboard requires manual refresh to see new submissions
- **No submission export**: No CSV/Excel export functionality (future enhancement)

### Production Readiness
To deploy to production, you'll need:
1. Set up email service (SendGrid, Mailgun, AWS SES)
2. Configure production Supabase instance
3. Set up proper monitoring (Sentry, LogRocket)
4. Implement database backup strategy
5. Add rate limiting with Redis for distributed systems
6. Set up SSL certificates
7. Configure production CORS origins

## Contributing

Developed by Rehan Ahmed (FAST-NUCES Islamabad)

## License

MIT
