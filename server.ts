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

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  const app = express();
  app.use(express.json());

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
  app.post(["/.netlify/functions/groq-chat", "/api/groq-chat"], async (req, res) => {
    const result = await groqHandler({ body: JSON.stringify(req.body || {}) });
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
