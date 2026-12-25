import type { Device3DId } from "../data/devices3d";
import WaveLogo from "./WaveLogo";

export default function Landing({
  onStart,
  onOpenLibrary,
  onTogether,
  onOpenLaptopBuyer,
  onOpenNiniteSetup,
  onOpenRealGems,
  onEnterVR,
  onOpen3DDevice,
  onOpenAchievements,
  onOpenScamDetector,
  onOpenHowAppsWork,
  onOpenPhotoCheck,
}: {
  onStart: () => void;
  onOpenLibrary?: () => void;
  onTogether?: () => void;
  onOpenLaptopBuyer?: () => void;
  onOpenNiniteSetup?: () => void;
  onOpenRealGems?: () => void;
  onEnterVR?: () => void;
  onOpen3DDevice?: (id: Device3DId) => void;
  onOpenAchievements?: () => void;
  onOpenScamDetector?: () => void;
  onOpenHowAppsWork?: () => void;
  onOpenPhotoCheck?: () => void;
}) {
  const stats = [
    { value: "36+", label: "Step-by-Step Guides" },
    { value: "17", label: "Interactive 3D Devices" },
    { value: "3", label: "Skill Modes (Beg → Exp)" },
    { value: "100%", label: "Free & Offline-Ready" },
  ];

  const features = [
    {
      title: "8-Step PC Health Suite",
      desc: "Guided diagnostics from specs & SMART drive health to startup bloat, battery wear, and printable reports.",
      badge: "Windows 10 / 11",
    },
    {
      title: "1-Click Ninite Setup",
      desc: "Set up a fresh Windows laptop with browsers, VLC, 7-Zip, LibreOffice, and dev tools in 1 click — zero toolbars or junk.",
      badge: "Windows Setup",
    },
    {
      title: "28 Real Gems Directory",
      desc: "Free websites pros use daily for design, PDFs, trading, touch typing, security checks, and speed testing.",
      badge: "28 Secret Sites",
    },
    {
      title: "Multi-Device Fix Library",
      desc: "Android, iPhone, iPad, Mac, Chromebooks, WiFi routers, printers, audio, thermal & malware fixes.",
      badge: "36+ Guides",
    },
    {
      title: "Adaptive Skill Depth",
      desc: "Beginner explains every term safely. Intermediate keeps it brisk. Expert unlocks PowerShell, ADB & CLI.",
      badge: "3 Modes",
    },
    {
      title: "Live Together Rooms",
      desc: "Generate a 6-character code and troubleshoot side-by-side with shared checklists and notes.",
      badge: "Real-Time",
    },
  ];

  const howItWorks = [
    {
      step: "01",
      title: "Pick Your Skill Level",
      body: "Switch anytime between Beginner, Intermediate, or Expert — every checklist, warning, and command updates instantly.",
    },
    {
      step: "02",
      title: "Follow Symptoms & Quick Fixes",
      body: "Check off matching symptoms, try the 2-minute Quick Fix first, or copy verified terminal commands safely.",
    },
    {
      step: "03",
      title: "Ask WaveBuddy or Export",
      body: "Stuck mid-fix? Chat with WaveBuddy offline/online, collaborate in a Together Room, or download your .txt / PDF report.",
    },
  ];

  const testimonials = [
    {
      quote:
        "My mom's laptop took 4 minutes to boot. We opened a Together Room, disabled 7 startup apps, and saved 22 GB in 10 minutes.",
      author: "Marcus V.",
      role: "Helped Family Remotely",
    },
    {
      quote:
        "Having Beginner explanations and one-click PowerShell commands in the same app is genius. Zero scammy cleaner pop-ups.",
      author: "Priya K.",
      role: "IT Helpdesk Lead",
    },
    {
      quote:
        "Cleared my iPhone's 'System Data' bloat and fixed my offline HP printer with the spooler command. Bookmarked.",
      author: "Devon T.",
      role: "College Student",
    },
  ];

  return (
    <div className="container-page" style={{ display: "grid", gap: 36, paddingTop: 28 }}>
      {/* Hero Section */}
      <section
        className="card"
        style={{
          textAlign: "center",
          padding: "36px 20px",
          background:
            "radial-gradient(circle at 50% 0%, rgba(0,240,255,0.16), rgba(123,44,255,0.12) 45%, rgba(10,10,31,0.92) 100%)",
          display: "grid",
          justifyItems: "center",
          gap: 14,
        }}
      >
        {/* Unified Glowing Wave-W Hero Crest */}
        <div
          style={{
            borderRadius: 24,
            filter: "drop-shadow(0 0 26px rgba(0,240,255,0.34)) drop-shadow(0 0 18px rgba(123,44,255,0.28))",
          }}
        >
          <WaveLogo size={96} />
        </div>

        <span className="badge badge-gold">Royal Cyber Tech Support</span>

        <h1 style={{ fontSize: "clamp(30px, 6vw, 48px)", margin: 0, lineHeight: 1.12 }}>
          Wavelord <span className="cyber-text">Tech</span>
        </h1>

        <p style={{ margin: 0, fontSize: "clamp(16px, 2.8vw, 20px)", fontWeight: 700, color: "#E8F6FF" }}>
          Tap. Fix. Done. — PC Health, Device Repair Library & AI Help.
        </p>

        <p style={{ margin: 0, maxWidth: 620, fontSize: 14.5, color: "var(--muted)" }}>
          No jargon walls, no fake "driver optimizer" scams, no dead ends. Pick Beginner, Intermediate, or Expert mode and troubleshoot Windows, Android, iPhone, Mac, WiFi, and hardware with confidence.
        </p>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center", marginTop: 8, width: "100%" }}>
          <button
            type="button"
            className="gold"
            onClick={onStart}
            data-act="skipSplash"
            style={{ minHeight: 52, padding: "0 26px", fontSize: 15.5 }}
          >
            ⚡ Start 8-Step PC Health →
          </button>
          {onOpenLibrary && (
            <button
              type="button"
              className="primary"
              onClick={onOpenLibrary}
              style={{ minHeight: 52, padding: "0 24px", fontSize: 15 }}
            >
              📚 Browse 36+ Fix Guides
            </button>
          )}
          {onTogether && (
            <button
              type="button"
              className="purple"
              onClick={onTogether}
              style={{ minHeight: 52, padding: "0 22px", fontSize: 15 }}
            >
              🤝 Together Room
            </button>
          )}
          {onEnterVR && (
            <button
              type="button"
              className="primary"
              onClick={onEnterVR}
              style={{
                minHeight: 52,
                padding: "0 24px",
                fontSize: 15,
                background: "linear-gradient(135deg, #00F0FF, #7B2CFF)",
                color: "#FFFFFF",
              }}
            >
              🥽 Enter VR Room
            </button>
          )}
          {onOpenLaptopBuyer && (
            <button
              type="button"
              className="gold"
              onClick={onOpenLaptopBuyer}
              style={{ minHeight: 52, padding: "0 22px", fontSize: 15 }}
            >
              🛡️ Laptop Buyer Guide
            </button>
          )}
          {onOpenNiniteSetup && (
            <button
              type="button"
              className="primary"
              onClick={onOpenNiniteSetup}
              style={{
                minHeight: 52,
                padding: "0 22px",
                fontSize: 15,
                background: "linear-gradient(135deg, #00F0FF 0%, #7B2CFF 60%, #FF007A 100%)",
                color: "#FFFFFF",
                fontWeight: 700,
                border: "none",
                boxShadow: "0 4px 20px rgba(0,240,255,0.35)",
              }}
            >
              ⚡ Set Up New Laptop (Ninite 1-Click)
            </button>
          )}
          {onOpenRealGems && (
            <button
              type="button"
              className="primary"
              onClick={onOpenRealGems}
              style={{
                minHeight: 52,
                padding: "0 22px",
                fontSize: 15,
                background: "linear-gradient(135deg, #00F0FF 0%, #7B2CFF 55%, #FF2D95 100%)",
                color: "#FFFFFF",
                fontWeight: 700,
                border: "none",
                boxShadow: "0 4px 20px rgba(123,44,255,0.35)",
              }}
            >
              💎 Real Gems (28 Free Websites)
            </button>
          )}
          {onOpenPhotoCheck && (
            <button
              type="button"
              className="primary"
              onClick={onOpenPhotoCheck}
              style={{ minHeight: 52, padding: "0 22px", fontSize: 15 }}
            >
              📸 Ask Buddy by Photo
            </button>
          )}
          {onOpenScamDetector && (
            <button
              type="button"
              className="purple"
              onClick={onOpenScamDetector}
              style={{ minHeight: 52, padding: "0 22px", fontSize: 15 }}
            >
              🚨 Scam Detector
            </button>
          )}
          {onOpenHowAppsWork && (
            <button
              type="button"
              className="ghost"
              onClick={onOpenHowAppsWork}
              style={{ minHeight: 52, padding: "0 22px", fontSize: 15, borderColor: "rgba(0,240,255,0.45)", color: "#E8F6FF" }}
            >
              🔍 How Apps Work
            </button>
          )}
          {onOpenAchievements && (
            <button
              type="button"
              className="ghost"
              onClick={onOpenAchievements}
              style={{ minHeight: 52, padding: "0 22px", fontSize: 15 }}
            >
              🏆 My XP & Badges
            </button>
          )}
          <a
            href="/museum/index.html"
            style={{
              minHeight: 52,
              padding: "0 22px",
              fontSize: 15,
              fontWeight: 700,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 12,
              border: "1px solid #D4AF37",
              background: "linear-gradient(135deg, rgba(212,175,55,0.22), rgba(10,10,15,0.92))",
              color: "#F5E6B3",
              textDecoration: "none",
            }}
          >
            🏛️ History Museum - Standing on Shoulders
          </a>
        </div>

        {onOpen3DDevice && (
          <div style={{ display: "grid", gap: 6, marginTop: 4 }}>
            <span
              style={{
                fontSize: 11.5,
                fontWeight: 700,
                letterSpacing: "0.06em",
                textTransform: "uppercase",
                color: "var(--muted)",
              }}
            >
              Inspect Hardware Inside-Out in 3D
            </span>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "center" }}>
              {(
                [
                  ["laptop", "💻 Laptop"],
                  ["cpu", "🧠 CPU"],
                  ["keyboard", "⌨️ Keyboard"],
                  ["mouse", "🖱️ Mouse"],
                  ["monitor", "🖥️ Monitor"],
                  ["headphones", "🎧 Headphones"],
                  ["speakers", "🔊 Speakers"],
                  ["phone", "📱 Phone"],
                  ["chair", "🪑 Chair"],
                  ["vrheadset", "🥽 VR Headset"],
                  ["tablet", "📲 Tablet"],
                  ["smartwatch", "⌚ Watch"],
                  ["router", "📶 Router"],
                  ["ps5", "🎮 PS5"],
                  ["drone", "🚁 Drone"],
                  ["printer", "🖨️ Printer"],
                  ["tv", "📺 Smart TV"],
                ] as [Device3DId, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className="ghost"
                  onClick={() => onOpen3DDevice(id)}
                  style={{ minHeight: 36, padding: "4px 11px", fontSize: 12 }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Stats Strip */}
      <section
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
          gap: 12,
        }}
      >
        {stats.map((s) => (
          <div key={s.label} className="card" style={{ textAlign: "center", padding: "16px 12px" }}>
            <div style={{ fontSize: 28, fontWeight: 800, color: "#00F0FF" }}>{s.value}</div>
            <div style={{ fontSize: 12.5, color: "var(--muted)", marginTop: 2 }}>{s.label}</div>
          </div>
        ))}
      </section>

      {/* Features Grid */}
      <section style={{ display: "grid", gap: 14 }}>
        <div style={{ textAlign: "center" }}>
          <h2 style={{ fontSize: 24, margin: "0 0 6px" }}>
            Everything You Need To <span className="cyber-text">Fix Tech Fast</span>
          </h2>
          <p style={{ margin: 0, color: "var(--muted)", fontSize: 14 }}>
            Built for everyday phone users, home helpers, and IT pros alike.
          </p>
        </div>

        <div className="grid-auto">
          {features.map((f) => (
            <div key={f.title} className="card" style={{ display: "grid", gap: 8 }}>
              <div>
                <span className="badge badge-purple">{f.badge}</span>
              </div>
              <strong style={{ fontSize: 16 }}>{f.title}</strong>
              <p style={{ margin: 0, fontSize: 13.5, color: "var(--muted)" }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" style={{ display: "grid", gap: 14 }}>
        <h2 style={{ fontSize: 22, margin: 0, textAlign: "center" }}>
          How It <span className="cyber-purple">Works</span>
        </h2>
        <div className="grid-auto">
          {howItWorks.map((item) => (
            <div key={item.step} className="card card-purple" style={{ display: "grid", gap: 8 }}>
              <span style={{ fontSize: 24, fontWeight: 800, color: "#00FF88" }}>{item.step}</span>
              <strong style={{ fontSize: 16 }}>{item.title}</strong>
              <p style={{ margin: 0, fontSize: 13.5, color: "var(--muted)" }}>{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Testimonials */}
      <section style={{ display: "grid", gap: 14 }}>
        <h2 style={{ fontSize: 22, margin: 0, textAlign: "center" }}>
          Trusted By <span className="cyber-green">Fixers</span>
        </h2>
        <div className="grid-auto">
          {testimonials.map((t) => (
            <blockquote
              key={t.author}
              className="card"
              style={{ margin: 0, display: "grid", gap: 10 }}
            >
              <p style={{ margin: 0, fontSize: 13.5, color: "#DCEEFF", fontStyle: "italic" }}>
                "{t.quote}"
              </p>
              <footer style={{ fontSize: 12.5, color: "#00F0FF", fontWeight: 700 }}>
                {t.author} • <span style={{ color: "var(--muted)", fontWeight: 500 }}>{t.role}</span>
              </footer>
            </blockquote>
          ))}
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="card" style={{ display: "grid", gap: 8 }}>
        <strong style={{ fontSize: 16, color: "#00F0FF" }}>About Wavelord Tech</strong>
        <p style={{ margin: 0, fontSize: 13.5, color: "var(--muted)" }}>
          Wavelord Tech was built to replace confusing forum threads and risky "PC cleaner" ads with honest, transparent, step-by-step repair playbooks. Whether you are checking your laptop's battery health for the first time or running DISM & ADB diagnostics, every guide puts safety warnings first and lets you return anytime.
        </p>
      </section>
    </div>
  );
}
