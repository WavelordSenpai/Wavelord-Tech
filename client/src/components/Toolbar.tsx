type Tool = "select" | "text" | "draw" | "eraser";

export default function Toolbar({
  tool,
  setTool,
  color,
  setColor,
}: {
  tool: Tool;
  setTool: (t: Tool) => void;
  color: string;
  setColor: (c: string) => void;
}) {
  const tools: { id: Tool; label: string }[] = [
    { id: "select", label: "Select" },
    { id: "text", label: "Text" },
    { id: "draw", label: "Draw" },
    { id: "eraser", label: "Eraser" },
  ];

  return (
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
      {tools.map((t) => (
        <button
          key={t.id}
          onClick={() => setTool(t.id)}
          className={tool === t.id ? "primary" : ""}
          style={{ flex: 1, minWidth: 70 }}
        >
          {t.label}
        </button>
      ))}
      <input
        type="color"
        value={color}
        onChange={(e) => setColor(e.target.value)}
        style={{ width: 52, height: 44, padding: 4, cursor: "pointer" }}
        aria-label="Pick color"
      />
    </div>
  );
}
