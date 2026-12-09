# XUMOVOCAB

A Next.js vocabulary-learning PWA starter with local-first storage, image OCR, a 30-method learning menu, daily review, a configurable 2/4/6-day review sequence, a Telegram webhook starter, and an admin dashboard UI.

## Important security notice
The Telegram bot token previously pasted into chat must be revoked in @BotFather (`/revoke`) and replaced. It is intentionally **not** included in this archive. Never put a bot token in frontend code, GitHub, or a committed `.env` file.

## Requirements
- Node.js 20.9+
- npm
- Vercel account
- PostgreSQL database (for future cross-device account sync)
- Telegram bot token (new/revoked token)
- Google Cloud Translation API key (optional; needed for automatic Google translation)

## Run locally
1. Extract the ZIP and open the `XUMOVOCAB` folder.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local`.
4. Fill in server secrets locally. Do not commit `.env.local`.
5. Run `npm run dev` and open http://localhost:3000.

## Vercel deployment
1. Push this folder to a private GitHub repository.
2. Import the repository in Vercel.
3. Add environment variables from `.env.example` in Vercel Project Settings → Environment Variables.
4. Add a hosted PostgreSQL `DATABASE_URL`.
5. Deploy. Run `npx prisma generate` during build if required by your Vercel setup; then run `npx prisma db push` once against the production database.
6. Set `APP_URL` to the deployed HTTPS URL.

## Telegram webhook
After deploying, set a webhook using Telegram's `setWebhook` API to:
`https://YOUR_DOMAIN/api/telegram/webhook`
Use the `secret_token` option and set the same value in `TELEGRAM_WEBHOOK_SECRET`.
The included webhook is a starter `/start` responder only. Secure account linking, one-time link codes, and full vocabulary sync require completing the authentication/sync API before production use.

## Features included now
- Responsive dark-first dashboard, Uzbek/English UI switch.
- Local IndexedDB vocabulary storage using Dexie; no fixed word-count limit in the app UI.
- Manual word entry and JSON export.
- Image picker / camera capture with Tesseract OCR word extraction.
- Select detected words and request Uzbek translation through a server route.
- 30 learning-method catalogue.
- Daily review queue and spaced schedule: Again = 1 day; successful first reviews = 2, 4, 6 days; later intervals expand.
- Admin dashboard UI with 16 management sections.
- Basic PWA shell caching and manifest.

## Production limitations to complete before public launch
This is a working starter, not a fully production-secure SaaS:
- Admin page currently shows the 16-section control center UI; it does not yet implement all database-backed actions or server-side authorization.
- Telegram webhook responds to `/start`, but does not yet link identities or sync user data. Implement signed one-time pairing codes and verify Telegram webhook secret.
- Database schema is provided, but local browser words currently live in IndexedDB. Add authenticated sync endpoints and conflict resolution to sync across devices.
- Google translation needs a Google Cloud Translation API key and billing-enabled project. Without it, words can still be added manually. Translation may require HTML entity decoding and provider quota handling.
- OCR model assets are downloaded on first use; after caching they may work offline depending on browser cache. First-time OCR needs internet.
- Service worker caches the app shell only. Next.js server-rendered routes and API calls require internet; saved vocabulary and the review flow are local-first.
- Daily streak currently displays a placeholder; persist day-level activity to implement accurate streak calculations.
- Add automated tests, rate limiting, CSRF/origin protections, privacy policy, backups, and proper role-based admin authorization before public release.

## Review schedule
The requested 2 → 4 → 6-day pattern is implemented as the first three successful review intervals after learning. "Again" schedules the word for the next day. After six days, intervals expand based on the learner's rating. This schedule is configurable in `lib/review.ts`.
