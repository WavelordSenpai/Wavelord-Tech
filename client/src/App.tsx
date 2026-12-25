import { Suspense, lazy, useEffect, useState } from "react";
import Landing from "./components/Landing";
import MainPage from "./components/MainPage";
import FixLibrary from "./components/FixLibrary";
import TogetherPage from "./components/TogetherPage";
import LaptopBuyerPage from "./components/LaptopBuyerPage";
import WaveBuddy from "./components/WaveBuddy";
import WaveLogo from "./components/WaveLogo";
import { AchievementsPage } from "./components/AchievementsPage";
import { PhotoCheckModal } from "./components/PhotoCheckModal";
import { ScamDetector } from "./components/ScamDetector";
import HowAppsWorkPage from "./components/HowAppsWorkPage";
import NiniteSetupPage from "./components/NiniteSetupPage";
import RealGemsPage from "./components/RealGemsPage";
import { DEVICES_3D, DEVICE_ORDER, type Device3DId } from "./data/devices3d";
import type { Level } from "../../shared/types";

const VRRoom = lazy(() => import("./components/VRRoom"));
const ThreeDInspector = lazy(() => import("./components/ThreeDInspector"));

type View =
  | "landing"
  | "main"
  | "library"
  | "together"
  | "laptop-buyer"
  | "ninite-setup"
  | "real-gems"
  | "achievements"
  | "scam-detector"
  | "how-apps-work"
  | "vr-room"
  | "3d-laptop"
  | "3d-cpu"
  | "3d-mouse"
  | "3d-keyboard"
  | "3d-monitor"
  | "3d-headphones"
  | "3d-speakers"
  | "3d-phone"
  | "3d-chair"
  | "3d-vrheadset"
  | "3d-tablet"
  | "3d-smartwatch"
  | "3d-router"
  | "3d-ps5"
  | "3d-drone"
  | "3d-printer"
  | "3d-tv";

function resolveInitialView(): View {
  const params = new URLSearchParams(window.location.search);
  if (params.get("room")) return "together";
  const path = window.location.pathname.replace(/\/+$/, "");
  if (path === "/laptop-buyer") return "laptop-buyer";
  if (path === "/ninite-setup") return "ninite-setup";
  if (path === "/real-gems") return "real-gems";
  if (path === "/achievements") return "achievements";
  if (path === "/scam-detector") return "scam-detector";
  if (path === "/how-apps-work") return "how-apps-work";
  if (path === "/vr-room") return "vr-room";
  if (path.startsWith("/3d-")) {
    const id = path.slice(4) as Device3DId;
    if (DEVICE_ORDER.includes(id)) return `3d-${id}` as View;
  }
  return "landing";
}

function viewToPath(view: View): string {
  if (view === "laptop-buyer") return "/laptop-buyer";
  if (view === "ninite-setup") return "/ninite-setup";
  if (view === "real-gems") return "/real-gems";
  if (view === "achievements") return "/achievements";
  if (view === "scam-detector") return "/scam-detector";
  if (view === "how-apps-work") return "/how-apps-work";
  if (view === "vr-room") return "/vr-room";
  if (view.startsWith("3d-")) return `/${view}`;
  return "/";
}

function deviceToView(id: Device3DId): View {
  return `3d-${id}` as View;
}

