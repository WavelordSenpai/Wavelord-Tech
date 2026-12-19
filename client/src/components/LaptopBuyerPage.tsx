import { useEffect, useMemo, useState } from "react";
import type { Level } from "../../../shared/types";
import { ScamDetector } from "./ScamDetector";

type BuyerTab = "buyer" | "questions" | "seller" | "scam";

interface BuyerSpecItem {
  id: string;
  number: number;
  name: string;
  metaphor?: string;
  points: number;
  ideal: string;
  avoid: string;
  whyPlain: string;
  intermExtra: string;
  expertCmd?: { label: string; cmd: string };
  autoFailKey?: "ram8" | "badStorage" | "hdScreen";
  autoFailLabel?: string;
}

const STORAGE_KEY = "wavelord_laptop_buyer_v1";

const BUYER_SPECS: BuyerSpecItem[] = [
  {
    id: "cpu",
    number: 1,
    name: "CPU — The Cook",
    points: 12,
    ideal: "Intel i5 (11th / 12th / 13th Gen U) OR AMD Ryzen 5 (5500U / 5600U / 7530U) / Ryzen 7 (5700U / 7730U)",
    avoid: "NO Celeron, Pentium, N100, N200, Atom, Athlon, or i3 10th Gen and older.",
    whyPlain: "U = cool, quiet, long battery. H = hot, loud, short battery. I do not need an H/HX gaming CPU for cloud gaming.",
    intermExtra: "Look for the letter 'U' at the end (e.g. i5-1235U or R5 5600U) = 15W–28W low heat & quiet 1-fan cooling.",
    expertCmd: { label: "Check exact CPU SKU & core speed", cmd: "msinfo32  # or PowerShell: Get-CimInstance Win32_Processor | Select Name, NumberOfCores" },
  },
  {
    id: "ram",
    number: 2,
    name: "RAM — Counter Space",
    points: 12,
    ideal: "16GB DDR4 minimum (2x 8GB sticks best, faster than 1x 16GB). Ask: Can it upgrade to 32GB? How many slots?",
    avoid: "8GB = NO (Auto-Fail). Avoid fully soldered 8GB boards with 0 upgrade slots.",
    whyPlain: "MT5 + Chrome + TradingView + GeForce NOW + WhatsApp are all open at once — 8GB chokes fast.",
    intermExtra: "Dual-channel (2x 8GB) runs smoother for video decode and multi-window work than 1x 16GB single-channel.",
    expertCmd: { label: "Verify RAM GB, speed & free slots", cmd: "Get-CimInstance Win32_PhysicalMemory | Select Capacity, Speed, DeviceLocator" },
    autoFailKey: "ram8",
    autoFailLabel: "Seller has 8GB RAM (or less)",
  },
  {
    id: "storage",
    number: 3,
    name: "Storage — Cupboard",
    points: 12,
    ideal: "512GB NVMe SSD minimum (fast boot + Windows updates + apps).",
    avoid: "NO 256GB (fills in 2 months), NO HDD, NO eMMC, NO 128GB (HDD/eMMC = Auto-Fail).",
    whyPlain: "SSD turns on in 10 seconds. HDD takes 2 minutes and freezes. eMMC is very slow and wears out fast.",
    intermExtra: "Check M.2 NVMe health & remaining space in Task Manager or Disk Management — should have 300GB+ clean space.",
    expertCmd: { label: "Verify NVMe SSD vs HDD/eMMC", cmd: "Get-PhysicalDisk | Select FriendlyName, MediaType, BusType, HealthStatus" },
    autoFailKey: "badStorage",
    autoFailLabel: "Storage is HDD, eMMC, or 128GB",
  },
  {
    id: "screen",
    number: 4,
    name: 'Screen — Window (15.6" FHD IPS)',
    points: 12,
    ideal: '15.6" Full HD (1920x1080) IPS anti-glare. Ask: Any dead pixels, lines, flicker, or dark spots?',
    avoid: "NO 1366x768 HD (Auto-Fail) and NO TN panels.",
    whyPlain: "FHD 1080p gives sharp charts and lets you fit 2 charts side-by-side. 768p HD looks blurry and foggy.",
    intermExtra: "Tilt screen slightly up/down/sideways: IPS stays crisp at angles, cheap TN washes out immediately.",
    expertCmd: { label: "Verify current panel resolution", cmd: "Get-CimInstance Win32_VideoController | Select CurrentHorizontalResolution, CurrentVerticalResolution" },
    autoFailKey: "hdScreen",
    autoFailLabel: "Screen is 1366x768 HD (or damaged/lines)",
  },
  {
    id: "keyboard",
    number: 5,
    name: "Keyboard (Backlit + Number Pad)",
    points: 7,
    ideal: "Backlit full-size keyboard with dedicated right-side number pad.",
    avoid: "Avoid worn-off keycaps, sticky keys, or missing number pad for fast entries.",
    whyPlain: "Lets you trade comfortably at night and type lot sizes & prices fast without hunting keys.",
    intermExtra: "Press Fn + Space/F-key to test backlight levels and type every single key in Notepad before paying.",
    expertCmd: { label: "Quick keyboard test app", cmd: "notepad" },
  },
  {
    id: "wifi",
    number: 6,
    name: "WiFi — Road To NVIDIA (GeForce NOW)",
    points: 8,
    ideal: "WiFi 6 (802.11ax) + Bluetooth 5.0+ (WiFi 5 AC OK if 5GHz stable; Ethernet best).",
    avoid: "Avoid old 2.4GHz-only WiFi cards that drop packets or lag during live streams.",
    whyPlain: "GeForce NOW streams live gameplay over the internet — it needs a fast, steady 5GHz or Ethernet road.",
    intermExtra: "Prefer Intel AX200/AX201/AX210 WiFi 6 cards; verify 5GHz band connection speed in Windows Settings.",
    expertCmd: { label: "Inspect WiFi adapter & link speed", cmd: "netsh wlan show interfaces" },
  },
  {
    id: "ports",
    number: 7,
    name: "Ports & Monitor Expansion",
    points: 7,
    ideal: "1x HDMI, 1x USB-C, 2x USB-A, 1x 3.5mm Headphone jack.",
    avoid: "Avoid loose USB ports or broken HDMI pins (breaks external 24\" monitor setup).",
    whyPlain: 'Lets you plug in your 24" monitor, mouse, headphones, and USB-to-Ethernet adapter cleanly.',
    intermExtra: "Test every single physical port at the meeting — plug in flash drive/mouse/headphones and HDMI if TV available.",
    expertCmd: { label: "List connected USB controllers & hubs", cmd: "Get-PnpDevice -Class USB -Status OK" },
  },
  {
    id: "battery",
    number: 8,
    name: "Battery — Gas Tank",
    points: 9,
    ideal: "50Wh+ battery, 80%+ health remaining, 5–6 hours real use. Ask for Battery Report first.",
    avoid: "Walk away if battery health is below 60%, drains 1% per minute, or looks swollen.",
    whyPlain: "Lets you trade from the living room to the bedroom comfortably without dragging the charger everywhere.",
    intermExtra: "Compare Design Capacity vs Full Charge Capacity in battery-report.html (Full / Design >= 80%).",
    expertCmd: { label: "Generate official Windows Battery Report", cmd: "powercfg /batteryreport /output \"$env:USERPROFILE\\Desktop\\battery.html\"" },
  },
  {
    id: "charger",
    number: 9,
    name: "Charger (Original 65W Brick)",
    points: 7,
    ideal: "Original 65W HP / Lenovo / Dell charger with matching brand logo cleanly printed.",
    avoid: "NO generic universal bricks, fake unbranded replacements, or frayed wires.",
    whyPlain: "Fake chargers heat up, charge super slowly, and can fry the laptop charging chip.",
    intermExtra: "Confirm laptop charges smoothly while powered ON and running browser/video — port must feel snug.",
    expertCmd: { label: "Check AC power status", cmd: "(Get-CimInstance Win32_Battery).BatteryStatus" },
  },
  {
    id: "windows",
    number: 10,
    name: "Windows 11 & Zero Locks",
    points: 7,
    ideal: "Windows 11 Activated, NO login password, NO Microsoft account lock, NO BIOS/BitLocker lock.",
    avoid: "Walk away immediately if BIOS has an unknown password or company/school MDM lock.",
    whyPlain: "Trading platforms and GeForce NOW stay happiest on genuine Windows 11, and hidden locks can brick resets.",
    intermExtra: "Check Settings > System > Activation and verify BitLocker isn't locked to someone else's Microsoft account.",
    expertCmd: { label: "Check Windows activation & TPM/MDM", cmd: "slmgr /xpr && dsregcmd /status" },
  },
  {
    id: "condition",
    number: 11,
    name: "Physical Condition (8/10+)",
    points: 7,
    ideal: "8/10+ clean condition, tight hinges, zero cracks, all keys work, quiet fan, cool palmrest.",
    avoid: "NO loose hinges, cracked corners, missing keys, buzzing fan, or overheating shutdowns.",
    whyPlain: "Loose hinges tear screen ribbon cables in weeks, and loud clogged fans thermal-throttle your charts.",
    intermExtra: "Open/close lid 3x smoothly and feel bottom vents after 10 min running YouTube + GeForce NOW + Chrome.",
    expertCmd: { label: "Inspect recent thermal or crash events", cmd: "Get-WinEvent -FilterHashtable @{LogName='System'; Level=2} -MaxEvents 10" },
  },
];

