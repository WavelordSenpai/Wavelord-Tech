import { useMemo, useState } from "react";
import ProtectYourselfSection from "./ProtectYourselfSection";
import JailbreaksTruthSection from "./JailbreaksTruthSection";

interface HowAppsWorkPageProps {
  onBack: () => void;
  onOpenScamDetector: () => void;
}

const CHECKLIST_ITEMS = [
  {
    id: "notifications",
    title: "1. Notifications",
    question: "Does it need them, or just want them?",
    detail: "Turn off marketing, streak, and guilt alerts. Keep only alerts you asked for (like messages from real people or alarms).",
  },
  {
    id: "network",
    title: "2. WiFi / Network",
    question: "Why does it need to see your network?",
    detail: "Check app permissions. Many apps read network info to tell if you are on WiFi or mobile data — or to recognize your 'home' network pattern.",
  },
  {
    id: "background",
    title: "3. Background Activity",
    question: "Does it run when closed?",
    detail: "Apps running in the background can burn battery and track timing patterns even when you are not actively using them.",
  },
  {
    id: "crashes",
    title: "4. Crash Reports",
    question: "Are you okay sending them?",
    detail: "Crash reports help fix real bugs, which can be genuinely helpful — just know you can opt out in privacy settings if you prefer.",
  },
];

const KNOWN_STORAGE_LABELS: Record<string, string> = {
  wavelordtech_buddy_state: "Wave Buddy bubble show/hide setting",
  wavelord_xp_v1: "Your local XP points & unlocked badges",
  wavelord_museum_honours_v1: "Your History Museum heart honours",
  wavelord_museum_mission_dismissed_v1: "Whether you dismissed the museum intro note",
  wavelord_museum_wiki_thumbs_v1: "Cached Wikimedia Commons portrait links",
  wavelord_museum_unnamed_dedications_v1: "Your tributes on the Wall of the Unnamed",
  wavelord_how_apps_checks_v1: "Your checked items on this page's checklist",
};

const STORAGE_CHECKS_KEY = "wavelord_how_apps_checks_v1";

