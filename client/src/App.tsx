import { useEffect, useState } from "react";
import Landing from "./components/Landing";
import MainPage from "./components/MainPage";
import FixLibrary from "./components/FixLibrary";
import TogetherPage from "./components/TogetherPage";
import WaveBuddy from "./components/WaveBuddy";
import type { Level } from "../../shared/types";

type View = "landing" | "main" | "library" | "together";

export default function App() {
  const [view, setView] = useState<View>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get("room") ? "together" : "landing";
  });
  const [level, setLevel] = useState<Level>("beginner");

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [view]);

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      {/* Sticky Top Navigation */}
      <header className="app-header no-print">
        <div
          style={{
            maxWidth: 960,
            margin: "0 auto",
            padding: "10px 16px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
            flexWrap: "wrap",
          }}
        >
          {/* Brand Logo */}
          <button
            type="button"
            className="ghost"
            onClick={() => setView("landing")}
            style={{
              padding: "4px 10px",
              minHeight: 44,
              borderColor: "transparent",
              background: "transparent",
            }}
          >
            <svg width="26" height="26" viewBox="0 0 64 64" fill="none" aria-hidden="true">
              <path d="M14 24L23 13L32 22L41 13L50 24" stroke="#D4AF37" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M10 38C17 27 24 27 32 38C40 49 47 49 54 35" stroke="#00F0FF" strokeWidth="5" strokeLinecap="round" />
            </svg>
            <span className="font-royal" style={{ fontSize: 15, fontWeight: 700, color: "#E8F6FF" }}>
              Wavelord <span className="cyber-text">Tech</span>
            </span>
          </button>

          {/* Navigation Tabs */}
          <nav aria-label="Primary navigation" style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
            <button
              type="button"
              onClick={() => setView("landing")}
              className={view === "landing" ? "primary" : "ghost"}
              style={{ minHeight: 38, padding: "6px 12px", fontSize: 13 }}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => setView("main")}
              className={view === "main" ? "primary" : "ghost"}
              style={{ minHeight: 38, padding: "6px 12px", fontSize: 13 }}
            >
              PC Health
            </button>
            <button
              type="button"
              onClick={() => setView("library")}
              className={view === "library" ? "primary" : "ghost"}
              style={{ minHeight: 38, padding: "6px 12px", fontSize: 13 }}
            >
              Fix Library
            </button>
            <button
              type="button"
              onClick={() => setView("together")}
              className={view === "together" ? "purple" : "ghost"}
              style={{ minHeight: 38, padding: "6px 12px", fontSize: 13 }}
            >
              Together
            </button>
          </nav>

          {/* Global Skill Level Pill */}
          <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
            {(["beginner", "intermediate", "expert"] as Level[]).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLevel(l)}
                style={{
                  minHeight: 34,
                  padding: "4px 10px",
                  fontSize: 11.5,
                  borderRadius: 999,
                  textTransform: "capitalize",
                  background: level === l ? "rgba(0,255,136,0.18)" : "rgba(255,255,255,0.04)",
                  borderColor: level === l ? "#00FF88" : "rgba(255,255,255,0.14)",
                  color: level === l ? "#00FF88" : "#A8B8D0",
                  boxShadow: "none",
                }}
              >
                {l === "intermediate" ? "Interm." : l}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Main View Content */}
      <main style={{ flex: 1 }}>
        {view === "landing" && (
          <Landing
            onStart={() => setView("main")}
            onOpenLibrary={() => setView("library")}
            onTogether={() => setView("together")}
          />
        )}
        {view === "main" && (
          <MainPage
            level={level}
            setLevel={setLevel}
            onBack={() => setView("landing")}
            onTogether={() => setView("together")}
            onOpenLibrary={() => setView("library")}
          />
        )}
        {view === "library" && (
          <FixLibrary
            level={level}
            setLevel={setLevel}
            onBack={() => setView("landing")}
            onTogether={() => setView("together")}
          />
        )}
        {view === "together" && (
          <TogetherPage onBack={() => setView("main")} />
        )}
      </main>

      {/* Footer */}
      <footer className="app-footer no-print">
        <div
          style={{
            maxWidth: 960,
            margin: "0 auto",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 14,
          }}
        >
          <div>
            <strong className="font-royal" style={{ fontSize: 15 }}>
              Wavelord <span className="cyber-text">Tech</span>
            </strong>
            <div style={{ fontSize: 12.5, color: "var(--muted)", marginTop: 4 }}>
              Tap. Fix. Done. • Free, safe, multi-device tech support • wavelord-tech.netlify.app
            </div>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button type="button" className="ghost" style={{ minHeight: 36, fontSize: 12 }} onClick={() => setView("main")}>
              PC Health (8 Steps)
            </button>
            <button type="button" className="ghost" style={{ minHeight: 36, fontSize: 12 }} onClick={() => setView("library")}>
              36+ Fix Guides
            </button>
            <button type="button" className="ghost" style={{ minHeight: 36, fontSize: 12 }} onClick={() => setView("together")}>
              Together Room
            </button>
          </div>
        </div>
      </footer>

      <WaveBuddy level={level} />
    </div>
  );
}
