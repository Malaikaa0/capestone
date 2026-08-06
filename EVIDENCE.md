# Evidence

## Checklist proof

- Auth required on widget CRUD endpoints: backend test suite covers unauthenticated widget requests returning 401.
- Tenant isolation enforced at query level: widget routes filter by the authenticated user id via `.eq('business_id', businessId)`.
- Embed snippet generated per widget: the widget route serializes each widget with an `embed_snippet` field and the frontend detail view displays the embed snippet.
- Config endpoint returns small payload with Cache-Control: the public config endpoint sets `Cache-Control: public, max-age=60`.
- Widget JS served as versioned bundle: the backend serves `/widget.v1.js` with `Cache-Control: public, max-age=31536000, immutable`.
- CORS headers and preflight: submission and widget routes expose `OPTIONS` handlers and the tests assert preflight success.
- Input validation and 4xx handling: validation middleware returns `400` JSON errors for malformed payloads and the server returns `413` for oversized payloads.
- Valid submissions stored: the submission route inserts into the `submissions` table and responds with success.
- Rate limiting: the submission route uses a custom limiter that returns `429` once the burst threshold is exceeded.
- Spam control: the honeypot field is checked and silently rejects suspicious submissions.
- Geo fallback chain: the geo enrichment service tries provider A then provider B, returning nulls if both fail.
- Failing email/webhook does not prevent submission: the submission route sends email notifications in a fire-and-forget `setImmediate` handler.

## Runtime proof

- Backend health check: `powershell -NoProfile -Command "(Invoke-WebRequest -UseBasicParsing -Uri http://localhost:3001/health).Content"`
  returned `{"status":"ok","timestamp":"2026-08-06T12:02:55.556Z"}`.
