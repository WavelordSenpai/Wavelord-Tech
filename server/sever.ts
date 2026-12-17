import type { Room, RoomChecklistItem } from "../shared/types";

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

const rooms = new Map<string, Room>();

function makeCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function createRoom(hostName?: string, preferredId?: string): Room {
  let id = preferredId && preferredId.trim().length >= 4 ? preferredId.trim().toUpperCase().slice(0, 8) : makeCode();
  while (rooms.has(id)) id = makeCode();
  const cleanName = hostName ? hostName.trim().slice(0, 30) : "";
  const room: Room = {
    id,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    members: cleanName ? [cleanName] : [],
    checklist: DEFAULT_CHECKLIST.map((item) => ({ ...item })),
    notes: "",
  };
  rooms.set(id, room);
  return room;
}

export function joinRoom(id: string, name: string): Room | null {
  const key = id.trim().toUpperCase();
  if (!key) return null;
  let room = rooms.get(key);
  if (!room) {
    room = createRoom(name, key);
    return room;
  }
  const clean = name.trim().slice(0, 30);
  if (clean && !room.members.includes(clean)) {
    room.members.push(clean);
  }
  room.updatedAt = Date.now();
  return room;
}

export function getRoom(id: string): Room | null {
  return rooms.get(id.trim().toUpperCase()) || null;
}

export function toggleRoomItem(id: string, itemId: string, updatedBy?: string): Room | null {
  const room = getRoom(id);
  if (!room) return null;
  const item = room.checklist.find((c) => c.id === itemId);
  if (!item) return null;
  item.done = !item.done;
  item.updatedBy = updatedBy ? updatedBy.trim().slice(0, 30) : "Member";
  room.updatedAt = Date.now();
  return room;
}

export function addRoomItem(id: string, text: string, updatedBy?: string): Room | null {
  const room = getRoom(id);
  if (!room) return null;
  const clean = text.trim().slice(0, 120);
  if (!clean) return null;
  room.checklist.push({
    id: `chk-${Date.now().toString(36)}`,
    text: clean,
    done: false,
    updatedBy: updatedBy ? updatedBy.trim().slice(0, 30) : "Member",
  });
  room.updatedAt = Date.now();
  return room;
}

export function updateRoomNote(id: string, notes: string): Room | null {
  const room = getRoom(id);
  if (!room) return null;
  room.notes = notes.slice(0, 2000);
  room.updatedAt = Date.now();
  return room;
}

export function listRooms(): Room[] {
  return [...rooms.values()];
}