const QUESTION_GROUPS: {
  group: string;
  title: string;
  questions: { num: number; text: string }[];
}[] = [
  {
    group: "A",
    title: "A. WHAT IS IT EXACTLY?",
    questions: [
      { num: 1, text: "What is the exact model number? (On bottom sticker, e.g. HP ProBook 450 G8)" },
      { num: 2, text: "What is the serial number? (So I can check warranty on HP/Lenovo/Dell site)" },
      { num: 3, text: "Can you send a photo of System Info? Press Windows + R, type msinfo32, screenshot." },
      { num: 4, text: "Can you send a photo of Display Settings showing screen resolution? Is it 1920x1080 FHD or 1366x768 HD? Is it IPS or TN?" },
    ],
  },
  {
    group: "B",
    title: "B. THE 4 BIG PARTS",
    questions: [
      { num: 5, text: "What is the exact CPU? e.g. i5-1135G7, Ryzen 5 5500U?" },
      { num: 6, text: "How much RAM? 16GB? Is it 1 stick or 2 sticks? Can it be upgraded?" },
      { num: 7, text: "Storage - Is it NVMe SSD, HDD, or eMMC? How much total? How much free space left?" },
      { num: 8, text: "Screen - Any dead pixels, lines, flicker, dark spots, burn-in? Please send photo of white screen and black screen." },
    ],
  },
  {
    group: "C",
    title: "C. BATTERY + POWER - MOST IMPORTANT FOR USED",
    questions: [
      { num: 9, text: "What is battery health %? Please do: Open CMD, type powercfg /batteryreport, send screenshot. How many cycles?" },
      { num: 10, text: "How long does battery last on YouTube / WiFi in real life? Not what box says." },
      { num: 11, text: "Is charger original? Please send photo of charger brick and cable." },
      { num: 12, text: "Does it charge while you are using it? Does charging port feel loose?" },
    ],
  },
  {
    group: "D",
    title: "D. CONDITION / DAMAGE HISTORY",
    questions: [
      { num: 13, text: "Has it ever been repaired, opened, or had screen, keyboard, battery, or motherboard changed? By who? Original parts or cheap parts?" },
      { num: 14, text: "Any falls, water damage, liquid spill?" },
      { num: 15, text: "Are hinges tight? Does screen stay up by itself? Any cracks in plastic or screen?" },
      { num: 16, text: "Do ALL keys, trackpad, trackpad buttons, speakers, webcam, mic, USB ports, HDMI, USB-C, headphone jack work? Please send 30 second video typing." },
      { num: 17, text: "Does fan make loud noise or does laptop get very hot after 10 minutes of YouTube? Does it shut down by itself?" },
    ],
  },
  {
    group: "E",
    title: "E. SOFTWARE + OWNERSHIP - DO NOT SKIP",
    questions: [
      { num: 18, text: "Is Windows activated? What version? Windows 11 Home or Pro?" },
      { num: 19, text: "Is there any Microsoft account lock, BIOS password, BitLocker lock, or HP Sure Start lock? Can you remove your account before I buy?" },
      { num: 20, text: "Are you the first owner? Do you have receipt, box, or proof of purchase?" },
      { num: 21, text: "Is it stolen, lost, or on a company MDM / school lock? (If company laptop, I cannot use it)" },
    ],
  },
  {
    group: "F",
    title: "F. TESTING + DEAL",
    questions: [
      { num: 22, text: "Can I test it for 15-20 minutes at meeting before I pay? I want to run GeForce NOW + YouTube + Chrome at same time." },
      { num: 23, text: "What is your last price cash? Is price negotiable if I come today?" },
      { num: 24, text: "Where can we meet? Public place, with plug to test charger?" },
    ],
  },
];

