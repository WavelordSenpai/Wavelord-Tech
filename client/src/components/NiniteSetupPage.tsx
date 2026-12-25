import { useEffect, useMemo, useState } from "react";
import WaveLogo from "./WaveLogo";
import { recordNiniteListCopied, recordNiniteOpened } from "../data/xpStore";

interface AppItem {
  id: string;
  name: string;
  desc: string;
  defaultChecked: boolean;
}

interface AppGroup {
  id: string;
  title: string;
  icon: string;
  note?: string;
  warning?: string;
  apps: AppItem[];
}

const NINITE_GROUPS: AppGroup[] = [
  {
    id: "browsers",
    title: "Browsers",
    icon: "🌐",
    note: "Pick 1 or 2",
    apps: [
      { id: "chrome", name: "Google Chrome", desc: "Best for TradingView + GeForce NOW", defaultChecked: true },
      { id: "brave", name: "Brave", desc: "Chrome but with ad-block built in, faster", defaultChecked: true },
      { id: "firefox", name: "Firefox", desc: "Good backup if Chrome acts up", defaultChecked: false },
      { id: "edge", name: "Edge", desc: "Already on Windows", defaultChecked: false },
    ],
  },
  {
    id: "chat",
    title: "Chat + Meetings",
    icon: "💬",
    apps: [
      { id: "zoom", name: "Zoom", desc: "Classes / meetings", defaultChecked: true },
      { id: "discord", name: "Discord", desc: "Gaming + community", defaultChecked: true },
      { id: "telegram", name: "Telegram", desc: "Trading groups", defaultChecked: true },
      { id: "skype", name: "Skype", desc: "Legacy calls", defaultChecked: false },
    ],
  },
  {
    id: "media",
    title: "Media",
    icon: "🎬",
    apps: [
      { id: "vlc", name: "VLC Media Player", desc: "Plays ANY video", defaultChecked: true },
      { id: "spotify", name: "Spotify", desc: "Music while you trade", defaultChecked: true },
      { id: "audacity", name: "Audacity", desc: "Free audio recording", defaultChecked: false },
    ],
  },
  {
    id: "documents",
    title: "Documents",
    icon: "📄",
    apps: [
      { id: "libreoffice", name: "LibreOffice", desc: "Free Word / Excel / PowerPoint — Don't pay for Office", defaultChecked: true },
      { id: "sumatrapdf", name: "SumatraPDF", desc: "Super fast PDF reader", defaultChecked: true },
      { id: "foxit", name: "Foxit Reader", desc: "Alternative PDF viewer", defaultChecked: false },
    ],
  },
  {
    id: "security",
    title: "Security",
    icon: "🛡️",
    note: "Pick 1 Only",
    warning: "Don't install 2 antiviruses at once — they will fight. Windows Defender + Malwarebytes is enough.",
    apps: [
      { id: "malwarebytes", name: "Malwarebytes", desc: "Best free scanner. Run once a week.", defaultChecked: true },
    ],
  },
  {
    id: "utilities",
    title: "Must-Have Utilities",
    icon: "🗜️",
    apps: [
      { id: "7zip", name: "7-Zip", desc: "Opens ZIP / RAR, free forever", defaultChecked: true },
      { id: "everything", name: "Everything", desc: "Find any file in 1 second", defaultChecked: true },
      { id: "notepadplusplus", name: "Notepad++", desc: "Better Notepad for coding", defaultChecked: true },
    ],
  },
  {
    id: "coding",
    title: "Coding",
    icon: "💻",
    note: "If You Code",
    apps: [
      { id: "vscode", name: "Visual Studio Code (VS Code)", desc: "The editor we use for Wavelord Tech", defaultChecked: true },
      { id: "python", name: "Python", desc: "Clean scripting & automation", defaultChecked: true },
      { id: "nodejs", name: "Node.js", desc: "JavaScript runtime for web tools", defaultChecked: true },
      { id: "git", name: "Git", desc: "Code version control & GitHub sync", defaultChecked: true },
      { id: "filezilla", name: "FileZilla", desc: "FTP file transfers", defaultChecked: false },
      { id: "putty", name: "PuTTY", desc: "SSH terminal client", defaultChecked: false },
    ],
  },
  {
    id: "gaming",
    title: "Gaming",
    icon: "🎮",
    apps: [
      { id: "steam", name: "Steam", desc: "For Dota 2, CS2 (Use GeForce NOW for heavy games)", defaultChecked: true },
      { id: "epic", name: "Epic Games Launcher", desc: "Fortnite & free weekly games", defaultChecked: false },
    ],
  },
  {
    id: "cloud",
    title: "Cloud Storage",
    icon: "☁️",
    note: "Pick 1 You Already Use",
    apps: [
      { id: "gdrive", name: "Google Drive", desc: "Cloud drive backup", defaultChecked: true },
      { id: "dropbox", name: "Dropbox", desc: "Fast sync storage", defaultChecked: false },
      { id: "onedrive", name: "OneDrive", desc: "Microsoft cloud drive", defaultChecked: false },
    ],
  },
  {
    id: "runtimes",
    title: "Runtimes",
    icon: "⚙️",
    note: "Install These, They Fix Errors",
    apps: [
      { id: "dotnet", name: ".NET Runtime", desc: "Essential for Windows desktop software", defaultChecked: true },
      { id: "java", name: "Java (Adoptium)", desc: "Java applications runtime", defaultChecked: true },
      { id: "vcredist", name: "Visual C++ Redistributables", desc: "Fixes 'DLL missing' errors", defaultChecked: true },
    ],
  },
];

