import type { Handler } from "@netlify/functions";

const REPLIES: { keys: string[]; reply: string }[] = [
  { keys: ["slow", "lag"], reply: "If your PC is slow: close extra tabs, check Task Manager > Startup, and free up disk space. Start with CPU or RAM check in the app." },
  { keys: ["battery"], reply: "Battery draining? Lower brightness, turn on Battery Saver, and check Settings > System > Power & battery > Battery usage." },
  { keys: ["disk", "storage", "full"], reply: "Disk full? Empty Recycle Bin, clear Downloads, and check Settings > System > Storage." },
  { keys: ["wifi", "internet", "network"], reply: "WiFi issue? Toggle WiFi off/on, restart router, then run Windows Network Troubleshooter." },
  { keys: ["hello", "hi", "hey"], reply: "Hey! I'm WaveBuddy 🌊 Tell me what's wrong - slow, battery, disk, or WiFi?" },
];

export const handler: Handler = async (event) => {
  try {
    const body = JSON.parse(event.body || "{}");
    const q = String(body.message || "").toLowerCase();
    if (!q) return { statusCode: 400, body: JSON.stringify({ error: "No message" }) };

    const found = REPLIES.find((r) => r.keys.some((k) => q.includes(k)));
    const reply = found
      ? found.reply
      : "Got it. Try: 'my PC is slow' or 'battery draining'. I can help with CPU, RAM, disk, battery, and WiFi.";

    return { statusCode: 200, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reply }) };
  } catch {
    return { statusCode: 500, body: JSON.stringify({ error: "Chat failed" }) };
  }
};
