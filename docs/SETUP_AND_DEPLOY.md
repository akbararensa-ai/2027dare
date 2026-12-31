# Dear 2027 — Setup & Deployment Guide

## Active Runtime Architecture
This workspace runs live on:
- **Frontend**: React 19 + TypeScript + Vite + Tailwind CSS + HTML5 Canvas
- **Realtime Database & Admin Auth**: Firebase Firestore (Enterprise) + Google Sign-In (`firebase-applet-config.json`, hardened `firestore.rules`)
- **Live Server**: Express (`server.ts`) providing real-time online visitor counts via Server-Sent Events (`/api/presence`) and a safe, rate-limited YouTube oEmbed metadata lookup (`/api/youtube-oembed`).

> Note: Complete Supabase PostgreSQL schema and Row Level Security files are also included in `/supabase/schema.sql` and `/supabase/rls_policies.sql` so you can deploy directly to Supabase anytime.

---

## 1. Local Setup

```bash
npm install
npm run dev
```

Visit `http://localhost:3000`.

### Environment Variables
Copy `.env.example` to `.env` for local overrides. Never commit `.env` or expose service-role keys in frontend `VITE_*` variables.

---

## 2. Connecting Supabase (Optional PostgreSQL Backend)

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run `/supabase/schema.sql`.
3. Then run `/supabase/rls_policies.sql`.
4. Add your first administrator in **Authentication → Users**, then insert their UID into `public.admin_users`:
   ```sql
   insert into public.admin_users (user_id, email)
   values ('<auth-user-uuid>', 'you@example.com');
   ```
5. Enable **Realtime** for `public.wishes` and `public.event_settings` under **Database → Publications** (also included in `schema.sql`).
6. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in your hosting environment. Never expose `SUPABASE_SERVICE_ROLE_KEY` in the frontend.

---

## 3. Admin Moderation Console (Live Firebase App)

1. Click **Admin** in the top navigation bar.
2. Sign in with the authorized administrator Google account configured in `firestore.rules` (or add additional UIDs to `/admins/{uid}` in Firestore).
3. From the console you can:
   - Approve, hide, or permanently delete wishes
   - Review pending flagged wishes
   - Resolve or dismiss moderation reports
   - Edit the New Year 2027 target timestamp, timezone label, submissions toggle, auto-approve mode, and launch the synchronized fireworks celebration.

Please review and harden `firestore.rules` before sharing the app broadly.

---

## 4. Publishing Publicly

### Vercel
A `vercel.json` configuration is included for SPA routing.
1. Import this repository in Vercel.
2. Build command: `npm run build` · Output directory: `dist`.
3. Configure environment variables in the Vercel dashboard and deploy.

### Netlify
A `netlify.toml` configuration is included for SPA redirects.
1. Connect the repository in Netlify.
2. Build command: `npm run build` · Publish directory: `dist`.
3. Configure environment variables and deploy.

### Full-Stack Node.js (Cloud Run / Railway / Render)
```bash
npm run build
npm start
```
Ensure `PORT=3000` (or platform-assigned `PORT`) is set so `/api/presence` SSE and `/api/youtube-oembed` run alongside the built SPA.
