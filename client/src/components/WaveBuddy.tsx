import { useCallback, useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import type { Level } from "../../../shared/types";
import { askAI, isCapacitor, type ChatHistoryItem } from "../lib/api";
import { isSpeechSupported, speakText } from "../lib/speech";
import WaveLogo, { OFFICIAL_W_LOGO_PNG } from "./WaveLogo";

const FAB_POS_KEY = "wavelordtech_fab_pos";
const BUDDY_STATE_KEY = "wavelordtech_buddy_state";
const DRAG_THRESHOLD_PX = 12;
const JUST_DRAGGED_COOLDOWN_MS = 250;
const LONG_PRESS_MS = 520;
const FAB_SIZE = 56;
const EDGE_MARGIN = 10;

type FabPos = { x: number; y: number };
export type BuddyPersistState = "visible" | "hidden" | "minimized";

type BrowserSpeechRecognition = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results?: ArrayLike<ArrayLike<{ transcript?: string }>> }) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
};

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

const OFFLINE_REPLIES: { keys: string[]; reply: string }[] = [
  {
    keys: ["slow", "lag", "freeze", "frozen"],
    reply:
      "Slow or lagging? 1) Restart once cleanly. 2) Press Ctrl+Shift+Esc > Task Manager > sort by CPU & Memory to close heavy tabs/apps. 3) Keep 15%+ storage free and disable heavy Startup apps.",
  },
  {
    keys: ["battery", "drain", "charge", "power"],
    reply:
      "Battery draining fast? Lower screen brightness to 50%, turn on Battery Saver, and check Battery Usage in Settings. On Windows laptops, run `powercfg /batteryreport` to check battery wear.",
  },
  {
    keys: ["disk", "storage", "full", "space"],
    reply:
      "Storage full? Empty Recycle Bin / Photos Trash (deleted photos sit 30 days!), clear Downloads, and run Settings > System > Storage > Temporary files. On phones, clear cache (not Data) on video/social apps.",
  },
  {
    keys: ["wifi", "wi-fi", "internet", "network", "dns", "router"],
    reply:
      "Wi-Fi or internet down? Unplug BOTH modem & router for 30s (modem back in first for 2 min, then router). On Windows, run `ipconfig /flushdns` and disable stuck VPNs.",
  },
  {
    keys: ["overheat", "hot", "heat", "fan", "loud"],
    reply:
      "Overheating or loud fan? Move laptops onto a hard flat desk (never beds/blankets!), dust vents with canned air, and close background games. For hot phones, remove the case and cool in shade — never use a freezer!",
  },
  {
    keys: ["virus", "malware", "popup", "pop-up", "scam", "hack"],
    reply:
      "Scary virus pop-up? NEVER call the number on the screen! Force-close your browser (Ctrl+Shift+Esc > End task), do NOT restore tabs, remove shady browser notifications/extensions, and run Microsoft Defender Offline scan.",
  },
  {
    keys: ["sound", "audio", "speaker", "mic", "microphone", "volume"],
    reply:
      "No sound or mic? Click the speaker icon near the clock > select your real Speakers/Headset (not a monitor!), check Settings > Privacy > Microphone is ON, or restart Windows Audio.",
  },
  {
    keys: ["screen", "black", "display", "monitor", "flicker"],
    reply:
      "Black screen or flicker? On Windows, press Win + Ctrl + Shift + B to safely reset your graphics driver! Check that monitor cables are plugged into the GPU ports on desktops.",
  },
  {
    keys: ["bluetooth", "earbud", "airpod", "printer"],
    reply:
      "Bluetooth or Printer issue? Forget/unpair and re-pair fresh. For 'Printer Offline', confirm printer and PC are on the exact same Wi-Fi (not Guest) and restart the Print Spooler.",
  },
  {
    keys: ["hello", "hi", "hey", "help"],
    reply:
      "Hey! I'm Wave Buddy. Tap any quick chip below or tell me what's wrong: slow, battery, disk, WiFi, overheating, virus, sound, or black screen!",
  },
];

const QUICK_TOPICS = ["Slow PC", "Battery", "Disk", "WiFi", "Overheating", "Virus", "Sound", "Screen"];

