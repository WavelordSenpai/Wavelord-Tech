import { useMemo, useState } from "react";
import { recordScamCheck } from "../data/xpStore";

interface FlagResult {
  level: "SAFE" | "CAREFUL" | "SCAM";
  score: number;
  headline: string;
  reasons: string[];
  questions: string[];
  inPersonChecks: string[];
}

function analyzeListing(rawText: string, priceInput: string): FlagResult {
  const text = rawText.toLowerCase();
  const numericPrice = Number(priceInput.replace(/[^0-9.]/g, "")) || extractTTPrice(text);
  const reasons: string[] = [];
  let risk = 0;

  // Unrealistically cheap RTX / high-end gear check
  if (
    /(rtx\s*(3060|3070|3080|4050|4060|4070|4080|4090)|macbook\s*pro|ps5)/i.test(text) &&
    numericPrice > 0 &&
    numericPrice < 2600
  ) {
    risk += 45;
    reasons.push(
      `Listed price (~TT$${numericPrice.toLocaleString()}) looks far too low for that high-end hardware — common bait listing.`
    );
  }

  // Generic very cheap laptop check
  if (/laptop|i5|i7|ryzen/i.test(text) && numericPrice > 0 && numericPrice < 1100) {
    risk += 25;
    reasons.push(
      `Price (~TT$${numericPrice.toLocaleString()}) is unusually low for a working modern laptop — verify condition carefully.`
    );
  }

  // Fake "gaming" / weak CPU traps
  if (
    /gaming/i.test(text) &&
    /(celeron|pentium|n100|n200|n4020|atom|athlon|dual\s*core|i3\s*(4th|5th|6th|7th|8th|9th|10th)|4gb)/i.test(text)
  ) {
    risk += 35;
    reasons.push(
      'Listing says "Gaming" but mentions an entry-level CPU or 4GB RAM — it will struggle with modern games and trading apps.'
    );
  }

  // Weak storage traps
  if (/(hdd|hard\s*drive|emmc|64gb|128gb)/i.test(text) && !/ssd/i.test(text)) {
    risk += 20;
    reasons.push("Mentions HDD, eMMC, or tiny 64–128GB storage instead of a fast 512GB NVMe SSD.");
  }

  // Deposit / urgent payment scams
  if (/(deposit|hold\s*it|down\s*payment|western\s*union|zelle|send\s*money|pay\s*first|urgent\s*sale|leaving\s*country)/i.test(text)) {
    risk += 40;
    reasons.push(
      "Requests an upfront deposit or uses urgency language ('leaving country', 'hold it') — never pay before testing in person."
    );
  }

  // Missing charger / battery / "just needs"
  if (/(no\s*charger|needs?\s*battery|just\s*needs|for\s*parts|quick\s*fix|small\s*crack|bios\s*lock|icloud\s*lock|no\s*power)/i.test(text)) {
    risk += 28;
    reasons.push(
      "Admits missing charger/battery, lock, or 'just needs a small fix' — hidden motherboard repairs often cost more than the laptop."
    );
  }

  // Missing model number check
  const hasModel =
    /(latitude|thinkpad|elitebook|probook|pavilion|inspiron|vivobook|zenbook|ideapad|legion|nitro|tuf|omen|rog|macbook|iphone\s*\d+|galaxy\s*[sa]\d+|cfi-\d+|archer|deskjet|q[67]\d[a-z]|mini\s*4k|quest\s*3)/i.test(
      text
    );
  if (!hasModel && text.length > 20) {
    risk += 20;
    reasons.push("No clear model number listed (e.g., Latitude 5520, ThinkPad T14) — harder to verify real specs and fair price.");
  }

  // No Task Manager / sticker mention
  if (text.length > 25 && !/(task\s*manager|sticker|serial|specs?\s*shown|about\s*pc|receipt|warranty)/i.test(text)) {
    risk += 12;
    reasons.push("No mention of a Task Manager screenshot, serial sticker photo, or proof of purchase.");
  }

  // Good positive signals reduce risk slightly
  if (/(meet\s*in\s*person|public\s*place|mall|bank|test\s*before\s*buying|task\s*manager|receipt)/i.test(text)) {
    risk = Math.max(0, risk - 15);
  }
  if (/(i5\s*(11|12|13)|ryzen\s*5\s*(5500u|5600u|7530u)|ryzen\s*7\s*(5700u|7730u)|16gb|512gb\s*nvme)/i.test(text)) {
    risk = Math.max(0, risk - 10);
  }

  const clamped = Math.min(100, Math.max(0, risk));
  let level: FlagResult["level"] = "SAFE";
  let headline = "This listing looks reasonably clear — still test in person.";
  if (clamped >= 55) {
    level = "SCAM";
    headline = "This listing looks high-risk — walk away or demand full in-person proof.";
  } else if (clamped >= 25) {
    level = "CAREFUL";
    headline = "This listing looks risky — double-check these details before paying a dollar.";
  }

  if (reasons.length === 0) {
    reasons.push("No obvious scam wording or impossible pricing detected in the pasted text.");
  }

  return {
    level,
    score: clamped,
    headline,
    reasons: reasons.slice(0, 5),
    questions: [
      "Can you send a clear photo of Task Manager → Performance (CPU, RAM, SSD) AND the bottom model sticker?",
      "Does it come with the original charger, and how long does the battery hold unplugged?",
      "Can we meet at a bright, safe public mall spot with Wi-Fi so I can test it before paying?",
    ],
    inPersonChecks: [
      "Verify CPU, RAM (2×8GB vs 1×16GB), and 512GB NVMe SSD live inside Windows Task Manager.",
      "Open a solid white & black page to check for dead pixels, white spots, or cracked hinges.",
      "Plug in the charger, test every USB/HDMI port, keyboard keys, Wi-Fi, webcam, and speakers.",
      "Never transfer a deposit beforehand — pay cash/LINX only after testing passes.",
    ],
  };
}

