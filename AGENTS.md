# Agent notes

- Backend: FastAPI in `src/` (run from repo root): `.venv/bin/uvicorn src.main:app --reload --port 8000`
- Frontend: React + Vite + Tailwind v4 in `frontend/` (JSX, dark mode only): `cd frontend && npm run dev` (proxies `/api` to :8000)
- Verify frontend: `cd frontend && npx oxlint src && npm run build`
- Verify backend: start uvicorn and hit `GET /api/health`; tables are auto-created via `Base.metadata.create_all`
- DB: `DB_URL` in `.env` (Postgres/Neon; `postgresql://` is rewritten to `postgresql+psycopg://`). Falls back to SQLite.
- `.env` holds secrets and is gitignored. Never commit it.
- When adding deps, pin versions published 7+ days ago (`pip install --uploaded-prior-to <date>`, `npm view <pkg>@latest version --before=<date>`).
