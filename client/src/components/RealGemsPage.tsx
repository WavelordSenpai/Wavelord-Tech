import { useEffect, useMemo, useState } from "react";
import WaveLogo from "./WaveLogo";
import { loadXPState, recordRealGemsOpened, recordRealGemWebsiteOpened } from "../data/xpStore";

export type GemCategory =
  | "Laptop Setup"
  | "Learn"
  | "Design"
  | "Documents"
  | "Trading"
  | "Safety"
  | "Tech Tools";

export interface RealGem {
  id: string;
  order: number;
  icon: string;
  name: string;
  displayUrl: string;
  openUrl: string;
  altUrl?: string;
  altLabel?: string;
  category: GemCategory;
  whatItIs: string;
  useItFor: string;
  proTip: string;
  price: string;
  verdict: string;
}

const CATEGORIES: GemCategory[] = [
  "Laptop Setup",
  "Learn",
  "Design",
  "Documents",
  "Trading",
  "Safety",
  "Tech Tools",
];

export const REAL_GEMS: RealGem[] = [
  // LAPTOP SETUP (1-2)
  {
    id: "ninite",
    order: 1,
    icon: "⚡",
    name: "Ninite",
    displayUrl: "ninite.com",
    openUrl: "https://ninite.com",
    category: "Laptop Setup",
    whatItIs:
      "Install 10+ essential Windows apps in 1 click with zero toolbars, adware, or bundled junk. Keeps all installers verified and official.",
    useItFor: "Setting up a brand-new or freshly reset Windows laptop in 5 minutes flat.",
    proTip: "Keep the small installer file on your Desktop and run it again next month to auto-update your apps.",
    price: "100% Free",
    verdict: "Must-bookmark #1 tool for every Windows owner. Never click 'Next-Next-Next' on sketchy download sites again.",
  },
  {
    id: "winget-run",
    order: 2,
    icon: "💻",
    name: "winget.run",
    displayUrl: "winget.run",
    openUrl: "https://winget.run",
    category: "Laptop Setup",
    whatItIs:
      "Fast web search engine for Microsoft's official Windows Package Manager. Find any software and copy its exact install command.",
    useItFor: "Installing advanced apps cleanly right inside Windows 11 Terminal without visiting browser pages.",
    proTip: "Run 'winget upgrade --all' in Windows Terminal to update almost every app on your PC in one shot.",
    price: "100% Free",
    verdict: "Pro-tier power tool. Once you try Terminal installs via winget, manual .exe hunting feels prehistoric.",
  },

  // LEARN (3-6)
  {
    id: "vocatype",
    order: 3,
    icon: "⌨️",
    name: "VocaType",
    displayUrl: "vocatype.app/en/learn/?id=item-en-1-1&kbd=en-qwerty",
    openUrl: "https://vocatype.app/en/learn/?id=item-en-1-1&kbd=en-qwerty",
    category: "Learn",
    whatItIs:
      "Clean, distraction-free touch-typing coach built to wire muscle memory fast. Trains home row keys A S D F / J K L ; with visual finger guides.",
    useItFor: "Going from two-finger hunting to fast, effortless typing in just 5 minutes a day.",
    proTip: "Don't look down at your keyboard—focus purely on accuracy first and speed will climb automatically.",
    price: "100% Free",
    verdict: "Fastest skill upgrade in tech. Typing 2x faster saves hours every week for coding, school, and work.",
  },
  {
    id: "khan-academy",
    order: 4,
    icon: "🎓",
    name: "Khan Academy",
    displayUrl: "khanacademy.org",
    openUrl: "https://www.khanacademy.org",
    category: "Learn",
    whatItIs:
      "World-class free interactive education platform covering maths, computer programming, economics, and personal finance from basics up.",
    useItFor: "Mastering algebra, calculus, finance fundamentals, or coding logic at your own pace.",
    proTip: "Use the Personal Finance and Macroeconomics tracks to understand interest rates before touching live markets.",
    price: "100% Free (Non-profit)",
    verdict: "Zero ads, zero paywalls, zero BS. Better than paid tutoring for building rock-solid foundations.",
  },
  {
    id: "immersive-translate",
    order: 5,
    icon: "🌐",
    name: "Immersive Translate",
    displayUrl: "immersivetranslate.com",
    openUrl: "https://immersivetranslate.com",
    category: "Learn",
    whatItIs:
      "Smart bilingual browser extension that displays original text and translated text side-by-side cleanly on articles, PDFs, and videos.",
    useItFor: "Watching YouTube or Netflix with dual bilingual subtitles, or reading foreign docs effortlessly.",
    proTip: "Press Alt + A on any webpage to instantly toggle bilingual paragraphs without breaking page layout.",
    price: "Free Tier (Core features free)",
    verdict: "Game-changer for learning languages or reading international tech documentation without switching tabs.",
  },
  {
    id: "coursera-edx",
    order: 6,
    icon: "🏛️",
    name: "Coursera / edX",
    displayUrl: "coursera.org / edx.org",
    openUrl: "https://www.coursera.org",
    altUrl: "https://www.edx.org",
    altLabel: "Open edX",
    category: "Learn",
    whatItIs:
      "Real university courses from Stanford, MIT, Harvard, and Google you can audit completely free without paying tuition or buying certificates.",
    useItFor: "Taking computer science (like Harvard CS50), data analytics, and IT support courses for free.",
    proTip: "Click 'Enroll' and choose the small 'Audit' option instead of paying—you still get all lectures and readings.",
    price: "Free to Audit",
    verdict: "Ivy League knowledge in your browser for $0. Skip paying for certs unless an employer specifically asks.",
  },

  // DESIGN (7-12)
  {
    id: "photopea",
    order: 7,
    icon: "🎨",
    name: "Photopea",
    displayUrl: "photopea.com",
    openUrl: "https://www.photopea.com",
    category: "Design",
    whatItIs:
      "Full Photoshop-grade image editor running 100% inside your web browser with layers, masks, smart objects, and PSD support.",
    useItFor: "Editing photos, designing flyers, tweaking PSD templates, and fixing graphics with zero installation.",
    proTip: "Drag and drop .PSD, .AI, .XD, or .FIG files straight into the browser window—it opens them natively.",
    price: "100% Free",
    verdict: "Legendary browser app. Handles 95% of what Photoshop does without a $20/month Adobe subscription.",
  },
  {
    id: "remove-bg",
    order: 8,
    icon: "✂️",
    name: "Remove.bg",
    displayUrl: "remove.bg",
    openUrl: "https://www.remove.bg",
    category: "Design",
    whatItIs:
      "One-click AI background remover that cleanly cuts out people, laptops, phones, or products in under 5 seconds.",
    useItFor: "Making clean product cutouts for Facebook Marketplace, thumbnails, CVs, and profile avatars.",
    proTip: "Pair it with Canva or Photopea to drop your clean cutout onto a crisp studio gradient background.",
    price: "Free Standard Downloads",
    verdict: "Instant time-saver. Turns messy bedroom photos into clean pro listings in seconds.",
  },
  {
    id: "canva",
    order: 9,
    icon: "🖌️",
    name: "Canva",
    displayUrl: "canva.com",
    openUrl: "https://www.canva.com",
    category: "Design",
    whatItIs:
      "Drag-and-drop graphic studio packed with thousands of ready-made templates for social posts, YouTube thumbnails, CVs, and presentations.",
    useItFor: "Building sharp posters, clean resumes, business flyers, and channel branding fast.",
    proTip: "Filter elements and templates by 'Free' so you never waste time designing with paid Pro crown assets.",
    price: "Free Forever Plan",
    verdict: "Easiest design tool on the planet. Makes anyone look like they hired a graphic designer.",
  },
  {
    id: "unsplash-pexels",
    order: 10,
    icon: "📸",
    name: "Unsplash / Pexels",
    displayUrl: "unsplash.com / pexels.com",
    openUrl: "https://unsplash.com",
    altUrl: "https://www.pexels.com",
    altLabel: "Open Pexels",
    category: "Design",
    whatItIs:
      "Massive libraries of crisp, high-resolution stock photos and B-roll videos shot by real photographers, free for commercial and personal use.",
    useItFor: "Grabbing clean wallpapers, website hero photos, YouTube B-roll clips, and presentation visuals.",
    proTip: "Use Pexels specifically when you need free vertical or 4K stock video clips alongside still photography.",
    price: "100% Free (No Copyright Strikes)",
    verdict: "Never steal blurry Google Images with watermarks again—use these clean, legal HD assets instead.",
  },
  {
    id: "pixabay-music",
    order: 11,
    icon: "🎵",
    name: "Pixabay Music",
    displayUrl: "pixabay.com/music",
    openUrl: "https://pixabay.com/music/",
    category: "Design",
    whatItIs:
      "Curated vault of royalty-free background tracks, lo-fi beats, cinematic swells, and crisp sound effects ready for instant MP3 download.",
    useItFor: "Adding music and sound effects to YouTube videos, reels, and tutorials without copyright claims.",
    proTip: "Download the PDF license certificate button on tracks if you ever want instant proof for YouTube Content ID.",
    price: "100% Free (Royalty-Free)",
    verdict: "Essential creator bookmark. Keeps your channel safe from demonetization and mute strikes.",
  },
  {
    id: "kapwing-capcut",
    order: 12,
    icon: "🎬",
    name: "Kapwing / CapCut Web",
    displayUrl: "kapwing.com / capcut.com",
    openUrl: "https://www.kapwing.com",
    altUrl: "https://www.capcut.com",
    altLabel: "Open CapCut Web",
    category: "Design",
    whatItIs:
      "Browser-based video editors with timeline trimming, text overlays, speed ramps, and automatic speech-to-text captions.",
    useItFor: "Cutting clips, adding punchy auto-captions for reels/TikToks, and resizing video aspect ratios quickly.",
    proTip: "Use CapCut Web on Chrome when your laptop is low on storage—editing happens smoothly in the cloud.",
    price: "Free Plans Available",
    verdict: "Best browser editors for quick social clips without waiting for heavy desktop software to render.",
  },

  // DOCUMENTS (13-15)
  {
    id: "smallpdf-ilovepdf",
    order: 13,
    icon: "📄",
    name: "Smallpdf / iLovePDF",
    displayUrl: "smallpdf.com / ilovepdf.com",
    openUrl: "https://www.ilovepdf.com",
    altUrl: "https://smallpdf.com",
    altLabel: "Open Smallpdf",
    category: "Documents",
    whatItIs:
      "All-in-one PDF Swiss Army knife to merge, split, compress, rotate, and convert PDFs, Word docs, and JPG scans in seconds.",
    useItFor: "Shrinking oversized bank statements and merging ID documents for smooth broker KYC verification.",
    proTip: "Use 'Compress PDF' before uploading IDs or utility bills so portals don't reject files over 2MB.",
    price: "Free Daily Tasks",
    verdict: "Saves major headaches with strict document portals. iLovePDF is especially generous with free tasks.",
  },
  {
    id: "google-docs-sheets",
    order: 14,
    icon: "📊",
    name: "Google Docs / Sheets",
    displayUrl: "docs.google.com",
    openUrl: "https://docs.google.com",
    altUrl: "https://sheets.google.com",
    altLabel: "Open Sheets",
    category: "Documents",
    whatItIs:
      "Free cloud Word and Excel alternatives synced automatically to your Google Drive with live collaboration and zero license fees.",
    useItFor: "Writing CVs, building monthly budgets, and logging a clean trading journal of wins and losses.",
    proTip: "Press 'Ctrl + Shift + V' inside Docs/Sheets to paste clean text without carrying weird website fonts.",
    price: "100% Free",
    verdict: "Zero reason to pirate Microsoft Office or pay yearly fees—Sheets + Docs handle almost everything cleanly.",
  },
  {
    id: "temp-mail",
    order: 15,
    icon: "📧",
    name: "Temp Mail",
    displayUrl: "temp-mail.org",
    openUrl: "https://temp-mail.org",
    category: "Documents",
    whatItIs:
      "Instant disposable email inbox that auto-destructs after use, protecting your real Gmail from spam lists and shady newsletters.",
    useItFor: "Testing sketchy free trials, downloading gated PDFs, and signing up for one-off throwaway sites.",
    proTip: "NEVER use a disposable email for your broker, bank, crypto exchange, or anything you might need to recover later.",
    price: "100% Free",
    verdict: "Best shield against inbox spam. Use it for throwaway trials only, never for real accounts.",
  },

  // TRADING (16-20)
  {
    id: "tradingview",
    order: 16,
    icon: "📈",
    name: "TradingView",
    displayUrl: "tradingview.com",
    openUrl: "https://www.tradingview.com",
    category: "Trading",
    whatItIs:
      "The global gold-standard charting platform for Forex, Crypto, Gold (XAUUSD), and Stocks with crisp multi-timeframe drawing tools.",
    useItFor: "Marking clean support/resistance zones, backtesting setups, and checking live market structure.",
    proTip: "Stick strictly to the Free Basic plan while learning—don't pay for fancy indicators when price action is free.",
    price: "Free Basic Plan",
    verdict: "Every serious trader's home base. Clean, fast charts right in Chrome or desktop app.",
  },
  {
    id: "babypips",
    order: 17,
    icon: "👶",
    name: "BabyPips",
    displayUrl: "babypips.com",
    openUrl: "https://www.babypips.com/learn/forex",
    category: "Trading",
    whatItIs:
      "The most respected free Forex education school online—walking you step-by-step from Preschool pips all the way to Graduation risk management.",
    useItFor: "Learning how currency pairs, lot sizes, leverage, spread, and stop-losses actually work safely.",
    proTip: "Use their free Position Size Calculator before every single trade so you never blow an account over-leveraging.",
    price: "100% Free",
    verdict: "Do NOT pay Telegram gurus $500 for beginner PDFs—everything real starts free right here on BabyPips.",
  },
  {
    id: "forex-factory",
    order: 18,
    icon: "📅",
    name: "Forex Factory Calendar",
    displayUrl: "forexfactory.com/calendar",
    openUrl: "https://www.forexfactory.com/calendar",
    category: "Trading",
    whatItIs:
      "Real-time high-impact economic news calendar showing Red Folder events like CPI, NFP, and Central Bank rate decisions.",
    useItFor: "Checking today's Red Folder news spikes before opening any Forex or Gold position.",
    proTip: "Set your timezone cleanly at the top right, and avoid trading 30 minutes before or after major Red news.",
    price: "100% Free",
    verdict: "Mandatory daily pre-flight check. Prevents getting wiped out by sudden spread spikes.",
  },
  {
    id: "investing-calendar",
    order: 19,
    icon: "🗓️",
    name: "Investing.com Calendar",
    displayUrl: "investing.com/economic-calendar",
    openUrl: "https://www.investing.com/economic-calendar/",
    category: "Trading",
    whatItIs:
      "Detailed backup global economic calendar featuring countdown timers, previous/forecast/actual numbers, and historical charts.",
    useItFor: "Cross-checking macro releases, stock earnings, and central bank speeches when Forex Factory lags.",
    proTip: "Filter strictly to 3-bull-head (High Volatility) events so minor noise doesn't clutter your view.",
    price: "100% Free",
    verdict: "Solid reliable backup calendar—smart pros always double-check news times across two sources.",
  },
  {
    id: "xe-currency",
    order: 20,
    icon: "💱",
    name: "XE Currency",
    displayUrl: "xe.com",
    openUrl: "https://www.xe.com",
    category: "Trading",
    whatItIs:
      "Trusted mid-market live currency converter showing real global exchange rates including USD to TTD, EUR, and GBP.",
    useItFor: "Checking the real USD to TTD rate before exchanging cash, paying online, or pricing gear.",
    proTip: "Compare your bank's or cambio's quoted rate against XE's live mid-market rate to spot hidden spread fees.",
    price: "100% Free",
    verdict: "Quick reality check before changing money or checking out in USD online.",
  },

  // SAFETY (21-24)
  {
    id: "haveibeenpwned",
    order: 21,
    icon: "🔐",
    name: "Have I Been Pwned",
    displayUrl: "haveibeenpwned.com",
    openUrl: "https://haveibeenpwned.com",
    category: "Safety",
    whatItIs:
      "Security breach database created by security researcher Troy Hunt to check if your email address or passwords appeared in known data leaks.",
    useItFor: "Auditing your Gmail and old accounts to see if hackers already leaked your credentials.",
    proTip: "If it turns red (PWNED), immediately change that password everywhere you reused it and turn on 2FA.",
    price: "100% Free",
    verdict: "Essential digital hygiene. Takes 5 seconds and can save your Gmail, bank, and social accounts.",
  },
  {
    id: "virustotal",
    order: 22,
    icon: "🦠",
    name: "VirusTotal",
    displayUrl: "virustotal.com",
    openUrl: "https://www.virustotal.com",
    category: "Safety",
    whatItIs:
      "Google-owned security scanner that inspects any suspicious file, .exe, APK, or website URL across 70+ antivirus engines at once.",
    useItFor: "Scanning weird downloaded files, WhatsApp links, or sketchy installers BEFORE you ever double-click them.",
    proTip: "Upload downloaded zip/exe files here first—if 5+ major engines flag Trojan/Malware, delete it immediately.",
    price: "100% Free",
    verdict: "The ultimate 'better safe than sorry' checkpoint before running anything unfamiliar on your PC or phone.",
  },
  {
    id: "scamadviser",
    order: 23,
    icon: "🕵️",
    name: "ScamAdviser",
    displayUrl: "scamadviser.com",
    openUrl: "https://www.scamadviser.com",
    category: "Safety",
    whatItIs:
      "Website trust analyzer that checks domain age, hidden ownership, SSL setup, and user reports to spot fake stores and scam brokers.",
    useItFor: "Vetting an unfamiliar online shop, prop firm, or broker BEFORE entering your card or sending money.",
    proTip: "Watch out for brand-new domains (< 6 months old) promising guaranteed daily profits—classic scam red flag.",
    price: "100% Free",
    verdict: "Pair this with Wavelord Scam Detector before trusting any random Instagram or WhatsApp ad.",
  },
  {
    id: "downdetector",
    order: 24,
    icon: "📡",
    name: "DownDetector",
    displayUrl: "downdetector.com",
    openUrl: "https://downdetector.com",
    category: "Safety",
    whatItIs:
      "Live crowdsourced outage tracker showing real-time spike graphs for WhatsApp, GeForce NOW, PlayStation, Digicel/Flow, Steam, and YouTube.",
    useItFor: "Checking instantly whether a service is down globally or if it's just your home WiFi acting up.",
    proTip: "Check DownDetector first before resetting your whole router or reinstalling an app when servers freeze.",
    price: "100% Free",
    verdict: "Saves 30 minutes of pointless troubleshooting whenever big servers go down.",
  },

  // TECH TOOLS (25-28)
  {
    id: "speedtest-fast",
    order: 25,
    icon: "🚀",
    name: "Speedtest / Fast.com",
    displayUrl: "speedtest.net / fast.com",
    openUrl: "https://www.speedtest.net",
    altUrl: "https://fast.com",
    altLabel: "Open Fast.com",
    category: "Tech Tools",
    whatItIs:
      "Two trusted internet speed benchmarks measuring download speed, upload speed, and ping latency (Fast.com is powered by Netflix).",
    useItFor: "Testing if your WiFi is strong enough for smooth GeForce NOW cloud gaming (needs 25 Mbps+ stable) and 4K streaming.",
    proTip: "Test both Speedtest AND Fast.com—if Speedtest is fast but Fast.com is slow, your ISP may be throttling video.",
    price: "100% Free",
    verdict: "Best 1-click check before blaming your laptop for lag. Always test near your router or over Ethernet.",
  },
  {
    id: "whatismyip",
    order: 26,
    icon: "🌍",
    name: "WhatIsMyIP",
    displayUrl: "whatismyipaddress.com",
    openUrl: "https://whatismyipaddress.com",
    category: "Tech Tools",
    whatItIs:
      "Clean network lookup showing your current public IPv4/IPv6 address, Internet Service Provider (ISP), and approximate geo-location.",
    useItFor: "Verifying whether your VPN actually changed your public location or checking ISP routing issues.",
    proTip: "Open this before and after turning on a VPN to confirm your real IP and ISP aren't leaking.",
    price: "100% Free",
    verdict: "Simple, fast diagnostic utility every tech helper keeps handy.",
  },
  {
    id: "justwatch",
    order: 27,
    icon: "🍿",
    name: "JustWatch",
    displayUrl: "justwatch.com",
    openUrl: "https://www.justwatch.com",
    category: "Tech Tools",
    whatItIs:
      "Streaming search guide that tells you which legal platform (Netflix, Prime Video, Disney+, Apple TV) currently streams any movie or show.",
    useItFor: "Finding where to watch any movie or series legally in Trinidad without hunting shady popup sites.",
    proTip: "Set your region filter properly so you only see titles actually licensed and playable on your local accounts.",
    price: "100% Free",
    verdict: "No more malware-filled free streaming popups—find where things actually stream cleanly in 3 seconds.",
  },
  {
    id: "alternativeto",
    order: 28,
    icon: "🔄",
    name: "AlternativeTo",
    displayUrl: "alternativeto.net",
    openUrl: "https://alternativeto.net",
    category: "Tech Tools",
    whatItIs:
      "Massive community-ranked directory that finds free, open-source, or lightweight alternatives to any expensive or bloated software.",
    useItFor: "Replacing pricey subscriptions (Photoshop, Premiere, Acrobat, Office) with clean free equivalents.",
    proTip: "Filter results by 'Free' and 'Open Source' + your OS (Windows/Linux/Mac) to get clean, ad-free gems.",
    price: "100% Free",
    verdict: "Best secret weapon against subscription fatigue. Never pay $30/mo before checking AlternativeTo first.",
  },
];

