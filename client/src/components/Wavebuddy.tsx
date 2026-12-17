import { useState } from "react";

const REPLIES: { keys: string[]; reply: string }[] = [
  { keys: ["slow", "lag"], reply: "If it's slow: close extra tabs, check Task Manager > Startup, and run a disk cleanup. Want me to walk you through CPU or RAM first?" },
  { keys: ["battery"], reply: "Battery draining fast? Lower brightness, turn on Battery Saver, and check Settings > System > Power & battery > Battery usage." },
  { keys: ["disk", "storage", "full"], reply: "Disk full? Empty Recycle Bin, delete Downloads you don't need, and check Settings > System > Storage." },
  { keys: ["wifi", "internet", "network"], reply: "WiFi issue? Turn WiFi off/on, restart the router, and run Windows Network Troubleshooter." },
  { keys: ["hello", "hi", "hey"], reply: "Hey! I'm WaveBuddy 🌊 Tell me what's wrong - slow, battery, disk, or WiFi?" },
];

export default function WaveBuddy() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<{ from: "you" | "buddy"; text: string }[]>([
    { from: "buddy", text: "Hi! I'm WaveBuddy 🌊 Ask me about slow PC, battery, disk, or WiFi." },
  ]);

  const send = () => {
    const q = input.trim().toLowerCase();
    if (!q) return;
    const found = REPLIES.find((r) => r.keys.some((k) => q.includes(k)));
    const reply = found ? found.reply : "Got it. Try describing it like: 'my PC is slow' or 'battery draining'. I can help with CPU, RAM, disk, battery, and WiFi.";
    setMessages((m) => [...m, { from: "you", text: input.trim() }, { from: "buddy", text: reply }]);
    setInput("");
  };

  if (!open)
    return (
      <button
        onClick={() => setOpen(true)}
        className="primary"
        style={{ position: "fixed", right: 16, bottom: 16, zIndex: 50, borderRadius: 999, padding: "0 18px" }}
      >
        🌊 WaveBuddy
      </button>
    );

  return (
    <div className="card" style={{ position: "fixed", right: 12, bottom: 12, left: 12, maxWidth: 420, marginLeft: "auto", zIndex: 50 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <strong>🌊 WaveBuddy</strong>
        <button onClick={() => setOpen(false)}>✕</button>
      </div>
      <div style={{ maxHeight: 220, overflowY: "auto", margin: "10px 0", display: "grid", gap: 8 }}>
        {messages.map((m, i) => (
          <div key={i} style={{ textAlign: m.from === "you" ? "right" : "left", opacity: m.from === "you" ? 0.9 : 1 }}>
            <span style={{ display: "inline-block", background: m.from === "you" ? "rgba(0,240,255,0.2)" : "rgba(255,255,255,0.08)", padding: "8px 10px", borderRadius: 12, fontSize: 14 }}>
              {m.text}
            </span>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <input value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} placeholder="Ask about slow, battery, disk, WiFi..." />
        <button onClick={send} className="primary">Send</button>
      </div>
    </div>
  );
}
