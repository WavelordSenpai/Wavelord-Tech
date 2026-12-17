import { useMemo, useState } from "react";
import type { DeviceCategory, GuideDifficulty, Level } from "../../../shared/types";
import { ALL_GUIDES } from "../data/guides";
import DevicePicker from "./DevicePicker";
import GuideCard from "./GuideCard";

const LIBRARY_DONE_KEY = "wavelord_library_done_v1";

export default function FixLibrary({
  level,
  setLevel,
  onBack,
  onTogether,
}: {
  level: Level;
  setLevel: (l: Level) => void;
  onBack: () => void;
  onTogether: () => void;
}) {
  const [category, setCategory] = useState<DeviceCategory | "all">("all");
  const [difficulty, setDifficulty] = useState<GuideDifficulty | "all">("all");
  const [query, setQuery] = useState("");
  const [doneIds, setDoneIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(LIBRARY_DONE_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  const toggleDone = (id: string) => {
    setDoneIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(LIBRARY_DONE_KEY, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_GUIDES.filter((g) => {
      if (category !== "all" && g.category !== category) return false;
      if (difficulty !== "all" && g.difficulty !== difficulty) return false;
      if (!q) return true;
      const haystack = [
        g.title,
        g.deviceLabel,
        g.summary,
        g.quickFix,
        ...g.symptoms,
        ...g.tags,
        ...g.commands.map((c) => c.command),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [category, difficulty, query]);

  return (
    <div className="container-page" style={{ display: "grid", gap: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <button type="button" onClick={onBack} className="ghost">
          ← Home
        </button>
        <button type="button" onClick={onTogether} className="purple">
          🤝 Open Together Room
        </button>
      </div>

      {/* Hero Header */}
      <section className="card" style={{ display: "grid", gap: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <div>
            <span className="badge">Multi-Device Knowledge Base</span>
            <h2 style={{ fontSize: 26, margin: "8px 0 4px" }}>
              Universal <span className="cyber-text">Fix Library</span>
            </h2>
            <p style={{ margin: 0, fontSize: 13.5, color: "var(--muted)" }}>
              {ALL_GUIDES.length} complete troubleshooting guides for Windows, Android, iPhone, Mac, Chromebooks, WiFi, Printers & Hardware.
            </p>
          </div>
          <span className="badge badge-green">
            ✓ {doneIds.length} / {ALL_GUIDES.length} Resolved
          </span>
        </div>

        {/* Skill Level Switcher */}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <span style={{ fontSize: 12.5, fontWeight: 700, color: "var(--muted)" }}>Skill Mode:</span>
          {(["beginner", "intermediate", "expert"] as Level[]).map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setLevel(l)}
              className={l === level ? "primary" : "ghost"}
              style={{ minHeight: 38, padding: "6px 14px", textTransform: "capitalize" }}
            >
              {l === "expert" ? "Expert" : l}
            </button>
          ))}
        </div>

        {/* Search & Difficulty Filter */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search problem (e.g. overheating, printer, storage, iPhone, DNS)..."
            aria-label="Search tech support guides"
          />
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {(["all", "Easy", "Moderate", "Advanced"] as const).map((diff) => (
              <button
                key={diff}
                type="button"
                onClick={() => setDifficulty(diff)}
                className={difficulty === diff ? "primary" : "ghost"}
                style={{ flex: 1, minWidth: 70 }}
              >
                {diff === "all" ? "All Levels" : diff}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Device Category Picker */}
      <DevicePicker selected={category} onSelect={setCategory} guides={ALL_GUIDES} />

      {/* Results Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <span style={{ fontSize: 14, color: "var(--muted)" }}>
          Showing <strong style={{ color: "#00F0FF" }}>{filtered.length}</strong> of {ALL_GUIDES.length} guides
        </span>
        {(category !== "all" || difficulty !== "all" || query) && (
          <button
            type="button"
            className="ghost"
            onClick={() => {
              setCategory("all");
              setDifficulty("all");
              setQuery("");
            }}
            style={{ minHeight: 36, padding: "4px 12px", fontSize: 12.5 }}
          >
            Clear Filters
          </button>
        )}
      </div>

      {/* Guide Cards */}
      <section style={{ display: "grid", gap: 12 }}>
        {filtered.length === 0 ? (
          <div className="card" style={{ textAlign: "center", padding: 28 }}>
            <p style={{ margin: 0, fontSize: 15 }}>No guides matched "{query}".</p>
            <p style={{ margin: "6px 0 14px", fontSize: 13, color: "var(--muted)" }}>
              Try searching a symptom like "slow", "battery", "wifi", "sound", or ask WaveBuddy in the bottom-right corner.
            </p>
            <button type="button" className="primary" onClick={() => setQuery("")}>
              Show All Guides
            </button>
          </div>
        ) : (
          filtered.map((guide) => (
            <GuideCard
              key={guide.id}
              guide={guide}
              level={level}
              done={doneIds.includes(guide.id)}
              onToggleDone={toggleDone}
            />
          ))
        )}
      </section>
    </div>
  );
}
