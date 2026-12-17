import type { Level, Room } from "../../../shared/types";

export async function askAI(
  message: string,
  level: Level = "beginner"
): Promise<{ reply: string; source?: string }> {
  const res = await fetch("/.netlify/functions/groq-chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, level }),
  });
  if (!res.ok) {
    throw new Error("AI request failed");
  }
  const data = (await res.json()) as { reply?: string; source?: string };
  return { reply: data.reply || "No reply received.", source: data.source };
}

async function roomAction(payload: Record<string, unknown>): Promise<{ roomId?: string; room?: Room; error?: string }> {
  const res = await fetch("/.netlify/functions/rooms", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = (await res.json()) as { roomId?: string; room?: Room; error?: string };
  if (!res.ok) {
    throw new Error(data.error || "Room request failed");
  }
  return data;
}

export function createRoom(name?: string) {
  return roomAction({ action: "create", name });
}

export function getRoom(roomId: string) {
  return roomAction({ action: "info", roomId });
}

export function joinRoom(roomId: string, name: string) {
  return roomAction({ action: "join", roomId, name });
}

export function toggleRoomItem(roomId: string, itemId: string, name?: string) {
  return roomAction({ action: "toggle", roomId, itemId, name });
}

export function addRoomItem(roomId: string, text: string, name?: string) {
  return roomAction({ action: "addItem", roomId, text, name });
}

export function updateRoomNote(roomId: string, notes: string) {
  return roomAction({ action: "note", roomId, notes });
}
