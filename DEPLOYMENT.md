# Deploy Ward Coordination to Vercel

Use a dedicated fictional Supabase project. The [Supabase setup guide](supabase/README.md) covers migrations, fictional accounts, seed data, and verification. Vercel does not apply SQL migrations.

Create **two Vercel projects from this GitHub repository**:

1. **API project:** Set Root Directory to `backend` and Framework Preset to FastAPI. `backend/app.py` exports the application. Keep the default Python build settings; `pyproject.toml` and `uv.lock` supply dependencies. Deploy and confirm `https://<api-project>.vercel.app/health` returns `{"status":"ok"}`. The read-only recommendation endpoint does not currently need Supabase environment variables.
2. **Web project:** Set Root Directory to `frontend` and Framework Preset to Vite. Use `npm run build` and `dist`. Set these environment variables before deploying:

   ```text
   VITE_SUPABASE_URL=https://<supabase-project>.supabase.co
   VITE_SUPABASE_ANON_KEY=<public anon/publishable key>
   VITE_API_BASE_URL=https://<api-project>.vercel.app
   ```

The frontend's `vercel.json` sends deep links, including `/auth/callback`, to the React app. After the web project has a stable production URL, set the API project's `CORS_ORIGINS` to that exact origin (for example `https://<web-project>.vercel.app`) and redeploy the API.

In Supabase Auth URL Configuration, set Site URL to the web production origin and add `https://<web-project>.vercel.app/auth/callback` to Redirect URLs. Keep `http://localhost:5173/auth/callback` if local email sign-in is still used. Preview origins need their own CORS and Auth redirect entries to support sign-in and API calls.

Apply outstanding migrations in order to the fictional project and run their verifiers before trying the related controls. If the medication request RPC appears missing (`PGRST202`), run `supabase/verify_phase08.sql` first. Apply migration 009 if the verifier finds the function missing; if it passes, reload the PostgREST schema cache and refresh the app.

Never put a service-role key in a `VITE_` variable or commit `.env` files.