const SAVED_STORAGE_KEY = "wavelord_real_gems_saved_v1";

type FilterOption = "All" | "My Saved" | GemCategory;
type SortOption = "category" | "az";

export default function RealGemsPage({ onBack }: { onBack: () => void }) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterOption>("All");
  const [sortBy, setSortBy] = useState<SortOption>("category");
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem(SAVED_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      }
    } catch {
      // Ignore storage error
    }
    return [];
  });
  const [visitedIds, setVisitedIds] = useState<string[]>(() => {
    try {
      return loadXPState().realGemsVisitedUrls || [];
    } catch {
      return [];
    }
  });
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [fullCopiedToast, setFullCopiedToast] = useState(false);

  // Award +50 XP on first open
  useEffect(() => {
    const msgs = recordRealGemsOpened();
    msgs.forEach((msg) => {
      window.dispatchEvent(new CustomEvent("wavelord:xp-toast", { detail: msg }));
    });
  }, []);

  // Persist saved bookmarks
  useEffect(() => {
    try {
      window.localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(savedIds));
    } catch {
      // Ignore storage error
    }
  }, [savedIds]);

  const toggleSave = (id: string) => {
    setSavedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleWebsiteOpen = (gem: RealGem) => {
    const msgs = recordRealGemWebsiteOpened(gem.id, gem.name);
    if (msgs.length > 0) {
      msgs.forEach((msg) => {
        window.dispatchEvent(new CustomEvent("wavelord:xp-toast", { detail: msg }));
      });
    }
    setVisitedIds((prev) => (prev.includes(gem.id) ? prev : [...prev, gem.id]));
  };

  const handleCopySingle = async (gem: RealGem) => {
    try {
      await navigator.clipboard.writeText(gem.openUrl);
      setCopiedId(gem.id);
      window.setTimeout(() => {
        setCopiedId((cur) => (cur === gem.id ? null : cur));
      }, 2200);
    } catch {
      // Fallback
    }
  };

  const handleCopyFullList = async () => {
    const sections = CATEGORIES.map((cat) => {
      const items = REAL_GEMS.filter((g) => g.category === cat);
      const lines = items.map(
        (g) =>
          `${g.order}. **${g.name}** — ${g.displayUrl}\n   - What it is: ${g.whatItIs}\n   - Use it for: ${g.useItFor}\n   - Pro Tip: ${g.proTip}\n   - Price: ${g.price}\n   - Wavelord Verdict: ${g.verdict}`,
      );
      return `## ${cat.toUpperCase()}\n${lines.join("\n")}`;
    });

    const markdown = [
      "# 💎 Real Gems - Secret Websites You Should Know",
      "Free websites pros use every day. No scams. Bookmark this.",
      "",
      ...sections,
      "",
      "---",
      "Rule: If a site asks for your broker password, or says You won $10,000, CLOSE IT. Real gems never ask for that.",
      "— Wavelord Tech (Viresh Singh / Wavelord)",
    ].join("\n\n");

    try {
      await navigator.clipboard.writeText(markdown);
      setFullCopiedToast(true);
      window.setTimeout(() => setFullCopiedToast(false), 3200);
    } catch {
      // Fallback
    }
  };

  const filteredGems = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = REAL_GEMS.filter((g) => {
      if (filter === "My Saved" && !savedIds.includes(g.id)) return false;
      if (filter !== "All" && filter !== "My Saved" && g.category !== filter) return false;
      if (!q) return true;
      const haystack = [
        g.name,
        g.displayUrl,
        g.category,
        g.whatItIs,
        g.useItFor,
        g.proTip,
        g.price,
        g.verdict,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });

    if (sortBy === "az") {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return [...list].sort((a, b) => a.order - b.order);
  }, [search, filter, sortBy, savedIds]);

  const exploredCount = Math.min(28, visitedIds.length);
  const earnedGemXP = exploredCount * 10;

  return (
    <div className="container-page" style={{ display: "grid", gap: 22, paddingTop: 20 }}>
      {/* Top Breadcrumb */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <button
          type="button"
          className="ghost"
          onClick={onBack}
          style={{ minHeight: 44, padding: "4px 14px", fontSize: 13 }}
        >
          ← Back Home
        </button>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            fontSize: 13,
            color: "#00F0FF",
            fontWeight: 700,
            fontVariantNumeric: "tabular-nums",
          }}
        >
          <span>💎 Explored: {exploredCount}/28</span>
          <span aria-hidden="true" style={{ color: "rgba(255,255,255,0.28)" }}>·</span>
          <span style={{ color: "#00FF88" }}>+{earnedGemXP} / 280 XP</span>
        </div>
      </div>

      {/* Hero Header */}
      <section
        className="card"
        style={{
          textAlign: "center",
          padding: "28px 18px",
          background:
            "radial-gradient(circle at 50% 0%, rgba(0,240,255,0.16), rgba(123,44,255,0.14) 50%, rgba(5,5,16,0.96) 100%)",
          border: "1px solid rgba(0, 240, 255, 0.4)",
          display: "grid",
          justifyItems: "center",
          gap: 12,
        }}
      >
        {/* Official W Logo — true transparent, no white/grey box */}
        <div
          style={{
            background: "transparent",
            filter: "drop-shadow(0 0 18px rgba(0,240,255,0.35))",
          }}
        >
          <WaveLogo size={64} />
        </div>

        <h1 style={{ fontSize: "clamp(24px, 5vw, 38px)", margin: 0, lineHeight: 1.16, textWrap: "balance" }}>
          💎 Real Gems - <span className="cyber-text">Secret Websites You Should Know</span>
        </h1>

        <p style={{ margin: 0, fontSize: "clamp(14.5px, 2.4vw, 17px)", color: "#DCEEFF", maxWidth: 640 }}>
          Free websites pros use every day. No scams. Bookmark this.
        </p>

        {/* Copy Full List Action */}
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center", marginTop: 4, width: "100%" }}>
          <button
            type="button"
            onClick={handleCopyFullList}
            style={{
              minHeight: 46,
              padding: "0 22px",
              fontSize: 14.5,
              fontWeight: 800,
              borderRadius: 12,
              background: "linear-gradient(135deg, #00F0FF 0%, #7B2CFF 55%, #FF2D95 100%)",
              color: "#FFFFFF",
              border: "none",
              boxShadow: "0 6px 22px rgba(0,240,255,0.32)",
            }}
          >
            {fullCopiedToast ? "✅ Copied All 28 Gems (Markdown)!" : "📋 Copy Full List (All 28)"}
          </button>
        </div>
      </section>

      {/* Search + Sort + Filter Controls */}
      <section className="card" style={{ display: "grid", gap: 14, background: "#050510" }}>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <div style={{ flex: "1 1 260px", minWidth: 0 }}>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search gems... e.g. typing, PDF, photo, trading, safety"
              aria-label="Search Real Gems"
              style={{ minHeight: 46, fontSize: 14 }}
            />
          </div>

          <div style={{ display: "flex", gap: 6, alignItems: "center", flexShrink: 0 }}>
            <span style={{ fontSize: 12, color: "var(--muted)", fontWeight: 700 }}>Sort:</span>
            <button
              type="button"
              className={sortBy === "az" ? "primary" : "ghost"}
              onClick={() => setSortBy("az")}
              style={{ minHeight: 42, padding: "4px 12px", fontSize: 12.5, whiteSpace: "nowrap" }}
            >
              A-Z
            </button>
            <button
              type="button"
              className={sortBy === "category" ? "primary" : "ghost"}
              onClick={() => setSortBy("category")}
              style={{ minHeight: 42, padding: "4px 12px", fontSize: 12.5, whiteSpace: "nowrap" }}
            >
              Category
            </button>
          </div>
        </div>

        {/* Category Filter Chips + My Saved */}
        <div
          style={{
            display: "flex",
            gap: 8,
            flexWrap: "wrap",
            alignItems: "center",
          }}
        >
          <button
            type="button"
            className={filter === "All" ? "primary" : "ghost"}
            onClick={() => setFilter("All")}
            style={{ minHeight: 40, padding: "4px 12px", fontSize: 12.5, whiteSpace: "nowrap" }}
          >
            All (28)
          </button>

          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={filter === cat ? "purple" : "ghost"}
              onClick={() => setFilter(cat)}
              style={{ minHeight: 40, padding: "4px 12px", fontSize: 12.5, whiteSpace: "nowrap" }}
            >
              {cat}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setFilter("My Saved")}
            className={filter === "My Saved" ? "gold" : "ghost"}
            style={{
              minHeight: 40,
              padding: "4px 12px",
              fontSize: 12.5,
              whiteSpace: "nowrap",
              borderColor: filter === "My Saved" ? undefined : "rgba(255, 45, 149, 0.45)",
              color: filter === "My Saved" ? "#050510" : "#FF87C3",
            }}
          >
            My Saved ❤️ ({savedIds.length})
          </button>
        </div>

        <div style={{ fontSize: 12.5, color: "var(--muted)", fontVariantNumeric: "tabular-nums" }}>
          Showing <strong style={{ color: "#00F0FF" }}>{filteredGems.length}</strong> of 28 verified websites
          {search.trim() ? ` matching "${search.trim()}"` : ""}
        </div>
      </section>

      {/* Cards Grid: 1 column on mobile, 2 columns on desktop */}
      {filteredGems.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: "36px 20px", display: "grid", gap: 12, justifyItems: "center", background: "#050510" }}>
          <div style={{ fontSize: 32 }}>🔍</div>
          <strong style={{ fontSize: 17 }}>
            {filter === "My Saved" && savedIds.length === 0
              ? "No saved websites yet"
              : "No matching websites found"}
          </strong>
          <p style={{ margin: 0, fontSize: 13.5, color: "var(--muted)", maxWidth: 420 }}>
            {filter === "My Saved" && savedIds.length === 0
              ? "Tap 'Save ❤️' on any card to bookmark your favorite Real Gems here."
              : "Try clearing your search or switching back to All categories."}
          </p>
          <button
            type="button"
            className="primary"
            onClick={() => {
              setSearch("");
              setFilter("All");
            }}
            style={{ minHeight: 44, padding: "0 20px" }}
          >
            Show All 28 Real Gems
          </button>
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 400px), 1fr))",
            gap: 16,
            alignItems: "stretch",
          }}
        >
          {filteredGems.map((gem) => {
            const isSaved = savedIds.includes(gem.id);
            const isVisited = visitedIds.includes(gem.id);
            const isCopied = copiedId === gem.id;

            return (
              <article
                key={gem.id}
                className="card"
                style={{
                  background: "#050510",
                  border: isVisited ? "1px solid rgba(0, 255, 136, 0.42)" : "1px solid rgba(0, 240, 255, 0.25)",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  gap: 14,
                  padding: 18,
                }}
              >
                <div style={{ display: "grid", gap: 10 }}>
                  {/* Header: Icon + Name + Category Badge */}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                      <span
                        aria-hidden="true"
                        style={{
                          fontSize: 28,
                          lineHeight: 1,
                          flexShrink: 0,
                        }}
                      >
                        {gem.icon}
                      </span>
                      <div style={{ minWidth: 0 }}>
                        <h2
                          style={{
                            margin: 0,
                            fontSize: 17.5,
                            fontFamily: "inherit",
                            textTransform: "none",
                            letterSpacing: 0,
                            textShadow: "none",
                            color: "#FFFFFF",
                            lineHeight: 1.25,
                          }}
                        >
                          <span style={{ color: "#00F0FF", fontVariantNumeric: "tabular-nums", marginRight: 6 }}>
                            {gem.order}.
                          </span>
                          {gem.name}
                        </h2>
                        <div
                          style={{
                            fontSize: 12.5,
                            color: "#7CEBFF",
                            wordBreak: "break-all",
                            marginTop: 2,
                            fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
                          }}
                        >
                          {gem.displayUrl}
                        </div>
                      </div>
                    </div>

                    <span className="badge badge-purple" style={{ flexShrink: 0, fontSize: 11 }}>
                      {gem.category}
                    </span>
                  </div>

                  {/* What it is (2 lines) */}
                  <p
                    style={{
                      margin: 0,
                      fontSize: 13.5,
                      color: "#DCEEFF",
                      lineHeight: 1.5,
                      display: "-webkit-box",
                      WebkitLineClamp: 3,
                      WebkitBoxOrient: "vertical",
                      overflow: "hidden",
                    }}
                  >
                    {gem.whatItIs}
                  </p>

                  {/* Structured Details */}
                  <div style={{ display: "grid", gap: 6, fontSize: 13, lineHeight: 1.45, paddingTop: 4, borderTop: "1px solid rgba(255,255,255,0.08)" }}>
                    <div>
                      <strong style={{ color: "#00F0FF" }}>Use it for: </strong>
                      <span style={{ color: "#C6DAF2" }}>{gem.useItFor}</span>
                    </div>
                    <div>
                      <strong style={{ color: "#F3D778" }}>Pro Tip: </strong>
                      <span style={{ color: "#FFEFC2" }}>{gem.proTip}</span>
                    </div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
                      <div>
                        <strong style={{ color: "#00FF88" }}>Price: </strong>
                        <span style={{ color: "#B8FFE0" }}>{gem.price}</span>
                      </div>
                      {isVisited && (
                        <span style={{ fontSize: 11.5, color: "#00FF88", fontWeight: 700 }}>
                          ✓ Opened (+10 XP)
                        </span>
                      )}
                    </div>
                    <div>
                      <strong style={{ color: "#D4B8FF" }}>Wavelord Verdict: </strong>
                      <span style={{ color: "#E8F6FF" }}>{gem.verdict}</span>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div style={{ display: "grid", gap: 8, paddingTop: 4 }}>
                  <a
                    href={gem.openUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => handleWebsiteOpen(gem)}
                    style={{
                      width: "100%",
                      minHeight: 46,
                      padding: "8px 16px",
                      fontSize: 14,
                      fontWeight: 800,
                      borderRadius: 12,
                      background: "linear-gradient(135deg, #00F0FF 0%, #7B2CFF 58%, #FF2D95 100%)",
                      color: "#FFFFFF",
                      textDecoration: "none",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 8,
                      boxShadow: "0 4px 16px rgba(0, 240, 255, 0.28)",
                    }}
                  >
                    Open Website →
                  </a>

                  <div style={{ display: "grid", gridTemplateColumns: gem.altUrl ? "1fr 1fr 1fr" : "1fr 1fr", gap: 8 }}>
                    <button
                      type="button"
                      className="ghost"
                      onClick={() => handleCopySingle(gem)}
                      style={{
                        minHeight: 44,
                        fontSize: 12.5,
                        padding: "6px 10px",
                        borderColor: isCopied ? "#00FF88" : "rgba(0, 240, 255, 0.3)",
                        color: isCopied ? "#00FF88" : "#E8F6FF",
                      }}
                    >
                      {isCopied ? "✓ Copied" : "📋 Copy Link"}
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleSave(gem.id)}
                      className={isSaved ? "gold" : "ghost"}
                      style={{
                        minHeight: 44,
                        fontSize: 12.5,
                        padding: "6px 10px",
                        borderColor: isSaved ? undefined : "rgba(255, 45, 149, 0.42)",
                        color: isSaved ? "#050510" : "#FF8EC7",
                      }}
                    >
                      {isSaved ? "Saved ❤️" : "Save ❤️"}
                    </button>

                    {gem.altUrl && (
                      <a
                        href={gem.altUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => handleWebsiteOpen(gem)}
                        className="ghost"
                        style={{
                          minHeight: 44,
                          fontSize: 12,
                          padding: "6px 8px",
                          borderRadius: 12,
                          border: "1px solid rgba(255,255,255,0.16)",
                          background: "rgba(255,255,255,0.04)",
                          color: "#DCEEFF",
                          textDecoration: "none",
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontWeight: 700,
                          textAlign: "center",
                        }}
                      >
                        {gem.altLabel || "Backup"} ↗
                      </a>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Footer Warning Box */}
      <section
        className="card"
        style={{
          padding: "18px 20px",
          background: "rgba(255, 59, 92, 0.1)",
          border: "1.5px solid rgba(255, 59, 92, 0.55)",
          display: "flex",
          alignItems: "center",
          gap: 14,
          flexWrap: "wrap",
        }}
      >
        <span style={{ fontSize: 28, flexShrink: 0 }} aria-hidden="true">🚨</span>
        <div style={{ flex: 1, minWidth: 220, fontSize: 14, color: "#FFD6DE", lineHeight: 1.5, fontWeight: 700 }}>
          Rule: If a site asks for your broker password, or says You won $10,000, CLOSE IT. Real gems never ask for that.
        </div>
      </section>
    </div>
  );
}
