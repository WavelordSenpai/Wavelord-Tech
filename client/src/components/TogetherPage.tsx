import { useState } from "react";

export default function TogetherPage({ onBack }: { onBack: () => void }) {
  const [roomId, setRoomId] = useState("");

  const createRoom = () => {
    const id = Math.random().toString(36).slice(2, 8).toUpperCase();
    setRoomId(id);
    window.history.replaceState(null, "", `?room=${id}`);
  };

  return (
    <div style={{ padding: 20, paddingBottom: 120, maxWidth: 640, margin: "0 auto" }}>
      <button onClick={onBack} style={{ minHeight: 44, padding: "0 12px" }}>← Back to PC Health</button>
      <h2 style={{ fontSize: 28 }}>Together — <span className="cyber-text">Room</span></h2>
      <p style={{ opacity: 0.7 }}>Share this room ID, fix your PC together. Room ID is in the URL.</p>
      <div className="card">
        <strong>Room ID:</strong>
        <p style={{ fontSize: 26, letterSpacing: 3, margin: "8px 0" }}>{roomId || "— No room yet —"}</p>
        <input value={roomId} onChange={(e) => setRoomId(e.target.value.toUpperCase())} placeholder="Enter room ID or create one" />
        <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
          <button onClick={createRoom} className="primary" style={{ flex: 1 }}>Create Room</button>
          <button onClick={() => roomId && window.history.replaceState(null, "", `?room=${roomId}`)} style={{ flex: 1 }}>Join Room</button>
        </div>
      </div>
      <p style={{ opacity: 0.6, fontSize: 13 }}>Step 3 will connect this to netlify/functions/rooms.ts — same logic as server/server.ts</p>
    </div>
  );
}
