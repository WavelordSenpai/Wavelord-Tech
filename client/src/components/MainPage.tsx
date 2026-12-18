import { useEffect, useRef, useState } from "react";
import type { Level, Tool } from "../../../shared/types";
import { PC_GUIDES } from "../data/guides";
import Toolbar from "./Toolbar";
import LayersPanel, { type Layer } from "./LayersPanel";
import ExportBar from "./ExportBar";
import AIHelper from "./AIHelper";
import GuideCard from "./GuideCard";

const DONE_STORAGE_KEY = "wavelord_pc_done_v1";
const NOTES_STORAGE_KEY = "wavelord_pc_notes_v1";

type TextStamp = {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  layerId: string;
};

export default function MainPage({
  level,
  setLevel,
  onBack,
  onTogether,
  onOpenLibrary,
}: {
  level: Level;
  setLevel: (l: Level) => void;
  onBack: () => void;
  onTogether: () => void;
  onOpenLibrary?: () => void;
}) {
  const [tool, setTool] = useState<Tool>("select");
  const [color, setColor] = useState("#00F0FF");
  const [layers, setLayers] = useState<Layer[]>([
    { id: "1", name: "System Notes Layer", visible: true },
  ]);

  const [doneIds, setDoneIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(DONE_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [notes, setNotes] = useState<string>(() => {
    try {
      return localStorage.getItem(NOTES_STORAGE_KEY) || "";
    } catch {
      return "";
    }
  });

  const [showSketchpad, setShowSketchpad] = useState(false);
  const [stampText, setStampText] = useState("Check Fan / Temp");
  const [stamps, setStamps] = useState<TextStamp[]>([]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);

  useEffect(() => {
    try {
      localStorage.setItem(DONE_STORAGE_KEY, JSON.stringify(doneIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [doneIds]);

  useEffect(() => {
    try {
      localStorage.setItem(NOTES_STORAGE_KEY, notes);
    } catch {
      // Ignore storage quota errors
    }
  }, [notes]);

  const toggleDone = (id: string) => {
    setDoneIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const completedTitles = PC_GUIDES.filter((g) => doneIds.includes(g.id)).map(
    (g) => g.title
  );
  const progressPct = Math.round((doneIds.length / PC_GUIDES.length) * 100);

  const activeLayer = layers.find((l) => l.visible) || layers[0];

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handleCanvasDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const pt = getCanvasPoint(e);

    if (tool === "text") {
      const label = stampText.trim() || "Diagnostic Note";
      if (activeLayer) {
        setStamps((prev) => [
          ...prev,
          {
            id: Math.random().toString(36).slice(2, 8),
            x: (pt.x / canvas.width) * 100,
            y: (pt.y / canvas.height) * 100,
            text: label.slice(0, 40),
            color,
            layerId: activeLayer.id,
          },
        ]);
      }
      return;
    }

    if (tool === "draw" || tool === "eraser") {
      drawingRef.current = true;
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y);
    }
  };

  const handleCanvasMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const pt = getCanvasPoint(e);

    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (tool === "eraser") {
      ctx.globalCompositeOperation = "destination-out";
      ctx.lineWidth = 18;
    } else {
      ctx.globalCompositeOperation = "source-over";
      ctx.strokeStyle = color;
      ctx.lineWidth = 3.5;
    }
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
  };

  const handleCanvasUp = () => {
    drawingRef.current = false;
  };

  const clearSketch = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext("2d");
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }
    setStamps([]);
  };

  const levelDescriptions: Record<Level, string> = {
    beginner: "Full step-by-step walkthroughs, plain-English definitions, and safety warnings on every card.",
    intermediate: "Short, direct troubleshooting steps assuming you know Settings & Task Manager basics.",
    expert: "Action-only diagnostics, PowerShell / CMD pipelines, DISM, autoruns, and pro tips.",
  };

  return (
    <div className="container-page" style={{ display: "grid", gap: 16 }}>
      {/* Top Action Row */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <button type="button" onClick={onBack} className="ghost">
          ← Home
        </button>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {onOpenLibrary && (
            <button type="button" onClick={onOpenLibrary}>
              📚 All 36+ Guides
            </button>
          )}
          <button type="button" onClick={onTogether} className="purple">
            🤝 Together Room
          </button>
        </div>
      </div>

      {/* Title & Level Selector Card */}
      <section className="card" style={{ display: "grid", gap: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <div>
            <span className="badge">Windows 10 / 11 Diagnostic Suite</span>
            <h2 style={{ fontSize: 26, margin: "8px 0 2px" }}>
              PC Health — <span className="cyber-text">Fix It</span>
            </h2>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 22, fontWeight: 800, color: doneIds.length === PC_GUIDES.length ? "#00FF88" : "#00F0FF" }}>
              Done {doneIds.length} / {PC_GUIDES.length}
            </div>
            <div style={{ fontSize: 12, color: "var(--muted)" }}>{progressPct}% Complete</div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="progress-track" aria-label={`PC Health progress ${progressPct}%`}>
          <div className="progress-fill" style={{ width: `${progressPct}%` }} />
        </div>

        {/* Skill Level Switcher */}
        <div style={{ display: "grid", gap: 8, marginTop: 4 }}>
          <div style={{ fontSize: 12.5, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
            Choose Your Guidance Depth (updates all 8 steps live)
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {(["beginner", "intermediate", "expert"] as Level[]).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLevel(l)}
                className={l === level ? "primary" : ""}
                style={{ flex: "1 1 110px", textTransform: "capitalize" }}
              >
                {l === "expert" ? "Expert / Advanced" : l}
              </button>
            ))}
          </div>
          <p style={{ margin: 0, fontSize: 13.5, color: "#CFE6FF" }}>
            <strong style={{ color: "#00F0FF", textTransform: "capitalize" }}>{level} Mode: </strong>
            {levelDescriptions[level]}
          </p>
        </div>

        {doneIds.length > 0 && (
          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <button
              type="button"
              className="ghost"
              onClick={() => setDoneIds([])}
              style={{ minHeight: 36, padding: "4px 12px", fontSize: 12 }}
            >
              Reset Checklist Progress
            </button>
          </div>
        )}
      </section>

      {/* 8 Expanded PC Health Steps */}
      <section style={{ display: "grid", gap: 12 }}>
        {PC_GUIDES.map((guide, index) => (
          <GuideCard
            key={guide.id}
            guide={guide}
            level={level}
            done={doneIds.includes(guide.id)}
            onToggleDone={toggleDone}
            defaultExpanded={index === 0}
          />
        ))}
      </section>

      {/* Before / After Notes */}
      <section className="card" style={{ display: "grid", gap: 10 }}>
        <strong>📝 Before / After Diagnostic Notes</strong>
        <p style={{ margin: 0, fontSize: 13, color: "var(--muted)" }}>
          Record CPU/RAM temps, free GB recovered, or error codes — saved locally and included in your Export report.
        </p>
        <textarea
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Example: Before: C: had 4 GB free, Last BIOS time 28s. After: 26 GB free, disabled 5 startup apps, BIOS time 11s."
        />
      </section>

      {/* Interactive Diagnostic Board (Toolbar + LayersPanel) */}
      <section className="card no-print" style={{ display: "grid", gap: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <div>
            <strong>🎨 Diagnostic Whiteboard & Layers</strong>
            <div style={{ fontSize: 12.5, color: "var(--muted)" }}>
              Sketch hardware notes, place text pins, or organize layers while troubleshooting.
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowSketchpad((s) => !s)}
            className={showSketchpad ? "primary" : ""}
          >
            {showSketchpad ? "Hide Whiteboard" : "Open Whiteboard"}
          </button>
        </div>

        <Toolbar tool={tool} setTool={setTool} color={color} setColor={setColor} />

        {showSketchpad && tool === "text" && (
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <label htmlFor="wb-stamp-input" style={{ fontSize: 12.5, fontWeight: 700, color: "#00F0FF", whiteSpace: "nowrap" }}>
              Text Stamp:
            </label>
            <input
              id="wb-stamp-input"
              type="text"
              value={stampText}
              maxLength={40}
              onChange={(e) => setStampText(e.target.value)}
              placeholder="Type label, then tap board to place..."
              style={{ flex: "1 1 200px", minHeight: 38, fontSize: 13 }}
            />
          </div>
        )}

        {showSketchpad && (
          <div style={{ display: "grid", gap: 10 }}>
            <div
              style={{
                position: "relative",
                borderRadius: 12,
                border: "1px solid rgba(0,240,255,0.3)",
                background: "#04040C",
                overflow: "hidden",
                touchAction: "none",
              }}
            >
              <canvas
                ref={canvasRef}
                width={760}
                height={240}
                onPointerDown={handleCanvasDown}
                onPointerMove={handleCanvasMove}
                onPointerUp={handleCanvasUp}
                onPointerLeave={handleCanvasUp}
                style={{
                  width: "100%",
                  height: 220,
                  display: "block",
                  cursor: tool === "draw" ? "crosshair" : tool === "text" ? "text" : "default",
                }}
              />
              {stamps
                .filter((s) => layers.find((l) => l.id === s.layerId)?.visible !== false)
                .map((s) => (
                  <span
                    key={s.id}
                    style={{
                      position: "absolute",
                      left: `${s.x}%`,
                      top: `${s.y}%`,
                      transform: "translate(-50%, -50%)",
                      color: s.color,
                      background: "rgba(5,5,16,0.85)",
                      border: `1px solid ${s.color}`,
                      padding: "2px 8px",
                      borderRadius: 8,
                      fontSize: 12,
                      fontWeight: 700,
                      pointerEvents: "none",
                    }}
                  >
                    {s.text}
                  </span>
                ))}
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 12, color: "var(--muted)" }}>
                Active Tool: <strong style={{ color: "#00F0FF", textTransform: "capitalize" }}>{tool}</strong>
              </span>
              <button type="button" className="ghost" onClick={clearSketch} style={{ minHeight: 36, padding: "4px 12px" }}>
                Clear Board
              </button>
            </div>
          </div>
        )}

        <LayersPanel layers={layers} setLayers={setLayers} />
      </section>

      {/* AI Helper & Export */}
      <AIHelper level={level} />
      <ExportBar
        level={level}
        completedTitles={completedTitles}
        totalSteps={PC_GUIDES.length}
        notes={notes}
      />

      <button type="button" onClick={onTogether} className="primary" style={{ width: "100%", minHeight: 54, fontSize: 16 }}>
        Need a Second Pair of Eyes? Open Together Room →
      </button>
    </div>
  );
}
