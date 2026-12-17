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
      { id: Math.random().toString(36).slice(2, 8), name: `Layer ${layers.length + 1}`, visible: true },
    ]);

  return (
    <div className="card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <strong>Layers</strong>
        <button onClick={add}>+ Add</button>
      </div>
      <div style={{ marginTop: 10, display: "grid", gap: 8 }}>
        {layers.length === 0 && <p style={{ opacity: 0.6, margin: 0 }}>No layers yet. Tap + Add.</p>}
        {layers.map((l) => (
          <label key={l.id} style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <input type="checkbox" checked={l.visible} onChange={() => toggle(l.id)} style={{ width: 20, height: 20 }} />
            <span style={{ flex: 1 }}>{l.name}</span>
            <span style={{ opacity: 0.6 }}>{l.visible ? "👁️" : "🚫"}</span>
          </label>
        ))}
      </div>
    </div>
  );
}
