# Environment & secrets

## Single local file: `.env`

All sensitive configuration for this backend lives in **one file**: **`.env`** in the project root (same folder as `package.json`).

| Variable | Sensitive? | Purpose |
|----------|------------|---------|
| `DB_PASSWORD` | Yes | Postgres password |
| `JWT_SECRET` | Yes | Signing key for auth tokens |
| `OPENROUTER_API_KEY` | Yes | Server-side LLM (AI questions, etc.) |
| `JUDGE0_API_KEY` | Yes | Code execution provider (optional) |
| `SUPER_ADMIN_EMAILS` | Low | Admin allowlist (emails are semi-public) |

Non-secret tuning (`PORT`, `DB_HOST`, `CORS_ORIGINS`, …) can live in the same `.env` file for convenience.

## Git

- **Tracked:** `.env.example` — template only, no real secrets.
- **Ignored:** `.env` and the other patterns listed in `.gitignore` (e.g. `.env.local`, `secrets.env`).

Never commit `.env`. If it was ever committed, remove it from git history and **rotate** every secret that was in it.

## Setup

```bash
cp .env.example .env
# edit .env with your real values
```

Nest loads these variables automatically via `@nestjs/config` (`ConfigModule.forRoot()`).
