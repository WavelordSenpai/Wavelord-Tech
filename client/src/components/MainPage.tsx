import { useState } from "react";
import type { Level } from "../../../shared/types";
import Toolbar from "./Toolbar";
import LayersPanel, { type Layer } from "./LayersPanel";
import ExportBar from "./ExportBar";

const STEPS = [
  { title: "1. Check What You Have", desc: "CPU, RAM, storage, Windows version. Right-click Start > System > About." },
  { title: "2. Check Drive Health", desc: "This PC > C: free space. Terminal (Admin): wmic diskdrive get status = OK" },
  { title: "3. Check Memory + CPU", desc: "Ctrl+Shift+Esc > Task Manager > Sort by CPU / Memory / Disk." },
  { title: "4. Disk Space + Startup", desc: "Settings > System > Storage. Task Manager > Startup apps — disable what you don't need." },
  { title: "5. Safe Clean", desc: "Temporary files + Recycle Bin + Browser cache. Never registry cleaners." },
  { title: "6. Drivers + Windows Update", desc: "Settings > Windows Update > Check for updates. Install + restart." },
  { title: "7. Battery + Power (Laptop)", desc: "Terminal (Admin): powercfg /batteryreport — compare Design vs Full Charge." },
  { title: "8. Final Report", desc: "Write Before / What you did / After. Print / Save Report." }
];

type Tool = "select" | "text" | "draw" | "eraser";

export default function MainPage({ level, setLevel, onBack, onTogether }: { level: Level; setLevel: (l: Level) => void; onBack: () => void; onTogether: () => void }) {
  const [tool, setTool] = useState<Tool>("select");
  const [color, setColor] = useState("#00F0FF");
  const [layers, setLayers] = useState<Layer[]>([
    { id: "1", name: "Layer 1", visible: true },
  ]);

  return (
    <div style={{ padding: 20, paddingBottom: 130, maxWidth: 640, margin: "0 auto" }}>
      <button onClick={onBack} style={{ minHeight: 44, padding: "0 12px" }}>← Landing</button>
      <h2 style={{ fontSize: 28 }}>PC Health — <span className="cyber-text">Fix It</span></h2>
      <div style={{ display: "flex", gap: 8 }}>
        {(["beginner", "intermediate", "expert"] as Level[]).map((l) => (
          <button key={l} onClick={() => setLevel(l)} style={{ flex: 1, minHeight: 44, textTransform: "capitalize", background: l === level ? "#00F0FF" : "rgba(0,240,255,0.1)", color: l === level ? "#050510" : "#E8F6FF" }}>{l}</button>
        ))}
      </div>
      <p style={{ opacity: 0.7, fontSize: 13 }}>Level: {level} — {level === "beginner" ? "Full step-by-step" : level === "intermediate" ? "Short steps" : "Action only"}</p>

      <Toolbar tool={tool} setTool={setTool} color={color} setColor={setColor} />
      <LayersPanel layers={layers} setLayers={setLayers} />

      {STEPS.map((s) => (
        <div key={s.title} className="card" style={{ marginTop: 12 }}>
          <strong>{s.title}</strong>
          <p style={{ opacity: 0.85, margin: "8px 0 0" }}>{s.desc}</p>
        </div>
      ))}
      <ExportBar />
      <button onClick={onTogether} style={{ width: "100%", minHeight: 52, marginTop: 12 }} className="primary">Open Together Room →</button>
    </div>
  );
}