const IN_PERSON_CHECKS = [
  "Bring your own charger / extension to test",
  "Open Task Manager > Performance > Check CPU, RAM, SSD, WiFi, GPU",
  "Open Task Manager > Startup > Check if anything strange runs on startup",
  "Type every key on keyboard in Notepad, including numbers and F keys",
  "Plug in headphones, test sound left and right",
  "Plug in HDMI to a TV / monitor if possible, test HDMI port",
  "Close and open lid 3 times, check hinge and sleep / wake",
  "Check bottom screws - if screws are stripped / missing, it was opened",
  "Check if laptop feels hot under keyboard after 10 mins",
  "Check webcam + mic in Zoom / Google Meet test",
  "Check if laptop has a strong smell of smoke, cleaning spray, or burning",
];

const RED_FLAGS = [
  "Seller will not send model number or System Info photo",
  "Seller says \"just come, it's good, don't waste time with questions\"",
  "BIOS password or Microsoft account cannot be removed",
  "Battery health under 60% or battery swollen (keyboard bulging up)",
  "Screen has lines, flicker, or big dark spots",
  "Charger is fake / not original and laptop only charges when off",
  "Laptop was a school / company laptop with MDM lock",
  "Price is too cheap for specs - e.g. RTX laptop for TT$2,000 = scam or stolen",
  "Seller wants deposit before you see laptop",
  "Seller wants to meet in a dark / lonely place",
];

const SELLER_PROOF_ITEMS = [
  "Exact laptop brand, model name + serial/service tag",
  "Screenshot of System Information (msinfo32)",
  "Screenshot of Display Settings showing 1920x1080 Full HD & IPS panel info",
  "Clear CPU, RAM (16GB, slots/upgradability) & 512GB NVMe SSD details",
  "Windows Battery Report screenshot (powercfg /batteryreport showing % health & cycles)",
  "Clear photo of original charger (brick watt/brand label + plug)",
  "1 solid White screen photo + 1 solid Black screen photo (showing zero dead pixels/lines)",
  "30-second video typing every key across Notepad",
  "Windows 11 Activation status screenshot (Home or Pro)",
  "Proof there is NO BIOS password, NO BitLocker, NO Microsoft lock & NO MDM lock",
  "Original purchase receipt or box (if you still have it)",
  "Honest last cash price stated clearly upfront",
  "Safe public meeting spot with a wall power plug for a 15-20 min test",
];

interface SavedBuyerState {
  checkedSpecs: Record<string, boolean>;
  autoFail: { ram8: boolean; badStorage: boolean; hdScreen: boolean };
  checkedInPerson: Record<number, boolean>;
  checkedSeller: Record<number, boolean>;
  customUse: string;
  customBudget: string;
  customMustHaves: string;
}

const DEFAULT_STATE: SavedBuyerState = {
  checkedSpecs: {},
  autoFail: { ram8: false, badStorage: false, hdScreen: false },
  checkedInPerson: {},
  checkedSeller: {},
  customUse: "",
  customBudget: "",
  customMustHaves: "",
};

function buildFullSellerMessage(): string {
  const lines: string[] = [
    "Hi, I am interested. I use it for Forex trading, coding, and GeForce NOW.",
    "Before I come, can you answer these please:",
    "",
  ];
  for (const grp of QUESTION_GROUPS) {
    lines.push(grp.title);
    for (const q of grp.questions) {
      lines.push(`${q.num}. ${q.text}`);
    }
    lines.push("");
  }
  lines.push("Thanks! Once confirmed we can meet in a public place with a plug to test charger & speed.");
  return lines.join("\n");
}