export function matchWaveBuddyOffline(text: string): string {
  const q = text.toLowerCase();
  const found = OFFLINE_REPLIES.find((r) => r.keys.some((k) => q.includes(k)));
  return found
    ? found.reply
    : "Got it! Try keywords like 'slow', 'battery', 'disk', 'wifi', 'overheating', 'virus', 'sound', or 'black screen' — or open our Fix Library for 36+ step-by-step guides.";
}

function getDefaultFabPos(is3DView: boolean): FabPos {
  if (typeof window === "undefined") return { x: 280, y: 520 };
  const bottomOffset = is3DView ? 140 : 88;
  return {
    x: Math.max(EDGE_MARGIN, window.innerWidth - FAB_SIZE - 14),
    y: Math.max(70, window.innerHeight - FAB_SIZE - bottomOffset),
  };
}

function clampFabPos(pos: FabPos): FabPos {
  if (typeof window === "undefined") return pos;
  const maxX = Math.max(EDGE_MARGIN, window.innerWidth - FAB_SIZE - EDGE_MARGIN);
  const maxY = Math.max(EDGE_MARGIN, window.innerHeight - FAB_SIZE - 84);
  return {
    x: Math.min(Math.max(pos.x, EDGE_MARGIN), maxX),
    y: Math.min(Math.max(pos.y, EDGE_MARGIN), maxY),
  };
}

function loadSavedFabPos(is3DView: boolean): FabPos {
  try {
    const raw = window.localStorage.getItem(FAB_POS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<FabPos>;
      if (typeof parsed.x === "number" && typeof parsed.y === "number") {
        return clampFabPos({ x: parsed.x, y: parsed.y });
      }
    }
  } catch {
    // Ignore storage read issues
  }
  return getDefaultFabPos(is3DView);
}

function loadInitialBuddyState(): BuddyPersistState {
  try {
    const raw = window.localStorage.getItem(BUDDY_STATE_KEY);
    if (raw === "hidden" || raw === "minimized" || raw === "visible") return raw;
  } catch {
    // Ignore storage issues
  }
  return "visible";
}

