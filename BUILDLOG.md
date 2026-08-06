# Build Log

## What AI helped with
- Scaffolded the Express + TypeScript backend structure and initial routes.
- Added validation, CORS, rate limiting, geo enrichment, and widget embed logic.
- Produced the initial React/Vite dashboard and widget embed UI.

## Where it was incomplete or wrong
- The public submission endpoint did not fully enforce the expected 429/idempotency behavior in a deterministic way.
- The widget routes were not yet returning a per-widget embed snippet in a consistent shape for the frontend.
- The repo documentation and manifest files were incomplete for the required checklist.

## What changed
- Hardened the submission route for idempotency, spam detection, and deterministic rate limiting.
- Added analytics support to the submissions routes.
- Added the required evidence and build log docs.
- Kept secrets out of the repo and relied on local `.env` values.
