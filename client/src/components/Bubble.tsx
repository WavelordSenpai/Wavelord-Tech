export default function Bubble({ text, from }: { text: string; from: "you" | "buddy" }) {
  return (
    <div style={{ textAlign: from === "you" ? "right" : "left" }}>
      <span
        style={{
          display: "inline-block",
          background: from === "you" ? "rgba(0,240,255,0.2)" : "rgba(255,255,255,0.08)",
          padding: "8px 10px",
          borderRadius: 12,
          fontSize: 14,
          maxWidth: "90%",
        }}
      >
        {text}
      </span>
    </div>
  );
}
