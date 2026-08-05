# Missing Requirements — From PDF Review

These were NOT covered in the original steering files.
Kiro must account for all of these during implementation.

---

## 1. Geo Enrichment + Fallback Chain

**What:** When a form is submitted, take the visitor's IP and turn it into location data (country, city).

**Two free providers (use in this order):**
- Provider A: `ip-api.com` — no key needed, 45 req/min free
- Provider B: `ipapi.co` — no key needed, ~1000 lookups/day free

**Fallback logic (mandatory):**
```
Request arrives
    → Try ip-api.com
        → Success? Enrich submission with geo data, save
        → Fail? Try ipapi.co
            → Success? Enrich submission with geo data, save
            → Fail? Save submission WITHOUT geo data — never block the save
```

**In tests:** Mock both providers. One mock answers, one you can toggle "down". Never hit real APIs in tests.

**In submissions table — add these columns:**
```sql
geo_country   text   -- e.g. "Pakistan"
geo_city      text   -- e.g. "Islamabad"
geo_provider  text   -- which provider answered, or null if both failed
```

---

## 2. Honeypot Spam Field

**What:** A hidden form field in the widget that humans never see (CSS hidden), but bots fill automatically.

**How it works:**
- Widget renders a field like `<input name="website" style="display:none" tabindex="-1">`
- On submit, backend checks: if `website` field has any value → silently reject (return 200 but don't save)
- Never tell the bot it was rejected — just return 200 OK

**Why silent 200?** If you return 4xx, bots adapt. Silent drop is better.

**In tests:** One test must prove a filled honeypot submission is dropped without saving.

---

## 3. Versioned Widget Bundle

**What:** The widget JS file URL must change when its content changes, so browsers can cache it forever safely.

**How:**
- Serve as `widget.v1.js` (or use a content hash: `widget.abc123.js`)
- Set cache header: `Cache-Control: public, max-age=31536000, immutable` (cache 1 year)
- Widget config endpoint (the JSON with form fields) gets a SHORT cache: `Cache-Control: public, max-age=60`
- When you update the widget code → bump the version in the filename → old cache is automatically busted

**Why two different cache durations?**
- The JS bundle rarely changes → cache long
- The config (form fields) can change anytime → cache short

---

## 4. Required GitHub Files (Evaluator checks these automatically)

PDF requires exactly these 5 files in the repo root. Missing any = points deducted before a human reviews.

### `EVIDENCE.md`
For every checkbox in the Definition of Done, paste real proof:
- A test name + its output
- A curl command + response
- A log line

Fill this AS YOU GO, not at the end.

```markdown
## Widget Management
- [x] POST /api/widgets creates widget
  curl -X POST ... → 201 {"id": "abc123", ...}

## Rate Limiting
- [x] 429 returned after 10 requests
  Test: submitLimiter.test.ts → "returns 429 on burst" ✓
```

### `BUILDLOG.md`
Honest log of AI usage. Evaluator checks this. "AI wrote it" is not acceptable at demo.

```markdown
## Session 1 — M0 Setup
- Used AI to scaffold Express + TypeScript boilerplate
- AI suggested wrong tsconfig strict setting — fixed manually
- Wrote CORS middleware myself after AI version had wrong preflight handling

## Session 2 — Submission Route
- AI helped with Zod schema structure
- Geo fallback chain logic: AI gave a start, rewrote the error boundary myself
```

### `capstone.yaml`
Machine-readable manifest the evaluator runs:

```yaml
run: docker compose up
seed: npm run seed
test: npm test
base_url: http://localhost:3001
endpoints:
  - POST /api/submit/:apiKey
  - GET /api/widget/:apiKey
  - GET /api/submissions/:widgetId
  - POST /api/widgets
  - GET /api/widgets
```

### `.env.example`
```env
SUPABASE_URL=
SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
FRONTEND_URL=http://localhost:5173
PORT=3001
GEO_PROVIDER_A=http://ip-api.com/json
GEO_PROVIDER_B=https://ipapi.co
```

### `README.md` must include:
- What the system does
- Architecture diagram (ASCII is fine)
- Exact run + seed steps
- Honest "limitations" section

---

## 5. Background Job

**What:** At least one slow/non-critical task must run OFF the main request path.

**What to use it for here:** Email/webhook notification after a submission saves.

**Pattern:**
```typescript
// Route handler — returns immediately
app.post('/api/submit/:apiKey', async (req, res) => {
  await saveSubmission(data)        // sync — must complete
  res.status(200).json({ success: true })  // respond immediately

  // Fire and forget — runs after response sent
  setImmediate(async () => {
    try {
      await sendEmailNotification(email, data)
    } catch (err) {
      console.error('[submit] [email]:', err.message)
      // already responded — this failure means nothing to the user
    }
  })
})
```

**Why `setImmediate`?** User gets their 200 instantly. Email goes out after. If it fails, user never knows — submission is already saved.

---

## 6. Idempotency on Submissions

**What:** If the same form is submitted twice (network retry, double-click), it should only be saved once.

**How:**
- Widget generates a unique `submissionKey` on form load (e.g. `widgetId + timestamp + random`)
- Sends it with every submission in the request body
- Backend checks: if `submissionKey` already exists in DB → return 200 but don't save again

**Add to submissions table:**
```sql
submission_key  text UNIQUE  -- idempotency key from widget
```

**In tests:** Submit same key twice → only one row in DB.

---

## 7. Multi-Tenant Isolation (Explicit Query-Level Enforcement)

**What:** Every single DB query that touches widgets or submissions must filter by the logged-in business's ID. Never trust the client to send their own ID.

**Pattern — always do this:**
```typescript
// CORRECT — tenant ID comes from verified JWT, not request body
const { data } = await supabase
  .from('submissions')
  .select('*')
  .eq('widget_id', widgetId)
  .eq('business_id', req.user.id)  // ← from JWT, not req.body

// WRONG — never do this
const businessId = req.body.businessId  // attacker can send anyone's ID
```

**Proof required in EVIDENCE.md:** Show that a request with Tenant A's JWT cannot retrieve Tenant B's widget or submissions (401 or 404 response).

---

## 8. Test Coverage Required by PDF

These specific test cases are checked by the evaluator. All must exist:

| Test | What it proves |
|---|---|
| CORS preflight OPTIONS request | Returns correct headers |
| Invalid payload (missing required field) | Returns 4xx, never 500 |
| Oversized payload | Returns 413 |
| Burst of requests | Returns 429, next normal request still works |
| Filled honeypot field | Submission silently dropped |
| Provider A down, Provider B up | Submission saved, enriched by B |
| Both providers down | Submission saved, no geo data |
| Email/webhook throws | Submission still returns 200 and is saved |
| Same submissionKey sent twice | Only one row in DB |

---

## Quick Checklist for Kiro

- [ ] Geo enrichment service with 2-provider fallback chain
- [ ] Honeypot field in widget + backend check
- [ ] Widget JS served with versioned filename + long cache header
- [ ] Config endpoint with short cache header (max-age=60)
- [ ] EVIDENCE.md created and filled per checkbox
- [ ] BUILDLOG.md maintained every session
- [ ] capstone.yaml in repo root
- [ ] Background job pattern for email (setImmediate / fire-and-forget)
- [ ] Idempotency key on submissions table + duplicate check
- [ ] All tenant queries filter by JWT user ID — never req.body
- [ ] All 9 test cases above written and passing
