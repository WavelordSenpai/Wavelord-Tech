import { useState } from "react";
import type { Level } from "../../../shared/types";
import { askAI } from "../lib/api";
import Bubble from "./Bubble";

const SUGGESTED_PROMPTS = [
  "My Windows PC is slow",
  "Laptop overheating & loud fan",
  "WiFi connected but no internet",
  "Battery draining fast",
];

export default function AIHelper({ level = "beginner" }: { level?: Level }) {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<{ from: "you" | "buddy"; text: string }[]>([
    {
      from: "buddy",
      text: "Hi! I'm your Wavelord AI Tech Helper. Ask about slow PCs, battery drain, WiFi drops, overheating, sound, or virus pop-ups.",
    },
  ]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const send = async (overrideText?: string) => {
    const q = (overrideText ?? input).trim();
    if (!q || loading) return;
    setMessages((m) => [...m, { from: "you", text: q }]);
    if (!overrideText) setInput("");
    setLoading(true);
    setError(null);

    try {
      const data = await askAI(q, level);
      setMessages((m) => [...m, { from: "buddy", text: data.reply }]);
    } catch {
      setError("Live AI server unreachable — showing offline guidance.");
      setMessages((m) => [
        ...m,
        {
          from: "buddy",
          text: "I couldn't reach the live AI endpoint right now. Try WaveBuddy in the bottom-right corner or search our 36+ offline guides in the Fix Library!",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card card-purple no-print" style={{ display: "grid", gap: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
        <div>
          <strong>🤖 AI Tech Helper</strong>
          <div style={{ fontSize: 12, color: "var(--muted)" }}>
            Tailored to <span style={{ textTransform: "capitalize", color: "#00F0FF" }}>{level}</span> mode • Powered by Groq + Offline KB
          </div>
        </div>
        <span className="badge badge-purple">{loading ? "Diagnosing..." : "Ready"}</span>
      </div>

      {/* Suggested Prompt Chips */}
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {SUGGESTED_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            className="ghost"
            onClick={() => send(prompt)}
            disabled={loading}
            style={{ minHeight: 36, padding: "5px 10px", fontSize: 12, borderRadius: 999 }}
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Chat Thread */}
      <div
        style={{
          maxHeight: 240,
          overflowY: "auto",
          display: "grid",
          gap: 10,
          padding: 10,
          borderRadius: 12,
          background: "rgba(5, 5, 16, 0.72)",
          border: "1px solid rgba(255,255,255,0.08)",
        }}
      >
        {messages.map((m, i) => (
          <Bubble key={i} text={m.text} from={m.from} />
        ))}
        {loading && <Bubble text="Scanning symptoms & building step-by-step fix..." from="buddy" />}
      </div>

      {error && (
        <div style={{ fontSize: 12.5, color: "#FF7EC0" }} role="alert">
          ⚠️ {error}
        </div>
      )}

      <div style={{ display: "flex", gap: 8 }}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send()}
          placeholder="Describe your issue (e.g. 'Android storage full' or 'no sound')..."
          disabled={loading}
        />
        <button type="button" onClick={() => send()} className="primary" disabled={loading || !input.trim()}>
          {loading ? "..." : "Ask AI"}
        </button>
      </div>
    </div>
  );
}
