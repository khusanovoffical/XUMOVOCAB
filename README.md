# XUMOVOCAB

Next.js vocabulary PWA: local-first storage (IndexedDB/Dexie), OCR from camera or gallery, 30 working learning methods, spaced review (2 → 4 → 6 days), Telegram webhook starter, password-protected admin UI.

## Run locally
1. `npm install`
2. Copy `.env.example` to `.env.local` and fill in secrets (never commit it).
3. `npm run dev` → http://localhost:3000

## Environment variables
- `GOOGLE_TRANSLATE_API_KEY` — optional; without it translations are typed manually.
- `ADMIN_PASSWORD` — required to open `/admin` (HTTP Basic Auth, any username).
- `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET` — webhook returns 503 without a secret.
- `DATABASE_URL` — only for future cross-device sync.

## Deploy (Vercel)
Push to a private GitHub repo, import into Vercel, add the env variables, deploy. Set the Telegram webhook to `https://YOUR_DOMAIN/api/telegram/webhook` with the same `secret_token`.

## Learning methods
All 30 methods in `lib/methods.ts` run real practice on saved words (`components/Practice.tsx`): flip cards, typing, multiple choice, listening, spelling, cloze, matching, speed round, dictation, note-writing methods (synonyms, mind map, ...) and error review. Only **Spaced Repetition** changes review intervals; other methods track mistakes (`wrong`) and daily activity (streak).

## Still to do before public launch
Authenticated sync + Telegram account linking, real admin actions, rate limiting, tests, privacy policy.
Revoke any Telegram bot token that was ever pasted into chat (@BotFather `/revoke`).
