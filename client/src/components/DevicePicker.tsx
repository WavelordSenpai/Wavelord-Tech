import type { DeviceCategory, GuideItem } from "../../../shared/types";
import { DEVICE_CATEGORIES } from "../data/guides";

function CategoryIcon({ id }: { id: DeviceCategory | "all" }) {
  const common = { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (id) {
    case "pc":
      return (
        <svg {...common}>
          <rect x="2" y="3" width="20" height="14" rx="2" />
          <path d="M8 21h8M12 17v4" />
        </svg>
      );
    case "android":
      return (
        <svg {...common}>
          <rect x="5" y="2" width="14" height="20" rx="2" />
          <path d="M12 18h.01" />
        </svg>
      );
    case "iphone":
      return (
        <svg {...common}>
          <rect x="6" y="2" width="12" height="20" rx="3" />
          <path d="M10 5h4M12 18h.01" />
        </svg>
      );
    case "wifi":
      return (
        <svg {...common}>
          <path d="M5 12.55a11 11 0 0 1 14.08 0" />
          <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
          <path d="M12 20h.01" />
        </svg>
      );
    case "battery":
      return (
        <svg {...common}>
          <rect x="2" y="7" width="18" height="10" rx="2" />
          <path d="M22 11v2M7 10l3 2-3 2M11 14h4" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 8v8M8 12h8" />
        </svg>
      );
  }
}

export default function DevicePicker({
  selected,
  onSelect,
  guides,
}: {
  selected: DeviceCategory | "all";
  onSelect: (category: DeviceCategory | "all") => void;
  guides: GuideItem[];
}) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
        gap: 10,
      }}
    >
      {DEVICE_CATEGORIES.map((cat) => {
        const count =
          cat.id === "all"
            ? guides.length
            : guides.filter((g) => g.category === cat.id).length;
        const active = selected === cat.id;

        return (
          <button
            key={cat.id}
            type="button"
            onClick={() => onSelect(cat.id)}
            style={{
              flexDirection: "column",
              alignItems: "flex-start",
              textAlign: "left",
              padding: "12px 14px",
              minHeight: 84,
              background: active
                ? "linear-gradient(135deg, rgba(0,240,255,0.2), rgba(123,44,255,0.22))"
                : "rgba(10,10,31,0.85)",
              borderColor: active ? "#00F0FF" : "rgba(0,240,255,0.22)",
              boxShadow: active ? "0 0 22px rgba(0,240,255,0.32)" : "none",
            }}
          >
            <div style={{ display: "flex", width: "100%", justifyContent: "space-between", alignItems: "center", color: active ? "#00F0FF" : "#A8B8D0" }}>
              <CategoryIcon id={cat.id} />
              <span className={active ? "badge" : "badge badge-purple"}>{count}</span>
            </div>
            <div style={{ fontWeight: 800, fontSize: 13.5, color: "#E8F6FF", marginTop: 4 }}>
              {cat.label}
            </div>
            <div style={{ fontSize: 11.5, color: "var(--muted)", fontWeight: 500 }}>
              {cat.subtitle}
            </div>
          </button>
        );
      })}
    </div>
  );
}
