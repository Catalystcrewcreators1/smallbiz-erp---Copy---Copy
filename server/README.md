# SmallBiz ERP Server

A minimal Express + TypeScript server that can sit alongside your Vite React app.

## Prerequisites
- Node 18+

## Setup
1. Copy `.env.example` to `.env` in this folder and fill values:
   ```env
   PORT=5174
   SUPABASE_URL=https://<your-ref>.supabase.co
   SUPABASE_ANON_KEY=<your-anon-key>
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

## Development
Run with auto-reload:
```bash
npm run dev
```
Server will start on `http://localhost:5174`.

Health check:
```bash
curl http://localhost:5174/health
```

DB ping (optional, requires `products` table):
```bash
curl http://localhost:5174/api/ping-db
```

## Build & Start
```bash
npm run build
npm start
```

## Notes
- This server initializes a Supabase client via `SUPABASE_URL` and `SUPABASE_ANON_KEY` to make simple queries.
- If you plan to verify Clerk tokens here, add `CLERK_ISSUER` and `CLERK_JWKS_URL` and implement verification.