const NOT_ON_NINITE = [
  { app: "MT5 / MetaTrader 5", where: "From your broker's official site ONLY" },
  { app: "TradingView App", where: "tradingview.com" },
  { app: "GeForce NOW", where: "nvidia.com / play.geforcenow.com" },
  { app: "Microsoft Office", where: "microsoft.com — Or use LibreOffice free above" },
  { app: "WhatsApp Desktop", where: "whatsapp.com/download" },
];

const FAQS = [
  {
    q: "Is Ninite safe?",
    a: "Yes, if you ONLY use ninite.com. It downloads installers directly from official publishers and verifies digital code signatures. Never use a mirror or unofficial download site.",
  },
  {
    q: "Is Ninite free?",
    a: "Yes, 100% free for home and personal use. Businesses pay for Ninite Pro.",
  },
  {
    q: "Does Ninite work on Mac or Phone?",
    a: "No, Windows only. Supports Windows 11, 10, 8, and 7.",
  },
  {
    q: "Will it install toolbars or spam?",
    a: "No. Ninite automatically unchecks all toolbars, adware, trial offers, and bundled junk for you.",
  },
  {
    q: "Can I update my apps later?",
    a: "Yes! Keep the small installer file on your Desktop or Downloads. Run the same file once a month — it checks your apps, updates what is outdated, and skips what is already current.",
  },
];

const STORAGE_KEY = "wavelord_ninite_picks_v1";

function getDefaultPicks(): Record<string, boolean> {
  const map: Record<string, boolean> = {};
  NINITE_GROUPS.forEach((group) => {
    group.apps.forEach((app) => {
      map[app.id] = app.defaultChecked;
    });
  });
  return map;
}

