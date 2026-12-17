import { useState } from "react";
import type { GuideItem, Level } from "../../../shared/types";

export default function GuideCard({
  guide,
  level,
  done,
  onToggleDone,
  defaultExpanded = false,
}: {
  guide: GuideItem;
  level: Level;
  done: boolean;
  onToggleDone: (id: string) => void;
  defaultExpanded?: boolean;
}) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [checkedSymptoms, setCheckedSymptoms] = useState<Record<number, boolean>>({});
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const toggleSymptom = (idx: number) => {
    setCheckedSymptoms((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const copyCommand = async (cmd: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 1800);
    } catch {
      // Fallback copy
      const area = document.createElement("textarea");
      area.value = cmd;
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      document.body.removeChild(area);
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 1800);
    }
  };

  const difficultyClass =
    guide.difficulty === "Easy"
      ? "badge badge-green"
      : guide.difficulty === "Moderate"
        ? "badge badge-gold"
        : "badge badge-pink";

  const levelSteps = guide.steps[level];
  const levelHeader =
    level === "beginner"
      ? "Beginner Mode — Full Step-by-Step + Safety Notes"
      : level === "intermediate"
        ? "Intermediate Mode — Short Action Steps"
        : "Expert Mode — Pro Diagnostics & CLI Workflow";

  return (
    <article className={`card ${done ? "card-done" : ""}`} style={{ display: "grid", gap: 12 }}>
      {/* Header Row */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
        <div style={{ flex: "1 1 260px", display: "grid", gap: 6 }}>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
            <span className="badge">{guide.deviceLabel}</span>
            <span className={difficultyClass}>{guide.difficulty}</span>
            <span className="badge badge-purple">⏱ {guide.timeEstimate}</span>
            {done && <span className="badge badge-green">✓ Fixed / Done</span>}
          </div>
          <h3 style={{ margin: "2px 0 0", fontSize: 17, textShadow: "none", fontFamily: "inherit", textTransform: "none", letterSpacing: 0 }}>
            {guide.title}
          </h3>
          <p style={{ margin: 0, fontSize: 13.5, color: "var(--muted)" }}>{guide.summary}</p>
        </div>

        <div style={{ display: "flex", gap: 8, alignItems: "center", flexShrink: 0 }}>
          <button
            type="button"
            onClick={() => onToggleDone(guide.id)}
            className={done ? "success" : "ghost"}
            style={{ minWidth: 112 }}
          >
            {done ? "✓ Done" : "Mark Done"}
          </button>
          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            className={expanded ? "primary" : ""}
            aria-expanded={expanded}
          >
            {expanded ? "Hide Steps ▲" : "Open Fix ▼"}
          </button>
        </div>
      </div>

      {/* Quick Fix Preview always visible */}
      <div
        style={{
          padding: "10px 12px",
          borderRadius: 12,
          background: "rgba(0, 240, 255, 0.07)",
          border: "1px solid rgba(0, 240, 255, 0.22)",
          fontSize: 13.5,
        }}
      >
        <strong style={{ color: "#00F0FF" }}>⚡ Quick Fix (2 min): </strong>
        <span>{guide.quickFix}</span>
      </div>

      {/* Expanded Content */}
      {expanded && (
        <div style={{ display: "grid", gap: 14, paddingTop: 4 }}>
          {/* Symptoms Checklist */}
          <div
            style={{
              padding: 12,
              borderRadius: 12,
              background: "rgba(255,255,255,0.03)",
              border: "1px solid rgba(255,255,255,0.1)",
            }}
          >
            <strong style={{ fontSize: 13.5, display: "block", marginBottom: 8 }}>
              📋 Symptoms Checklist (check what matches)
            </strong>
            <div style={{ display: "grid", gap: 8 }}>
              {guide.symptoms.map((sym, i) => (
                <label
                  key={i}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    fontSize: 13.5,
                    cursor: "pointer",
                    color: checkedSymptoms[i] ? "#00FF88" : "var(--text)",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={Boolean(checkedSymptoms[i])}
                    onChange={() => toggleSymptom(i)}
                    style={{ width: 18, height: 18, flexShrink: 0 }}
                  />
                  <span>{sym}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Level-Adaptive Steps */}
          <div
            style={{
              padding: 14,
              borderRadius: 12,
              background: "rgba(123, 44, 255, 0.1)",
              border: "1px solid rgba(123, 44, 255, 0.35)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
              <strong style={{ color: "#D4B8FF", fontSize: 14 }}>🛠 {levelHeader}</strong>
              <span className="badge badge-purple" style={{ textTransform: "capitalize" }}>
                {level}
              </span>
            </div>
            <ol style={{ margin: 0, paddingLeft: 20, display: "grid", gap: 8, fontSize: 14 }}>
              {levelSteps.map((step, i) => (
                <li key={i} style={{ lineHeight: 1.55 }}>
                  {step}
                </li>
              ))}
            </ol>
          </div>

          {/* Copyable Commands */}
          {guide.commands.length > 0 && (
            <div style={{ display: "grid", gap: 8 }}>
              <strong style={{ fontSize: 13.5 }}>⌨️ Commands & Quick Actions</strong>
              {guide.commands.map((cmd, idx) => (
                <div key={idx} className="code-block cmd-block">
                  <div style={{ width: "100%", minWidth: 0 }}>
                    <div style={{ fontSize: 11.5, color: "var(--muted)", marginBottom: 4 }}>
                      {cmd.label} {cmd.shell ? `• ${cmd.shell}` : ""}
                    </div>
                    <code className="cmd-code">{cmd.command}</code>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyCommand(cmd.command, idx)}
                    className={`cmd-copy-btn ${copiedIdx === idx ? "success" : "ghost"}`}
                    style={{ minHeight: 40, padding: "6px 14px", fontSize: 12.5 }}
                  >
                    {copiedIdx === idx ? "Copied ✓" : "Copy"}
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Stop Warning & Prevent Tip */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
            <div
              style={{
                padding: 12,
                borderRadius: 12,
                background: "rgba(255, 45, 149, 0.09)",
                border: "1px solid rgba(255, 45, 149, 0.35)",
                fontSize: 13,
              }}
            >
              <strong style={{ color: "#FF7EC0", display: "block", marginBottom: 4 }}>
                ⚠️ When to Stop / Get Help
              </strong>
              <span>{guide.stopWarning}</span>
            </div>

            <div
              style={{
                padding: 12,
                borderRadius: 12,
                background: "rgba(0, 255, 136, 0.08)",
                border: "1px solid rgba(0, 255, 136, 0.32)",
                fontSize: 13,
              }}
            >
              <strong style={{ color: "#00FF88", display: "block", marginBottom: 4 }}>
                🛡️ Prevent It Next Time
              </strong>
              <span>{guide.preventTip}</span>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}
