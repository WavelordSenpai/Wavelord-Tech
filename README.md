# WaveLord PC Health

Tap. Fix. Done.

Beginner / Intermediate / Advanced PC Health for Windows.
Wave Buddy guides you step by step. No ending screen — you can always return.

## Stack
STACK A — React + TS + Vite + Capacitor

## Run Locally
npm install
npm run dev

Open: http://localhost:5173/

## Structure
- `client/` = All UI
- `server/` = Express server
- `shared/` = Shared types
- `netlify/functions/` = Must mirror server.ts
- `assets/icons/` = App icons (NOT root icons/)
- `www/` = Copy of dist/ for APK

## Rules
- No PIN in UI
- No keys in code — .env only
- AI adds NEW layer / NEW data only — NEVER overwrite
- Bubble is TextView hamburger — NOT app icon
- Phone-only: buttons min 44px, bottom toolbar
