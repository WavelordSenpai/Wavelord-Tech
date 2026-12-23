import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import {
  addRoomItem,
  createRoom,
  getRoom,
  joinRoom,
  toggleRoomItem,
  updateRoomNote,
} from "./server/sever";
import { handler as groqHandler } from "./netlify/functions/groq-chat";
import { analyzeTechPhoto } from "./server/gemini";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "12mb" }));

  // Serve standalone History Museum directly (no iframe, no SPA rewrite)
  app.use("/museum", express.static(path.resolve(__dirname, "museum"), { index: "index.html" }));

  // Server-side multimodal hardware photo check using Gemini Interactions API
  app.post("/api/photo-check", async (req, res) => {
    try {
      const { imageBase64, mimeType, note } = req.body || {};
      if (!imageBase64 || typeof imageBase64 !== "string") {
        return res.status(400).json({ error: "Please attach a photo to check." });
      }
      const allowedMime =
        typeof mimeType === "string" && /^image\/(jpeg|jpg|png|webp)$/i.test(mimeType)
          ? mimeType
          : "image/jpeg";
      const result = await analyzeTechPhoto(
        imageBase64,
        allowedMime,
        typeof note === "string" ? note.slice(0, 400) : undefined
      );
      return res.json(result);
    } catch (err: any) {
      const status = Number(err?.status || err?.statusCode) || 500;
      const rawMsg = String(err?.message || "Photo check failed.");
      if (status === 403 || status === 400 && /API_KEY_INVALID|key/i.test(rawMsg)) {
        return res.status(status).json({
          error: "Gemini API key issue — please check Settings > Secrets on the server.",
        });
      }
      if (status === 429) {
        return res.status(429).json({
          error: "Photo check quota reached right now — please wait a moment and try again.",
        });
      }
      if (/GEMINI_API_KEY is not configured/i.test(rawMsg)) {
        return res.status(503).json({
          error: "Photo analyzer is not configured yet (missing server GEMINI_API_KEY).",
        });
      }
      return res.status(500).json({
        error: "Could not analyze photo right now. Please try again with a clear photo.",
      });
    }
  });

  // Mirror Netlify rooms function locally & in Node runtime
  app.all(["/.netlify/functions/rooms", "/api/rooms"], (req, res) => {
    const body = req.body || {};
    const action = String(body.action || req.query.action || "info");
    const roomId = String(body.roomId || req.query.roomId || "").trim().toUpperCase();

    if (action === "create") {
      const room = createRoom(body.name, roomId || undefined);
      return res.json({ roomId: room.id, room, members: room.members });
    }

    if (!roomId) {
      return res.status(400).json({ error: "Room code is required." });
    }

    if (action === "join") {
      const room = joinRoom(roomId, String(body.name || ""));
      if (!room) return res.status(400).json({ error: "Invalid room code." });
      return res.json({ roomId: room.id, room, members: room.members });
    }

    if (action === "info") {
      const room = getRoom(roomId);
      if (!room) return res.status(404).json({ error: "Room not found." });
      return res.json({ roomId: room.id, room, members: room.members });
    }

    if (action === "toggle") {
      const room = toggleRoomItem(roomId, String(body.itemId || ""), body.name);
      if (!room) return res.status(404).json({ error: "Room or item not found." });
      return res.json({ roomId: room.id, room });
    }

    if (action === "addItem") {
      const room = addRoomItem(roomId, String(body.text || ""), body.name);
      if (!room) return res.status(400).json({ error: "Could not add checklist item." });
      return res.json({ roomId: room.id, room });
    }

    if (action === "note") {
      const room = updateRoomNote(roomId, String(body.notes ?? ""));
      if (!room) return res.status(404).json({ error: "Room not found." });
      return res.json({ roomId: room.id, room });
    }

    return res.status(400).json({ error: "Unknown action." });
  });

  // Mirror Netlify groq-chat function locally & in Node runtime
  app.all(["/.netlify/functions/groq-chat", "/api/groq-chat"], async (req, res) => {
    const result = await groqHandler({
      httpMethod: req.method,
      body: req.method === "OPTIONS" ? null : JSON.stringify(req.body || {}),
    });
    res.status(result.statusCode).set(result.headers || {}).send(result.body);
  });

  // Serve Vite dev middleware in development, static dist in production
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true, host: "0.0.0.0", port: PORT },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Wavelord Tech server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
