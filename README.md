# LUMORA

## Set up Supabase
1. Create a project. Run `supabase/migrations/001_init.sql` in the SQL editor (or `supabase link --project-ref REF && supabase db push`).
2. Deploy the function:
   ```
   supabase secrets set IP_SALT=$(openssl rand -hex 32) SITE_URL=https://YOUR-SITE.netlify.app
   supabase functions deploy submit-message --no-verify-jwt
   ```
3. Authentication: turn off new user sign-ups. Add your admin user, then run:
   ```
   update auth.users set raw_app_meta_data = raw_app_meta_data || '{"role":"admin"}' where email = 'you@example.com';
   ```
   Sign in again after changing the role.

## Run locally
Copy `.env.example` to `.env`, fill it in, then `npm install && npm run dev`. Leave SITE_URL unset while testing locally, or CORS will block you.

## Deploy to Netlify
Push to GitHub, import the repo in Netlify, and add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as environment variables. Build settings come from `netlify.toml`. Never add the service-role key.

## Security checklist (run against production)
- [ ] With the anon key, `GET /rest/v1/messages?select=*` returns permission denied.
- [ ] Anon insert, update and delete on `messages` and `lanterns` fail.
- [ ] Anon call to `/rest/v1/rpc/submit_message` fails.
- [ ] A signed-in non-admin sees no messages.
- [ ] Realtime payloads hold only id, seed and created_at.
- [ ] A client-sent broadcast on `sky` does not reach visitors.
- [ ] A fourth submission within 10 minutes is rejected.
- [ ] A failed submission shows no lantern and leaves the total unchanged.

## Known limits
- The IP rate limit reads `x-forwarded-for`, which a determined spammer may spoof; the 60 per minute global cap is the backstop. Add a CAPTCHA (e.g. Turnstile) for a public launch.
- The online count uses a public presence channel, so it can be inflated by a hostile client.
- Background lanterns are decorative; the total comes from the database.
