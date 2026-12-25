import type { Level } from "../../../shared/types";

export const XP_STORAGE_KEY = "wavelord_xp_progress_v1";
export const XP_UPDATED_EVENT = "wavelord:xp-updated";
export const TOTAL_DEVICES_COUNT = 17;

export interface PhotoCheckHistoryItem {
  id: string;
  date: string;
  thumbnail: string;
  itemName: string;
  verdict: "BUY" | "NEGOTIATE" | "DON'T BUY" | "RETAKE";
  score: number;
  tier: "green" | "yellow" | "red";
  ttPriceRange: string;
  summary: string;
}

export interface BadgeDef {
  id: string;
  name: string;
  icon: string;
  desc: string;
  unlocked: boolean;
  progress: string;
}

export const XP_RULES = {
  firstDeviceOpened: 50,
  perDeviceExploded100: 100,
  perDeviceAllLevels: 100,
  all17Exploded: 200,
  perBreakItTest: 150,
  firstPhotoCheck: 200,
  masterBuilder: 500,
  niniteOpened: 50,
  niniteListCopied: 100,
  realGemsOpened: 50,
  perRealGemOpened: 10,
} as const;

export interface XPState {
  firstDeviceOpenedAwarded: boolean;
  firstBreakItAwarded: boolean;
  firstPhotoCheckAwarded: boolean;
  allExplodedBonusAwarded: boolean;
  masterBuilderBonusAwarded: boolean;
  niniteOpenedAwarded?: boolean;
  niniteListCopiedAwarded?: boolean;
  realGemsOpenedAwarded?: boolean;
  realGemsVisitedUrls?: string[];
  exploredDevices: string[];
  exploded100Devices: string[];
  /** deviceId -> levels visited */
  levelsVisited: Record<string, Level[]>;
  /** deviceId values where Break It was tested */
  breakItTested: string[];
  /** IDs of photo checks completed */
  photoChecks: PhotoCheckHistoryItem[];
  scamChecksCount: number;
}

const DEFAULT_STATE: XPState = {
  firstDeviceOpenedAwarded: false,
  firstBreakItAwarded: false,
  firstPhotoCheckAwarded: false,
  allExplodedBonusAwarded: false,
  masterBuilderBonusAwarded: false,
  niniteOpenedAwarded: false,
  niniteListCopiedAwarded: false,
  realGemsOpenedAwarded: false,
  realGemsVisitedUrls: [],
  exploredDevices: [],
  exploded100Devices: [],
  levelsVisited: {},
  breakItTested: [],
  photoChecks: [],
  scamChecksCount: 0,
};

