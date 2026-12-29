# FIN. U

Student and business lending platform. Current stage: Phase 3 (accounts, email links, roles). Also set `JWT_SECRET` (32+ random characters), `RESEND_API_KEY` and `EMAIL_FROM`.

## Run locally (Node 20.19+ and a Postgres or Neon database)

1. `npm ci`
2. Copy `.env.example` to `.env`. Set `DATABASE_URL`, `APP_URL=http://localhost:5173`,
   `ADMIN_EMAIL` and `ADMIN_PASSWORD` (12+ characters). Leave `PORT` as `3000`.
3. `npm run db:setup` then `npm run seed`
4. In two terminals: `npm run dev:server` and `npm run dev:client`
5. Open http://localhost:5173 and http://localhost:3000/api/health

## Deploy (Render + Neon)

Create a Blueprint from `render.yaml`, fill in the variables, then run
`npm run db:setup` and `npm run seed` once from your machine against the Neon database.

## Checks

`npm test`, `npm run lint`, `npm run build`
