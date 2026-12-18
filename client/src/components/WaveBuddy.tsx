import { useEffect, useState } from "react";
import type { Level } from "../../../shared/types";
import { askAI } from "../lib/api";
import WaveLogo from "./WaveLogo";

const OFFLINE_REPLIES: { keys: string[]; reply: string }[] = [
  {
    keys: ["slow", "lag", "freeze", "frozen"],
    reply:
      "Slow or lagging? 1) Restart once cleanly. 2) Press Ctrl+Shift+Esc > Task Manager > sort by CPU & Memory to close heavy tabs/apps. 3) Keep 15%+ storage free and disable heavy Startup apps.",
  },
  {
    keys: ["battery", "drain", "charge", "power"],
    reply:
      "Battery draining fast? Lower screen brightness to 50%, turn on Battery Saver, and check Battery Usage in Settings. On Windows laptops, run `powercfg /batteryreport` to check battery wear.",
  },
  {
    keys: ["disk", "storage", "full", "space"],
    reply:
      "Storage full? Empty Recycle Bin / Photos Trash (deleted photos sit 30 days!), clear Downloads, and run Settings > System > Storage > Temporary files. On phones, clear cache (not Data) on video/social apps.",
  },
  {
    keys: ["wifi", "wi-fi", "internet", "network", "dns", "router"],
    reply:
      "Wi-Fi or internet down? Unplug BOTH modem & router for 30s (modem back in first for 2 min, then router). On Windows, run `ipconfig /flushdns` and disable stuck VPNs.",
  },
  {
    keys: ["overheat", "hot", "heat", "fan", "loud"],
    reply:
      "Overheating or loud fan? Move laptops onto a hard flat desk (never beds/blankets!), dust vents with canned air, and close background games. For hot phones, remove the case and cool in shade — never use a freezer!",
  },
  {
    keys: ["virus", "malware", "popup", "pop-up", "scam", "hack"],
    reply:
      "Scary virus pop-up? NEVER call the number on the screen! Force-close your browser (Ctrl+Shift+Esc > End task), do NOT restore tabs, remove shady browser notifications/extensions, and run Microsoft Defender Offline scan.",
  },
  {
    keys: ["sound", "audio", "speaker", "mic", "microphone", "volume"],
    reply:
      "No sound or mic? Click the speaker icon near the clock > select your real Speakers/Headset (not a monitor!), check Settings > Privacy > Microphone is ON, or restart Windows Audio.",
  },
  {
    keys: ["screen", "black", "display", "monitor", "flicker"],
    reply:
      "Black screen or flicker? On Windows, press Win + Ctrl + Shift + B to safely reset your graphics driver! Check that monitor cables are plugged into the GPU ports on desktops.",
  },
  {
    keys: ["bluetooth", "earbud", "airpod", "printer"],
    reply:
      "Bluetooth or Printer issue? Forget/unpair and re-pair fresh. For 'Printer Offline', confirm printer and PC are on the exact same Wi-Fi (not Guest) and restart the Print Spooler.",
  },
  {
    keys: ["hello", "hi", "hey", "help"],
    reply:
      "Hey! I'm WaveBuddy 🌊 Tap any quick chip below or tell me what's wrong: slow, battery, disk, WiFi, overheating, virus, sound, or black screen!",
  },
];

const QUICK_TOPICS = ["Slow PC", "Battery", "Disk", "WiFi", "Overheating", "Virus", "Sound", "Screen"];

export function matchWaveBuddyOffline(text: string): string {
  const q = text.toLowerCase();
  const found = OFFLINE_REPLIES.find((r) => r.keys.some((k) => q.includes(k)));
  return found
    ? found.reply
    : "Got it! Try keywords like 'slow', 'battery', 'disk', 'wifi', 'overheating', 'virus', 'sound', or 'black screen' — or open our Fix Library for 36+ step-by-step guides.";
}

