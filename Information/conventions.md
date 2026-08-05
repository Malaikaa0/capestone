# Conventions

## TypeScript
- Strict mode ON everywhere (`"strict": true` in tsconfig)
- No `any` — use `unknown` and narrow it, or define a proper type
- All API request/response bodies typed with Zod schemas
- Export Zod schema AND its inferred type together:
  ```typescript
  export const SubmitSchema = z.object({ ... })
  export type SubmitBody = z.infer<typeof SubmitSchema>
  ```

---

## File Naming
- Files: `camelCase.ts` for logic, `PascalCase.tsx` for React components
- Routes file = the resource name: `submissions.ts`, `widgets.ts`
- One responsibility per file

---

## API Response Shape
Always return consistent JSON:

```typescript
// Success
{ success: true, data: { ... } }

// Error
{ success: false, error: 'Human readable message' }
```

Never expose raw Supabase error objects to the client.

---

## Error Handling
- All route handlers wrapped in try/catch
- Optional side effects (email, logging) in their own try/catch
- Core DB operations: if they fail, return 500 immediately
- Log errors to console with context: `console.error('[route] [action]:', err.message)`

---

## Environment Variables
All secrets in `.env`, never hardcoded. Required vars:

```
SUPABASE_URL=
SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
FRONTEND_URL=
PORT=3001
```

`.env` is gitignored. `.env.example` is committed with empty values.

---

## Git
- Commit after each milestone is complete
- Commit message format: `M2: widget builder routes + UI`
- Never commit `.env`, `node_modules`, or build artifacts
- `main` branch = working code only. Work on `dev` or feature branches.

---

## Comments
- Comment the **why**, not the **what**
- Complex middleware (CORS, rate limiter config) must have a comment explaining the decision
- No commented-out dead code in commits

---

## Testing (M6)
- Use Jest + Supertest for backend route tests
- Test file lives next to the route: `submissions.test.ts`
- Cover: happy path, invalid input (400), rate limited (429), unauthorized (401)
