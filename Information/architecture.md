# Architecture Decisions

## System Flow

```
[Business Dashboard]
        |
        | (creates widget, gets script tag)
        |
[Capestone Backend API]
        |
        | (stores widget config)
        |
[Supabase DB]

--- separately ---

[Third-party website] → loads → [capestone-widget.js]
                                        |
                                        | (visitor submits form)
                                        |
                               [POST /api/submit/:widgetId]
                                        |
                               [Rate Limiter Middleware]
                                        |
                               [CORS Check Middleware]
                                        |
                               [Zod Validation]
                                        |
                               [Save to Supabase] ← ALWAYS runs
                                        |
                               [Try: Send Email]  ← optional, can fail
                                        |
                               [Return 200 OK]
```

---

## Database Schema (Supabase)

### `businesses` table
Handled by Supabase Auth — no custom table needed. Use `auth.users`.

### `widgets` table
```sql
id          uuid PRIMARY KEY DEFAULT gen_random_uuid()
business_id uuid REFERENCES auth.users(id)
name        text NOT NULL
fields      jsonb NOT NULL        -- array of field configs
api_key     text UNIQUE NOT NULL  -- used to identify widget on submit
created_at  timestamptz DEFAULT now()
```

### `submissions` table
```sql
id          uuid PRIMARY KEY DEFAULT gen_random_uuid()
widget_id   uuid REFERENCES widgets(id)
data        jsonb NOT NULL        -- submitted field values
origin      text                  -- which site submitted
ip_hash     text                  -- hashed IP, not raw
created_at  timestamptz DEFAULT now()
```

---

## Widget API Key Flow

1. Business creates a widget → backend generates a unique `api_key`
2. Script tag includes that key: `<script src="..." data-key="abc123">`
3. Widget JS reads `data-key` from the script tag
4. On submit, sends `POST /api/submit/abc123` with form data
5. Backend looks up widget by `api_key`, validates, saves submission

---

## CORS Strategy

```typescript
// Allow all origins ONLY on the submit endpoint
app.use('/api/submit', cors({ origin: '*' }))

// Lock down everything else to your own frontend domain
app.use(cors({ origin: process.env.FRONTEND_URL }))
```

---

## Rate Limiter Config

```typescript
// Strict on submit (public endpoint)
const submitLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,                   // 10 submissions per IP
  message: { error: 'Too many submissions. Try again later.' }
})

// Relaxed on dashboard (authenticated users)
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200
})
```

---

## Graceful Degradation Pattern

```typescript
// CORE — never fails silently
const { error } = await supabase
  .from('submissions')
  .insert({ widget_id, data, origin })

if (error) {
  return res.status(500).json({ error: 'Failed to save submission' })
}

// OPTIONAL — failing here is okay
try {
  await sendEmailNotification(businessEmail, data)
} catch (err) {
  console.error('Email notification failed:', err.message)
  // do not rethrow — submission already saved
}

return res.status(200).json({ success: true })
```

---

## Widget JS Strategy

The widget script must:
1. Read `data-key` from its own `<script>` tag
2. Fetch widget config from `GET /api/widget/:apiKey`
3. Inject a form into the page (pure DOM manipulation)
4. On submit, POST to `/api/submit/:apiKey`
5. Show success/error message in place

No React. No bundler needed for the widget itself. One plain `.js` file served statically.
