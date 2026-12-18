import { Suspense, lazy, useEffect, useState } from "react";
import Landing from "./components/Landing";
import MainPage from "./components/MainPage";
import FixLibrary from "./components/FixLibrary";
import TogetherPage from "./components/TogetherPage";
import LaptopBuyerPage from "./components/LaptopBuyerPage";
import WaveBuddy from "./components/WaveBuddy";
import WaveLogo from "./components/WaveLogo";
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
  | "vr-room"
  | "3d-laptop"
  | "3d-cpu"
  | "3d-mouse"
  | "3d-keyboard"
  | "3d-monitor"
  | "3d-headphones"
  | "3d-speakers";

function resolveInitialView(): View {
  const params = new URLSearchParams(window.location.search);
  if (params.get("room")) return "together";
  const path = window.location.pathname.replace(/\/+$/, "");
  if (path === "/laptop-buyer") return "laptop-buyer";
  if (path === "/vr-room") return "vr-room";
  if (path === "/3d-laptop") return "3d-laptop";
  if (path === "/3d-cpu") return "3d-cpu";
  if (path === "/3d-mouse") return "3d-mouse";
  if (path === "/3d-keyboard") return "3d-keyboard";
  if (path === "/3d-monitor") return "3d-monitor";
  if (path === "/3d-headphones") return "3d-headphones";
  if (path === "/3d-speakers") return "3d-speakers";
  return "landing";
}

function viewToPath(view: View): string {
  if (view === "laptop-buyer") return "/laptop-buyer";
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
  const [isMobileScreen, setIsMobileScreen] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth < 640 : false,
  );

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

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      {/* Sticky Top Navigation */}
      <header className="app-header no-print">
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
            className="ghost"
            onClick={() => navigate("landing")}
            style={{
              padding: "3px 8px 3px 4px",
              minHeight: 40,
              borderColor: "transparent",
              background: "transparent",
            }}
          >
            <WaveLogo size={28} />
            <span className="font-royal" style={{ fontSize: isMobileScreen ? 14 : 15, fontWeight: 700, color: "#E8F6FF" }}>
              Wavelord <span className="cyber-text">Tech</span>
            </span>
          </button>

          {/* Navigation Tabs */}
          <nav aria-label="Primary navigation" style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
            <button
              type="button"
              onClick={() => navigate("landing")}
              className={view === "landing" ? "primary" : "ghost"}
              style={{ minHeight: 38, padding: "6px 12px", fontSize: 13 }}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => navigate("main")}
              className={view === "main" ? "primary" : "ghost"}
              style={{ minHeight: 38, padding: "6px 12px", fontSize: 13 }}
            >
              PC Health
            </button>
            <button
              type="button"
              onClick={() => navigate("library")}
              className={view === "library" ? "primary" : "ghost"}
              style={{ minHeight: 38, padding: "6px 12px", fontSize: 13 }}
            >
              Fix Library
            </button>
            <button
              type="button"
              onClick={() => navigate("together")}
              className={view === "together" ? "purple" : "ghost"}
              style={{ minHeight: 38, padding: "6px 12px", fontSize: 13 }}
            >
              Together
            </button>
            <button
              type="button"
              onClick={() => navigate("laptop-buyer")}
              className={view === "laptop-buyer" ? "gold" : "ghost"}
              style={{ minHeight: 38, padding: "6px 12px", fontSize: 13 }}
            >
              Laptop Buyer
            </button>
            <button
              type="button"
              onClick={() => navigate("vr-room")}
              className={is3DView ? "gold" : "ghost"}
              style={{ minHeight: 38, padding: "6px 12px", fontSize: 13 }}
            >
              VR Room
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
            onEnterVR={() => navigate("vr-room")}
            onOpen3DDevice={(id) => navigate(deviceToView(id))}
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
            <button type="button" className="ghost" style={{ minHeight: 36, fontSize: 12 }} onClick={() => navigate("vr-room")}>
              VR Room
            </button>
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

      <WaveBuddy level={level} is3DView={is3DView} />
    </div>
  );
}
