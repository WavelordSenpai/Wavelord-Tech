import type { Handler } from "@netlify/functions";

export const handler: Handler = async (event) => {
  try {
    const body = JSON.parse(event.body || "{}");
    const message = String(body.message || "").toLowerCase();
    if (!message) return { statusCode: 400, body: JSON.stringify({ error: "No message" }) };

    // If GROQ_API_KEY is set in Netlify, it will use Groq. If not, fallback to offline replies.
    const apiKey = process.env.GROQ_API_KEY;

    if (apiKey) {
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "llama-3.1-8b-instant",
          messages: [
            { role: "system", content: "You are WaveBuddy, a beginner-friendly PC health helper for Wavelord Tech. Keep answers short, simple, step-by-step." },
            { role: "user", content: body.message },
          ],
          max_tokens: 300,
        }),
      });
      const data: any = await res.json();
      const reply = data?.choices?.[0]?.message?.content || "No reply from Groq.";
      return { statusCode: 200, body: JSON.stringify({ reply }) };
    }

    // Offline fallback
    if (message.includes("slow")) return { statusCode: 200, body: JSON.stringify({ reply: "If it's slow: close extra tabs, check Task Manager > Startup, and free up disk space." }) };
    if (message.includes("battery")) return { statusCode: 200, body: JSON.stringify({ reply: "Battery draining? Lower brightness, turn on Battery Saver, check Battery usage." }) };
    if (message.includes("disk")) return { statusCode: 200, body: JSON.stringify({ reply: "Disk full? Empty Recycle Bin, clear Downloads, check Settings > System > Storage." }) };
    if (message.includes("wifi")) return { statusCode: 200, body: JSON.stringify({ reply: "WiFi issue? Toggle WiFi off/on, restart router, run Network Troubleshooter." }) };
    return { statusCode: 200, body: JSON.stringify({ reply: "Got it. Try: 'my PC is slow' or 'battery draining'. I help with CPU, RAM, disk, battery, WiFi." }) };
  } catch {
    return { statusCode: 500, body: JSON.stringify({ error: "Groq chat failed" }) };
  }
};