function extractTTPrice(text: string): number {
  const m = text.match(/(?:tt\$|\$|ttd)\s*([0-9][0-9,]{2,6})/i);
  if (!m) return 0;
  return Number(m[1].replace(/,/g, "")) || 0;
}

const SAMPLE_SCAM = `URGENT SALE leaving country! Gaming Laptop RTX 4060 super fast! Only TT$1,900!! No charger, just needs battery. Send $400 deposit to hold it today on Facebook Marketplace.`;

interface ScamDetectorProps {
  onOpenPhotoCheck?: () => void;
}

export function ScamDetector({ onOpenPhotoCheck }: ScamDetectorProps) {
  const [listingText, setListingText] = useState("");
  const [priceText, setPriceText] = useState("");
  const [submitted, setSubmitted] = useState<FlagResult | null>(null);

  const badgeStyle = useMemo(() => {
    if (!submitted) return "";
    if (submitted.level === "SCAM") return "border-red-400/50 bg-red-500/15 text-red-200";
    if (submitted.level === "CAREFUL") return "border-amber-400/50 bg-amber-500/15 text-amber-200";
    return "border-emerald-400/50 bg-emerald-500/15 text-emerald-200";
  }, [submitted]);

  const handleCheck = () => {
    if (!listingText.trim() && !priceText.trim()) return;
    recordScamCheck();
    setSubmitted(analyzeListing(listingText, priceText));
  };

  return (
    <div className="rounded-3xl border border-white/10 bg-slate-950/75 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-white">Scam Detector — Paste Listing</h2>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            Paste Facebook Marketplace text, WhatsApp ads, or shop listings to spot Trinidad red flags instantly.
          </p>
        </div>
        {onOpenPhotoCheck && (
          <button
            type="button"
            onClick={onOpenPhotoCheck}
            className="min-h-[42px] px-4 py-2 rounded-xl border border-cyan-300/40 bg-cyan-400/15 text-cyan-100 text-xs font-bold hover:bg-cyan-400/25 cursor-pointer"
          >
            📸 Check Screenshot Photo
          </button>
        )}
      </div>

      <div className="space-y-3">
        <textarea
          value={listingText}
          onChange={(e) => setListingText(e.target.value)}
          rows={5}
          placeholder="Paste listing description, seller message, or Facebook Marketplace copy here..."
          className="w-full rounded-2xl border border-white/15 bg-black/50 p-3.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400/60"
        />
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={priceText}
            onChange={(e) => setPriceText(e.target.value)}
            placeholder="Optional price in TT$ (e.g. 2500)"
            className="flex-1 min-h-[44px] rounded-xl border border-white/15 bg-black/50 px-3.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400/60"
          />
          <button
            type="button"
            onClick={handleCheck}
            className="min-h-[44px] px-6 py-2.5 rounded-xl font-bold text-sm text-slate-950 bg-gradient-to-r from-[#00F0FF] via-[#7B2CFF] to-[#D946EF] cursor-pointer hover:brightness-110"
          >
            Analyze Listing Risk
          </button>
          <button
            type="button"
            onClick={() => {
              setListingText(SAMPLE_SCAM);
              setPriceText("1900");
              setSubmitted(analyzeListing(SAMPLE_SCAM, "1900"));
            }}
            className="min-h-[44px] px-4 py-2.5 rounded-xl border border-white/15 bg-white/5 text-slate-200 text-xs font-semibold hover:bg-white/10 cursor-pointer"
          >
            Try Example
          </button>
        </div>
      </div>

      {submitted && (
        <div className="mt-6 space-y-4">
          <div className={`rounded-2xl border p-4 ${badgeStyle}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-lg font-black tracking-wide">
                {submitted.level === "SCAM" ? "🚨 SCAM ALERT" : submitted.level === "CAREFUL" ? "⚠️ CAREFUL" : "✅ LOOKS SAFER"}
              </span>
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-black/30">
                Risk Score: {submitted.score}/100
              </span>
            </div>
            <p className="text-sm mt-2 font-medium">{submitted.headline}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-300 mb-2">Why It Was Flagged</h3>
              <ul className="space-y-2 text-xs text-slate-200 leading-relaxed">
                {submitted.reasons.map((r, i) => (
                  <li key={i}>• {r}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-purple-300 mb-2">3 Questions For Seller</h3>
              <ul className="space-y-2 text-xs text-slate-200 leading-relaxed">
                {submitted.questions.map((q, i) => (
                  <li key={i}>{i + 1}. {q}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-300 mb-2">Check In Person</h3>
              <ul className="space-y-2 text-xs text-slate-200 leading-relaxed">
                {submitted.inPersonChecks.map((c, i) => (
                  <li key={i}>✓ {c}</li>
                ))}
              </ul>
            </div>
          </div>

          <p className="text-[11px] text-slate-400">
            Note: Scam Detector evaluates listing wording and pricing patterns only — it never names or accuses specific individuals.
          </p>
        </div>
      )}
    </div>
  );
}
