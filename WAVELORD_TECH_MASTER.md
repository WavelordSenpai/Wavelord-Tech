# WAVELORD_PCHEALTH_MASTER.md — Master v6

## Stack
STACK A — React + TS + Vite + Capacitor
NEVER mix Stack A and Stack B.

## Colors
- Obsidian: #0A0A0F
- Gold: #D4AF37
- Red: #C1272D (dismissible only, NEVER solid red)
- Teal: #14B8A6

## Fonts
- Headings: Cinzel
- Body: Plus Jakarta Sans

## App Flow
Landing (HOME Hero) -> MainPage -> TogetherPage (room ID in URL)
No ending screen. Return always possible.

## Components (client/src/components/)
- Landing.tsx — HOME Hero, TAP TO CREATE, data-act skipSplash, must have handler, dismissible
- MainPage.tsx — PC Health 8 steps
- TogetherPage.tsx — room ID in URL
- Toolbar.tsx — bottom, phone-only, min 44px buttons
- LayersPanel.tsx
- WaveBuddy.tsx
- Bubble.tsx — TextView hamburger, NOT app icon
- AIHelper.tsx — NEW layer / NEW data only, NEVER overwrite
- ExportBar.tsx — Export PNG / PDF / Print

## Lib
- lib/api.ts — Absolute API_BASE, 15s abort, fallback to local

## Server / Netlify
- server/server.ts — Express
- netlify/functions/groq-chat.ts — MUST mirror server.ts
- netlify/functions/rooms.ts — MUST mirror server.ts
- Groq: gpt-oss-120b + gpt-oss-20b. NEVER Llama.

## Icons / Assets
- assets/icons/icon-192.png
- assets/icons/icon-512.png
- assets/images/ — W logo + screenshots
- NEVER icons/ at root

## Capacitor
- capacitor.config.ts ONLY because TS is installed. webDir = dist. NEVER .js for this app.
- www/ = copy of dist/ for APK. Do NOT hand-edit.

## Security
- No PIN in UI
- No keys in code. .env only. .env.example has no real keys.
- .env NEVER uploaded to GitHub.

## APK Build
- .github/workflows/build-apk.yml — Use Master YAML v2 only
- NEVER setup-android@v3, NEVER bare sdkmanager, NEVER convert
- ALWAYS pip install Pillow first, ALWAYS kill mipmap-anydpi-v26
- Java 17, Node 20, order: www FIRST then cap sync then icons then kill adaptive then overlay then APK LAST.

## Phone-Only Rules
- Buttons min 44px
- Bottom toolbar
- No tiny desktop menus
- No fake buttons — every button has a handler

## History Museum (/museum/)
- **Route**: `/museum/index.html` (served directly via Express `app.use("/museum", express.static(...))` — no iframes, no `srcdoc`)
- **Door Label**: `🏛️ History Museum - Standing on Shoulders` (Home Hero, Top Nav, Footer)
- **Files**:
  - `/museum/index.html` — Mobile-first standalone gallery with Walk 3D (Three.js CDN + automatic 2D fallback), Timeline List, Search, Category Filters, Honour Wall (`localStorage`), Wall of the Unnamed Ones, A Letter From This Side of the Screen, and Add Honouree JSON generator
  - `/museum/people.json` — Expandable JSON archive of exhibits (exact schema)
  - `/museum/README.md` — Instructions for adding honourees and free Wikimedia images
- **Image Rule**: Wikimedia Commons Public Domain / CC-BY / CC-BY-SA only (with `imageCredit` and embossed gold monogram fallback). Never use AI-generated faces for real people.
- **Privacy & Accuracy Rule**: Never include personal location (city/hometown) in app copy, footers, READMEs, or metadata. Credit line: `Viresh Singh / Wavelord`. Never list features that do not exist in this repo (no Math Lab, Music Lab, Garden 3D, or Castle).
- **Status**: Untested on Android Chrome


