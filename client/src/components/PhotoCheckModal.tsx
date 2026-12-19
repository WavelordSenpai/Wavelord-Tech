import { useRef, useState } from "react";
import { recordPhotoCheck } from "../data/xpStore";

interface PhotoCheckResult {
  isBlurry: boolean;
  blurMessage: string;
  itemName: string;
  deviceType: string;
  specs: string[];
  score: number;
  tier: "green" | "yellow" | "red";
  pros: string[];
  cons: string[];
  ttPriceRange: string;
  questionsForSeller: string[];
  verdict: "BUY" | "NEGOTIATE" | "DON'T BUY" | "RETAKE";
  summary: string;
}

interface PhotoCheckModalProps {
  open: boolean;
  onClose: () => void;
  onToast?: (msg: string) => void;
}

function resizeImageToJpeg(file: File): Promise<{ base64: string; thumb: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image format."));
      img.onload = () => {
        const maxSide = 1024;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("Canvas unavailable."));
        ctx.drawImage(img, 0, 0, w, h);
        const base64 = canvas.toDataURL("image/jpeg", 0.78);

        // Compact thumbnail for localStorage history
        const tScale = Math.min(1, 180 / Math.max(img.width, img.height));
        const tCanvas = document.createElement("canvas");
        tCanvas.width = Math.max(1, Math.round(img.width * tScale));
        tCanvas.height = Math.max(1, Math.round(img.height * tScale));
        const tCtx = tCanvas.getContext("2d");
        tCtx?.drawImage(img, 0, 0, tCanvas.width, tCanvas.height);
        const thumb = tCanvas.toDataURL("image/jpeg", 0.65);

        resolve({ base64, thumb, mimeType: "image/jpeg" });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function PhotoCheckModal({ open, onClose, onToast }: PhotoCheckModalProps) {
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const [preview, setPreview] = useState<string>("");
  const [thumb, setThumb] = useState<string>("");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<PhotoCheckResult | null>(null);

  if (!open) return null;

  const handleFile = async (file?: File | null) => {
    if (!file) return;
    setError("");
    setResult(null);
    try {
      const processed = await resizeImageToJpeg(file);
      setPreview(processed.base64);
      setThumb(processed.thumb);
    } catch (e: any) {
      setError(e?.message || "Could not load photo.");
    }
  };

  const runAnalysis = async () => {
    if (!preview) {
      setError("Take or upload a photo first.");
      return;
    }
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const res = await fetch("/api/photo-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: preview,
          mimeType: "image/jpeg",
          note: note.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Photo analysis failed. Try again.");
        return;
      }
      const typed = data as PhotoCheckResult;
      setResult(typed);
      const msgs = recordPhotoCheck({
        thumbnail: thumb,
        itemName: typed.itemName || "Tech Photo",
        verdict: typed.verdict || "RETAKE",
        score: Number(typed.score) || 0,
        tier: typed.tier || "yellow",
        ttPriceRange: typed.ttPriceRange || "Retake photo to price",
        summary: typed.summary || typed.blurMessage || "",
      });
      msgs.forEach((m) => onToast?.(m));
    } catch {
      setError("Network error while checking photo. Make sure you're online and try again.");
    } finally {
      setLoading(false);
    }
  };

  const tierColors =
    result?.tier === "green"
      ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-200"
      : result?.tier === "red"
        ? "border-red-400/50 bg-red-500/15 text-red-200"
        : "border-amber-400/50 bg-amber-500/15 text-amber-200";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-cyan-400/35 bg-[#0B0E17] p-5 sm:p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <img
              src="/assets/logo/wavelord-W-logo.png"
              alt="Wave Buddy"
              className="w-9 h-9 object-contain shrink-0"
            />
            <div>
              <h2 className="text-lg sm:text-xl font-black text-white">Ask Buddy by Photo</h2>
              <p className="text-xs text-slate-300">Snap a laptop sticker, Task Manager screen, or Marketplace listing.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] rounded-xl border border-white/15 bg-white/5 text-white hover:bg-white/10 cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Hidden inputs */}
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
        <input
          ref={uploadInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />

        <div className="grid grid-cols-2 gap-2.5 mb-3">
          <button
            type="button"
            onClick={() => cameraInputRef.current?.click()}
            className="min-h-[46px] rounded-xl border border-cyan-300/45 bg-cyan-400/15 text-cyan-100 text-xs sm:text-sm font-bold hover:bg-cyan-400/25 cursor-pointer"
          >
            📷 Take Photo
          </button>
          <button
            type="button"
            onClick={() => uploadInputRef.current?.click()}
            className="min-h-[46px] rounded-xl border border-purple-300/45 bg-purple-500/15 text-purple-100 text-xs sm:text-sm font-bold hover:bg-purple-500/25 cursor-pointer"
          >
            🖼️ Upload Screenshot
          </button>
        </div>

        {preview && (
          <div className="rounded-2xl border border-white/10 bg-black/50 p-2 mb-3">
            <img
              src={preview}
              alt="Selected item"
              className="w-full max-h-56 object-contain rounded-xl mx-auto"
            />
          </div>
        )}

        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Optional note (e.g. 'Seller asking TT$2,800')"
          className="w-full min-h-[44px] rounded-xl border border-white/15 bg-black/45 px-3.5 text-sm text-white placeholder:text-slate-500 mb-3 focus:outline-none focus:border-cyan-400/60"
        />

        <button
          type="button"
          onClick={runAnalysis}
          disabled={loading || !preview}
          className="w-full min-h-[46px] rounded-xl font-extrabold text-sm text-slate-950 bg-gradient-to-r from-[#00F0FF] via-[#7B2CFF] to-[#D946EF] disabled:opacity-50 cursor-pointer"
        >
          {loading ? "Checking photo with Wave Buddy..." : "Is This Good or Not? — Check Photo"}
        </button>

        {error && (
          <div className="mt-4 rounded-xl border border-red-400/45 bg-red-500/15 px-3.5 py-2.5 text-xs text-red-100">
            {error}
          </div>
        )}

        {result && (
          <div className="mt-5 space-y-4">
            {result.isBlurry ? (
              <div className="rounded-2xl border border-amber-400/50 bg-amber-500/15 p-4 text-amber-100">
                <p className="font-black text-base">⚠️ Retake Needed</p>
                <p className="text-sm mt-1">
                  {result.blurMessage || "Photo blurry, take again closer to sticker."}
                </p>
              </div>
            ) : (
              <>
                <div className={`rounded-2xl border p-4 ${tierColors}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs uppercase font-bold tracking-wider opacity-80">{result.deviceType}</p>
                      <h3 className="text-lg font-black">{result.itemName}</h3>
                    </div>
                    <div className="text-right">
                      <span className="inline-block px-3 py-1 rounded-full bg-black/35 text-xs font-black">
                        {result.verdict}
                      </span>
                      <p className="text-xs font-bold mt-1">Score: {result.score}/100</p>
                    </div>
                  </div>
                  <p className="text-xs sm:text-sm mt-2">{result.summary}</p>
                  <p className="text-xs font-bold mt-2">Fair TT$ Range: {result.ttPriceRange}</p>
                </div>

                {result.specs.length > 0 && (
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3.5">
                    <h4 className="text-[11px] font-bold uppercase tracking-wider text-cyan-300 mb-2">Detected Specs</h4>
                    <div className="flex flex-wrap gap-1.5">
                      {result.specs.map((s, i) => (
                        <span key={i} className="text-xs px-2.5 py-1 rounded-lg bg-black/40 border border-white/10 text-slate-100">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-emerald-400/20 bg-emerald-500/5 p-3.5">
                    <h4 className="text-[11px] font-bold uppercase tracking-wider text-emerald-300 mb-1.5">Good</h4>
                    <ul className="space-y-1 text-xs text-slate-200">
                      {result.pros.map((p, i) => (
                        <li key={i}>• {p}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-2xl border border-red-400/20 bg-red-500/5 p-3.5">
                    <h4 className="text-[11px] font-bold uppercase tracking-wider text-red-300 mb-1.5">Watch Out</h4>
                    <ul className="space-y-1 text-xs text-slate-200">
                      {result.cons.map((c, i) => (
                        <li key={i}>• {c}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3.5">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-purple-300 mb-1.5">
                    3 Questions For Seller
                  </h4>
                  <ul className="space-y-1.5 text-xs text-slate-200">
                    {result.questionsForSeller.map((q, i) => (
                      <li key={i}>
                        {i + 1}. {q}
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
