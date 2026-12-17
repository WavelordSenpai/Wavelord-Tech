import type { Tool } from "../../../shared/types";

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
  const tools: { id: Tool; label: string; hint: string; icon: string }[] = [
    { id: "select", label: "Select", hint: "Pan / Inspect", icon: "↖" },
    { id: "text", label: "Text", hint: "Tap to add note", icon: "T" },
    { id: "draw", label: "Draw", hint: "Freehand mark", icon: "✎" },
    { id: "eraser", label: "Eraser", hint: "Clear marks", icon: "⌫" },
  ];

  const presets = ["#00F0FF", "#00FF88", "#7B2CFF", "#FF2D95", "#D4AF37"];

  return (
    <div style={{ display: "grid", gap: 10 }}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        {tools.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTool(t.id)}
            className={tool === t.id ? "primary" : ""}
            title={t.hint}
            style={{ flex: 1, minWidth: 82 }}
          >
            <span aria-hidden="true">{t.icon}</span>
            <span>{t.label}</span>
          </button>
        ))}

        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          {presets.map((hex) => (
            <button
              key={hex}
              type="button"
              onClick={() => setColor(hex)}
              aria-label={`Select color ${hex}`}
              style={{
                width: 32,
                minHeight: 32,
                height: 32,
                padding: 0,
                borderRadius: 999,
                background: hex,
                border: color.toLowerCase() === hex.toLowerCase() ? "2px solid #FFFFFF" : "1px solid rgba(255,255,255,0.25)",
                boxShadow: color.toLowerCase() === hex.toLowerCase() ? `0 0 12px ${hex}` : "none",
              }}
            />
          ))}
          <input
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            style={{ width: 44, height: 44, padding: 3, cursor: "pointer" }}
            aria-label="Pick custom color"
          />
        </div>
      </div>
    </div>
  );
}
