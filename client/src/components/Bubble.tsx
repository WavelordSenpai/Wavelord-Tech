export default function Bubble({
  text,
  from,
}: {
  text: string;
  from: "you" | "buddy";
}) {
  const isUser = from === "you";
  return (
    <div
      style={{
        display: "flex",
        justifyContent: isUser ? "flex-end" : "flex-start",
      }}
    >
      <div
        style={{
          background: isUser
            ? "linear-gradient(135deg, rgba(0,240,255,0.22), rgba(123,44,255,0.22))"
            : "rgba(255,255,255,0.07)",
          border: isUser
            ? "1px solid rgba(0,240,255,0.45)"
            : "1px solid rgba(255,255,255,0.12)",
          padding: "10px 13px",
          borderRadius: isUser ? "14px 14px 4px 14px" : "14px 14px 14px 4px",
          fontSize: 13.5,
          lineHeight: 1.5,
          maxWidth: "88%",
          whiteSpace: "pre-wrap",
          wordBreak: "break-word",
          overflowWrap: "anywhere",
          color: "#E8F6FF",
        }}
      >
        {text}
      </div>
    </div>
  );
}
