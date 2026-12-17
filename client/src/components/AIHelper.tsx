import { useState } from "react";
import Bubble from "./Bubble";

export default function AIHelper() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<{ from: "you" | "buddy"; text: string }[]>([
    { from: "buddy", text: "Hi! I'm your AI Helper. Ask me about CPU, RAM, disk, battery, or WiFi." },
  ]);
  const [loading, setLoading] = useState(false);

  const send = async () => {
    const q = input.trim();
    if (!q || loading) return;
    setMessages((m) => [...m, { from: "you", text: q }]);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch("/.netlify/functions/groq-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: q }),
      });
      const data = await res.json();
      setMessages((m) => [...m, { from: "buddy", text: data.reply || "No reply from AI." }]);
    } catch {
      setMessages((m) => [...m, { from: "buddy", text: "AI is offline right now. Try WaveBuddy offline mode." }]);
    }
    setLoading(false);
  };

  return (
    <div className="card">
      <strong>🤖 AI Helper</strong>
      <div style={{ maxHeight: 200, overflowY: "auto", margin: "10px 0", display: "grid", gap: 8 }}>
        {messages.map((m, i) => (
          <Bubble key={i} text={m.text} from={m.from} />
        ))}
        {loading && <Bubble text="Thinking..." from="buddy" />}
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send()}
          placeholder="Ask AI about your PC..."
        />
        <button onClick={send} className="primary">Send</button>
      </div>
    </div>
  );
}
