type NetlifyEvent = {
  httpMethod?: string;
  body?: string | null;
};

type NetlifyResult = {
  statusCode: number;
  headers?: Record<string, string>;
  body: string;
};

const CORS_HEADERS: Record<string, string> = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const OFFLINE_KB: { keys: string[]; reply: string }[] = [
  {
    keys: ["slow", "lag", "freeze", "frozen", "hang"],
    reply:
      "Slow or lagging device? 1) Save work & restart cleanly. 2) Open Task Manager (Ctrl+Shift+Esc) and sort by CPU & Memory to close runaway browser tabs or updaters. 3) Keep at least 15% of your drive free and disable heavy Startup apps.",
  },
  {
    keys: ["battery", "drain", "charge", "charging", "power"],
    reply:
      "Battery draining fast? 1) Lower screen brightness to 50-60%. 2) Check Battery Usage in Settings to restrict background drainers. 3) On Windows laptops, run `powercfg /batteryreport` in Terminal to compare Design vs Full Charge capacity.",
  },
  {
    keys: ["disk", "storage", "full", "space", "ssd", "drive"],
    reply:
      "Storage nearly full? 1) Empty Recycle Bin / Photos Trash (deleted files stay 30 days!). 2) Clear Downloads and Windows Temporary files (Settings > System > Storage). 3) On phones, clear cache on TikTok/Instagram/YouTube — never 'Clear Data' on banking apps.",
  },
  {
    keys: ["wifi", "wi-fi", "internet", "network", "dns", "router"],
    reply:
      "Wi-Fi or internet down? 1) Test if other devices on the same Wi-Fi work. 2) Unplug BOTH modem and router for 30s (plug modem first, wait 2 min, then router). 3) On Windows, run `ipconfig /flushdns` and disable any stuck VPN.",
  },
  {
    keys: ["overheat", "hot", "heat", "fan", "loud", "thermal"],
    reply:
      "Device overheating or loud fans? 1) Move laptops off beds/blankets onto a hard desk. 2) Clear dust from vents with short bursts of canned air (not a vacuum). 3) Unplug hot phones, remove thick cases, and cool in shade — NEVER use a fridge/freezer.",
  },
  {
    keys: ["virus", "malware", "hack", "popup", "pop-up", "scam", "adware"],
    reply:
      "Seeing scary virus pop-ups? 1) NEVER call support numbers in browser pop-ups — close the browser via Task Manager (Ctrl+Shift+Esc) and don't restore tabs. 2) Remove unknown browser extensions & site notification permissions. 3) Run a Microsoft Defender Offline scan.",
  },
  {
    keys: ["sound", "audio", "speaker", "mic", "microphone", "volume"],
    reply:
      "No sound or mic? 1) Click the taskbar speaker icon > select your real Speakers/Headset (not an HDMI monitor!). 2) Check Settings > Privacy > Microphone access is ON. 3) On Windows run `Restart-Service audiosrv` or on Mac `sudo killall coreaudiod`.",
  },
  {
    keys: ["screen", "black", "display", "monitor", "flicker", "signal"],
    reply:
      "Black screen or monitor flicker? 1) On Windows, press Win + Ctrl + Shift + B to reset the display driver safely. 2) Check HDMI/DisplayPort cables are in the GPU ports (lower horizontal ports on desktops). 3) On iPhone/Android, hold Force Restart buttons for 10-15s.",
  },
  {
    keys: ["bluetooth", "earbud", "airpod", "headphone"],
    reply:
      "Bluetooth trouble? 1) Forget/unpair the device on your phone or PC, put earbuds back in the case for 15s, and pair fresh. 2) Keep Bluetooth mouse dongles away from USB 3.0 drives. 3) On desktop PCs, attach the rear Wi-Fi/BT antennas.",
  },
  {
    keys: ["printer", "print", "spooler", "offline"],
    reply:
      "Printer showing Offline? 1) Verify the printer is on the exact same Wi-Fi (not Guest Wi-Fi). 2) Power-cycle the printer for 20s. 3) Cancel stuck jobs and restart the Windows Print Spooler (`net stop spooler && net start spooler`).",
  },
];

export function getOfflineTechReply(rawMessage: string): string {
  const q = rawMessage.toLowerCase();
  const match = OFFLINE_KB.find((entry) => entry.keys.some((k) => q.includes(k)));
  if (match) return match.reply;
  return "Tell me your device and symptom (for example: 'Windows PC slow', 'iPhone storage full', 'WiFi no internet', 'laptop overheating', 'no sound', or 'printer offline') and I'll give you step-by-step fixes!";
}

export const handler = async (event: NetlifyEvent): Promise<NetlifyResult> => {
  if (event.httpMethod === "OPTIONS") {
    return {
      statusCode: 204,
      headers: CORS_HEADERS,
      body: "",
    };
  }

  try {
    const body = JSON.parse(event.body || "{}");
    const rawMessage = String(body.message || body.query || "").trim();
    const level = String(body.level || "beginner");
    const mode = String(body.mode || "tech");
    const rawHistory = Array.isArray(body.messages) ? body.messages : [];
    const safeHistory = rawHistory
      .filter(
        (item: unknown): item is { role: "user" | "assistant"; content: string } =>
          Boolean(
            item &&
              typeof item === "object" &&
              ((item as { role?: unknown }).role === "user" ||
                (item as { role?: unknown }).role === "assistant") &&
              typeof (item as { content?: unknown }).content === "string" &&
              (item as { content: string }).content.trim().length > 0
          )
      )
      .slice(-12)
      .map((item: { role: "user" | "assistant"; content: string }) => ({
        role: item.role,
        content: item.content.trim(),
      }));

    if (!rawMessage) {
      return {
        statusCode: 400,
        headers: CORS_HEADERS,
        body: JSON.stringify({ error: "Please type a question first." }),
      };
    }

    const apiKey = process.env.GROQ_API_KEY;

    if (apiKey) {
      try {
        const systemPrompt =
          mode === "general"
            ? "You are WaveBuddy, the floating Wavelord Tech assistant. Answer any general or tech question clearly, concisely, and accurately in under 180 words. Never invent prices, specs, or facts you do not know."
            : `You are WaveBuddy, the Wavelord Tech support assistant. Adapt to the user's skill level (${level}): beginner = plain language step-by-step with safety warnings, intermediate = concise steps, expert = terminal commands & diagnostics. Keep answers practical and under 180 words.`;

        const hasCurrentTurn =
          safeHistory.length > 0 &&
          safeHistory[safeHistory.length - 1].role === "user" &&
          safeHistory[safeHistory.length - 1].content === rawMessage;

        const apiMessages = [
          { role: "system" as const, content: systemPrompt },
          ...safeHistory,
          ...(hasCurrentTurn ? [] : [{ role: "user" as const, content: rawMessage }]),
        ];

        const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "llama-3.1-8b-instant",
            messages: apiMessages,
            max_tokens: 320,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
          const reply = data?.choices?.[0]?.message?.content?.trim();
          if (reply) {
            return {
              statusCode: 200,
              headers: CORS_HEADERS,
              body: JSON.stringify({ reply, source: "groq" }),
            };
          }
        }
      } catch {
        // Fall through cleanly to offline knowledge base
      }
    }

    return {
      statusCode: 200,
      headers: CORS_HEADERS,
      body: JSON.stringify({ reply: getOfflineTechReply(rawMessage), source: "offline" }),
    };
  } catch {
    return {
      statusCode: 500,
      headers: CORS_HEADERS,
      body: JSON.stringify({ error: "AI Helper failed to process your request." }),
    };
  }
};
