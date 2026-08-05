# Milestones

## M0 — Project Setup
**Goal:** Repo exists, both backend and frontend boot locally.

- [ ] GitHub repo created (`capestone`)
- [ ] Backend: `npm init`, Express + TypeScript configured
- [ ] Frontend: Vite + React + TypeScript + Tailwind configured
- [ ] Supabase project created, `.env` vars in place
- [ ] `GET /health` returns `{ status: 'ok' }`
- [ ] README skeleton written

**Done when:** Both servers start without errors.

---

## M1 — Auth
**Goal:** A business can sign up and log in.

- [ ] Supabase Auth enabled (email/password)
- [ ] Frontend: Login page + Signup page
- [ ] Frontend: Protected routes (dashboard only for logged-in users)
- [ ] Backend: Supabase JWT verified on protected routes
- [ ] Session persists on refresh

**Done when:** Can sign up, log in, log out. Unauthenticated users can't access dashboard.

---

## M2 — Widget Builder
**Goal:** A logged-in business can create a form widget.

- [ ] `POST /api/widgets` — create widget (name + fields)
- [ ] `GET /api/widgets` — list my widgets
- [ ] `GET /api/widgets/:id` — single widget detail
- [ ] Frontend: Widget builder UI (add field name, field type)
- [ ] On create: `api_key` auto-generated and stored
- [ ] Widget detail page shows the `<script>` tag snippet

**Done when:** Business creates a widget and sees a copy-paste script tag.

---

## M3 — Embeddable Widget
**Goal:** The script tag actually works on any webpage.

- [ ] `widget/capestone-widget.js` created (vanilla JS)
- [ ] Script reads `data-key` from itself
- [ ] `GET /api/widget/:apiKey` — public endpoint returns widget config (fields)
- [ ] Widget renders form on page
- [ ] CORS open on public endpoints
- [ ] Widget tested in a plain HTML file locally

**Done when:** Paste script in a blank HTML file, form appears.

---

## M4 — Submission Handling
**Goal:** Submissions are caught, validated, saved.

- [ ] `POST /api/submit/:apiKey` endpoint
- [ ] Rate limiter on this route (10/15min per IP)
- [ ] Zod validation on submitted data
- [ ] Save to `submissions` table in Supabase
- [ ] Email notification wrapped in try/catch (graceful degradation)
- [ ] Widget shows success/error message after submit

**Done when:** Fill out form → submission appears in Supabase table. Email can fail but submission still saves.

---

## M5 — Dashboard
**Goal:** Business can see who submitted their forms.

- [ ] `GET /api/submissions/:widgetId` — paginated list
- [ ] Frontend: Submissions table in dashboard
- [ ] Shows: submitted fields, origin site, timestamp
- [ ] Filter by widget (if multiple widgets exist)

**Done when:** Business logs in, sees all submissions from their widgets.

---

## M6 — Tests + Polish
**Goal:** Reliable, shippable, documented.

- [ ] Tests for `POST /api/submit` (valid, invalid, rate limited)
- [ ] Tests for `POST /api/widgets` (auth required)
- [ ] README complete (setup guide, env vars, architecture diagram)
- [ ] `.env.example` file committed
- [ ] Deploy backend to Render
- [ ] Deploy frontend to Vercel
- [ ] Live URL works end to end

**Done when:** Repo is clean, tests pass, live demo works.
