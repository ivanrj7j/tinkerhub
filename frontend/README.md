# Ward Coordination Frontend

React + TypeScript responsive web app for the shared ward board, regular staff views, and mobile quick actions.

## Run locally

```powershell
npm install
npm run dev
```

Copy `.env.example` to `.env` and fill in Supabase project values when the Supabase project is ready:

```powershell
Copy-Item .env.example .env
```

Do not add service-role secrets to Vite environment variables; `VITE_` variables are exposed to browser code.

## Available scripts

- `npm run dev` — start the Vite development server.
- `npm run build` — type-check and create a production bundle.
- `npm run preview` — serve the production bundle locally.
- `npm run typecheck` — run the TypeScript compiler checks.

## UI setup

Tailwind CSS v4 and shadcn/ui configuration are included. Add only the shadcn components needed by the planned screens.

## Phase 3 access

The public `/ward` route remains a placeholder. `/demo` offers four local fictional personas for presentation and never grants database access. `/signin` sends a magic link only to an existing invited Supabase account (`shouldCreateUser: false`). Configure Supabase Authentication Site URL as `http://localhost:5173` and allow `http://localhost:5173/auth/callback` as a Redirect URL for local testing. The invited account also needs a `staff_profiles` row and `ward_access`; see `../supabase/provision_invited_staff.sql`.

Run `npm.cmd run test:unit` for the focused role and route access tests.