export function loadXPState(): XPState {
  if (typeof window === "undefined") return { ...DEFAULT_STATE };
  try {
    const raw = window.localStorage.getItem(XP_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATE };
    const parsed = JSON.parse(raw) as Partial<XPState>;
    return {
      ...DEFAULT_STATE,
      ...parsed,
      exploredDevices: Array.isArray(parsed.exploredDevices) ? parsed.exploredDevices : [],
      exploded100Devices: Array.isArray(parsed.exploded100Devices) ? parsed.exploded100Devices : [],
      levelsVisited: parsed.levelsVisited && typeof parsed.levelsVisited === "object" ? parsed.levelsVisited : {},
      breakItTested: Array.isArray(parsed.breakItTested) ? parsed.breakItTested : [],
      photoChecks: Array.isArray(parsed.photoChecks) ? parsed.photoChecks.slice(0, 20) : [],
      realGemsVisitedUrls: Array.isArray(parsed.realGemsVisitedUrls) ? parsed.realGemsVisitedUrls : [],
    };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

function saveXPState(state: XPState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(XP_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Fallback if storage quota hits because of thumbnails
    try {
      const slim = {
        ...state,
        photoChecks: state.photoChecks.slice(0, 8).map((c) => ({ ...c, thumbnail: "" })),
      };
      window.localStorage.setItem(XP_STORAGE_KEY, JSON.stringify(slim));
    } catch {
      // Ignore storage error
    }
  }
  window.dispatchEvent(new CustomEvent(XP_UPDATED_EVENT));
}

export function calculateTotalXP(state: XPState): number {
  let xp = 0;
  if (state.firstDeviceOpenedAwarded) xp += XP_RULES.firstDeviceOpened;
  xp += state.exploded100Devices.length * XP_RULES.perDeviceExploded100;

  let allLevelsCount = 0;
  for (const levels of Object.values(state.levelsVisited)) {
    if (levels.includes("beginner") && levels.includes("intermediate") && levels.includes("expert")) {
      allLevelsCount++;
    }
  }
  xp += allLevelsCount * XP_RULES.perDeviceAllLevels;

  if (state.allExplodedBonusAwarded) xp += XP_RULES.all17Exploded;
  xp += state.breakItTested.length * XP_RULES.perBreakItTest;
  if (state.firstPhotoCheckAwarded) xp += XP_RULES.firstPhotoCheck;
  if (state.niniteOpenedAwarded) xp += XP_RULES.niniteOpened;
  if (state.niniteListCopiedAwarded) xp += XP_RULES.niniteListCopied;
  if (state.realGemsOpenedAwarded) xp += XP_RULES.realGemsOpened;
  xp += Math.min(28, (state.realGemsVisitedUrls || []).length) * XP_RULES.perRealGemOpened;
  if (state.masterBuilderBonusAwarded) xp += XP_RULES.masterBuilder;
  return xp;
}

export function getXPLevelInfo(xp: number): { level: number; title: string; nextLevelXP: number; pct: number } {
  const tiers = [
    { min: 0, max: 300, level: 1, title: "Curious Tech Rookie" },
    { min: 300, max: 800, level: 2, title: "Smart Buyer" },
    { min: 800, max: 1600, level: 3, title: "Hardware Explorer" },
    { min: 1600, max: 2800, level: 4, title: "Teardown Specialist" },
    { min: 2800, max: 4500, level: 5, title: "Wavelord Tech Pro" },
    { min: 4500, max: 6600, level: 6, title: "Master Builder" },
  ];
  for (const t of tiers) {
    if (xp < t.max) {
      return {
        level: t.level,
        title: t.title,
        nextLevelXP: t.max,
        pct: Math.max(2, Math.min(100, Math.round(((xp - t.min) / (t.max - t.min)) * 100))),
      };
    }
  }
  return { level: 7, title: "Wavelord Legend", nextLevelXP: xp, pct: 100 };
}

export function getBadges(state: XPState): BadgeDef[] {
  const explored = state.exploredDevices.length;
  const exploded = state.exploded100Devices.length;
  const broken = state.breakItTested.length;
  const photos = state.photoChecks.length;
  const masterUnlocked = state.masterBuilderBonusAwarded || (exploded >= TOTAL_DEVICES_COUNT && broken >= TOTAL_DEVICES_COUNT);

  return [
    {
      id: "explorer",
      name: "Explorer",
      icon: "🧭",
      desc: "Open and inspect your first 3D device.",
      unlocked: explored >= 1,
      progress: `${Math.min(explored, 1)} / 1`,
    },
    {
      id: "disassembler",
      name: "Disassembler",
      icon: "🛠️",
      desc: "Explode 5 different devices to 100%.",
      unlocked: exploded >= 5,
      progress: `${Math.min(exploded, 5)} / 5`,
    },
    {
      id: "breaker",
      name: "Breaker",
      icon: "⚡",
      desc: "Run Break It Mode on 5 devices.",
      unlocked: broken >= 5,
      progress: `${Math.min(broken, 5)} / 5`,
    },
    {
      id: "smart-buyer",
      name: "Smart Buyer",
      icon: "🛡️",
      desc: "Check a listing with Scam Detector or inspect a Photo.",
      unlocked: state.scamChecksCount >= 1 || photos >= 1,
      progress: state.scamChecksCount >= 1 || photos >= 1 ? "1 / 1" : "0 / 1",
    },
    {
      id: "photo-detective",
      name: "Photo Detective",
      icon: "📸",
      desc: "Use Ask Buddy by Photo to analyze hardware.",
      unlocked: photos >= 1,
      progress: `${Math.min(photos, 1)} / 1`,
    },
    {
      id: "master-builder",
      name: "Master Builder",
      icon: "🏆",
      desc: "Explode all 17 devices AND test Break It on all 17.",
      unlocked: masterUnlocked,
      progress: `${exploded}/${TOTAL_DEVICES_COUNT} Exploded • ${broken}/${TOTAL_DEVICES_COUNT} Tested`,
    },
    {
      id: "ninite-expert",
      name: "1-Click Setup Pro",
      icon: "⚡",
      desc: "Open Ninite Setup & copy your custom laptop pack.",
      unlocked: !!state.niniteListCopiedAwarded,
      progress: state.niniteListCopiedAwarded ? "1 / 1" : state.niniteOpenedAwarded ? "Pack Opened" : "0 / 1",
    },
    {
      id: "gem-hunter",
      name: "Real Gems Explorer",
      icon: "💎",
      desc: "Explore 10+ secret websites from Real Gems.",
      unlocked: (state.realGemsVisitedUrls?.length || 0) >= 10,
      progress: `${Math.min(28, state.realGemsVisitedUrls?.length || 0)} / 28 Gems`,
    },
  ];
}

function maybeAwardGrandBonuses(state: XPState): string[] {
  const toasts: string[] = [];
  if (!state.allExplodedBonusAwarded && state.exploded100Devices.length >= TOTAL_DEVICES_COUNT) {
    state.allExplodedBonusAwarded = true;
    toasts.push(`+${XP_RULES.all17Exploded} XP — All 17 Devices Exploded!`);
  }
  if (
    !state.masterBuilderBonusAwarded &&
    state.exploded100Devices.length >= TOTAL_DEVICES_COUNT &&
    state.breakItTested.length >= TOTAL_DEVICES_COUNT
  ) {
    state.masterBuilderBonusAwarded = true;
    toasts.push(`+${XP_RULES.masterBuilder} XP — Master Builder Unlocked!`);
  }
  return toasts;
}

export function recordDeviceOpened(deviceId: string): string[] {
  const state = loadXPState();
  const messages: string[] = [];
  let changed = false;

  if (!state.exploredDevices.includes(deviceId)) {
    state.exploredDevices.push(deviceId);
    changed = true;
  }
  if (!state.firstDeviceOpenedAwarded) {
    state.firstDeviceOpenedAwarded = true;
    messages.push(`+${XP_RULES.firstDeviceOpened} XP — First Device Opened!`);
    changed = true;
  }
  if (changed) saveXPState(state);
  return messages;
}

export function recordDeviceExploded100(deviceId: string): string[] {
  const state = loadXPState();
  if (state.exploded100Devices.includes(deviceId)) return [];
  state.exploded100Devices.push(deviceId);
  const messages = [`+${XP_RULES.perDeviceExploded100} XP — Device Disassembled 100%!`];
  messages.push(...maybeAwardGrandBonuses(state));
  saveXPState(state);
  return messages;
}

export function recordLevelVisited(deviceId: string, level: Level): string[] {
  const state = loadXPState();
  const current = state.levelsVisited[deviceId] || [];
  if (current.includes(level)) return [];
  const next = [...current, level];
  state.levelsVisited[deviceId] = next;
  const messages: string[] = [];
  if (next.includes("beginner") && next.includes("intermediate") && next.includes("expert")) {
    messages.push(`+${XP_RULES.perDeviceAllLevels} XP — All 3 Learning Levels Completed!`);
  }
  saveXPState(state);
  return messages;
}

export function recordBreakItTested(deviceId: string): string[] {
  const state = loadXPState();
  if (state.breakItTested.includes(deviceId)) return [];
  state.breakItTested.push(deviceId);
  const messages = [`+${XP_RULES.perBreakItTest} XP — Break It Test Complete!`];
  if (!state.firstBreakItAwarded) {
    state.firstBreakItAwarded = true;
  }
  if (state.breakItTested.length === 5) {
    messages.push("Badge Unlocked: Breaker!");
  }
  messages.push(...maybeAwardGrandBonuses(state));
  saveXPState(state);
  return messages;
}

export function recordPhotoCheck(entry: Omit<PhotoCheckHistoryItem, "id" | "date">): string[] {
  const state = loadXPState();
  const item: PhotoCheckHistoryItem = {
    ...entry,
    id: `chk_${Date.now()}`,
    date: new Date().toLocaleDateString("en-TT", { month: "short", day: "numeric", year: "numeric" }),
  };
  state.photoChecks = [item, ...state.photoChecks].slice(0, 20);
  const messages: string[] = [];
  if (!state.firstPhotoCheckAwarded) {
    state.firstPhotoCheckAwarded = true;
    messages.push(`+${XP_RULES.firstPhotoCheck} XP — Photo Detective Badge Unlocked!`);
  }
  saveXPState(state);
  return messages;
}

export function recordScamCheck(): void {
  const state = loadXPState();
  state.scamChecksCount = (state.scamChecksCount || 0) + 1;
  saveXPState(state);
}

export function recordNiniteOpened(): string[] {
  const state = loadXPState();
  if (state.niniteOpenedAwarded) return [];
  state.niniteOpenedAwarded = true;
  const messages = [`+${XP_RULES.niniteOpened} XP — Ninite Setup Pack Discovered!`];
  saveXPState(state);
  return messages;
}

export function recordNiniteListCopied(): string[] {
  const state = loadXPState();
  if (state.niniteListCopiedAwarded) return [];
  state.niniteListCopiedAwarded = true;
  const messages = [
    `+${XP_RULES.niniteListCopied} XP — Ninite Custom Pack Copied!`,
    "Badge Unlocked: 1-Click Setup Pro!",
  ];
  saveXPState(state);
  return messages;
}

export function recordRealGemsOpened(): string[] {
  const state = loadXPState();
  if (state.realGemsOpenedAwarded) return [];
  state.realGemsOpenedAwarded = true;
  const messages = [`+${XP_RULES.realGemsOpened} XP — Real Gems Unlocked!`];
  saveXPState(state);
  return messages;
}

export function recordRealGemWebsiteOpened(gemId: string, gemName: string): string[] {
  const state = loadXPState();
  const list = Array.isArray(state.realGemsVisitedUrls) ? state.realGemsVisitedUrls : [];
  if (list.includes(gemId) || list.length >= 28) return [];
  const next = [...list, gemId];
  state.realGemsVisitedUrls = next;
  const messages = [`+${XP_RULES.perRealGemOpened} XP — Opened ${gemName} (${next.length}/28)`];
  if (next.length === 10) {
    messages.push("Badge Unlocked: Real Gems Explorer!");
  }
  saveXPState(state);
  return messages;
}

export function getDevicesExploredCount(state: XPState): number {
  return state.exploredDevices.length;
}
