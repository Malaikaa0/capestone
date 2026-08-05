# Capestone — Project Bible

## What Is This?
Capestone is a SaaS tool that lets businesses create embeddable popup forms (like "sign up for updates") and get a single `<script>` tag to paste on any website. When a visitor fills out the form, the submission is captured safely and shown in a dashboard.

## Who Builds This
- **Developer:** Malaika (FAST-NUCES Islamabad, SE student)
- **Stack familiarity:** Node.js, Express, React, TypeScript, Supabase, Tailwind

---

## The Core Problem This Solves
Normal forms only work on the same site. Capestone forms work on **any** website — which means the backend is open to the whole internet. That's the engineering challenge: staying secure and stable while accepting data from unknown origins.

---

## Tech Stack (Non-Negotiable)

| Layer | Tech | Why |
|---|---|---|
| Backend | Node.js + Express + TypeScript | Rehan's strong zone |
| Database + Auth | Supabase (PostgreSQL) | Free, built-in auth, instant REST |
| Widget (Embed) | Vanilla JS | Lightweight, no framework overhead |
| Dashboard Frontend | React + TypeScript + Vite + Tailwind | Rehan's strong zone |
| Hosting | Render (backend) + Vercel (frontend) | Free tier, no card |
| Rate Limiting | express-rate-limit | npm package, no cost |
| Validation | zod | TypeScript-native schema validation |

**Do NOT introduce:** Redis, Docker, paid APIs, or any service requiring a credit card.

---

## Project Structure

```
capestone/
├── backend/
│   ├── src/
│   │   ├── routes/
│   │   │   ├── auth.ts         # login/signup
│   │   │   ├── widgets.ts      # CRUD for forms
│   │   │   └── submissions.ts  # receive + store form data
│   │   ├── middleware/
│   │   │   ├── rateLimiter.ts
│   │   │   ├── corsHandler.ts
│   │   │   └── validate.ts
│   │   ├── lib/
│   │   │   └── supabase.ts     # supabase client
│   │   └── index.ts
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   │   ├── Login.tsx
│   │   │   ├── Dashboard.tsx
│   │   │   └── WidgetBuilder.tsx
│   │   ├── components/
│   │   └── lib/
│   │       └── supabase.ts
│   ├── package.json
│   └── vite.config.ts
│
├── widget/
│   └── formforge-widget.js     # the embeddable script
│
├── docs/
│   └── context.md
│
└── .kiro/
    └── steering/
        ├── bible.md            ← this file
        ├── architecture.md
        ├── milestones.md
        └── conventions.md
```

---

## The Four Hard Problems (Always Keep in Mind)

### 1. CORS
The widget runs on a third-party site. The browser will block cross-origin requests by default. The backend must explicitly allow any origin for the `/api/submit` endpoint, but lock down everything else.

### 2. Rate Limiting
Anyone can spam the submit endpoint. Use `express-rate-limit` — 10 submissions per IP per 15 minutes on the submit route.

### 3. Graceful Degradation
If a side effect fails (email notification, IP lookup, etc.), the main submission **must still save**. Wrap all side effects in try/catch independently. The core save is never inside a try block with optional features.

### 4. Widget Performance
The `<script>` tag loads on someone else's site. It must be small, fast, and self-contained. No React. No external dependencies. Pure vanilla JS under 10KB.

---

## What "Done" Looks Like
- [ ] Business can sign up and log in
- [ ] Business can create a widget (form) with custom fields
- [ ] Business gets a `<script>` tag to embed
- [ ] Visitor fills form → submission saves to DB
- [ ] Business sees all submissions in dashboard
- [ ] Spam is blocked (rate limiter active)
- [ ] If email fails, submission still saves
- [ ] Tests written for submit route
- [ ] GitHub repo with clean README
- [ ] Deployed and live (free tier)
