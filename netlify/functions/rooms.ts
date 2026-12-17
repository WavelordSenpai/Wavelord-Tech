import type { Room, RoomChecklistItem } from "../../shared/types";

type NetlifyEvent = {
  body?: string | null;
  httpMethod?: string;
  queryStringParameters?: Record<string, string | undefined> | null;
};

type NetlifyResult = {
  statusCode: number;
  headers?: Record<string, string>;
  body: string;
};

const DEFAULT_CHECKLIST: Omit<RoomChecklistItem, "updatedBy">[] = [
  { id: "chk-1", text: "1. Verify CPU, RAM & OS specs", done: false },
  { id: "chk-2", text: "2. Check drive free space & SMART health", done: false },
  { id: "chk-3", text: "3. Sort Task Manager by CPU & Memory", done: false },
  { id: "chk-4", text: "4. Disable heavy Startup apps", done: false },
  { id: "chk-5", text: "5. Clear temp files, Recycle Bin & cache", done: false },
  { id: "chk-6", text: "6. Install OS & driver updates", done: false },
  { id: "chk-7", text: "7. Check battery wear & cooling vents", done: false },
  { id: "chk-8", text: "8. Reboot & export final health report", done: false },
];

// In-memory store for Netlify warm containers; swap to Netlify Blobs / DB for durable multi-region sync.
const rooms: Record<string, Room> = {};

function makeCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function createEmptyRoom(id: string, hostName?: string): Room {
  const cleanName = hostName ? String(hostName).trim().slice(0, 30) : "";
  return {
    id,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    members: cleanName ? [cleanName] : [],
    checklist: DEFAULT_CHECKLIST.map((item) => ({ ...item })),
    notes: "",
  };
}

function json(statusCode: number, data: unknown): NetlifyResult {
  return {
    statusCode,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  };
}

export const handler = async (event: NetlifyEvent): Promise<NetlifyResult> => {
  try {
    const body = event.body ? JSON.parse(event.body) : {};
    const action = String(body.action || event.queryStringParameters?.action || "info");
    const rawId = String(body.roomId || event.queryStringParameters?.roomId || "").trim().toUpperCase();

    if (action === "create") {
      let id = rawId && rawId.length >= 4 ? rawId.slice(0, 8) : makeCode();
      while (rooms[id]) id = makeCode();
      const room = createEmptyRoom(id, body.name);
      rooms[id] = room;
      return json(200, { roomId: id, room, members: room.members });
    }

    if (!rawId) return json(400, { error: "Room code is required." });

    if (action === "join") {
      if (!rooms[rawId]) {
        rooms[rawId] = createEmptyRoom(rawId, body.name);
      } else if (body.name) {
        const clean = String(body.name).trim().slice(0, 30);
        if (clean && !rooms[rawId].members.includes(clean)) {
          rooms[rawId].members.push(clean);
        }
        rooms[rawId].updatedAt = Date.now();
      }
      const room = rooms[rawId];
      return json(200, { roomId: rawId, room, members: room.members });
    }

    const room = rooms[rawId];
    if (!room) return json(404, { error: "Room not found. Create a new room or check the code." });

    if (action === "info") {
      return json(200, { roomId: rawId, room, members: room.members });
    }

    if (action === "toggle") {
      const itemId = String(body.itemId || "");
      const by = body.name ? String(body.name).trim().slice(0, 30) : "Member";
      const target = room.checklist.find((c) => c.id === itemId);
      if (!target) return json(404, { error: "Checklist item not found." });
      target.done = !target.done;
      target.updatedBy = by;
      room.updatedAt = Date.now();
      return json(200, { roomId: rawId, room });
    }

    if (action === "addItem") {
      const text = String(body.text || "").trim().slice(0, 120);
      if (!text) return json(400, { error: "Task text cannot be empty." });
      const by = body.name ? String(body.name).trim().slice(0, 30) : "Member";
      room.checklist.push({
        id: `chk-${Date.now().toString(36)}`,
        text,
        done: false,
        updatedBy: by,
      });
      room.updatedAt = Date.now();
      return json(200, { roomId: rawId, room });
    }

    if (action === "note") {
      room.notes = String(body.notes ?? "").slice(0, 2000);
      room.updatedAt = Date.now();
      return json(200, { roomId: rawId, room });
    }

    return json(400, { error: "Unknown room action." });
  } catch {
    return json(500, { error: "Rooms service encountered an error." });
  }
};