export default function App() {
  const [view, setView] = useState<View>(resolveInitialView);
  const [level, setLevel] = useState<Level>("beginner");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [photoCheckOpen, setPhotoCheckOpen] = useState(false);
  const [xpToasts, setXpToasts] = useState<{ id: number; text: string }[]>([]);
  const [buddyVisible, setBuddyVisible] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem("wavelordtech_buddy_state") !== "hidden";
    } catch {
      return true;
    }
  });
  const [isMobileScreen, setIsMobileScreen] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth < 640 : false,
  );

  const pushToast = (text: string) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setXpToasts((prev) => [...prev.slice(-3), { id, text }]);
    window.setTimeout(() => {
      setXpToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  };

  useEffect(() => {
    const onToast = (e: Event) => {
      const msg = (e as CustomEvent<string>).detail;
      if (msg) pushToast(msg);
    };
    const onOpenPhoto = () => setPhotoCheckOpen(true);
    window.addEventListener("wavelord:xp-toast", onToast);
    window.addEventListener("wavelord:open-photo-check", onOpenPhoto);
    return () => {
      window.removeEventListener("wavelord:xp-toast", onToast);
      window.removeEventListener("wavelord:open-photo-check", onOpenPhoto);
    };
  }, []);

  const is3DView = view === "vr-room" || view.startsWith("3d-");
  const activeDeviceId: Device3DId | null = view.startsWith("3d-")
    ? (view.slice(3) as Device3DId)
    : null;

  const navigate = (next: View) => {
    setView(next);
    const targetPath = viewToPath(next);
    if (window.location.pathname !== targetPath && !window.location.search.includes("room=")) {
      window.history.pushState(null, "", targetPath);
    }
  };

  useEffect(() => {
    const onResize = () => setIsMobileScreen(window.innerWidth < 640);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    const onPopState = () => setView(resolveInitialView());
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [view]);

  useEffect(() => {
    window.skipSplash = () => navigate("main");
  });

  return (
    <>
      <div className="app-shell" style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      {/* Sticky Top Navigation */}
      <header id="topbar" className="app-header no-print">
        <div
          style={{
            maxWidth: 960,
            margin: "0 auto",
            padding: isMobileScreen ? "8px 12px" : "10px 16px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: isMobileScreen ? 6 : 10,
            flexWrap: "wrap",
          }}
        >
          {/* Brand Logo */}
          <button
            type="button"
            className="ghost brand"
            onClick={() => navigate("landing")}
            style={{
              padding: "3px 8px 3px 4px",
              minHeight: 40,
              borderColor: "transparent",
              background: "transparent",
              justifyContent: "flex-start",
            }}
          >
            <WaveLogo size={28} />
            <span className="font-royal" style={{ fontSize: isMobileScreen ? 14 : 15, fontWeight: 700, color: "#E8F6FF" }}>
              Wavelord <span className="cyber-text">Tech</span>
            </span>
          </button>

          {/* Navigation Tabs — ONE horizontal scroll row (no multi-line wrap) */}
          <nav
            aria-label="Primary navigation"
            className="nav-scroll-row"
            style={{
              order: 3,
              display: "flex",
              gap: 6,
              flexWrap: "nowrap",
              alignItems: "center",
              overflowX: "auto",
              WebkitOverflowScrolling: "touch",
              width: "100%",
              paddingBottom: 2,
            }}
          >
            <button
              type="button"
              onClick={() => navigate("landing")}
              className={view === "landing" ? "primary" : "ghost"}
              style={{ minHeight: 38, padding: "6px 12px", fontSize: 13, flexShrink: 0, whiteSpace: "nowrap" }}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => navigate("main")}
              className={view === "main" ? "primary" : "ghost"}
              style={{ minHeight: 38, padding: "6px 12px", fontSize: 13, flexShrink: 0, whiteSpace: "nowrap" }}
            >
              PC Health
            </button>
            <button
              type="button"
              onClick={() => navigate("library")}
              className={view === "library" ? "primary" : "ghost"}
              style={{ minHeight: 38, padding: "6px 12px", fontSize: 13, flexShrink: 0, whiteSpace: "nowrap" }}
            >
              Fix Library
            </button>
            <button
              type="button"
              onClick={() => navigate("together")}
              className={view === "together" ? "purple" : "ghost"}
              style={{ minHeight: 38, padding: "6px 12px", fontSize: 13, flexShrink: 0, whiteSpace: "nowrap" }}
            >
              Together
            </button>
            <button
              type="button"
              onClick={() => navigate("laptop-buyer")}
              className={view === "laptop-buyer" ? "gold" : "ghost"}
              style={{ minHeight: 38, padding: "6px 12px", fontSize: 13, flexShrink: 0, whiteSpace: "nowrap" }}
            >
              Laptop Buyer
            </button>
            <button
              type="button"
              onClick={() => navigate("ninite-setup")}
              className={view === "ninite-setup" ? "primary" : "ghost"}
              style={{
                minHeight: 38,
                padding: "6px 12px",
                fontSize: 13,
                flexShrink: 0,
                whiteSpace: "nowrap",
                background: view === "ninite-setup" ? "linear-gradient(135deg, rgba(0,240,255,0.22), rgba(123,44,255,0.22))" : undefined,
                borderColor: view === "ninite-setup" ? "#00F0FF" : undefined,
              }}
            >
              ⚡ Ninite Setup
            </button>
            <button
              type="button"
              onClick={() => navigate("real-gems")}
              className={view === "real-gems" ? "primary" : "ghost"}
              style={{
                minHeight: 38,
                padding: "6px 12px",
                fontSize: 13,
                flexShrink: 0,
                whiteSpace: "nowrap",
                background:
                  view === "real-gems"
                    ? "linear-gradient(135deg, rgba(0,240,255,0.22), rgba(123,44,255,0.24), rgba(255,45,149,0.22))"
                    : undefined,
                borderColor: view === "real-gems" ? "#00F0FF" : undefined,
              }}
            >
              💎 Real Gems
            </button>
            <button
              type="button"
              onClick={() => navigate("vr-room")}
              className={is3DView ? "gold" : "ghost"}
              style={{ minHeight: 38, padding: "6px 12px", fontSize: 13, flexShrink: 0, whiteSpace: "nowrap" }}
            >
              VR Room
            </button>
            <button
              type="button"
              onClick={() => navigate("scam-detector")}
              className={view === "scam-detector" ? "purple" : "ghost"}
              style={{ minHeight: 38, padding: "6px 12px", fontSize: 13, flexShrink: 0, whiteSpace: "nowrap" }}
            >
              Scam Detector
            </button>
            <button
              type="button"
              onClick={() => navigate("achievements")}
              className={view === "achievements" ? "gold" : "ghost"}
              style={{ minHeight: 38, padding: "6px 12px", fontSize: 13, flexShrink: 0, whiteSpace: "nowrap" }}
            >
              Achievements
            </button>
            <button
              type="button"
              onClick={() => navigate("how-apps-work")}
              className={view === "how-apps-work" ? "primary" : "ghost"}
              style={{ minHeight: 38, padding: "6px 12px", fontSize: 13, flexShrink: 0, whiteSpace: "nowrap" }}
            >
              How Apps Work
            </button>
            <a
              href="/museum/index.html"
              className="ghost"
              style={{
                minHeight: 38,
                padding: "6px 12px",
                fontSize: 13,
                flexShrink: 0,
                whiteSpace: "nowrap",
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
          </nav>

          {/* Global Skill Level Pill + Minimize to Bubble */}
          <div className="hdr-actions" style={{ display: "flex", alignItems: "center", gap: 4 }}>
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
            <button
              type="button"
              className="ghost"
              onClick={() => setSettingsOpen(true)}
              aria-label="Open Settings"
              title="Settings"
              style={{
                minHeight: 34,
                padding: "4px 9px",
                fontSize: 12,
                borderRadius: 999,
              }}
            >
              Settings
            </button>
            <button
              type="button"
              data-act="minimizeToBubble"
              className="ghost"
              onClick={() => window.minimizeToBubble?.()}
              aria-label="Minimize to Wave Buddy bubble"
              title="Minimize to Wave Buddy"
              style={{
                minHeight: 34,
                padding: "4px 10px",
                fontSize: 12,
                borderRadius: 999,
              }}
            >
              —
            </button>
          </div>
        </div>

        {/* 3D Gear Lab Sub-Menu Strip (Visible on tablet/desktop; mobile uses page switcher directly) */}
        {is3DView && !isMobileScreen && (
          <div
            style={{
              maxWidth: 960,
              margin: "0 auto",
              padding: "0 16px 8px",
              display: "flex",
              gap: 6,
              flexWrap: "wrap",
              alignItems: "center",
            }}
          >
            <button
              type="button"
              onClick={() => navigate("vr-room")}
              className={view === "vr-room" ? "primary" : "ghost"}
              style={{ minHeight: 30, padding: "3px 10px", fontSize: 11.5 }}
            >
              VR Room
            </button>
            {DEVICE_ORDER.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => navigate(deviceToView(id))}
                className={activeDeviceId === id ? "primary" : "ghost"}
                style={{ minHeight: 30, padding: "3px 10px", fontSize: 11.5 }}
              >
                {DEVICES_3D[id].navLabel}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* Main View Content */}
      <main style={{ flex: 1 }}>
        {view === "landing" && (
          <Landing
            onStart={() => navigate("main")}
            onOpenLibrary={() => navigate("library")}
            onTogether={() => navigate("together")}
            onOpenLaptopBuyer={() => navigate("laptop-buyer")}
            onOpenNiniteSetup={() => navigate("ninite-setup")}
            onOpenRealGems={() => navigate("real-gems")}
            onEnterVR={() => navigate("vr-room")}
            onOpen3DDevice={(id) => navigate(deviceToView(id))}
            onOpenAchievements={() => navigate("achievements")}
            onOpenScamDetector={() => navigate("scam-detector")}
            onOpenHowAppsWork={() => navigate("how-apps-work")}
            onOpenPhotoCheck={() => setPhotoCheckOpen(true)}
          />
        )}
        {view === "main" && (
          <MainPage
            level={level}
            setLevel={setLevel}
            onBack={() => navigate("landing")}
            onTogether={() => navigate("together")}
            onOpenLibrary={() => navigate("library")}
          />
        )}
        {view === "library" && (
          <FixLibrary
            level={level}
            setLevel={setLevel}
            onBack={() => navigate("landing")}
            onTogether={() => navigate("together")}
          />
        )}
        {view === "together" && (
          <TogetherPage onBack={() => navigate("main")} />
        )}
        {view === "laptop-buyer" && (
          <LaptopBuyerPage
            level={level}
            setLevel={setLevel}
            onBack={() => navigate("landing")}
            onOpen3DLaptop={() => navigate("3d-laptop")}
            onOpenPhotoCheck={() => setPhotoCheckOpen(true)}
          />
        )}
        {view === "ninite-setup" && (
          <NiniteSetupPage
            onBack={() => navigate("landing")}
            onOpenLaptopBuyer={() => navigate("laptop-buyer")}
          />
        )}
        {view === "real-gems" && (
          <RealGemsPage onBack={() => navigate("landing")} />
        )}
        {view === "achievements" && (
          <div className="container-page" style={{ paddingTop: 18 }}>
            <AchievementsPage
              onOpenPhotoCheck={() => setPhotoCheckOpen(true)}
              onGoVRRoom={() => navigate("vr-room")}
              onGoScamDetector={() => navigate("scam-detector")}
            />
          </div>
        )}
        {view === "scam-detector" && (
          <div className="container-page" style={{ paddingTop: 18, paddingBottom: 32 }}>
            <ScamDetector onOpenPhotoCheck={() => setPhotoCheckOpen(true)} />
          </div>
        )}
        {view === "how-apps-work" && (
          <HowAppsWorkPage
            onBack={() => navigate("landing")}
            onOpenScamDetector={() => navigate("scam-detector")}
          />
        )}

        {is3DView && (
          <Suspense
            fallback={
              <div className="container-page" style={{ paddingTop: 40, textAlign: "center" }}>
                <div className="card" style={{ display: "inline-grid", gap: 8, padding: "24px 32px" }}>
                  <strong style={{ color: "#00F0FF", fontSize: 16 }}>Loading 3D Interactive Scene...</strong>
                  <span style={{ color: "var(--muted)", fontSize: 13 }}>
                    Building procedural Three.js hardware models locally (zero external downloads)
                  </span>
                </div>
              </div>
            }
          >
            {view === "vr-room" && (
              <VRRoom
                level={level}
                onOpenDevice={(id) => navigate(deviceToView(id))}
                onOpenPCHealth={() => navigate("main")}
                onOpenLibrary={() => navigate("library")}
                onOpenPhotoCheck={() => setPhotoCheckOpen(true)}
                onOpenAchievements={() => navigate("achievements")}
                onBack={() => navigate("landing")}
              />
            )}
            {activeDeviceId && (
              <ThreeDInspector
                deviceId={activeDeviceId}
                level={level}
                onSelectDevice={(id) => navigate(deviceToView(id))}
                onBackToRoom={() => navigate("vr-room")}
                onOpenPCHealth={() => navigate("main")}
                onOpenLaptopBuyer={() => navigate("laptop-buyer")}
              />
            )}
          </Suspense>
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
            <button type="button" className="ghost" style={{ minHeight: 36, fontSize: 12 }} onClick={() => navigate("main")}>
              PC Health
            </button>
            <button type="button" className="ghost" style={{ minHeight: 36, fontSize: 12 }} onClick={() => navigate("library")}>
              Fix Guides
            </button>
            <button type="button" className="ghost" style={{ minHeight: 36, fontSize: 12 }} onClick={() => navigate("laptop-buyer")}>
              Laptop Buyer
            </button>
            <button type="button" className="ghost" style={{ minHeight: 36, fontSize: 12 }} onClick={() => navigate("ninite-setup")}>
              Ninite Setup
            </button>
            <button type="button" className="ghost" style={{ minHeight: 36, fontSize: 12 }} onClick={() => navigate("real-gems")}>
              Real Gems
            </button>
            <button type="button" className="ghost" style={{ minHeight: 36, fontSize: 12 }} onClick={() => navigate("vr-room")}>
              VR Room
            </button>
            <button type="button" className="ghost" style={{ minHeight: 36, fontSize: 12 }} onClick={() => navigate("how-apps-work")}>
              How Apps Work
            </button>
            <a
              href="/museum/index.html"
              className="ghost"
              style={{
                minHeight: 36,
                fontSize: 12,
                padding: "0 12px",
                display: "inline-flex",
                alignItems: "center",
                borderRadius: 10,
                border: "1px solid rgba(212,175,55,0.45)",
                color: "#D4AF37",
                textDecoration: "none",
                fontWeight: 700,
              }}
            >
              🏛️ History Museum - Standing on Shoulders
            </a>
            {DEVICE_ORDER.map((id) => (
              <button
                key={id}
                type="button"
                className="ghost"
                style={{ minHeight: 36, fontSize: 12 }}
                onClick={() => navigate(deviceToView(id))}
              >
                3D {DEVICES_3D[id].navLabel}
              </button>
            ))}
          </div>
        </div>
      </footer>

      </div>

      {/* Settings Dialog (Includes "Show Buddy" toggle) */}
      {settingsOpen && (
        <div
          className="no-print buddy-confirm-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Wavelord Tech Settings"
          onClick={() => setSettingsOpen(false)}
        >
          <div className="buddy-confirm-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <WaveLogo size={26} framed={false} round />
                <strong style={{ color: "#ffffff", fontSize: 17 }}>Settings</strong>
              </div>
              <button
                type="button"
                className="buddy-icon-btn"
                onClick={() => setSettingsOpen(false)}
                aria-label="Close Settings"
              >
                ✕
              </button>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
                padding: "10px 12px",
                borderRadius: 12,
                background: "#2a2a33",
                border: "1px solid #33333c",
              }}
            >
              <div>
                <strong style={{ color: "#ffffff", fontSize: 14, display: "block" }}>Show Buddy</strong>
                <span style={{ color: "#B5B5C2", fontSize: 12 }}>
                  Display the floating W Wave Buddy bubble
                </span>
              </div>
              <button
                type="button"
                className={buddyVisible ? "primary" : "ghost"}
                onClick={() => {
                  const next = !buddyVisible;
                  setBuddyVisible(next);
                  try {
                    window.localStorage.setItem(
                      "wavelordtech_buddy_state",
                      next ? "visible" : "hidden"
                    );
                  } catch {
                    // Ignore storage error
                  }
                }}
                style={{ minHeight: 36, minWidth: 64, fontSize: 12.5, padding: "4px 12px" }}
              >
                {buddyVisible ? "ON" : "OFF"}
              </button>
            </div>

            <div style={{ fontSize: 12, color: "#8a9ab5" }}>
              Version 2.4 • by Wavelord
            </div>
          </div>
        </div>
      )}

      <PhotoCheckModal
        open={photoCheckOpen}
        onClose={() => setPhotoCheckOpen(false)}
        onToast={pushToast}
      />

      {/* Live XP & Badge Toasts */}
      {xpToasts.length > 0 && (
        <div
          className="no-print"
          style={{
            position: "fixed",
            top: 76,
            right: 16,
            zIndex: 90,
            display: "grid",
            gap: 8,
            pointerEvents: "none",
          }}
        >
          {xpToasts.map((t) => (
            <div
              key={t.id}
              style={{
                padding: "10px 14px",
                borderRadius: 12,
                background: "linear-gradient(135deg, rgba(0,240,255,0.22), rgba(123,44,255,0.28))",
                border: "1px solid #00F0FF",
                color: "#FFFFFF",
                fontWeight: 800,
                fontSize: 13,
                boxShadow: "0 8px 24px rgba(0,0,0,0.6)",
                backdropFilter: "blur(8px)",
              }}
            >
              ⚡ {t.text}
            </div>
          ))}
        </div>
      )}

      <WaveBuddy
        level={level}
        is3DView={is3DView}
        buddyVisible={buddyVisible}
        onBuddyVisibilityChange={setBuddyVisible}
      />
    </>
  );
}
