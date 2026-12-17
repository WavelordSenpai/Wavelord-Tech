export type Layer = {
  id: string;
  name: string;
  visible: boolean;
};

export default function LayersPanel({
  layers,
  setLayers,
}: {
  layers: Layer[];
  setLayers: (l: Layer[]) => void;
}) {
  const toggle = (id: string) =>
    setLayers(layers.map((l) => (l.id === id ? { ...l, visible: !l.visible } : l)));

  const add = () =>
    setLayers([
      ...layers,
      {
        id: Math.random().toString(36).slice(2, 8),
        name: `Diagnostic Layer ${layers.length + 1}`,
        visible: true,
      },
    ]);

  const remove = (id: string) => {
    if (layers.length <= 1) return;
    setLayers(layers.filter((l) => l.id !== id));
  };

  return (
    <div className="card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
        <div>
          <strong>Diagnostic Layers</strong>
          <div style={{ fontSize: 12, color: "var(--muted)" }}>
            Add a new layer for hardware marks without overwriting previous notes.
          </div>
        </div>
        <button type="button" onClick={add} style={{ whiteSpace: "nowrap" }}>
          + Add Layer
        </button>
      </div>
      <div style={{ marginTop: 12, display: "grid", gap: 8 }}>
        {layers.length === 0 && (
          <p style={{ opacity: 0.6, margin: 0 }}>No layers yet. Tap + Add Layer.</p>
        )}
        {layers.map((l) => (
          <div
            key={l.id}
            style={{
              display: "flex",
              gap: 10,
              alignItems: "center",
              padding: "8px 10px",
              borderRadius: 10,
              background: l.visible ? "rgba(0, 240, 255, 0.06)" : "rgba(255,255,255,0.03)",
              border: l.visible ? "1px solid rgba(0, 240, 255, 0.22)" : "1px solid rgba(255,255,255,0.08)",
            }}
          >
            <input
              type="checkbox"
              checked={l.visible}
              onChange={() => toggle(l.id)}
              aria-label={`Toggle ${l.name}`}
              style={{ width: 20, height: 20, cursor: "pointer" }}
            />
            <span style={{ flex: 1, fontSize: 14, fontWeight: 600, opacity: l.visible ? 1 : 0.5 }}>
              {l.name}
            </span>
            <span className={l.visible ? "badge badge-green" : "badge"}>
              {l.visible ? "Visible" : "Hidden"}
            </span>
            {layers.length > 1 && (
              <button
                type="button"
                className="ghost"
                onClick={() => remove(l.id)}
                style={{ minHeight: 36, padding: "4px 10px", fontSize: 12 }}
                aria-label={`Remove ${l.name}`}
              >
                ✕
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
