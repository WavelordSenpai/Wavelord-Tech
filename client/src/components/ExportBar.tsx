export default function ExportBar() {
  const download = (filename: string, content: string, type: string) => {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="card">
      <strong>Export</strong>
      <p style={{ opacity: 0.7, margin: "6px 0 10px", fontSize: 14 }}>
        Save your PC Health report to share or print.
      </p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button onClick={() => window.print()} style={{ flex: 1 }}>🖨️ Print / PDF</button>
        <button
          onClick={() =>
            download("wavelord-pc-health.txt", "Wavelord Tech - PC Health Report\n\nCPU, RAM, Disk, Battery, OS checks - see app for details.", "text/plain")
          }
          style={{ flex: 1 }}
        >
          📄 Download .txt
        </button>
      </div>
    </div>
  );
}
