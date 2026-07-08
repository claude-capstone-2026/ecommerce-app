# ShopSphere

A fullstack e-commerce demo: React + Vite + TypeScript frontend, Express + Neon
(serverless Postgres) backend, Better Auth for email/password authentication.

## Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, React Router, Zustand
- **Backend:** Express 5, `pg` (node-postgres), Better Auth
- **Database:** Neon (serverless Postgres)

Frontend and backend live in one project and deploy as a single process —
Express serves the built frontend as static files and mounts the API under
`/api/*` on the same port.

## Local development

```
npm install
cp .env.example .env   # then fill in DATABASE_URL and BETTER_AUTH_SECRET
npm run auth:migrate   # creates Better Auth's tables (user/session/account/verification)
npm run seed           # applies schema.sql and seeds sample products
npm run dev            # runs Vite (frontend) + Express (API) together
```

The dev server runs the frontend on `http://localhost:5173` (Vite proxies
`/api/*` to the Express server on port 3001).

## Environment variables

See `.env.example`. In short:

- `DATABASE_URL` — Neon Postgres connection string
- `PORT` — port the Express server listens on (defaults to 3001 locally; a
  hosting platform like Render sets this automatically)
- `BETTER_AUTH_SECRET` — random secret for signing sessions
- `BETTER_AUTH_URL` — the public origin the app is served from (falls back to
  Render's `RENDER_EXTERNAL_URL` automatically if unset)
- `BETTER_AUTH_TRUSTED_ORIGINS` — comma-separated browser origins allowed to
  call the auth API (only needed in dev, where Vite's dev server and the
  Express API run on different ports)

## Production build

```
npm run build   # builds the frontend to dist/client and type-checks the server
npm start        # runs the Express server, which also serves dist/client
```

## Deploying to Render

This repo includes a `render.yaml` blueprint. In the Render dashboard: New →
Blueprint → point at this repo. It will create a single web service with:

- Build command: `npm install && npm run build`
- Start command: `npm start`
- Health check: `/healthz`

You'll be prompted to set `DATABASE_URL` (your Neon connection string) —
`BETTER_AUTH_SECRET` is generated automatically, and `BETTER_AUTH_URL` doesn't
need to be set (it falls back to Render's own external URL).

After the first deploy, run the one-time database setup against your Neon
database (from your local machine, with `.env` pointed at the same
`DATABASE_URL`):

```
npm run auth:migrate
npm run seed
```
