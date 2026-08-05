# Capestone — Context Document

## The Problem
Businesses want a simple "sign up for updates" form on their website. They don't want to build it from scratch. They want to paste one line of code and have it work.

## The Solution
Capestone gives businesses:
1. A dashboard to create forms (widgets)
2. A `<script>` tag to paste anywhere
3. A view of all their form submissions

## Why This Is Technically Interesting
The form runs on **any third-party website**, not ours. This means:
- The browser enforces CORS — we have to explicitly allow cross-origin requests
- The endpoint is open to the public internet — we need rate limiting
- We can't control the environment — the widget must be self-contained vanilla JS
- Side effects (email) can fail — the core save must always succeed

## What Makes This Different From a Basic CRUD App
| Basic CRUD App | Capestone |
|---|---|
| Your frontend talks to your backend | Any website talks to your backend |
| CORS is never an issue | CORS is the main challenge |
| If one thing fails, it all fails | Graceful degradation required |
| Single origin | Multi-origin by design |

## Key Technical Decisions

**Why Supabase?**
Free tier, built-in auth (no need to build JWT from scratch), PostgreSQL under the hood, and a dashboard to inspect data during development.

**Why Vanilla JS for the widget?**
React is ~40KB+ bundled. The widget runs on someone else's site and must load fast. Vanilla JS keeps it under 10KB.

**Why Zod?**
TypeScript types disappear at runtime. Zod validates the actual shape of incoming data at runtime — essential when accepting data from the open internet.

**Why express-rate-limit?**
No infrastructure needed (no Redis, no external service). It runs in-memory, which is fine for this scale. Zero cost.

## Non-Goals (Things We Are NOT Building)
- Custom domain support
- Payment collection forms
- File uploads
- Multi-user teams per business account
- Analytics/charts beyond a simple submission list

## Constraints
- Everything must be free (no credit card anywhere)
- Must deploy and work live (not just localhost)
- Must handle failure without crashing