function saveBuddyState(state: BuddyPersistState) {
  try {
    window.localStorage.setItem(BUDDY_STATE_KEY, state);
  } catch {
    // Ignore storage issues
  }
}

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export default function WaveBuddy({
  level = "beginner",
  is3DView = false,
  buddyVisible,
  onBuddyVisibilityChange,
}: {
  level?: Level;
  is3DView?: boolean;
  buddyVisible?: boolean;
  onBuddyVisibilityChange?: (visible: boolean) => void;
}) {
  const [initialState] = useState<BuddyPersistState>(() => loadInitialBuddyState());
  const [panelOpen, setPanelOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [closeConfirmOpen, setCloseConfirmOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(initialState === "minimized");
  const [localVisible, setLocalVisible] = useState(initialState !== "hidden");
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const [fabPos, setFabPos] = useState<FabPos>(() => loadSavedFabPos(is3DView));
  const [hasCustomPos, setHasCustomPos] = useState(() => {
    try {
      return Boolean(window.localStorage.getItem(FAB_POS_KEY));
    } catch {
      return false;
    }
  });
  const [messages, setMessages] = useState<{ from: "you" | "buddy"; text: string }[]>([
    {
      from: "buddy",
      text: "Yo! I'm Wave Buddy. Ask me anything right here — works offline & online.",
    },
  ]);

  const isVisible = buddyVisible ?? localVisible;

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const longPressFiredRef = useRef(false);
  const dragRef = useRef({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
    lastDragEnd: 0,
  });
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const isMinimizedRef = useRef(isMinimized);
  const panelOpenRef = useRef(panelOpen);
  const menuOpenRef = useRef(menuOpen);

  useEffect(() => {
    isMinimizedRef.current = isMinimized;
  }, [isMinimized]);
  useEffect(() => {
    panelOpenRef.current = panelOpen;
  }, [panelOpen]);
  useEffect(() => {
    menuOpenRef.current = menuOpen;
  }, [menuOpen]);

  useEffect(() => {
    document.body.classList.toggle("is-minimized", isMinimized);
    const nextState: BuddyPersistState = isMinimized
      ? "minimized"
      : isVisible
        ? "visible"
        : "hidden";
    saveBuddyState(nextState);
    return () => {
      document.body.classList.remove("is-minimized");
    };
  }, [isMinimized, isVisible]);

  useEffect(() => {
    if (!hasCustomPos) {
      setFabPos(getDefaultFabPos(is3DView));
    } else {
      setFabPos((prev) => clampFabPos(prev));
    }
  }, [is3DView, hasCustomPos]);

  useEffect(() => {
    const onResize = () => {
      setFabPos((prev) => clampFabPos(prev));
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy, panelOpen]);

  const clearLongPress = useCallback(() => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }, []);

  const stopVoice = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore stop errors
    }
    recognitionRef.current = null;
    setListening(false);
  }, []);

  const setVisibility = useCallback(
    (visible: boolean) => {
      setLocalVisible(visible);
      onBuddyVisibilityChange?.(visible);
      if (!visible) {
        setMenuOpen(false);
        setPanelOpen(false);
        setCloseConfirmOpen(false);
      }
      saveBuddyState(isMinimizedRef.current ? "minimized" : visible ? "visible" : "hidden");
    },
    [onBuddyVisibilityChange]
  );

  const buddyOpen = useCallback(() => {
    setVisibility(true);
    setMenuOpen(false);
    setCloseConfirmOpen(false);
    setPanelOpen(true);
  }, [setVisibility]);

  const buddyClose = useCallback(() => {
    stopVoice();
    setPanelOpen(false);
  }, [stopVoice]);

  const closeBuddyMenu = useCallback(() => {
    setMenuOpen(false);
  }, []);

  const openBuddyMenu = useCallback(() => {
    setPanelOpen(false);
    setCloseConfirmOpen(false);
    setMenuOpen(true);
  }, []);

  // State A -> State B (explicitly invoked from menu button or header minimize icon)
  const minimizeToBubble = useCallback(() => {
    buddyClose();
    closeBuddyMenu();
    setCloseConfirmOpen(false);
    setVisibility(true);
    if (isCapacitor() && window.AndroidBridge?.minimizeToBubble) {
      try {
        const handled = window.AndroidBridge.minimizeToBubble();
        if (handled !== false) {
          saveBuddyState("minimized");
          return;
        }
      } catch {
        // Fallback to web minimize
      }
    }
    setIsMinimized(true);
    saveBuddyState("minimized");
  }, [buddyClose, closeBuddyMenu, setVisibility]);

  const restoreFromMinimized = useCallback(
    (openAI = false) => {
      setIsMinimized(false);
      setCloseConfirmOpen(false);
      closeBuddyMenu();
      saveBuddyState(isVisible ? "visible" : "hidden");
      if (openAI) {
        buddyOpen();
      }
    },
    [buddyOpen, closeBuddyMenu, isVisible]
  );

  const confirmCloseApp = useCallback(() => {
    setCloseConfirmOpen(false);
    closeBuddyMenu();
    if (isCapacitor() && window.AndroidBridge?.exitApp) {
      try {
        saveBuddyState("visible");
        window.AndroidBridge.exitApp();
        return;
      } catch {
        // Fallback below
      }
    }
    setIsMinimized(false);
    buddyClose();
    saveBuddyState("visible");
  }, [buddyClose, closeBuddyMenu]);

  useEffect(() => {
    const onOpen = () => buddyOpen();
    window.addEventListener("wavelord:open-wavebuddy", onOpen);
    window.buddyOpen = buddyOpen;
    window.minimizeToBubble = minimizeToBubble;
    window.leaveApp = () => {
      setCloseConfirmOpen(true);
      setMenuOpen(false);
    };
    return () => {
      window.removeEventListener("wavelord:open-wavebuddy", onOpen);
      clearLongPress();
    };
  }, [buddyOpen, minimizeToBubble, clearLongPress]);

  const send = useCallback(
    async (overrideText?: string) => {
      const raw = (overrideText ?? input).trim();
      if (!raw || busy) return;
      setVoiceNote(null);

      const nextHistory: ChatHistoryItem[] = [
        ...messages.map((m) => ({
          role: (m.from === "you" ? "user" : "assistant") as "user" | "assistant",
          content: m.text,
        })),
        { role: "user" as const, content: raw },
      ].slice(-12);

      setMessages((m) => [...m, { from: "you", text: raw }]);
      if (!overrideText) setInput("");

      const offlineReply = matchWaveBuddyOffline(raw);
      const hasDirectKeyword = OFFLINE_REPLIES.some((r) =>
        r.keys.some((k) => raw.toLowerCase().includes(k))
      );

      if (!isMinimizedRef.current && hasDirectKeyword) {
        setMessages((m) => [...m, { from: "buddy", text: offlineReply }]);
        return;
      }

      setBusy(true);
      try {
        const res = await askAI(raw, level, {
          mode: isMinimizedRef.current ? "general" : "tech",
          messages: nextHistory,
        });
        setMessages((m) => [...m, { from: "buddy", text: res.reply }]);
      } catch {
        setMessages((m) => [
          ...m,
          {
            from: "buddy",
            text: isMinimizedRef.current
              ? "Could not reach AI right now - check internet and try again."
              : offlineReply,
          },
        ]);
      } finally {
        setBusy(false);
      }
    },
    [busy, input, level, messages]
  );

  const handleVoiceTap = useCallback(async () => {
    if (listening) {
      stopVoice();
      return;
    }

    const mediaSupported = Boolean(
      typeof navigator !== "undefined" && navigator.mediaDevices?.getUserMedia
    );
    const SpeechCtor = getSpeechRecognitionCtor();
    const hasNativeAudio =
      window.AndroidBridge?.hasAudioPermission
        ? Boolean(window.AndroidBridge.hasAudioPermission())
        : null;

    if (hasNativeAudio === false && window.AndroidBridge?.requestAudioPermission) {
      window.AndroidBridge.requestAudioPermission();
      setVoiceNote("Mic permission off - tap mic again after allowing, or type instead");
      return;
    }

    if (!SpeechCtor) {
      setVoiceNote("Voice not supported on this device - type instead");
      return;
    }

    if (mediaSupported) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((t) => t.stop());
      } catch {
        setVoiceNote("Mic denied - tap mic again to allow, or type instead");
        return;
      }
    }

    try {
      const rec = new SpeechCtor();
      rec.lang = "en-US";
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      recognitionRef.current = rec;
      setVoiceNote("Listening...");
      setListening(true);

      rec.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim() || "";
        setListening(false);
        recognitionRef.current = null;
        if (!transcript) {
          setVoiceNote("Didn't hear that - try again");
          return;
        }
        setVoiceNote(null);
        void send(transcript);
      };
      rec.onerror = (event) => {
        const err = event.error || "";
        setListening(false);
        recognitionRef.current = null;
        if (err === "not-allowed" || err === "service-not-allowed") {
          setVoiceNote("Mic denied - tap mic again to allow, or type instead");
        } else if (err === "no-speech") {
          setVoiceNote("Didn't hear that - try again");
        } else {
          setVoiceNote("Voice not supported on this device - type instead");
        }
      };
      rec.onend = () => {
        setListening(false);
        recognitionRef.current = null;
      };
      rec.start();
    } catch {
      setListening(false);
      recognitionRef.current = null;
      setVoiceNote("Voice not supported on this device - type instead");
    }
  }, [listening, send, stopVoice]);

  const handleFabPointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    dragRef.current.active = true;
    dragRef.current.moved = false;
    dragRef.current.startX = e.clientX;
    dragRef.current.startY = e.clientY;
    dragRef.current.origX = fabPos.x;
    dragRef.current.origY = fabPos.y;
    longPressFiredRef.current = false;
    clearLongPress();

    // Long-press in minimized state also opens the 3-option menu
    if (isMinimizedRef.current) {
      longPressTimerRef.current = window.setTimeout(() => {
        if (dragRef.current.active && !dragRef.current.moved) {
          longPressFiredRef.current = true;
          openBuddyMenu();
        }
      }, LONG_PRESS_MS);
    }

    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleFabPointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (!dragRef.current.moved && (Math.abs(dx) > DRAG_THRESHOLD_PX || Math.abs(dy) > DRAG_THRESHOLD_PX)) {
      dragRef.current.moved = true;
      clearLongPress();
    }
    if (dragRef.current.moved) {
      setFabPos(clampFabPos({ x: dragRef.current.origX + dx, y: dragRef.current.origY + dy }));
    }
  };

  const handleFabPointerUp = (e: ReactPointerEvent<HTMLButtonElement>) => {
    clearLongPress();
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (dragRef.current.moved) {
      dragRef.current.lastDragEnd = Date.now();
      const center = fabPos.x + FAB_SIZE / 2;
      const snappedX =
        center < window.innerWidth / 2
          ? EDGE_MARGIN
          : Math.max(EDGE_MARGIN, window.innerWidth - FAB_SIZE - EDGE_MARGIN);
      const snapped = clampFabPos({ x: snappedX, y: fabPos.y });
      setFabPos(snapped);
      setHasCustomPos(true);
      try {
        window.localStorage.setItem(FAB_POS_KEY, JSON.stringify(snapped));
      } catch {
        // Ignore storage write errors
      }
      return;
    }

    if (longPressFiredRef.current) {
      longPressFiredRef.current = false;
      return;
    }

    if (Date.now() - dragRef.current.lastDragEnd < JUST_DRAGGED_COOLDOWN_MS) {
      return;
    }

    // NEVER close or minimize app on single tap. Single tap ALWAYS toggles the menu only!
    if (panelOpenRef.current) {
      buddyClose();
    } else if (menuOpenRef.current) {
      closeBuddyMenu();
    } else {
      openBuddyMenu();
    }
  };

  // If hidden for this session (and not minimized), render nothing until "Show Buddy" in Settings
  if (!isVisible && !isMinimized) {
    return null;
  }

  return (
    <>
      {/* Tap-outside backdrop to dismiss menu without closing app */}
      {menuOpen && (
        <div
          className="no-print buddy-backdrop"
          aria-hidden="true"
          onClick={closeBuddyMenu}
        />
      )}

      {/* Dark #1C1C22 Context Menu — State A (2 options) / State B (3 options) */}
      {menuOpen && (
        <div
          id="buddyMenu"
          className="no-print buddy-menu"
          role="dialog"
          aria-label="Wave Buddy menu"
        >
          <div className="buddy-menu-header">
            <div style={{ display: "flex", alignItems: "center", gap: 8, flex: 1, minWidth: 0 }}>
              <WaveLogo size={26} framed={false} round />
              <span className="buddy-menu-title">Wave Buddy</span>
            </div>
            <button
              type="button"
              className="buddy-icon-btn"
              onClick={closeBuddyMenu}
              aria-label="Close Wave Buddy menu"
            >
              ✕
            </button>
          </div>

          {!isMinimized ? (
            <>
              <button
                type="button"
                className="buddy-menu-btn"
                onClick={minimizeToBubble}
              >
                Minimize App
              </button>
              <button
                type="button"
                className="buddy-menu-btn"
                onClick={() => {
                  closeBuddyMenu();
                  buddyOpen();
                }}
              >
                Talk to AI
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="buddy-menu-btn"
                onClick={() => restoreFromMinimized(false)}
              >
                Return to App
              </button>
              <button
                type="button"
                className="buddy-menu-btn"
                onClick={() => {
                  closeBuddyMenu();
                  buddyOpen();
                }}
              >
                Talk to AI
              </button>
              <button
                type="button"
                className="buddy-menu-btn buddy-menu-btn-danger"
                onClick={() => {
                  closeBuddyMenu();
                  setCloseConfirmOpen(true);
                }}
              >
                Close App
              </button>
            </>
          )}
        </div>
      )}

      {/* Close App Confirmation Modal (ONLY reachable from Minimized menu) */}
      {closeConfirmOpen && (
        <div
          className="no-print buddy-confirm-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm close Wavelord-Tech"
          onClick={() => setCloseConfirmOpen(false)}
        >
          <div className="buddy-confirm-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <WaveLogo size={30} framed={false} round />
              <strong style={{ color: "#ffffff", fontSize: 18 }}>Close Wavelord-Tech?</strong>
            </div>
            <p style={{ margin: 0, fontSize: 13.5, color: "#B5B5C2" }}>
              Tap Yes to close the app or No to keep Wave Buddy floating.
            </p>
            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
              <button
                type="button"
                className="buddy-confirm-no"
                onClick={() => setCloseConfirmOpen(false)}
              >
                No
              </button>
              <button
                type="button"
                className="buddy-confirm-yes"
                onClick={confirmCloseApp}
              >
                Yes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Mini-Chat Panel */}
      {panelOpen && (
        <div
          id="buddyPanel"
          className="no-print buddy-panel"
          role="dialog"
          aria-label="Wave Buddy AI chat"
        >
          <div className="buddy-panel-header">
            <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
              {isMinimized && (
                <button
                  type="button"
                  className="buddy-icon-btn"
                  onClick={() => {
                    buddyClose();
                    openBuddyMenu();
                  }}
                  aria-label="Back to Wave Buddy menu"
                >
                  ←
                </button>
              )}
              <WaveLogo size={24} framed={false} round />
              <strong
                style={{
                  color: "#ffffff",
                  fontSize: 15,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                Wave Buddy - Talk to AI
              </strong>
            </div>
            <button
              type="button"
              className="buddy-icon-btn"
              onClick={buddyClose}
              aria-label="Close Wave Buddy chat"
            >
              ✕
            </button>
          </div>

          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8, flexShrink: 0 }}>
            <button
              type="button"
              className="buddy-chip"
              style={{ borderColor: "#00F0FF", color: "#99F6FF" }}
              onClick={() => window.dispatchEvent(new CustomEvent("wavelord:open-photo-check"))}
            >
              📸 Ask by Photo
            </button>
            {isSpeechSupported() && (
              <button
                type="button"
                className="buddy-chip"
                onClick={() => {
                  const last = [...messages].reverse().find((m) => m.from === "buddy");
                  if (last) speakText(last.text);
                }}
              >
                🔊 Read Reply
              </button>
            )}
            {QUICK_TOPICS.map((topic) => (
              <button
                key={topic}
                type="button"
                className="buddy-chip"
                onClick={() => send(topic)}
              >
                {topic}
              </button>
            ))}
          </div>

          <div className="buddy-messages">
            {messages.map((m, i) => (
              <div
                key={i}
                style={{
                  display: "flex",
                  justifyContent: m.from === "you" ? "flex-end" : "flex-start",
                  minWidth: 0,
                }}
              >
                <span
                  className={m.from === "you" ? "buddy-msg buddy-msg-user" : "buddy-msg buddy-msg-bot"}
                >
                  {m.text}
                </span>
              </div>
            ))}
            {busy && <div style={{ fontSize: 12.5, color: "#B5B5C2" }}>Thinking...</div>}
            <div ref={messagesEndRef} />
          </div>

          {voiceNote && (
            <div style={{ fontSize: 12, color: "#9bf7ff", marginBottom: 6, flexShrink: 0 }}>
              {voiceNote}
            </div>
          )}

          <div style={{ display: "flex", gap: 8, alignItems: "center", flexShrink: 0 }}>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && send()}
              placeholder="Ask Wave Buddy anything..."
              className="buddy-input"
            />
            <button
              type="button"
              onClick={handleVoiceTap}
              className="buddy-mic-btn"
              aria-label={listening ? "Stop voice input" : "Start voice input"}
              title={listening ? "Stop listening" : "Speak to Wave Buddy"}
            >
              {listening ? "■" : "🎙"}
            </button>
            <button
              type="button"
              onClick={() => send()}
              className="buddy-send-btn"
              disabled={busy}
            >
              Send
            </button>
          </div>
        </div>
      )}

      {/* Draggable 56px Official W-Logo Bubble + Session-Only Hide X badge (in-app state only) */}
      <div
        className="no-print buddy-fab-wrap"
        style={{ left: fabPos.x, top: fabPos.y }}
      >
        <button
          id="buddyFab"
          type="button"
          className="buddy-fab"
          aria-label="Open Wave Buddy menu"
          title={isMinimized ? "Tap or hold for Wave Buddy menu" : "Tap for Wave Buddy menu"}
          onPointerDown={handleFabPointerDown}
          onPointerMove={handleFabPointerMove}
          onPointerUp={handleFabPointerUp}
          onPointerCancel={handleFabPointerUp}
          onContextMenu={(e) => e.preventDefault()}
        >
          <img
            src={OFFICIAL_W_LOGO_PNG}
            alt="Wavelord Tech W Logo"
            className="buddy-fab-img"
            draggable={false}
          />
        </button>
      </div>
    </>
  );
}
