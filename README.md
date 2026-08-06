# Capestone

Embeddable widget and lead-capture platform with authenticated widget management, public form submission, spam protection, geo enrichment, and a tenant-isolated dashboard.

## Architecture

```text
Browser / Website -> Widget Script -> Public API -> Supabase Database
                      \-> Submission endpoint with CORS / honeypot / rate limiting
Dashboard (React/Vite) -> Authenticated API -> Supabase Database
```

## Run locally

1. Install backend dependencies:
   - `cd backend && npm install`
2. Install frontend dependencies:
   - `cd frontend && npm install`
3. Copy the sample environment file:
   - `cp .env.example .env` from the repo root for backend environment values
   - `cp frontend/.env.example frontend/.env`
4. Start backend:
   - `cd backend && npm run dev`
5. Start frontend:
   - `cd frontend && npm run dev`

The backend runs on http://localhost:3001 and the frontend on http://localhost:5173.

## Seed / demo data

- Create an account via the signup page.
- Create a widget from the dashboard to generate an API key and embed snippet.
- Embed the generated snippet into a page to test submissions.

## Limitations

- The current email notification path is a fire-and-forget stub and does not integrate with a real provider yet.
- Geo enrichment depends on external providers and gracefully degrades to null values when they fail.
- The current implementation uses Supabase for persistence and expects a configured project and SQL schema.

## Tests

Run:

- `cd backend && npm test`