function loadChecks(): Record<string, boolean> {
  try {
    const raw = window.localStorage.getItem(STORAGE_CHECKS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export default function HowAppsWorkPage({ onBack, onOpenScamDetector }: HowAppsWorkPageProps) {
  const [part, setPart] = useState<"part1" | "part2" | "part3">(() => {
    if (typeof window === "undefined") return "part1";
    if (window.location.hash === "#part-3") return "part3";
    if (window.location.hash === "#part-2") return "part2";
    return "part1";
  });
  const [checks, setChecks] = useState<Record<string, boolean>>(() =>
    typeof window !== "undefined" ? loadChecks() : {}
  );
  const [showData, setShowData] = useState(false);
  const [clearedMsg, setClearedMsg] = useState("");

  const switchPart = (next: "part1" | "part2" | "part3") => {
    setPart(next);
    if (typeof window !== "undefined") {
      const hash = next === "part3" ? "#part-3" : next === "part2" ? "#part-2" : "";
      window.history.replaceState(null, "", hash || window.location.pathname);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const toggleCheck = (id: string) => {
    setChecks((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        window.localStorage.setItem(STORAGE_CHECKS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  };

  const resetChecklist = () => {
    setChecks({});
    try {
      window.localStorage.removeItem(STORAGE_CHECKS_KEY);
    } catch {
      // Ignore
    }
  };

  const checkedCount = CHECKLIST_ITEMS.filter((i) => checks[i.id]).length;

  const localKeys = useMemo(() => {
    if (!showData || typeof window === "undefined") return [];
    const items: { key: string; label: string; size: number }[] = [];
    try {
      for (let i = 0; i < window.localStorage.length; i++) {
        const key = window.localStorage.key(i);
        if (!key) continue;
        const val = window.localStorage.getItem(key) || "";
        items.push({
          key,
          label: KNOWN_STORAGE_LABELS[key] || "Saved locally by browser or app",
          size: val.length,
        });
      }
    } catch {
      return [];
    }
    return items.sort((a, b) => a.key.localeCompare(b.key));
  }, [showData, clearedMsg]);

  const clearChecklistStorageOnly = () => {
    resetChecklist();
    setClearedMsg("Cleared this page's checklist from your device.");
    window.setTimeout(() => setClearedMsg(""), 3000);
  };

  return (
    <div className="container-page" style={{ display: "grid", gap: 24, paddingTop: 20, paddingBottom: 40 }}>
      {/* Top Bar */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <button type="button" className="ghost" onClick={onBack} style={{ minHeight: 44, padding: "0 14px", fontSize: 13.5 }}>
          ← Back Home
        </button>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button type="button" className="purple" onClick={onOpenScamDetector} style={{ minHeight: 44, padding: "0 14px", fontSize: 13 }}>
            🚨 Scam Detector
          </button>
          <a
            href="/museum/index.html"
            className="ghost"
            style={{
              minHeight: 44,
              padding: "0 14px",
              fontSize: 13,
              display: "inline-flex",
              alignItems: "center",
              borderRadius: 10,
              border: "1px solid rgba(212,175,55,0.45)",
              color: "#D4AF37",
              textDecoration: "none",
              fontWeight: 700,
            }}
          >
            🏛️ History Museum
          </a>
        </div>
      </div>

      {/* Part 1 / Part 2 / Part 3 Switcher */}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button
          type="button"
          className={part === "part1" ? "primary" : "ghost"}
          onClick={() => switchPart("part1")}
          style={{ minHeight: 46, padding: "0 14px", fontSize: 13.5, flex: "1 1 170px" }}
        >
          Part 1: How Big Apps Track
        </button>
        <button
          type="button"
          className={part === "part2" ? "gold" : "ghost"}
          onClick={() => switchPart("part2")}
          style={{ minHeight: 46, padding: "0 14px", fontSize: 13.5, flex: "1 1 170px" }}
        >
          Part 2: Protect Yourself
        </button>
        <button
          type="button"
          className={part === "part3" ? "purple" : "ghost"}
          onClick={() => switchPart("part3")}
          style={{ minHeight: 46, padding: "0 14px", fontSize: 13.5, flex: "1 1 170px" }}
        >
          Part 3: Jailbreaks - The Truth
        </button>
      </div>

      {part === "part3" ? (
        <JailbreaksTruthSection
          onBackToPart1={() => switchPart("part1")}
          onBackToPart2={() => switchPart("part2")}
        />
      ) : part === "part2" ? (
        <ProtectYourselfSection
          onBackToPart1={() => switchPart("part1")}
          onNextToPart3={() => switchPart("part3")}
          onDataDeleted={() => {
            setChecks({});
            setShowData(false);
          }}
        />
      ) : (
        <>
      {/* Hero */}
      <section
        className="card"
        style={{
          padding: "28px 22px",
          display: "grid",
          gap: 12,
          background:
            "radial-gradient(circle at 18% 0%, rgba(0,240,255,0.14), rgba(10,10,31,0.96) 55%)",
        }}
      >
        <div>
          <span className="badge badge-gold">Plain-English Tech Literacy</span>
        </div>
        <h1 style={{ margin: 0, fontSize: "clamp(24px, 5vw, 38px)", lineHeight: 1.15 }}>
          How Big Apps Keep You <span className="cyber-text">Coming Back</span>
        </h1>
        <p style={{ margin: 0, color: "#DCEEFF", fontSize: 15.5, maxWidth: "66ch", lineHeight: 1.6 }}>
          What we learnt from breaking down how Duolingo keeps 50 million people returning every day — explained simply, without hype or fear tactics.
        </p>
        <div style={{ fontSize: 13, color: "var(--muted)", display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <span>Source: <strong>@ayoships</strong> on Instagram</span>
          <span>•</span>
          <a
            href="https://www.instagram.com/share/ELHC_9G38"
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: "#00F0FF", fontWeight: 600 }}
          >
            View original reel ↗
          </a>
        </div>
      </section>

      {/* Section 1: What Did We Learn? */}
      <section style={{ display: "grid", gap: 14 }}>
        <h2 style={{ margin: 0, fontSize: 22 }}>
          1. What Did We <span className="cyber-text">Learn?</span>
        </h2>
        <div className="grid-auto">
          <div className="card" style={{ display: "grid", gap: 8, alignContent: "start" }}>
            <span className="badge badge-purple" style={{ width: "fit-content" }}>Churn Score</span>
            <strong style={{ fontSize: 16.5 }}>Apps guess if you will come back tomorrow</strong>
            <p style={{ margin: 0, fontSize: 14, color: "var(--muted)", lineHeight: 1.6 }}>
              They call quitting <strong style={{ color: "#E8F6FF" }}>"churn"</strong>. Behind the scenes, they turn your behavior into a number — for example: <strong style={{ color: "#00F0FF" }}>72% chance you come back.</strong>
            </p>
          </div>

          <div className="card" style={{ display: "grid", gap: 8, alignContent: "start" }}>
            <span className="badge badge-purple" style={{ width: "fit-content" }}>Signals</span>
            <strong style={{ fontSize: 16.5 }}>They guess it from everyday signals</strong>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13.5, color: "var(--muted)", lineHeight: 1.65 }}>
              <li>How did you open the app? Notification, widget, or normal icon?</li>
              <li>How many lessons did you finish today?</li>
              <li>How many answers did you get wrong?</li>
              <li>Did the app crash?</li>
              <li>Is your phone on Silent, Vibrate, or Normal?</li>
            </ul>
          </div>

          <div className="card" style={{ display: "grid", gap: 8, alignContent: "start" }}>
            <span className="badge badge-gold" style={{ width: "fit-content" }}>WiFi Fingerprint</span>
            <strong style={{ fontSize: 16.5 }}>A SHA-256 code guesses when you're home</strong>
            <p style={{ margin: 0, fontSize: 14, color: "var(--muted)", lineHeight: 1.6 }}>
              A fingerprint is a code made from your WiFi network using <strong style={{ color: "#E8F6FF" }}>SHA-256</strong>. They do <strong style={{ color: "#00FF88" }}>NOT</strong> save your WiFi password — they save the code and count how many days you appear on it.
            </p>
            <p style={{ margin: 0, fontSize: 13.5, color: "var(--muted)", lineHeight: 1.55 }}>
              Same WiFi most evenings? The app guesses: <em>"This is home — good time to send a reminder."</em>
            </p>
          </div>

          <div className="card" style={{ display: "grid", gap: 8, alignContent: "start" }}>
            <span className="badge badge-purple" style={{ width: "fit-content" }}>Push Psychology</span>
            <strong style={{ fontSize: 16.5 }}>If notifications are OFF, they try what you care about</strong>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13.5, color: "var(--muted)", lineHeight: 1.65 }}>
              <li><strong style={{ color: "#E8F6FF" }}>Friends:</strong> "Don't miss your Friend Streak!"</li>
              <li><strong style={{ color: "#E8F6FF" }}>Winning:</strong> "Stay on top of your leaderboard!"</li>
              <li><strong style={{ color: "#E8F6FF" }}>Not losing:</strong> "You are out of Streak Freezes!"</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Section 2: Scraping vs Reverse Engineering */}
      <section style={{ display: "grid", gap: 14 }}>
        <h2 style={{ margin: 0, fontSize: 22 }}>
          2. Scraping vs <span className="cyber-purple">Reverse Engineering</span>
        </h2>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: 14,
          }}
        >
          <div className="card" style={{ display: "grid", gap: 8, alignContent: "start" }}>
            <strong style={{ fontSize: 17, color: "#00F0FF" }}>Scraping</strong>
            <p style={{ margin: 0, fontSize: 14.5, color: "#DCEEFF", lineHeight: 1.6 }}>
              Reading what the app already shows you on screen.
            </p>
            <p style={{ margin: 0, fontSize: 13.5, color: "var(--muted)", lineHeight: 1.55 }}>
              Example: Copying text from a public post. You did not break anything. Scraping is easy.
            </p>
          </div>
          <div className="card card-purple" style={{ display: "grid", gap: 8, alignContent: "start" }}>
            <strong style={{ fontSize: 17, color: "#D4AF37" }}>Reverse Engineering (RE)</strong>
            <p style={{ margin: 0, fontSize: 14.5, color: "#DCEEFF", lineHeight: 1.6 }}>
              Looking carefully under the hood at how the machine works.
            </p>
            <p style={{ margin: 0, fontSize: 13.5, color: "var(--muted)", lineHeight: 1.55 }}>
              Example: Studying how an app is built, how it talks to its server, where it stores data, and how it decides what to show. Real RE takes skill.
            </p>
          </div>
        </div>
        <div style={{ fontSize: 13.5, color: "var(--muted)", paddingLeft: 4 }}>
          Most short videos labeled "RE" online are really just scraping. Know the difference.
        </div>
      </section>

      {/* Section 3: Pros and Cons */}
      <section style={{ display: "grid", gap: 14 }}>
        <h2 style={{ margin: 0, fontSize: 22 }}>
          3. Big Companies: <span className="cyber-green">Pros</span> &amp; <span style={{ color: "#FF6B6B" }}>Cons</span>
        </h2>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: 14,
          }}
        >
          <div className="card" style={{ display: "grid", gap: 10, borderColor: "rgba(0,255,136,0.38)" }}>
            <strong style={{ fontSize: 16.5, color: "#00FF88" }}>PROS — When It Helps</strong>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 14, color: "#DCEEFF", lineHeight: 1.7 }}>
              <li>Reminds you at the right time, when you are home and free</li>
              <li>Gives you an easier lesson when you are frustrated</li>
              <li>Helps you build a real habit, like learning every day</li>
              <li>Makes the app feel smart, calm, and polite</li>
            </ul>
          </div>
          <div className="card" style={{ display: "grid", gap: 10, borderColor: "rgba(255,107,107,0.38)" }}>
            <strong style={{ fontSize: 16.5, color: "#FF8A8A" }}>CONS — When It Hurts</strong>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 14, color: "#DCEEFF", lineHeight: 1.7 }}>
              <li>Uses guilt: "You will lose everything!"</li>
              <li>Sends messages at bad times to trap you</li>
              <li>Keeps tracking even after you say no</li>
              <li>Hides what it collects in long terms nobody reads</li>
              <li>Makes you feel anxious instead of happy</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Section 4: The Line Between Good and Bad */}
      <section
        className="card"
        style={{
          display: "grid",
          gap: 14,
          borderColor: "rgba(212,175,55,0.5)",
          background: "linear-gradient(180deg, rgba(212,175,55,0.08), rgba(10,10,31,0.95))",
        }}
      >
        <h2 style={{ margin: 0, fontSize: 22 }}>
          4. The Line Between <span style={{ color: "#D4AF37" }}>Good and Bad</span>
        </h2>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
            gap: 12,
          }}
        >
          <div style={{ padding: "14px 16px", borderRadius: 12, background: "rgba(0,255,136,0.08)", border: "1px solid rgba(0,255,136,0.3)" }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: "#00FF88", letterSpacing: "0.08em", marginBottom: 6 }}>GOOD = HELP YOU</div>
            <p style={{ margin: 0, fontSize: 14.5, color: "#FFFFFF", lineHeight: 1.55 }}>
              "You usually study at home at 7pm. Want a reminder then?"
            </p>
          </div>
          <div style={{ padding: "14px 16px", borderRadius: 12, background: "rgba(255,107,107,0.08)", border: "1px solid rgba(255,107,107,0.3)" }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: "#FF8A8A", letterSpacing: "0.08em", marginBottom: 6 }}>BAD = TRAP YOU</div>
            <p style={{ margin: 0, fontSize: 14.5, color: "#FFFFFF", lineHeight: 1.55 }}>
              "Your friend is about to beat you! Come back NOW or you lose!"
            </p>
          </div>
        </div>
        <div style={{ fontSize: 15, fontWeight: 700, color: "#F5E6B3", textAlign: "center" }}>
          Same data. Different heart.
        </div>
      </section>

      {/* Section 5: What Apps Do This? */}
      <section className="card" style={{ display: "grid", gap: 10 }}>
        <h2 style={{ margin: 0, fontSize: 21 }}>5. What Apps Do This?</h2>
        <p style={{ margin: 0, fontSize: 14, color: "var(--muted)", lineHeight: 1.6 }}>
          Not just Duolingo. Most big apps do this in some way:
        </p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {["Instagram", "TikTok", "YouTube", "Duolingo", "Chess.com", "Discord", "Dating Apps", "Games"].map((app) => (
            <span
              key={app}
              style={{
                padding: "6px 12px",
                borderRadius: 8,
                background: "rgba(255,255,255,0.05)",
                border: "1px solid rgba(255,255,255,0.14)",
                fontSize: 13,
                fontWeight: 600,
                color: "#E8F6FF",
              }}
            >
              {app}
            </span>
          ))}
        </div>
        <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--muted)" }}>
          They all watch <strong style={{ color: "#E8F6FF" }}>when you open</strong>, <strong style={{ color: "#E8F6FF" }}>what you do</strong>, <strong style={{ color: "#E8F6FF" }}>when you leave</strong>, and <strong style={{ color: "#E8F6FF" }}>what makes you come back</strong>.
        </p>
      </section>

      {/* Section 6: Interactive Pre-Install Checklist */}
      <section className="card" style={{ display: "grid", gap: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10, flexWrap: "wrap" }}>
          <h2 style={{ margin: 0, fontSize: 22 }}>
            6. How To Be <span className="cyber-text">Careful</span>
          </h2>
          <span style={{ fontSize: 12.5, fontWeight: 700, color: "#00FF88" }}>
            {checkedCount} / {CHECKLIST_ITEMS.length} checked
          </span>
        </div>
        <p style={{ margin: 0, fontSize: 14, color: "var(--muted)" }}>
          Before you install any app, check these four things:
        </p>
        <div style={{ display: "grid", gap: 10 }}>
          {CHECKLIST_ITEMS.map((item) => {
            const done = !!checks[item.id];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleCheck(item.id)}
                style={{
                  textAlign: "left",
                  width: "100%",
                  minHeight: 56,
                  padding: "12px 14px",
                  borderRadius: 12,
                  background: done ? "rgba(0,255,136,0.1)" : "rgba(255,255,255,0.03)",
                  border: done ? "1px solid rgba(0,255,136,0.5)" : "1px solid rgba(255,255,255,0.14)",
                  display: "flex",
                  gap: 12,
                  alignItems: "flex-start",
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 6,
                    border: done ? "1px solid #00FF88" : "1px solid rgba(255,255,255,0.3)",
                    background: done ? "#00FF88" : "transparent",
                    color: "#0A0A0F",
                    display: "inline-grid",
                    placeItems: "center",
                    fontWeight: 900,
                    fontSize: 14,
                    flexShrink: 0,
                    marginTop: 2,
                  }}
                >
                  {done ? "✓" : ""}
                </span>
                <span style={{ display: "grid", gap: 3 }}>
                  <strong style={{ fontSize: 15, color: "#FFFFFF" }}>
                    {item.title} — <span style={{ color: done ? "#00FF88" : "#00F0FF" }}>{item.question}</span>
                  </strong>
                  <span style={{ fontSize: 13.5, color: "var(--muted)", lineHeight: 1.5 }}>{item.detail}</span>
                </span>
              </button>
            );
          })}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <span style={{ fontSize: 13.5, color: "#DCEEFF" }}>
            If you do not understand why it needs it, turn it off. Most apps still work.
          </span>
          {checkedCount > 0 && (
            <button type="button" className="ghost" onClick={clearChecklistStorageOnly} style={{ minHeight: 40, fontSize: 12.5 }}>
              Reset Checklist
            </button>
          )}
        </div>
        {clearedMsg && (
          <div style={{ fontSize: 13, color: "#00FF88", fontWeight: 600 }}>{clearedMsg}</div>
        )}
        <div
          style={{
            padding: "12px 14px",
            borderRadius: 10,
            background: "rgba(0,240,255,0.06)",
            border: "1px solid rgba(0,240,255,0.22)",
            fontSize: 13.5,
            color: "#DCEEFF",
          }}
        >
          <strong>Remember:</strong> If an app feels like it knows you too well, it is not magic. It is watching patterns.
        </div>
      </section>

      {/* Section 7: How Wavelord Tech Uses This + Honest Data Check */}
      <section
        className="card"
        style={{
          display: "grid",
          gap: 14,
          borderColor: "rgba(0,240,255,0.38)",
          background: "radial-gradient(circle at 80% 0%, rgba(123,44,255,0.16), rgba(10,10,31,0.96) 60%)",
        }}
      >
        <h2 style={{ margin: 0, fontSize: 22 }}>
          7. How Wavelord Tech <span className="cyber-text">Uses This</span>
        </h2>
        <p style={{ margin: 0, fontSize: 15, color: "#FFFFFF", fontWeight: 600 }}>
          We learn from big apps. We do not copy their tricks.
        </p>
        <ul style={{ margin: 0, paddingLeft: 20, fontSize: 14.5, color: "#DCEEFF", lineHeight: 1.75 }}>
          <li>To help you learn, not to guilt you</li>
          <li>To remind you when <strong>YOU</strong> said you want it, not when we want you back</li>
          <li>To tell you what we collect, in plain words</li>
          <li>To let you turn it off, and we respect it</li>
        </ul>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <button
            type="button"
            className="primary"
            onClick={() => setShowData((v) => !v)}
            style={{ minHeight: 44, padding: "0 16px", fontSize: 13.5 }}
          >
            {showData ? "Hide What's Saved On This Device" : "Inspect What This App Saves On Your Device"}
          </button>
        </div>

        {showData && (
          <div
            style={{
              padding: "14px",
              borderRadius: 10,
              background: "rgba(0,0,0,0.35)",
              border: "1px solid rgba(255,255,255,0.12)",
              display: "grid",
              gap: 8,
            }}
          >
            <div style={{ fontSize: 13, color: "var(--muted)" }}>
              No WiFi fingerprinting, no churn score, no hidden background tracker. Here is literally everything saved in your browser's local storage right now:
            </div>
            {localKeys.length === 0 ? (
              <div style={{ fontSize: 13.5, color: "#00FF88" }}>Nothing saved in local storage right now.</div>
            ) : (
              localKeys.map((item) => (
                <div
                  key={item.key}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 10,
                    padding: "8px 0",
                    borderTop: "1px solid rgba(255,255,255,0.08)",
                    flexWrap: "wrap",
                  }}
                >
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 600, color: "#E8F6FF" }}>{item.label}</div>
                    <div style={{ fontSize: 11.5, color: "var(--muted)", fontFamily: "monospace" }}>{item.key}</div>
                  </div>
                  <span style={{ fontSize: 12, color: "#00F0FF", fontFamily: "monospace" }}>{item.size} chars</span>
                </div>
              ))
            )}
          </div>
        )}

        <div style={{ borderTop: "1px solid rgba(255,255,255,0.12)", paddingTop: 12, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
          <div style={{ fontSize: 14.5, fontWeight: 700, color: "#D4AF37" }}>
            Learn. Verify. Build honestly.
            <div style={{ fontSize: 13, fontWeight: 500, color: "var(--muted)", marginTop: 2 }}>
              — WAVELORD TECH / Viresh Singh / Wavelord
            </div>
          </div>
          <button
            type="button"
            className="gold"
            onClick={() => switchPart("part2")}
            style={{ minHeight: 46, padding: "0 18px", fontSize: 14 }}
          >
            Next: Part 2 — Protect Yourself →
          </button>
        </div>
      </section>
        </>
      )}

      <footer
        style={{
          marginTop: 8,
          paddingTop: 18,
          borderTop: "1px solid rgba(212,175,55,0.3)",
          textAlign: "center",
          fontSize: 13.5,
          color: "var(--muted)",
          lineHeight: 1.55,
        }}
      >
        Built with appreciation, respect, and a desire to create with what's available now. - Viresh Singh / Wavelord
      </footer>
    </div>
  );
}
