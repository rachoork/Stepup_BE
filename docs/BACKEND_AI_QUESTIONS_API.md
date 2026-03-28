# Backend API: AI question generation (server-only)

See the canonical spec in the monorepo: `design-coach/docs/BACKEND_AI_QUESTIONS_API.md`.

This backend implements:

- `POST /api/v1/questions/ai/generate`
- `POST /api/v1/questions/ai/next` (alias)

Environment:

- `OPENROUTER_API_KEY` — required for LLM paths (when the shared pool cannot satisfy `strategy: next`).
- `OPENROUTER_AI_QUESTIONS_MODEL` — optional; defaults to `google/gemini-2.0-flash-001`.

`POST /api/v1/questions` upserts on `id` so clients can save edits after server-side generation without duplicate-key errors.