function buildCustomTemplateMessage(useVal: string, budgetVal: string, mustVal: string): string {
  const useLine = useVal.trim() || "[Fill in YOUR main use: e.g. Accounting / Design / Study / Gaming]";
  const budgetLine = budgetVal.trim() ? `TT$${budgetVal.trim()}` : "TT$[Fill in YOUR budget]";
  const mustLine = mustVal.trim() || "[Fill in YOUR must-haves: e.g. CPU, RAM GB, SSD size, Screen size/resolution]";

  return [
    "=== MY PERSONAL LAPTOP BUYER TEMPLATE (TRINIDAD) ===",
    `My Use: ${useLine}`,
    `My Budget: ${budgetLine}`,
    `My Must-Haves: ${mustLine}`,
    "",
    "STEP-BY-STEP BUYING METHOD:",
    "1. Start with YOUR use -> 2. Set YOUR budget -> 3. Pick YOUR must-haves -> 4. Ask sellers YOUR questions -> 5. Score 70/100+ -> 6. Walk away on any Red Flag.",
    "",
    "BLANK CHECKLIST TO FILL IN FOR EACH LAPTOP:",
    "[ ] 1. CPU matches my use (Cool U-series for mobility vs H/GPU if rendering/gaming): ______",
    "[ ] 2. RAM fits all my open apps + upgradable slots: ______",
    "[ ] 3. Storage is fast SSD (size fits my files): ______",
    "[ ] 4. Screen is sharp with zero dead pixels/lines/flicker: ______",
    "[ ] 5. Keyboard & Trackpad all work: ______",
    "[ ] 6. WiFi card stable (5GHz / WiFi 6): ______",
    "[ ] 7. All Ports work (HDMI / USB-C / USB-A / Audio): ______",
    "[ ] 8. Battery health (powercfg /batteryreport >= 80%): ______",
    "[ ] 9. Original brand charger included: ______",
    "[ ] 10. Windows Activated & ZERO BIOS / MDM / Microsoft locks: ______",
    "[ ] 11. Condition 8/10+, tight hinges, quiet fan: ______",
    "",
    "QUESTIONS TO COPY & SEND TO THE SELLER:",
    ...QUESTION_GROUPS.flatMap((g) => [g.title, ...g.questions.map((q) => `${q.num}. ${q.text}`), ""]),
    "IN-PERSON CHECKS (15-20 MIN BEFORE PAYING):",
    ...IN_PERSON_CHECKS.map((item) => `[ ] ${item}`),
    "",
    "RED FLAGS — WALK AWAY IMMEDIATELY IF ANY APPEAR:",
    ...RED_FLAGS.map((rf) => `- ${rf}`),
  ].join("\n");
}

