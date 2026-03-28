# StepUp Backend (NestJS)

Enterprise-grade backend scaffold for StepUp based on the backend and database PRDs.

## Implemented

- NestJS + TypeScript API with global validation and security middleware
- PostgreSQL persistence model aligned to PRD tables
- Modules:
  - `users`
  - `questions`
  - `workspace-answers`
  - `submissions`
  - `dsa-progress`
  - `settings`
  - `streaks`
  - `ai-validation` (OpenRouter proxy with mock fallback)
  - `questions/ai` — `POST /api/v1/questions/ai/generate` and `POST /api/v1/questions/ai/next` (server-side OpenRouter; see `docs/BACKEND_AI_QUESTIONS_API.md`)
  - `health`
- SQL schema bootstrap file at `src/database/schema.sql`

## Run

1. Install dependencies:

```bash
npm install
```

2. Configure environment — **all sensitive values in one file** (`.env`), which is **git-ignored**:

```bash
cp .env.example .env
```

Edit `.env` and set at least `DB_PASSWORD`, `JWT_SECRET`, and (for AI question generation) `OPENROUTER_API_KEY`. Never commit `.env`; the repo only tracks `.env.example` with empty placeholders.

3. Build and run:

```bash
npm run build
npm start
```

For development:

```bash
npm run start:dev
```

### `Cannot POST /api/v1/questions/ai/generate` (404)

That response means **whatever is listening on your port is not this app’s current build** (or an old `dist/`).

1. **Free the port and use a clean build:**
   ```bash
   # macOS / Linux — see what owns :3000
   lsof -i :3000
   kill <PID>    # stop old node processes
   rm -rf dist
   npm run build   # runs postbuild check; must print verify-ai-route OK
   npm start
   ```
2. On startup you should see: **`AI questions: POST http://localhost:3000/api/v1/questions/ai/generate`**
3. In the same terminal, Nest should log **`Mapped {/api/v1/questions/ai/generate, POST}`**.
4. One-shot: **`npm run start:fresh`** (clean `dist`, build, run).

**Do not** run a random `node dist/src/main.js` unless you know your layout; **`npm start`** uses **`dist/main.js`** after a normal build.

## Seed Database (Single Command)

1. Ensure the source file `StepUp_Complete_Question_Database.txt` exists in project root
   (generated from the docx once).
2. Ensure DB env vars are set (`DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`).
3. Run:

```bash
npm run db:seed
```

This command runs all seed files and performs idempotent upserts for:

- `questions` (design categories: HLD, LLD, DB, TD, STAR)
- `dsa_questions` (all DSA topic questions)

If question content changes in future, update the source doc/text and run the same command again.

## Admin Analytics APIs

All routes below are protected and require:

- valid JWT bearer token
- super-admin role via `SUPER_ADMIN_EMAILS` allowlist or `user_roles` table with `role='super_admin'`

Routes:

- `GET /api/v1/admin/overview`
- `GET /api/v1/admin/traffic?from=YYYY-MM-DD&to=YYYY-MM-DD&granularity=day`
- `GET /api/v1/admin/questions/interest?from=...&to=...&limit=10`
- `GET /api/v1/admin/users/usage?from=...&to=...&page=1&pageSize=50`
- `GET /api/v1/admin/funnel?from=...&to=...`
- `GET /api/v1/admin/category-breakdown?from=...&to=...`
- `GET /api/v1/admin/errors?from=...&to=...`
- `GET /api/v1/admin/export?type=users|traffic|questions&from=...&to=...`
- `POST /api/v1/admin/questions/ai/generate-new` (super-admin only; forces fresh LLM generation, bypasses shared pool)

Admin route access is recorded in `admin_audit_logs`.