export default function NiniteSetupPage({
  onBack,
  onOpenLaptopBuyer,
}: {
  onBack: () => void;
  onOpenLaptopBuyer?: () => void;
}) {
  const [picks, setPicks] = useState<Record<string, boolean>>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return { ...getDefaultPicks(), ...JSON.parse(saved) };
      }
    } catch {
      // Ignore
    }
    return getDefaultPicks();
  });

  const [copiedToast, setCopiedToast] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  // Award XP for opening Ninite setup page
  useEffect(() => {
    const msgs = recordNiniteOpened();
    msgs.forEach((msg) => {
      window.dispatchEvent(new CustomEvent("wavelord:xp-toast", { detail: msg }));
    });
  }, []);

  // Save picks on change
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(picks));
    } catch {
      // Ignore storage error
    }
  }, [picks]);

  const toggleApp = (id: string) => {
    setPicks((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const pickedCount = useMemo(() => {
    return Object.values(picks).filter(Boolean).length;
  }, [picks]);

  const getTickedAppNames = () => {
    const names: string[] = [];
    NINITE_GROUPS.forEach((g) => {
      g.apps.forEach((a) => {
        if (picks[a.id]) {
          names.push(`${a.name} (${g.title})`);
        }
      });
    });
    return names;
  };

  const handleCopyList = async () => {
    const list = getTickedAppNames();
    const text = [
      "WAVELORD TECH — MY NINITE 1-CLICK LAPTOP PACK",
      "Official Site: https://ninite.com (Windows Only)",
      "---------------------------------------------",
      ...list.map((name, i) => `${i + 1}. ${name}`),
      "---------------------------------------------",
      "How to install:",
      "1. Open https://ninite.com",
      "2. Check the matching apps above",
      "3. Click 'Get Your Ninite' and run the installer",
      "4. Keep the installer to update everything monthly!",
      "",
      "Note: Install MT5, TradingView, and GeForce NOW separately from their official sites.",
      "— Viresh Singh / Wavelord",
    ].join("\n");

    try {
      await navigator.clipboard.writeText(text);
      setCopiedToast(true);
      setTimeout(() => setCopiedToast(false), 3500);

      const msgs = recordNiniteListCopied();
      msgs.forEach((msg) => {
        window.dispatchEvent(new CustomEvent("wavelord:xp-toast", { detail: msg }));
      });
    } catch {
      // Fallback
      alert("Copied! Now tick these matching apps on ninite.com");
    }
  };

  const handleReset = () => {
    setPicks(getDefaultPicks());
  };

  const handleUntickAll = () => {
    const empty: Record<string, boolean> = {};
    NINITE_GROUPS.forEach((g) => {
      g.apps.forEach((a) => {
        empty[a.id] = false;
      });
    });
    setPicks(empty);
  };

  return (
    <div className="container-page" style={{ display: "grid", gap: 32, paddingTop: 20, paddingBottom: 60 }}>
      {/* Top Breadcrumb & Navigation */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <button
          type="button"
          className="ghost"
          onClick={onBack}
          style={{ minHeight: 40, padding: "4px 14px", fontSize: 13, display: "flex", alignItems: "center", gap: 6 }}
        >
          ← Back
        </button>
        {onOpenLaptopBuyer && (
          <button
            type="button"
            className="gold"
            onClick={onOpenLaptopBuyer}
            style={{ minHeight: 40, padding: "4px 14px", fontSize: 12.5 }}
          >
            🛡️ Laptop Buyer Guide
          </button>
        )}
      </div>

      {/* 1. HERO */}
      <section
        className="card"
        style={{
          textAlign: "center",
          padding: "36px 20px",
          background: "radial-gradient(circle at 50% 0%, rgba(0,240,255,0.18), rgba(123,44,255,0.15) 50%, rgba(5,5,16,0.95) 100%)",
          display: "grid",
          justifyItems: "center",
          gap: 16,
          border: "1px solid rgba(0, 240, 255, 0.4)",
          boxShadow: "0 12px 38px rgba(0,0,0,0.7)",
        }}
      >
        <div style={{ filter: "drop-shadow(0 0 20px rgba(0,240,255,0.35))" }}>
          <WaveLogo size={72} />
        </div>

        <span className="badge badge-gold" style={{ fontSize: 12, padding: "5px 14px", letterSpacing: "0.06em" }}>
          Fresh Windows Setup • Zero Toolbars • 100% Free
        </span>

        <h1 style={{ fontSize: "clamp(28px, 5.5vw, 44px)", margin: 0, lineHeight: 1.15, fontWeight: 800 }}>
          Set Up Your New Laptop <span className="cyber-text">in 1 Click</span>
        </h1>

        <p style={{ margin: 0, fontSize: "clamp(15px, 2.5vw, 18px)", color: "#E8F6FF", maxWidth: 680, lineHeight: 1.45 }}>
          Ninite installs all your essential apps at once — <strong style={{ color: "#00FF88" }}>No toolbars. No junk. No Next-Next-Next.</strong>
        </p>

        {/* Action Buttons */}
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center", marginTop: 8, width: "100%", maxWidth: 640 }}>
          <a
            href="https://ninite.com"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              flex: "1 1 240px",
              minHeight: 52,
              padding: "0 26px",
              fontSize: 16,
              fontWeight: 800,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 12,
              background: "linear-gradient(135deg, #00F0FF, #7B2CFF, #D946EF)",
              color: "#FFFFFF",
              textDecoration: "none",
              boxShadow: "0 6px 20px rgba(0, 240, 255, 0.35)",
              border: "none",
            }}
          >
            🚀 Open Ninite.com ↗
          </a>

          <button
            type="button"
            className="gold"
            onClick={handleCopyList}
            style={{
              flex: "1 1 240px",
              minHeight: 52,
              padding: "0 22px",
              fontSize: 15.5,
              fontWeight: 800,
            }}
          >
            📋 Copy My Wavelord Pack List
          </button>
        </div>

        {/* Small warning box */}
        <div
          style={{
            maxWidth: 680,
            marginTop: 4,
            padding: "10px 14px",
            borderRadius: 10,
            background: "rgba(255, 170, 0, 0.1)",
            border: "1px solid rgba(255, 170, 0, 0.35)",
            fontSize: 13,
            color: "#FFE2A6",
            lineHeight: 1.45,
            textAlign: "center",
          }}
        >
          ⚠️ <strong>Windows Only.</strong> Ninite does NOT install MT5, TradingView, or GeForce NOW — install those separately from official sites after.
        </div>
      </section>

      {/* 2. HOW IT WORKS — 4 STEPS, WITH ICONS */}
      <section style={{ display: "grid", gap: 14 }}>
        <h2 style={{ fontSize: 22, margin: 0, textAlign: "center" }}>
          How It Works — <span className="cyber-text">4 Fast Steps</span>
        </h2>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
          {[
            {
              step: "Step 1",
              icon: "🌐",
              title: "Go to ninite.com",
              desc: "ONLY use the official site (never mirrors). It's clean, safe, and certified.",
            },
            {
              step: "Step 2",
              icon: "☑️",
              title: "Tick the apps you want",
              desc: "Use our recommended pack below as your quick checklist.",
            },
            {
              step: "Step 3",
              icon: "📦",
              title: "Click 'Get Your Ninite'",
              desc: "You get ONE small custom installer file for everything.",
            },
            {
              step: "Step 4",
              icon: "☕",
              title: "Run it, walk away",
              desc: "KEEP that file! Run it again next month to auto-update all your apps.",
            },
          ].map((item) => (
            <div key={item.step} className="card" style={{ display: "grid", gap: 8, padding: 18, background: "#050510", borderColor: "rgba(0,240,255,0.22)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 28 }}>{item.icon}</span>
                <span style={{ fontSize: 11.5, fontWeight: 800, color: "#00F0FF", background: "rgba(0,240,255,0.12)", padding: "2px 8px", borderRadius: 999 }}>
                  {item.step}
                </span>
              </div>
              <strong style={{ fontSize: 15, color: "#FFFFFF" }}>{item.title}</strong>
              <p style={{ margin: 0, fontSize: 13, color: "var(--muted)", lineHeight: 1.45 }}>{item.desc}</p>
            </div>
          ))}
        </div>

        <div
          style={{
            padding: "10px 14px",
            borderRadius: 10,
            background: "rgba(0, 255, 136, 0.08)",
            border: "1px solid rgba(0, 255, 136, 0.28)",
            fontSize: 13,
            color: "#A7F3D0",
            textAlign: "center",
          }}
        >
          🛡️ <strong>Why Ninite rules:</strong> It downloads directly from official publishers, checks digital signatures, picks 64-bit versions automatically, and says NO to toolbars and junk.
        </div>
      </section>

      {/* 3. WAVELORD RECOMMENDED PACK — INTERACTIVE CHECKLIST */}
      <section style={{ display: "grid", gap: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
          <div>
            <h2 style={{ fontSize: 22, margin: 0 }}>
              Wavelord Recommended Pack — <span className="cyber-purple">Interactive Checklist</span>
            </h2>
            <div style={{ fontSize: 13, color: "var(--muted)", marginTop: 4 }}>
              Tap apps to customize your list. We cannot auto-tick Ninite's website, so copy your list and tick the same on ninite.com!
            </div>
          </div>

          <div
            style={{
              padding: "6px 14px",
              borderRadius: 999,
              background: "rgba(0, 240, 255, 0.15)",
              border: "1px solid #00F0FF",
              color: "#00F0FF",
              fontWeight: 800,
              fontSize: 14,
            }}
          >
            You picked {pickedCount} apps
          </div>
        </div>

        {/* Checklist Controls */}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <button
            type="button"
            className="gold"
            onClick={handleCopyList}
            style={{ minHeight: 44, padding: "0 18px", fontSize: 14, fontWeight: 800 }}
          >
            📋 Copy My List (+100 XP)
          </button>
          <a
            href="https://ninite.com"
            target="_blank"
            rel="noopener noreferrer"
            className="primary"
            style={{
              minHeight: 44,
              padding: "0 18px",
              fontSize: 14,
              fontWeight: 800,
              display: "inline-flex",
              alignItems: "center",
              textDecoration: "none",
              borderRadius: 10,
            }}
          >
            Open Ninite.com ↗
          </a>
          <button
            type="button"
            className="ghost"
            onClick={handleReset}
            style={{ minHeight: 44, padding: "0 14px", fontSize: 13 }}
          >
            ↺ Reset to Wavelord Pack
          </button>
          <button
            type="button"
            className="ghost"
            onClick={handleUntickAll}
            style={{ minHeight: 44, padding: "0 14px", fontSize: 13 }}
          >
            ☐ Untick All
          </button>
        </div>

        {/* Copy Toast */}
        {copiedToast && (
          <div
            style={{
              padding: "12px 16px",
              borderRadius: 12,
              background: "linear-gradient(135deg, rgba(0,255,136,0.22), rgba(0,240,255,0.25))",
              border: "1px solid #00FF88",
              color: "#FFFFFF",
              fontWeight: 800,
              fontSize: 14,
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            ✅ Copied! Now open ninite.com and tick these matching apps! (+100 XP awarded)
          </div>
        )}

        {/* Grouped App Checklists */}
        <div style={{ display: "grid", gap: 14 }}>
          {NINITE_GROUPS.map((group) => {
            const groupPickedCount = group.apps.filter((a) => picks[a.id]).length;
            return (
              <div
                key={group.id}
                className="card"
                style={{
                  padding: 16,
                  display: "grid",
                  gap: 12,
                  background: "#050510",
                  border: "1px solid rgba(255,255,255,0.12)",
                }}
              >
                {/* Group Header */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6, borderBottom: "1px solid rgba(255,255,255,0.08)", paddingBottom: 8 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ fontSize: 20 }}>{group.icon}</span>
                    <strong style={{ fontSize: 16, color: "#FFFFFF" }}>{group.title}</strong>
                    {group.note && (
                      <span style={{ fontSize: 12, color: "#D4AF37", background: "rgba(212,175,55,0.12)", padding: "2px 8px", borderRadius: 999 }}>
                        {group.note}
                      </span>
                    )}
                  </div>
                  <span style={{ fontSize: 12, color: "var(--muted)" }}>
                    {groupPickedCount}/{group.apps.length} selected
                  </span>
                </div>

                {/* Group Warning if any */}
                {group.warning && (
                  <div
                    style={{
                      padding: "8px 12px",
                      borderRadius: 8,
                      background: "rgba(255, 59, 92, 0.12)",
                      border: "1px solid rgba(255, 59, 92, 0.35)",
                      fontSize: 12.5,
                      color: "#FFBAC5",
                    }}
                  >
                    ⚠️ {group.warning}
                  </div>
                )}

                {/* App Checkbox Items (Single Column on Mobile, Big 28px Checkbox) */}
                <div style={{ display: "grid", gap: 8 }}>
                  {group.apps.map((app) => {
                    const checked = !!picks[app.id];
                    return (
                      <label
                        key={app.id}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 12,
                          padding: "10px 12px",
                          borderRadius: 10,
                          background: checked ? "rgba(0, 240, 255, 0.08)" : "rgba(255, 255, 255, 0.02)",
                          border: checked ? "1px solid rgba(0, 240, 255, 0.45)" : "1px solid rgba(255, 255, 255, 0.07)",
                          cursor: "pointer",
                          userSelect: "none",
                          transition: "all 0.15s ease",
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleApp(app.id)}
                          style={{
                            width: 28,
                            height: 28,
                            accentColor: "#00F0FF",
                            cursor: "pointer",
                            flexShrink: 0,
                          }}
                        />
                        <div style={{ display: "grid", gap: 2, minWidth: 0, flex: 1 }}>
                          <span style={{ fontSize: 14.5, fontWeight: 700, color: checked ? "#00F0FF" : "#E8F6FF" }}>
                            {app.name}
                          </span>
                          <span style={{ fontSize: 12.5, color: "var(--muted)", lineHeight: 1.35 }}>
                            {app.desc}
                          </span>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. WHAT NINITE DOES NOT INSTALL — TABLE */}
      <section style={{ display: "grid", gap: 14 }}>
        <h2 style={{ fontSize: 22, margin: 0 }}>
          What Ninite Does NOT Install — <span style={{ color: "#FF9F9F" }}>Get These Separately</span>
        </h2>
        <p style={{ margin: 0, fontSize: 13.5, color: "var(--muted)" }}>
          Install these 5 items directly from their official websites after running Ninite:
        </p>

        <div className="card" style={{ padding: 0, overflow: "hidden", background: "#050510", border: "1px solid rgba(255,255,255,0.12)" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 13.5 }}>
            <thead>
              <tr style={{ background: "rgba(255,255,255,0.06)", borderBottom: "1px solid rgba(255,255,255,0.12)" }}>
                <th style={{ padding: "12px 16px", color: "#00F0FF", fontWeight: 800 }}>App / Software</th>
                <th style={{ padding: "12px 16px", color: "#00F0FF", fontWeight: 800 }}>Where To Get It</th>
              </tr>
            </thead>
            <tbody>
              {NOT_ON_NINITE.map((row, idx) => (
                <tr
                  key={row.app}
                  style={{
                    borderBottom: idx === NOT_ON_NINITE.length - 1 ? "none" : "1px solid rgba(255,255,255,0.06)",
                    background: idx % 2 === 0 ? "transparent" : "rgba(255,255,255,0.02)",
                  }}
                >
                  <td style={{ padding: "12px 16px", fontWeight: 700, color: "#FFFFFF" }}>{row.app}</td>
                  <td style={{ padding: "12px 16px", color: "#F3D778" }}>{row.where}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 5. KEEP IT UPDATED BOX */}
      <section
        className="card"
        style={{
          padding: "20px 22px",
          borderRadius: 14,
          background: "linear-gradient(135deg, rgba(0,255,136,0.12), rgba(0,240,255,0.12))",
          border: "1px solid rgba(0,255,136,0.45)",
          display: "flex",
          alignItems: "center",
          gap: 16,
          flexWrap: "wrap",
        }}
      >
        <span style={{ fontSize: 36 }}>🔄</span>
        <div style={{ flex: 1, minWidth: 260 }}>
          <strong style={{ fontSize: 16, color: "#00FF88", display: "block", marginBottom: 4 }}>
            Secret Pro Tip: Keep Your Apps Updated Monthly
          </strong>
          <span style={{ fontSize: 14, color: "#E8F6FF", lineHeight: 1.5 }}>
            Run your same Ninite file once a month. It will update everything, skip what's already new, and keep you safe.
          </span>
        </div>
      </section>

      {/* 6. FAQ — ACCORDION, PLAIN ENGLISH */}
      <section style={{ display: "grid", gap: 14 }}>
        <h2 style={{ fontSize: 22, margin: 0, textAlign: "center" }}>
          Frequently Asked Questions — <span className="cyber-text">Plain English</span>
        </h2>

        <div style={{ display: "grid", gap: 8 }}>
          {FAQS.map((faq, index) => {
            const isOpen = openFaqIndex === index;
            return (
              <div
                key={faq.q}
                className="card"
                style={{
                  padding: 0,
                  background: "#050510",
                  border: isOpen ? "1px solid rgba(0,240,255,0.45)" : "1px solid rgba(255,255,255,0.1)",
                  overflow: "hidden",
                }}
              >
                <button
                  type="button"
                  onClick={() => setOpenFaqIndex(isOpen ? null : index)}
                  style={{
                    width: "100%",
                    minHeight: 52,
                    padding: "14px 18px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 12,
                    background: "transparent",
                    border: "none",
                    color: "#FFFFFF",
                    fontSize: 15,
                    fontWeight: 700,
                    textAlign: "left",
                    cursor: "pointer",
                  }}
                >
                  <span>{faq.q}</span>
                  <span style={{ color: "#00F0FF", fontSize: 18, transform: isOpen ? "rotate(180deg)" : "none", transition: "transform 0.2s" }}>
                    ▼
                  </span>
                </button>
                {isOpen && (
                  <div style={{ padding: "0 18px 16px", color: "var(--muted)", fontSize: 14, lineHeight: 1.55, borderTop: "1px solid rgba(255,255,255,0.06)", paddingTop: 12 }}>
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Final Action Footprint */}
      <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap", paddingTop: 10 }}>
        <a
          href="https://ninite.com"
          target="_blank"
          rel="noopener noreferrer"
          style={{
            minHeight: 48,
            padding: "0 24px",
            fontSize: 15,
            fontWeight: 800,
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: 12,
            background: "linear-gradient(135deg, #00F0FF, #7B2CFF)",
            color: "#FFFFFF",
            textDecoration: "none",
          }}
        >
          🚀 Go to Ninite.com Now ↗
        </a>
        <button
          type="button"
          className="ghost"
          onClick={onBack}
          style={{ minHeight: 48, padding: "0 20px", fontSize: 14 }}
        >
          Back to Home
        </button>
      </div>
    </div>
  );
}
