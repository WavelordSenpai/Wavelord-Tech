# History Museum — Standing on Shoulders

An interactive museum gallery inside **INFRASTRUCTURE / Wavelord Tech** honoring the humans, open-source communities, researchers, startups, big businesses, and AI teams who spent over 200 years putting reality into digital space.

> **Status:** Untested on Android Chrome until device testing is completed.

## Files

- `/museum/index.html` — Standalone mobile-first museum experience with:
  - **Walk 3D** gallery hall (Three.js via CDN, automatic fallback to Timeline List if WebGL fails)
  - **Timeline List** view grouped by Era
  - Search, category filters, Honour Wall (`localStorage` counts), Share button
  - **Add Honouree** form that outputs clean JSON matching the exact schema
  - **Wall of the Unnamed Ones** (dedication wall for the overlooked and uncredited)
  - **A Letter From This Side of the Screen** (honest reflection from AI to human builders)
- `/museum/people.json` — All exhibits in one clean JSON array so you can keep adding people forever.
- `/museum/README.md` — This guide.

## How to Add a New Person

1. Open `/museum/index.html` in your browser and tap **➕ Add Honouree**.
2. Fill in the form fields (Name, Years, Era, Category, Title, What They Built, Hardship, Solution, Why It Matters, Wavelord Use, Quote, Sources, Tags).
3. Tap **Copy JSON**.
4. Open `/museum/people.json`, add a comma after the previous `}` object, and paste your new object before the closing `]`.
5. Validate your JSON (no trailing comma on the last entry!).

### JSON Template

```json
{
  "id": "unique-kebab-case-id",
  "name": "Full Name",
  "years": "1900-1980",
  "era": "1950s-1970s - Silicon, Software & Networks",
  "category": "Code",
  "title": "Short Title",
  "image": "https://upload.wikimedia.org/...",
  "wikiTitle": "Optional_Wikipedia_Article_Title",
  "imageCredit": "Wikimedia Commons - Public Domain",
  "whatTheyBuilt": "1-2 sentences, credible and verified.",
  "hardship": "What problem or hardship did they face?",
  "solution": "How did they solve it?",
  "whyItMatters": "Why does it matter in 2026?",
  "wavelordUse": "How INFRASTRUCTURE / Math Lab / Garden 3D uses their work.",
  "quote": "Real verified quote only — omit this field if unsure.",
  "sources": ["https://credible-source-1", "https://credible-source-2"],
  "tags": ["programming", "women-in-tech"]
}
```

## How to Add a Free Image (NO Fake AI Faces)

Never generate AI faces for real historical people. Use **only free Wikimedia Commons** (Public Domain or CC-BY / CC-BY-SA) images, or leave `"image": ""` to show an embossed **Gold Monogram (initials)**.

1. Go to [commons.wikimedia.org](https://commons.wikimedia.org) and search for the person.
2. Confirm the license is **Public Domain**, **CC0**, **CC-BY**, or **CC-BY-SA**.
3. Copy the direct `https://upload.wikimedia.org/...` URL (or set `"wikiTitle"` to their exact English Wikipedia article title—the museum automatically resolves the official thumbnail and caches it locally).
4. Set `"imageCredit"` to the exact attribution (for example: `Wikimedia Commons - Public Domain` or `Wikimedia Commons - CC BY-SA 4.0`).
5. If no free portrait exists, leave `"image": ""` and `"wikiTitle": ""`. The museum automatically draws a clean gold monogram plaque.

## Credits

- **Curated by:** Viresh / Wavelord, Tunapuna, Trinidad & Tobago
- **Images:** Wikimedia Commons — Public Domain / CC-BY / CC-BY-SA (fallback: gold monogram)
- **3D Engine:** Three.js via CDN with automatic 2D Timeline fallback
