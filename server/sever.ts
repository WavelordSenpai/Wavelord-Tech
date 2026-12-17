// Local dev server logic - mirrors netlify/functions/rooms.ts
// This is for local testing. Netlify uses netlify/functions/ in production.

export type Room = {
  id: string;
  createdAt: number;
  members: string[];
};

const rooms = new Map<string, Room>();

export function createRoom(): Room {
  const id = Math.random().toString(36).slice(2, 8).toUpperCase();
  const room: Room = { id, createdAt: Date.now(), members: [] };
  rooms.set(id, room);
  return room;
}

export function joinRoom(id: string, name: string): Room | null {
  const room = rooms.get(id.toUpperCase());
  if (!room) return null;
  if (name) room.members.push(name.slice(0, 30));
  return room;
}

export function getRoom(id: string): Room | null {
  return rooms.get(id.toUpperCase()) || null;
}

export function listRooms(): Room[] {
  return [...rooms.values()];
}
