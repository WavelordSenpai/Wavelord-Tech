import { useEffect, useState } from "react";
import type { Room } from "../../../shared/types";
import {
  addRoomItem,
  createRoom as apiCreateRoom,
  getRoom as apiGetRoom,
  joinRoom as apiJoinRoom,
  toggleRoomItem,
  updateRoomNote,
} from "../lib/api";

const LOCAL_ROOM_PREFIX = "wavelord_room_";

export default function TogetherPage({ onBack }: { onBack: () => void }) {
  const [name, setName] = useState("Tech Helper");
  const [roomInput, setRoomInput] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return (params.get("room") || "").toUpperCase();
  });
  const [room, setRoom] = useState<Room | null>(null);
  const [newTask, setNewTask] = useState("");
  const [noteDraft, setNoteDraft] = useState("");
  const [loading, setLoading] = useState(false);
  const [copiedType, setCopiedType] = useState<"code" | "link" | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const saveLocalFallback = (nextRoom: Room) => {
    try {
      localStorage.setItem(`${LOCAL_ROOM_PREFIX}${nextRoom.id}`, JSON.stringify(nextRoom));
    } catch {
      // Ignore
    }
  };

  const loadLocalFallback = (code: string): Room | null => {
    try {
      const raw = localStorage.getItem(`${LOCAL_ROOM_PREFIX}${code}`);
      return raw ? (JSON.parse(raw) as Room) : null;
    } catch {
      return null;
    }
  };

  const applyRoom = (next: Room) => {
    setRoom(next);
    setRoomInput(next.id);
    setNoteDraft(next.notes);
    saveLocalFallback(next);
    window.history.replaceState(null, "", `?room=${next.id}`);
  };

  // Auto-join if ?room=CODE was in URL on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = (params.get("room") || "").trim().toUpperCase();
    if (code) {
      handleJoin(code);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Poll active room every 3 seconds so members see synced changes
  useEffect(() => {
    if (!room?.id) return;
    const timer = setInterval(async () => {
      try {
        const res = await apiGetRoom(room.id);
        if (res.room) {
          setRoom(res.room);
          saveLocalFallback(res.room);
        }
      } catch {
        // Keep current local state silently if offline
      }
    }, 3000);
    return () => clearInterval(timer);
  }, [room?.id]);

  const handleCreate = async () => {
    setLoading(true);
    setStatusMsg(null);
    const cleanName = name.trim() || "Host";
    try {
      const res = await apiCreateRoom(cleanName);
      if (res.room) {
        applyRoom(res.room);
        setStatusMsg(`Room ${res.room.id} created! Share the code below.`);
      }
    } catch {
      // Offline fallback room creation
      const id = Math.random().toString(36).slice(2, 8).toUpperCase();
      const offlineRoom: Room = {
        id,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        members: [cleanName],
        checklist: [
          { id: "chk-1", text: "1. Verify CPU, RAM & OS specs", done: false },
          { id: "chk-2", text: "2. Check drive free space & SMART health", done: false },
          { id: "chk-3", text: "3. Sort Task Manager by CPU & Memory", done: false },
          { id: "chk-4", text: "4. Disable heavy Startup apps", done: false },
          { id: "chk-5", text: "5. Clear temp files, Recycle Bin & cache", done: false },
          { id: "chk-6", text: "6. Install OS & driver updates", done: false },
        ],
        notes: "",
      };
      applyRoom(offlineRoom);
      setStatusMsg(`Created local room ${id} (offline mode).`);
    } finally {
      setLoading(false);
    }
  };

  const handleJoin = async (overrideCode?: string) => {
    const code = (overrideCode ?? roomInput).trim().toUpperCase();
    if (!code) {
      setStatusMsg("Enter a 6-character room code first.");
      return;
    }
    setLoading(true);
    setStatusMsg(null);
    const cleanName = name.trim() || "Guest";
    try {
      const res = await apiJoinRoom(code, cleanName);
      if (res.room) {
        applyRoom(res.room);
        setStatusMsg(`Connected to room ${res.room.id}.`);
      }
    } catch {
      const cached = loadLocalFallback(code);
      if (cached) {
        applyRoom(cached);
        setStatusMsg(`Loaded cached room ${code} (offline mode).`);
      } else {
        setStatusMsg("Could not reach room server. Check your connection or create a new room.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleToggleItem = async (itemId: string) => {
    if (!room) return;
    const cleanName = name.trim() || "Member";
    // Optimistic update
    const optimistic: Room = {
      ...room,
      checklist: room.checklist.map((c) =>
        c.id === itemId ? { ...c, done: !c.done, updatedBy: cleanName } : c
      ),
    };
    setRoom(optimistic);
    saveLocalFallback(optimistic);

    try {
      const res = await toggleRoomItem(room.id, itemId, cleanName);
      if (res.room) applyRoom(res.room);
    } catch {
      // Keep optimistic local update
    }
  };

  const handleAddTask = async () => {
    if (!room || !newTask.trim()) return;
    const text = newTask.trim();
    const cleanName = name.trim() || "Member";
    setNewTask("");
    try {
      const res = await addRoomItem(room.id, text, cleanName);
      if (res.room) applyRoom(res.room);
    } catch {
      const next: Room = {
        ...room,
        checklist: [
          ...room.checklist,
          { id: `chk-${Date.now()}`, text, done: false, updatedBy: cleanName },
        ],
      };
      applyRoom(next);
    }
  };

  const handleSaveNote = async () => {
    if (!room) return;
    try {
      const res = await updateRoomNote(room.id, noteDraft);
      if (res.room) {
        applyRoom(res.room);
        setStatusMsg("Shared note saved & synced.");
      }
    } catch {
      applyRoom({ ...room, notes: noteDraft });
      setStatusMsg("Saved note locally.");
    }
  };

  const copyText = async (value: string, type: "code" | "link") => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 1800);
    } catch {
      setStatusMsg(`Copy manually: ${value}`);
    }
  };

  const doneCount = room ? room.checklist.filter((c) => c.done).length : 0;
  const totalCount = room ? room.checklist.length : 0;

  return (
    <div className="container-page" style={{ display: "grid", gap: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <button type="button" onClick={onBack} className="ghost">
          ← Back to PC Health
        </button>
        {room && (
          <span className="badge badge-green">
            ● Live Sync • Room {room.id}
          </span>
        )}
      </div>

      <section className="card" style={{ display: "grid", gap: 12 }}>
        <div>
          <span className="badge badge-purple">Collaborative Troubleshooting</span>
          <h2 style={{ fontSize: 26, margin: "8px 0 4px" }}>
            Together — <span className="cyber-text">Support Room</span>
          </h2>
          <p style={{ margin: 0, fontSize: 13.5, color: "var(--muted)" }}>
            Create a 6-character room code and share it with a friend, parent, or technician to walk through the checklist together in real time.
          </p>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 10 }}>
          <div>
            <label style={{ fontSize: 12, color: "var(--muted)", display: "block", marginBottom: 4 }}>
              Your Display Name
            </label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Alex (Helper)"
              maxLength={30}
            />
          </div>
          <div>
            <label style={{ fontSize: 12, color: "var(--muted)", display: "block", marginBottom: 4 }}>
              Room Code (to join existing)
            </label>
            <input
              value={roomInput}
              onChange={(e) => setRoomInput(e.target.value.toUpperCase())}
              placeholder="e.g. K7M9P2"
              maxLength={8}
              style={{ letterSpacing: 2, fontWeight: 700 }}
            />
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button type="button" onClick={handleCreate} className="primary" disabled={loading} style={{ flex: "1 1 160px" }}>
            ✨ Create New Room
          </button>
          <button type="button" onClick={() => handleJoin()} disabled={loading || !roomInput.trim()} style={{ flex: "1 1 160px" }}>
            🔗 Join Room by Code
          </button>
        </div>

        {statusMsg && (
          <div style={{ fontSize: 13, color: "#00F0FF" }}>{statusMsg}</div>
        )}
      </section>

      {room && (
        <>
          {/* Room Invite & Members */}
          <section className="card card-purple" style={{ display: "grid", gap: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
              <div>
                <div style={{ fontSize: 12, color: "var(--muted)" }}>Active Room Code</div>
                <div style={{ fontSize: 30, fontWeight: 800, letterSpacing: 4, color: "#00F0FF" }}>
                  {room.id}
                </div>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button
                  type="button"
                  onClick={() => copyText(room.id, "code")}
                  className={copiedType === "code" ? "success" : ""}
                >
                  {copiedType === "code" ? "Code Copied ✓" : "📋 Copy Code"}
                </button>
                <button
                  type="button"
                  onClick={() => copyText(window.location.href, "link")}
                  className={copiedType === "link" ? "success" : "primary"}
                >
                  {copiedType === "link" ? "Link Copied ✓" : "🔗 Copy Invite Link"}
                </button>
              </div>
            </div>

            <div>
              <div style={{ fontSize: 12.5, color: "var(--muted)", marginBottom: 6 }}>
                Members in Room ({room.members.length || 1})
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {(room.members.length > 0 ? room.members : [name || "You"]).map((m, idx) => (
                  <span key={`${m}-${idx}`} className="badge badge-green">
                    ● {m}
                  </span>
                ))}
              </div>
            </div>
          </section>

          {/* Shared Checklist */}
          <section className="card" style={{ display: "grid", gap: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
              <strong>✅ Shared Fix Checklist</strong>
              <span className="badge badge-green">
                {doneCount} / {totalCount} Completed
              </span>
            </div>

            <div className="progress-track">
              <div
                className="progress-fill"
                style={{ width: `${totalCount ? Math.round((doneCount / totalCount) * 100) : 0}%` }}
              />
            </div>

            <div style={{ display: "grid", gap: 8 }}>
              {room.checklist.map((item) => (
                <label
                  key={item.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    padding: "10px 12px",
                    borderRadius: 12,
                    cursor: "pointer",
                    background: item.done ? "rgba(0,255,136,0.08)" : "rgba(255,255,255,0.04)",
                    border: item.done ? "1px solid rgba(0,255,136,0.4)" : "1px solid rgba(255,255,255,0.1)",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={item.done}
                    onChange={() => handleToggleItem(item.id)}
                    style={{ width: 20, height: 20, flexShrink: 0 }}
                  />
                  <span
                    style={{
                      flex: 1,
                      fontSize: 14,
                      textDecoration: item.done ? "line-through" : "none",
                      opacity: item.done ? 0.78 : 1,
                    }}
                  >
                    {item.text}
                  </span>
                  {item.updatedBy && (
                    <span style={{ fontSize: 11.5, color: "var(--muted)" }}>by {item.updatedBy}</span>
                  )}
                </label>
              ))}
            </div>

            <div style={{ display: "flex", gap: 8 }}>
              <input
                value={newTask}
                onChange={(e) => setNewTask(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAddTask()}
                placeholder="Add a custom step (e.g. 'Check router Ethernet cable')..."
              />
              <button type="button" onClick={handleAddTask} className="primary" disabled={!newTask.trim()}>
                + Add
              </button>
            </div>
          </section>

          {/* Shared Diagnostic Notes */}
          <section className="card" style={{ display: "grid", gap: 10 }}>
            <strong>📝 Shared Room Notes</strong>
            <textarea
              rows={3}
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder="Paste error messages, specs, or findings so both people can read them..."
            />
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button type="button" onClick={handleSaveNote} className="primary">
                Save & Sync Note
              </button>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
