import type { Level, Room } from "../../../shared/types";

declare global {
  interface Window {
    Capacitor?: {
      isNativePlatform?: () => boolean;
    };
    AndroidBridge?: {
      hasOverlayPermission?: () => boolean;
      requestOverlayPermission?: () => void;
      hasAudioPermission?: () => boolean;
      requestAudioPermission?: () => void;
      minimizeToBubble?: () => boolean | void;
      returnToApp?: () => void;
      exitApp?: () => void;
    };
    buddyOpen?: () => void;
    minimizeToBubble?: () => void;
    leaveApp?: () => void;
    skipSplash?: () => void;
  }
}

export const NETLIFY_SITE_URL = "https://wavelord-tech.netlify.app";

export function isCapacitor(): boolean {
  if (typeof window === "undefined") return false;
  return Boolean(
    window.Capacitor?.isNativePlatform?.() ||
      window.location.protocol === "capacitor:" ||
      window.location.protocol === "file:" ||
      (window.location.hostname === "localhost" && !window.location.port)
  );
}

export const API_BASE = isCapacitor() ? NETLIFY_SITE_URL : "";

export type ChatHistoryItem = {
  role: "user" | "assistant";
  content: string;
};

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = 15000
): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

export async function askAI(
  message: string,
  level: Level = "beginner",
  options?: { mode?: "general" | "tech"; messages?: ChatHistoryItem[] }
): Promise<{ reply: string; source?: string }> {
  const payload = {
    message,
    query: message,
    level,
    mode: options?.mode ?? "tech",
    messages: options?.messages?.slice(-12),
  };

  const res = await fetchWithTimeout(`${API_BASE}/.netlify/functions/groq-chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error("AI request failed");
  }
  const data = (await res.json()) as {
    reply?: string;
    answer?: string;
    text?: string;
    source?: string;
  };
  return {
    reply: data.reply || data.answer || data.text || "No reply received.",
    source: data.source,
  };
}

async function roomAction(
  payload: Record<string, unknown>
): Promise<{ roomId?: string; room?: Room; error?: string }> {
  const res = await fetchWithTimeout(`${API_BASE}/.netlify/functions/rooms`, {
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
