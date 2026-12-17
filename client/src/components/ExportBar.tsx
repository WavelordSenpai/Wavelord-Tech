import { useState } from "react";
import type { Level } from "../../../shared/types";

export default function ExportBar({
  level = "beginner",
  completedTitles = [],
  totalSteps = 8,
  notes = "",
}: {
  level?: Level;
  completedTitles?: string[];
  totalSteps?: number;
  notes?: string;
}) {
  const [downloaded, setDownloaded] = useState(false);

  const buildReportText = () => {
    const now = new Date().toLocaleString();
    const lines = [
      "============================================",
      "WAVELORD TECH — PC HEALTH DIAGNOSTIC REPORT",
      "============================================",
      `Generated: ${now}`,
      `Skill Level: ${level.toUpperCase()}`,
      `Progress: ${completedTitles.length} / ${totalSteps} Steps Completed`,
      "",
      "COMPLETED STEPS:",
      ...(completedTitles.length > 0
        ? completedTitles.map((t) => `  [x] ${t}`)
        : ["  (No steps marked done yet)"]),
      "",
      "DIAGNOSTIC NOTES:",
      notes.trim() ? notes.trim() : "  (No custom notes entered)",
      "",
      "Generated via Wavelord Tech (wavelord-tech.netlify.app)",
    ];
    return lines.join("\n");
  };

  const downloadReport = () => {
    const content = buildReportText();
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `wavelord-pc-health-${level}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 2200);
  };

  return (
    <div className="card no-print">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <div>
          <strong>Export Diagnostic Report</strong>
          <p style={{ color: "var(--muted)", margin: "4px 0 0", fontSize: 13.5 }}>
            Includes your {level} mode, {completedTitles.length}/{totalSteps} completed checks, and custom notes.
          </p>
        </div>
        <span className="badge badge-green">
          {completedTitles.length}/{totalSteps} Ready
        </span>
      </div>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 12 }}>
        <button type="button" onClick={() => window.print()} style={{ flex: "1 1 160px" }}>
          🖨️ Print / Save PDF
        </button>
        <button
          type="button"
          onClick={downloadReport}
          className={downloaded ? "success" : "primary"}
          style={{ flex: "1 1 160px" }}
        >
          {downloaded ? "Downloaded .txt ✓" : "📄 Download .txt Report"}
        </button>
      </div>
    </div>
  );
}
