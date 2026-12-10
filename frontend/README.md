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
