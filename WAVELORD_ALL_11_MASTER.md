# WAVELORD_ALL_11_MASTER.md — All 11 Apps Master

## Brand — EVERYTHING IS WAVELORD TECH
- Brand: Wavelord Tech
- Netlify Site Name: wavelord-tech
- Live URL: https://wavelord-tech.netlify.app
- App ID: com.wavelord.tech

## This Repo = App 1 of 11
App 1: Wavelord Tech — PC Health (first page/feature)
Other 10 apps will follow same Master v6 + STACK A rules.

## Master Rules — Apply to ALL 11 Apps
1. STACK A — React + TS + Vite + Capacitor. NEVER mix stacks.
2. Full files only. One ZIP only when we zip.
3. client/ = ALL UI. server/ = Express. shared/ = Shared types.
4. netlify/functions/ MUST mirror server/server.ts
5. Groq: gpt-oss-120b + gpt-oss-20b. NEVER Llama.
6. Icons: assets/icons/ + assets/images/. NEVER icons/ at root.
7. capacitor.config.ts ONLY if TS installed. webDir = dist. NEVER .js.
8. www/ = copy of dist/ for APK. Do NOT hand-edit.
9. No PIN in UI. No keys in code. .env only.
10. AI adds NEW layer / NEW data only. NEVER overwrite.
11. Bubble = TextView hamburger. NOT app icon.
12. Phone-only: buttons min 44px, bottom toolbar, no fake buttons.

## Colors — CYBER THEME — All Apps
- Background: #050510 — dark cyber + faint cyan grid
- Panel: #0A0A1F
- Neon Cyan: #00F0FF — primary, buttons, headings glow
- Neon Pink: #FF2D95 — accents, input focus, highlights
- Neon Purple: #A855F7 — card glow, secondary
- Neon Green: #00FF9D — success, OK status
- Gold: #D4AF37 — TAP TO START only, so it pops in cyber
- Text: #E8F6FF
- Muted: #8A9AB5
- Red: #C1272D — dismissible only, NEVER solid red
- Headings: Cinzel, uppercase, cyan glow shadow
- Body: Plus Jakarta Sans

## CSS Rules — Cyber
- Buttons: 1px cyan border + glow, min 44px, active scale 0.97
- Cards: dark panel + cyan / purple glow, radius 16px
- Inputs: dark bg + cyan border, pink glow on focus
- Background: cyan grid 32px

## APK Build — All Apps
- .github/workflows/build-apk.yml — Master YAML v2 only
- NEVER setup-android@v3, NEVER bare sdkmanager, NEVER convert
- ALWAYS pip install Pillow first, ALWAYS kill mipmap-anydpi-v26
- Java 17, Node 20, order: www FIRST then cap sync then icons then kill adaptive then overlay then APK LAST.
