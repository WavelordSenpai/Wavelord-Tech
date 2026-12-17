import type { Handler } from "@netlify/functions";

// Simple in-memory rooms - good for demo / small use.
// For real production, swap this for Netlify Blobs or a DB.
const rooms: Record<string, { createdAt: number; members: string[] }> = {};

export const handler: Handler = async (event) => {
  try {
    const body = event.body ? JSON.parse(event.body) : {};
    const action = body.action || event.queryStringParameters?.action;
    const roomId = String(body.roomId || event.queryStringParameters?.roomId || "").toUpperCase();

    if (action === "create") {
      const id = Math.random().toString(36).slice(2, 8).toUpperCase();
      rooms[id] = { createdAt: Date.now(), members: [] };
      return { statusCode: 200, body: JSON.stringify({ roomId: id }) };
    }

    if (!roomId) return { statusCode: 400, body: JSON.stringify({ error: "No roomId" }) };

    if (action === "join") {
      if (!rooms[roomId]) rooms[roomId] = { createdAt: Date.now(), members: [] };
      if (body.name) rooms[roomId].members.push(String(body.name).slice(0, 30));
      return { statusCode: 200, body: JSON.stringify({ roomId, members: rooms[roomId].members }) };
    }

    if (action === "info") {
      if (!rooms[roomId]) return { statusCode: 404, body: JSON.stringify({ error: "Room not found" }) };
      return { statusCode: 200, body: JSON.stringify({ roomId, members: rooms[roomId].members }) };
    }

    return { statusCode: 400, body: JSON.stringify({ error: "Unknown action" }) };
  } catch {
    return { statusCode: 500, body: JSON.stringify({ error: "Rooms failed" }) };
  }
};
