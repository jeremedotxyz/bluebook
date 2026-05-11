# bluebook

a working archive of unidentified anomalous phenomena. next.js + supabase. case-file aesthetic.

---

## stack

- next.js 14 (app router, server components)
- supabase (postgres + auth, free tier)
- typescript
- vanilla css, custom case-file design system
- ingest: reddit r/ufos (free, public api)
- deploy: vercel (free tier, cron included)

---

## one-time supabase setup

1. table `sightings` already created — confirmed.
2. enable row level security + add a public read policy. open the supabase sql editor and run:

```sql
alter table sightings enable row level security;

create policy "public can read sightings"
on sightings for select
to anon, authenticated
using (true);
```

the service role key bypasses RLS, so ingest still writes fine.

3. grab your **service role key**: project settings → api → `service_role` (keep this secret).

---

## local setup

```bash
cd bluebook
npm install
cp .env.local.example .env.local
# edit .env.local — paste service role key + invent secrets
npm run dev
```

open http://localhost:3000

archive will be empty until first ingest.

---

## trigger first ingest (local)

with dev server running:

```bash
curl "http://localhost:3000/api/ingest?secret=YOUR_INGEST_SECRET"
```

should return something like:

```json
{ "ok": true, "inserted": 47, "skipped": 0, "filtered": 12, "total": 100 }
```

refresh http://localhost:3000 — files populated.

---

## deploy to vercel

1. push this repo to github (`github.com/jeremedotxyz/bluebook` recommended)
2. vercel.com → new project → import the repo
3. framework preset: next.js (auto-detected)
4. add env vars (settings → environment variables):
   - `NEXT_PUBLIC_SUPABASE_URL` = `https://3mksphvzylzkenrrmpciw.supabase.co`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = `sb_publishable_70AWZdTNYJQCi7jc3-pytA_OWKzAFhZ`
   - `SUPABASE_SERVICE_ROLE_KEY` = (your service role key)
   - `INGEST_SECRET` = (long random string)
   - `CRON_SECRET` = (long random string)
5. deploy.

`vercel.json` schedules `/api/ingest` every 6 hours automatically. vercel passes `Authorization: Bearer ${CRON_SECRET}` — the route verifies and runs.

---

## manual ingest in production

```bash
curl -H "x-ingest-secret: YOUR_INGEST_SECRET" https://bluebook.vercel.app/api/ingest
```

or open in browser: `https://bluebook.vercel.app/api/ingest?secret=YOUR_INGEST_SECRET`

---

## structure

```
bluebook/
├── app/
│   ├── layout.tsx          → fonts + html shell
│   ├── page.tsx            → homepage feed
│   ├── globals.css         → case-file design system
│   └── api/ingest/route.ts → reddit r/ufos ingest (GET + POST)
├── components/
│   └── SightingCard.tsx    → dossier card
├── lib/
│   ├── supabase.ts         → client + admin
│   └── types.ts            → Sighting type
├── vercel.json             → cron config
└── .env.local.example
```

---

## next moves (after this lands)

- map view (mapkit/mapbox, pins per sighting)
- filters: shape, state, date range, has-media, credibility ≥ N
- second source: NUFORC report archive (their html is parseable)
- third source: AARO public releases
- ADS-B cross-reference (opensky api) to auto-flag planes/starlink
- cluster detection (3+ reports same area within 24h)
- detail page per sighting (`/case/[case_number]`)
- pnw-only alerts (push notifications via web push)

---

## philosophy

every sighting comes in as raw. we don't editorialize. credibility score is mechanical
(media attached, location specified, duration noted, etc.) — not judgment.
the user decides.

distribution: public · accuracy not warranted.