export default function LaptopBuyerPage({
  level,
  setLevel,
  onBack,
  onOpen3DLaptop,
  onOpenPhotoCheck,
}: {
  level: Level;
  setLevel: (l: Level) => void;
  onBack: () => void;
  onOpen3DLaptop?: () => void;
  onOpenPhotoCheck?: () => void;
}) {
  const [tab, setTab] = useState<BuyerTab>("buyer");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [state, setState] = useState<SavedBuyerState>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return DEFAULT_STATE;
      const parsed = JSON.parse(raw) as Partial<SavedBuyerState>;
      return {
        checkedSpecs: parsed.checkedSpecs ?? {},
        autoFail: {
          ram8: Boolean(parsed.autoFail?.ram8),
          badStorage: Boolean(parsed.autoFail?.badStorage),
          hdScreen: Boolean(parsed.autoFail?.hdScreen),
        },
        checkedInPerson: parsed.checkedInPerson ?? {},
        checkedSeller: parsed.checkedSeller ?? {},
        customUse: parsed.customUse ?? "",
        customBudget: parsed.customBudget ?? "",
        customMustHaves: parsed.customMustHaves ?? "",
      };
    } catch {
      return DEFAULT_STATE;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const anyAutoFail = state.autoFail.ram8 || state.autoFail.badStorage || state.autoFail.hdScreen;

  const rawScore = useMemo(() => {
    return BUYER_SPECS.reduce((acc, item) => {
      return state.checkedSpecs[item.id] ? acc + item.points : acc;
    }, 0);
  }, [state.checkedSpecs]);

  const finalScore = anyAutoFail ? 0 : rawScore;
  const checkedCount = BUYER_SPECS.filter((item) => state.checkedSpecs[item.id]).length;

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
  };

  const toggleSpec = (item: BuyerSpecItem) => {
    setState((prev) => {
      const nextChecked = !prev.checkedSpecs[item.id];
      const nextAutoFail = { ...prev.autoFail };
      // If user checks off ideal RAM/Storage/Screen, clear the contradicting auto-fail flag
      if (nextChecked && item.autoFailKey) {
        nextAutoFail[item.autoFailKey] = false;
      }
      return {
        ...prev,
        checkedSpecs: { ...prev.checkedSpecs, [item.id]: nextChecked },
        autoFail: nextAutoFail,
      };
    });
  };

  const toggleAutoFail = (key: "ram8" | "badStorage" | "hdScreen", specId: string) => {
    setState((prev) => {
      const nextVal = !prev.autoFail[key];
      const nextChecked = { ...prev.checkedSpecs };
      if (nextVal) nextChecked[specId] = false;
      return {
        ...prev,
        autoFail: { ...prev.autoFail, [key]: nextVal },
        checkedSpecs: nextChecked,
      };
    });
  };

  const resetBuyerProgress = () => {
    setState((prev) => ({
      ...prev,
      checkedSpecs: {},
      autoFail: { ram8: false, badStorage: false, hdScreen: false },
    }));
  };

  return (
    <div className="container-page" style={{ display: "grid", gap: 16 }}>
      {/* Top Action Bar */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <button type="button" onClick={onBack} className="ghost">
          ← Home
        </button>
        {onOpen3DLaptop && (
          <button type="button" onClick={onOpen3DLaptop} className="primary">
            💻 Inspect Ideal Specs in 3D Laptop
          </button>
        )}
      </div>

      {/* EXAMPLE FRAMING BANNER (Always Crystal Clear at Top) */}
      <section
        className="card"
        style={{
          borderColor: "rgba(212, 175, 55, 0.72)",
          background: "linear-gradient(135deg, rgba(212, 175, 55, 0.14), rgba(10, 10, 31, 0.94))",
          display: "grid",
          gap: 10,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
          <span className="badge badge-gold">EXAMPLE: My Laptop Hunt — TT$2,300–$2,800 Budget</span>
          <span className="badge badge-cyan">Trinidad Used Buying Template</span>
        </div>
        <h1 style={{ fontSize: "clamp(22px, 4vw, 30px)", margin: "2px 0 0", lineHeight: 1.2 }}>
          Buy A Used Laptop In Trinidad — <span className="cyber-text">Without Getting Scammed</span>
        </h1>
        <p style={{ margin: 0, fontSize: 14.5, color: "#FFF3CE" }}>
          This is what <strong>I</strong> was looking for, with <strong>my</strong> budget, for <strong>my</strong> use:{" "}
          <strong>Forex + Coding + GeForce NOW (DOTA 2)</strong>. Your budget, your use, and your specs will be different.{" "}
          <strong>Use this as a TEMPLATE to learn HOW to think about buying, not WHAT to buy.</strong>
        </p>

        {/* How I Matched Specs -> Thinking + 6-Step Method */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10, marginTop: 4 }}>
          <div className="code-block" style={{ borderColor: "rgba(0, 240, 255, 0.45)" }}>
            <strong style={{ color: "#00F0FF", display: "block", marginBottom: 4 }}>How Use → Hardware Worked</strong>
            <span style={{ color: "#E8F6FF", fontFamily: "inherit" }}>
              GeForce NOW runs games on NVIDIA&apos;s cloud servers — this laptop just streams video. Zero need for RTX graphics, RGB, 144Hz, or noisy H/HX CPUs.
            </span>
          </div>
          <div className="code-block" style={{ borderColor: "rgba(0, 255, 136, 0.45)" }}>
            <strong style={{ color: "#00FF88", display: "block", marginBottom: 4 }}>Trinidad Budget Reality Check</strong>
            <span style={{ color: "#E8F6FF", fontFamily: "inherit" }}>
              Good used laptop with these specs: <strong>TT$2,300 – TT$2,800</strong>. New RTX gaming laptop:{" "}
              <strong>TT$5,500 – TT$7,500</strong> — <em>I DO NOT NEED THIS.</em>
            </span>
          </div>
          <div className="code-block" style={{ borderColor: "rgba(183, 138, 255, 0.45)" }}>
            <strong style={{ color: "#D4B8FF", display: "block", marginBottom: 4 }}>How Life Needs → Specs Worked</strong>
            <span style={{ color: "#E8F6FF", fontFamily: "inherit" }}>
              Moving room-to-room unplugged → cool/quiet <strong>U-series CPU + 50Wh+ battery</strong>. Night trading →{" "}
              <strong>backlit keyboard + numpad</strong>.
            </span>
          </div>
        </div>

        {/* 6-Step Method Ribbon */}
        <div
          style={{
            background: "rgba(5, 5, 16, 0.72)",
            border: "1px solid rgba(0, 240, 255, 0.25)",
            borderRadius: 12,
            padding: "10px 12px",
            fontSize: 13,
            color: "#CFE6FF",
          }}
        >
          <strong style={{ color: "#F3D778", display: "block", marginBottom: 4 }}>The 6-Step Hunting Method (Applies To Any Budget):</strong>
          <span>
            <strong style={{ color: "#00F0FF" }}>1.</strong> Start with YOUR use →{" "}
            <strong style={{ color: "#00F0FF" }}>2.</strong> Set YOUR budget →{" "}
            <strong style={{ color: "#00F0FF" }}>3.</strong> Pick YOUR must-haves →{" "}
            <strong style={{ color: "#00F0FF" }}>4.</strong> Ask sellers YOUR questions →{" "}
            <strong style={{ color: "#00FF88" }}>5.</strong> Score it 70/100+ →{" "}
            <strong style={{ color: "#FF7EC0" }}>6.</strong> Walk away on any Auto-Fail / Red Flag.
          </span>
        </div>
      </section>

      {/* Skill Depth Switcher (Beginner / Intermediate / Expert) */}
      <section className="card" style={{ display: "grid", gap: 8 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
          <strong style={{ fontSize: 13.5, color: "#CFE6FF" }}>
            Skill Depth: <span style={{ color: "#00F0FF", textTransform: "capitalize" }}>{level}</span>
          </strong>
          <span style={{ fontSize: 12, color: "var(--muted)" }}>
            {level === "beginner"
              ? "Plain-English Why (what happens if you skip it)"
              : level === "intermediate"
                ? "Ideal Specs + Upgrade & Compatibility Checks"
                : "Specs + PowerShell / CMD Verification Commands"}
          </span>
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
              {l === "expert" ? "Expert (Commands)" : l}
            </button>
          ))}
        </div>
      </section>

      {/* 3 MAIN TABS */}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }} role="tablist" aria-label="Laptop Buyer Tabs">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "buyer"}
          onClick={() => setTab("buyer")}
          className={tab === "buyer" ? "primary" : "ghost"}
          style={{ flex: "1 1 160px", minHeight: 48 }}
        >
          1. Buyer Checklist ({finalScore}/100)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "questions"}
          onClick={() => setTab("questions")}
          className={tab === "questions" ? "purple" : "ghost"}
          style={{ flex: "1 1 170px", minHeight: 48 }}
        >
          2. Questions To Ask Seller
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "seller"}
          onClick={() => setTab("seller")}
          className={tab === "seller" ? "gold" : "ghost"}
          style={{ flex: "1 1 160px", minHeight: 48 }}
        >
          3. Seller Proof Checklist
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "scam"}
          onClick={() => setTab("scam")}
          className={tab === "scam" ? "purple" : "ghost"}
          style={{ flex: "1 1 160px", minHeight: 48 }}
        >
          4. Scam Detector
        </button>
        {onOpenPhotoCheck && (
          <button
            type="button"
            onClick={onOpenPhotoCheck}
            className="primary"
            style={{ flex: "1 1 170px", minHeight: 48 }}
          >
            📸 Ask Buddy by Photo
          </button>
        )}
      </div>

      {/* ===================================================================== */}
      {/* TAB 1: BUYER CHECKLIST + SCORE CALCULATOR                             */}
      {/* ===================================================================== */}
      {tab === "buyer" && (
        <section style={{ display: "grid", gap: 14 }}>
          {/* Live Score & Auto-Fail Dashboard */}
          <div
            className="card"
            style={{
              borderColor: anyAutoFail
                ? "#FF2D95"
                : finalScore >= 70
                  ? "#00FF88"
                  : "rgba(0, 240, 255, 0.35)",
              background: anyAutoFail ? "rgba(55, 6, 28, 0.9)" : "rgba(10, 10, 31, 0.92)",
              display: "grid",
              gap: 12,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
              <div>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: anyAutoFail ? "#FF8AC7" : "var(--muted)" }}>
                  LIVE LAPTOP VERDICT ({checkedCount} / {BUYER_SPECS.length} Specs Checked)
                </div>
                <div
                  style={{
                    fontSize: 30,
                    fontWeight: 800,
                    color: anyAutoFail ? "#FF4D9E" : finalScore >= 70 ? "#00FF88" : "#00F0FF",
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {finalScore} / 100
                </div>
              </div>

              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="gold"
                  onClick={() => copyText("seller-msg", buildFullSellerMessage())}
                >
                  {copiedId === "seller-msg" ? "Copied Seller Questions ✓" : "📋 Copy-Paste Message To Seller"}
                </button>
                <button type="button" className="ghost" onClick={resetBuyerProgress}>
                  Reset
                </button>
              </div>
            </div>

            <div className="progress-track">
              <div
                className="progress-fill"
                style={{
                  width: `${finalScore}%`,
                  background: anyAutoFail
                    ? "#FF2D95"
                    : finalScore >= 70
                      ? "linear-gradient(90deg, #00F0FF, #00FF88)"
                      : "linear-gradient(90deg, #7B2CFF, #00F0FF)",
                }}
              />
            </div>

            {anyAutoFail ? (
              <div
                role="alert"
                style={{
                  background: "rgba(255, 45, 149, 0.2)",
                  border: "2px solid #FF2D95",
                  borderRadius: 12,
                  padding: "12px 14px",
                  color: "#FFE3F2",
                  fontWeight: 700,
                }}
              >
                🚫 DO NOT BUY — Auto Fail (Score Forced To 0/100). An 8GB RAM laptop, HDD/eMMC storage, or 1366x768 HD screen will choke on MT5 + Chrome + GeForce NOW — no matter how cheap the price!
              </div>
            ) : (
              <div
                style={{
                  fontSize: 13.5,
                  fontWeight: 700,
                  color: finalScore >= 70 ? "#00FF88" : "#CFE6FF",
                }}
              >
                {finalScore >= 85
                  ? "✅ STRONG MATCH (85+/100) — Proceed to A-F seller verification and 15-20 min live test."
                  : finalScore >= 70
                    ? "👍 PASSES MINIMUM (70+/100) — Double-check missing items & confirm price fits TT$2,300–$2,800."
                    : `Target is 70/100+ before agreeing to meet. (${Math.max(0, 70 - finalScore)} more points needed)`}
              </div>
            )}

            {/* Instant Dealbreaker Auto-Fail Toggles */}
            <div style={{ display: "grid", gap: 6 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: "#FF7EC0" }}>
                Did the seller admit ANY Instant Dealbreaker? (Tap to Auto-Fail to 0):
              </span>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {(
                  [
                    ["ram8", "ram", "RAM = 8GB"],
                    ["badStorage", "storage", "Storage = HDD / eMMC / 128GB"],
                    ["hdScreen", "screen", "Screen = 1366x768 HD"],
                  ] as ["ram8" | "badStorage" | "hdScreen", string, string][]
                ).map(([key, specId, label]) => {
                  const active = state.autoFail[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => toggleAutoFail(key, specId)}
                      style={{
                        minHeight: 44,
                        fontSize: 12.5,
                        background: active ? "rgba(255, 45, 149, 0.28)" : "rgba(255, 255, 255, 0.04)",
                        borderColor: active ? "#FF2D95" : "rgba(255, 45, 149, 0.35)",
                        color: active ? "#FFFFFF" : "#FFB5D9",
                        boxShadow: active ? "0 0 16px rgba(255, 45, 149, 0.45)" : "none",
                      }}
                    >
                      {active ? "🚫 AUTO-FAIL: " : "Flag Dealbreaker: "}
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* All 11 Spec Checkboxes */}
          {BUYER_SPECS.map((item) => {
            const checked = Boolean(state.checkedSpecs[item.id]);
            const failed = item.autoFailKey ? state.autoFail[item.autoFailKey] : false;
            return (
              <div
                key={item.id}
                className={`card ${checked && !failed ? "card-done" : ""}`}
                style={{
                  borderColor: failed ? "#FF2D95" : checked ? "rgba(0, 255, 136, 0.65)" : undefined,
                  display: "grid",
                  gap: 10,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, flexWrap: "wrap" }}>
                  <label
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 12,
                      cursor: "pointer",
                      flex: "1 1 240px",
                      minHeight: 44,
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSpec(item)}
                      style={{ width: 22, height: 22, flexShrink: 0, accentColor: "#00FF88", cursor: "pointer" }}
                    />
                    <div>
                      <strong style={{ fontSize: 16, color: failed ? "#FF7EC0" : checked ? "#00FF88" : "#E8F6FF" }}>
                        {item.number}. {item.name}
                      </strong>
                      <div style={{ fontSize: 12, color: "#00F0FF", fontWeight: 700 }}>
                        +{item.points} pts {item.autoFailKey ? "• Mandatory (Auto-Fail if below spec)" : ""}
                      </div>
                    </div>
                  </label>

                  {item.autoFailKey && item.autoFailLabel && (
                    <button
                      type="button"
                      onClick={() => toggleAutoFail(item.autoFailKey!, item.id)}
                      style={{
                        minHeight: 40,
                        fontSize: 12,
                        padding: "4px 10px",
                        background: failed ? "rgba(255, 45, 149, 0.25)" : "rgba(255,255,255,0.04)",
                        borderColor: failed ? "#FF2D95" : "rgba(255,45,149,0.35)",
                        color: failed ? "#FFFFFF" : "#FF9ECF",
                      }}
                    >
                      {failed ? "🚫 Auto-Fail Active" : item.autoFailLabel}
                    </button>
                  )}
                </div>

                <div style={{ display: "grid", gap: 6, fontSize: 13.5 }}>
                  <div>
                    <strong style={{ color: "#00FF88" }}>Ideal: </strong>
                    <span style={{ color: "#E8F6FF" }}>{item.ideal}</span>
                  </div>
                  <div>
                    <strong style={{ color: "#FF7EC0" }}>Avoid: </strong>
                    <span style={{ color: "#FCE8F3" }}>{item.avoid}</span>
                  </div>
                  <div>
                    <strong style={{ color: "#00F0FF" }}>Why: </strong>
                    <span style={{ color: "#CFE6FF" }}>{item.whyPlain}</span>
                  </div>

                  {level !== "beginner" && (
                    <div className="code-block" style={{ borderColor: "rgba(212, 175, 55, 0.45)" }}>
                      <strong style={{ color: "#F3D778", display: "block", marginBottom: 2 }}>Spec & Buying Check:</strong>
                      <span style={{ color: "#FFF6D9", fontFamily: "inherit" }}>{item.intermExtra}</span>
                    </div>
                  )}

                  {level === "expert" && item.expertCmd && (
                    <div className="code-block cmd-block">
                      <div style={{ display: "grid", gap: 3 }}>
                        <span style={{ fontSize: 11.5, color: "#8A9AB5", fontFamily: "inherit" }}>
                          {item.expertCmd.label}:
                        </span>
                        <code className="cmd-code">{item.expertCmd.cmd}</code>
                      </div>
                      <button
                        type="button"
                        className="ghost cmd-copy-btn"
                        style={{ minHeight: 38, fontSize: 12 }}
                        onClick={() => copyText(`cmd-${item.id}`, item.expertCmd!.cmd)}
                      >
                        {copiedId === `cmd-${item.id}` ? "Copied ✓" : "Copy"}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: QUESTIONS TO ASK SELLER + IN-PERSON CHECKS + RED FLAGS         */}
      {/* ===================================================================== */}
      {tab === "questions" && (
        <section style={{ display: "grid", gap: 14 }}>
          <div className="card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
            <div>
              <strong style={{ fontSize: 16, color: "#00F0FF" }}>Send These A–F Questions Before Leaving Home</strong>
              <div style={{ fontSize: 13, color: "var(--muted)" }}>
                Polite, clear, zero wasted trips. Includes 15–20 minute live testing at meeting instead of asking to borrow the laptop.
              </div>
            </div>
            <button
              type="button"
              className="gold"
              onClick={() => copyText("all-questions", buildFullSellerMessage())}
            >
              {copiedId === "all-questions" ? "Copied Full A–F List ✓" : "📋 Copy Full Seller Message"}
            </button>
          </div>

          {QUESTION_GROUPS.map((grp) => (
            <div key={grp.group} className="card" style={{ display: "grid", gap: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                <strong style={{ fontSize: 16, color: "#00F0FF" }}>{grp.title}</strong>
                <button
                  type="button"
                  className="ghost"
                  style={{ minHeight: 36, fontSize: 12, padding: "4px 10px" }}
                  onClick={() =>
                    copyText(
                      `grp-${grp.group}`,
                      `${grp.title}\n${grp.questions.map((q) => `${q.num}. ${q.text}`).join("\n")}`,
                    )
                  }
                >
                  {copiedId === `grp-${grp.group}` ? "Copied ✓" : `Copy Group ${grp.group}`}
                </button>
              </div>
              <div style={{ display: "grid", gap: 8 }}>
                {grp.questions.map((q) => (
                  <div
                    key={q.num}
                    style={{
                      padding: "8px 10px",
                      borderRadius: 10,
                      background: "rgba(5, 5, 16, 0.72)",
                      border: "1px solid rgba(0, 240, 255, 0.16)",
                      fontSize: 13.5,
                      color: "#E8F6FF",
                    }}
                  >
                    <strong style={{ color: "#D4AF37", marginRight: 6 }}>{q.num}.</strong>
                    {q.text}
                  </div>
                ))}
              </div>
            </div>
          ))}

          {/* In-Person Meeting Checks */}
          <div className="card" style={{ borderColor: "rgba(0, 255, 136, 0.45)", display: "grid", gap: 10 }}>
            <strong style={{ fontSize: 16, color: "#00FF88" }}>
              In-Person Meeting Checks (15–20 Minutes Before You Pay)
            </strong>
            <div style={{ display: "grid", gap: 8 }}>
              {IN_PERSON_CHECKS.map((chk, idx) => {
                const done = Boolean(state.checkedInPerson[idx]);
                return (
                  <label
                    key={chk}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      cursor: "pointer",
                      minHeight: 42,
                      padding: "6px 10px",
                      borderRadius: 10,
                      background: done ? "rgba(0, 255, 136, 0.1)" : "rgba(5, 5, 16, 0.7)",
                      border: `1px solid ${done ? "rgba(0,255,136,0.5)" : "rgba(255,255,255,0.1)"}`,
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={done}
                      onChange={() =>
                        setState((prev) => ({
                          ...prev,
                          checkedInPerson: { ...prev.checkedInPerson, [idx]: !done },
                        }))
                      }
                      style={{ width: 20, height: 20, flexShrink: 0, accentColor: "#00FF88" }}
                    />
                    <span style={{ fontSize: 13.5, color: done ? "#00FF88" : "#E8F6FF" }}>{chk}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Red Flags — Walk Away */}
          <div className="card" style={{ borderColor: "rgba(255, 45, 149, 0.65)", background: "rgba(38, 6, 24, 0.78)", display: "grid", gap: 10 }}>
            <strong style={{ fontSize: 16, color: "#FF7EC0" }}>🚩 RED FLAGS — Walk Away Immediately</strong>
            <div style={{ display: "grid", gap: 6 }}>
              {RED_FLAGS.map((flag) => (
                <div
                  key={flag}
                  style={{
                    padding: "8px 10px",
                    borderRadius: 10,
                    background: "rgba(5, 5, 16, 0.72)",
                    border: "1px solid rgba(255, 45, 149, 0.3)",
                    fontSize: 13.5,
                    color: "#FFE3F2",
                  }}
                >
                  • {flag}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* TAB 4: SCAM DETECTOR                                                  */}
      {/* ===================================================================== */}
      {tab === "scam" && (
        <section>
          <ScamDetector onOpenPhotoCheck={onOpenPhotoCheck} />
        </section>
      )}

      {/* ===================================================================== */}
      {/* TAB 3: SELLER CHECKLIST                                               */}
      {/* ===================================================================== */}
      {tab === "seller" && (
        <section style={{ display: "grid", gap: 14 }}>
          <div className="card" style={{ borderColor: "rgba(212, 175, 55, 0.65)", display: "grid", gap: 10 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
              <div>
                <strong style={{ fontSize: 17, color: "#F3D778" }}>
                  Selling A Used Laptop? Provide These For A Fast Cash Sale
                </strong>
                <div style={{ fontSize: 13, color: "#CFE6FF", marginTop: 2 }}>
                  When serious buyers see honest screenshots upfront, you sell faster without endless back-and-forth DMs.
                </div>
              </div>
              <button
                type="button"
                className="gold"
                onClick={() =>
                  copyText(
                    "seller-proof",
                    `SERIOUS SELLER PROOF PACK:\n${SELLER_PROOF_ITEMS.map((it, i) => `${i + 1}. ${it}`).join("\n")}\n\nNote: Good sellers answer all questions. Scammers say 'just come'.`,
                  )
                }
              >
                {copiedId === "seller-proof" ? "Copied Seller List ✓" : "📋 Copy Seller Checklist"}
              </button>
            </div>

            <div
              style={{
                background: "rgba(0, 240, 255, 0.1)",
                border: "1px solid #00F0FF",
                borderRadius: 12,
                padding: "10px 12px",
                fontSize: 14,
                fontWeight: 700,
                color: "#E8F6FF",
              }}
            >
              💡 &ldquo;Good sellers answer all questions. Scammers say &apos;just come&apos;.&rdquo;
            </div>

            <div style={{ display: "grid", gap: 8 }}>
              {SELLER_PROOF_ITEMS.map((item, idx) => {
                const ready = Boolean(state.checkedSeller[idx]);
                return (
                  <label
                    key={item}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      cursor: "pointer",
                      minHeight: 44,
                      padding: "8px 10px",
                      borderRadius: 10,
                      background: ready ? "rgba(0, 255, 136, 0.1)" : "rgba(5, 5, 16, 0.72)",
                      border: `1px solid ${ready ? "rgba(0, 255, 136, 0.5)" : "rgba(255,255,255,0.12)"}`,
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={ready}
                      onChange={() =>
                        setState((prev) => ({
                          ...prev,
                          checkedSeller: { ...prev.checkedSeller, [idx]: !ready },
                        }))
                      }
                      style={{ width: 20, height: 20, flexShrink: 0, accentColor: "#00FF88" }}
                    />
                    <span style={{ fontSize: 13.5, color: ready ? "#00FF88" : "#E8F6FF" }}>
                      <strong>{idx + 1}. </strong>
                      {item}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* BOTTOM SECTION: MAKE YOUR OWN VERSION (EDUCATIONAL TEMPLATE BUILDER)  */}
      {/* ===================================================================== */}
      <section
        className="card card-purple"
        style={{ display: "grid", gap: 12, borderColor: "rgba(183, 138, 255, 0.55)" }}
      >
        <div>
          <span className="badge badge-purple">Your Turn • Customizable Template</span>
          <h2 style={{ fontSize: 20, margin: "8px 0 4px" }}>Make Your Own Version</h2>
          <p style={{ margin: 0, fontSize: 13.5, color: "#CFE6FF" }}>
            Use my hunt as a template. Change the specs to fit <strong>YOU</strong>.
          </p>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 10 }}>
          <label style={{ display: "grid", gap: 5, fontSize: 12.5, fontWeight: 700, color: "#00F0FF" }}>
            My Use:
            <input
              type="text"
              value={state.customUse}
              onChange={(e) => setState((prev) => ({ ...prev, customUse: e.target.value }))}
              placeholder="e.g. University + Editing / Accounting / Gaming"
            />
          </label>
          <label style={{ display: "grid", gap: 5, fontSize: 12.5, fontWeight: 700, color: "#00FF88" }}>
            My Budget (TT$):
            <input
              type="text"
              value={state.customBudget}
              onChange={(e) => setState((prev) => ({ ...prev, customBudget: e.target.value }))}
              placeholder="e.g. 3,000"
            />
          </label>
          <label style={{ display: "grid", gap: 5, fontSize: 12.5, fontWeight: 700, color: "#F3D778" }}>
            My Must-Haves:
            <input
              type="text"
              value={state.customMustHaves}
              onChange={(e) => setState((prev) => ({ ...prev, customMustHaves: e.target.value }))}
              placeholder="e.g. 16GB RAM, 512GB SSD, FHD IPS"
            />
          </label>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <span style={{ fontSize: 12.5, color: "var(--muted)" }}>
            Copies a clean customizable checklist + all seller verification questions & red flags ready to edit in Notes or WhatsApp.
          </span>
          <button
            type="button"
            className="primary"
            onClick={() =>
              copyText(
                "custom-template",
                buildCustomTemplateMessage(state.customUse, state.customBudget, state.customMustHaves),
              )
            }
          >
            {copiedId === "custom-template" ? "Copied My Template ✓" : "📋 Copy My Template"}
          </button>
        </div>
      </section>
    </div>
  );
}
