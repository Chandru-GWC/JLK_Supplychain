# SupplyChain Hub

FastAPI + PostgreSQL backend (`backend/`) and React + Vite frontend (`frontend/`).

## Database

> **Warning:** `sql/001_schema.sql` drops every non-system schema and every `public`
> table in the database you run it against. Only use it on a dedicated database.

```powershell
psql -U postgres -d supplychain -f backend/sql/001_schema.sql
```

```powershell
psql -U postgres -d supplychain -f backend/sql/002_seed.sql
```

## Configuration (`backend/.env`)

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string (required if the server needs a password) |
| `CORS_ORIGINS` | Comma-separated origins; defaults to the local Vite dev server |
| `DOMO_INSTANCE`, `DOMO_DEVELOPER_TOKEN`, `DOMO_MODEL` | AI similar-parts analysis |

## Run locally

```powershell
cd backend; uv run uvicorn app.main:app --port 8000
```

```powershell
cd frontend; npm install; npm run dev
```

## Run with Docker

Copy `.env.example` to `.env` at the repository root, set the password, then:

```powershell
docker compose up --build
```

## Limitations

- **There is no login.** Anyone who can reach the API can read and change data.
  Do not expose it outside a trusted network.
- The app does not deliver email. Buyers send from their own mail client and
  then mark the draft as sent.