export default function WaveBuddy({
  level = "beginner",
  is3DView = false,
}: {
  level?: Level;
  is3DView?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<{ from: "you" | "buddy"; text: string }[]>([
    {
      from: "buddy",
      text: "Hi! I'm WaveBuddy 🌊 Works offline & online. Tap a topic or ask about slow PC, battery, disk, WiFi, overheating, virus, sound, or screen!",
    },
  ]);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener("wavelord:open-wavebuddy", onOpen);
    return () => window.removeEventListener("wavelord:open-wavebuddy", onOpen);
  }, []);

  const send = async (overrideText?: string) => {
    const raw = (overrideText ?? input).trim();
    if (!raw || busy) return;
    setMessages((m) => [...m, { from: "you", text: raw }]);
    if (!overrideText) setInput("");

    // Instant offline match first if keyword hits, or enrich with AI if available
    const offlineReply = matchWaveBuddyOffline(raw);
    const hasDirectKeyword = OFFLINE_REPLIES.some((r) => r.keys.some((k) => raw.toLowerCase().includes(k)));

    if (hasDirectKeyword) {
      setMessages((m) => [...m, { from: "buddy", text: offlineReply }]);
      return;
    }

    setBusy(true);
    try {
      const res = await askAI(raw, level);
      setMessages((m) => [...m, { from: "buddy", text: res.reply }]);
    } catch {
      setMessages((m) => [...m, { from: "buddy", text: offlineReply }]);
    } finally {
      setBusy(false);
    }
  };

  const fabBottom = is3DView ? 132 : 68;
  const fabRight = is3DView ? 12 : 16;
  const fabZ = is3DView ? 40 : 60;

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="primary no-print"
        aria-label="Open WaveBuddy tech support chat"
        title="WaveBuddy Tech Support"
        style={{
          position: "fixed",
          right: fabRight,
          bottom: fabBottom,
          zIndex: fabZ,
          width: 56,
          height: 56,
          minHeight: 56,
          borderRadius: "50%",
          padding: 0,
          background: "linear-gradient(145deg, #090C24, #050510)",
          border: "1.5px solid #00F0FF",
          boxShadow: "0 0 26px rgba(0, 240, 255, 0.58)",
        }}
      >
        <WaveLogo size={32} framed={false} />
      </button>
    );
  }

  return (
    <div
      className="card no-print"
      style={{
        position: "fixed",
        right: fabRight,
        bottom: fabBottom,
        width: "min(390px, calc(100vw - 32px))",
        maxHeight: "calc(100vh - 150px)",
        display: "flex",
        flexDirection: "column",
        zIndex: 75,
        border: "1px solid #00F0FF",
        boxShadow: "0 14px 44px rgba(0, 0, 0, 0.82), 0 0 28px rgba(0, 240, 255, 0.35)",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <strong style={{ color: "#00F0FF" }}>WaveBuddy</strong>
          <span className="badge badge-green" style={{ fontSize: 11 }}>Offline-Ready</span>
        </div>
        <button
          type="button"
          className="ghost"
          onClick={() => setOpen(false)}
          style={{ minHeight: 36, padding: "4px 10px" }}
          aria-label="Close WaveBuddy"
        >
          ✕
        </button>
      </div>

      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 10, flexShrink: 0 }}>
        {QUICK_TOPICS.map((topic) => (
          <button
            key={topic}
            type="button"
            className="ghost"
            onClick={() => send(topic)}
            style={{ minHeight: 30, padding: "3px 9px", fontSize: 11.5, borderRadius: 999 }}
          >
            {topic}
          </button>
        ))}
      </div>

      <div
        style={{
          flex: 1,
          minHeight: 140,
          maxHeight: 250,
          overflowY: "auto",
          overflowX: "hidden",
          margin: "10px 0",
          display: "grid",
          gap: 8,
          paddingRight: 4,
          alignContent: "start",
        }}
      >
        {messages.map((m, i) => (
          <div
            key={i}
            style={{
              display: "flex",
              justifyContent: m.from === "you" ? "flex-end" : "flex-start",
              minWidth: 0,
            }}
          >
            <span
              style={{
                display: "inline-block",
                background: m.from === "you" ? "rgba(0,240,255,0.2)" : "rgba(255,255,255,0.08)",
                border: m.from === "you" ? "1px solid rgba(0,240,255,0.4)" : "1px solid rgba(255,255,255,0.1)",
                padding: "8px 11px",
                borderRadius: 12,
                fontSize: 13.5,
                maxWidth: "88%",
                lineHeight: 1.45,
                whiteSpace: "pre-wrap",
                wordBreak: "break-word",
                overflowWrap: "anywhere",
              }}
            >
              {m.text}
            </span>
          </div>
        ))}
        {busy && (
          <div style={{ fontSize: 12.5, color: "var(--muted)" }}>Thinking...</div>
        )}
      </div>

      <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send()}
          placeholder="Slow, battery, wifi, virus, sound..."
        />
        <button type="button" onClick={() => send()} className="primary" disabled={busy}>
          Send
        </button>
      </div>
    </div>
  );
}
