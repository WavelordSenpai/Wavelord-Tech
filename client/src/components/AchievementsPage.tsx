import { useEffect, useState } from "react";
import {
  TOTAL_DEVICES_COUNT,
  XP_RULES,
  XP_UPDATED_EVENT,
  calculateTotalXP,
  getBadges,
  getDevicesExploredCount,
  getXPLevelInfo,
  loadXPState,
  type XPState,
} from "../data/xpStore";

interface AchievementsPageProps {
  onOpenPhotoCheck: () => void;
  onGoVRRoom: () => void;
  onGoScamDetector: () => void;
}

export function AchievementsPage({
  onOpenPhotoCheck,
  onGoVRRoom,
  onGoScamDetector,
}: AchievementsPageProps) {
  const [state, setState] = useState<XPState>(() => loadXPState());

  useEffect(() => {
    const sync = () => setState(loadXPState());
    window.addEventListener(XP_UPDATED_EVENT, sync);
    return () => window.removeEventListener(XP_UPDATED_EVENT, sync);
  }, []);

  const totalXP = calculateTotalXP(state);
  const levelInfo = getXPLevelInfo(totalXP);
  const badges = getBadges(state);
  const explored = getDevicesExploredCount(state);
  const exploded = state.exploded100Devices.length;
  const broken = state.breakItTested.length;

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-10">
      <div className="rounded-3xl border border-cyan-400/25 bg-slate-950/80 p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <img
              src="/assets/logo/wavelord-W-logo.png"
              alt="Wavelord Tech"
              className="w-12 h-12 object-contain shrink-0"
            />
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-cyan-300">My XP & Progress</p>
              <h1 className="text-2xl sm:text-3xl font-black text-white">{totalXP.toLocaleString()} XP</h1>
              <p className="text-xs sm:text-sm text-purple-200 font-semibold">
                Level {levelInfo.level} • {levelInfo.title}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-amber-300/30 bg-amber-400/10 px-4 py-2.5 text-xs text-amber-100 font-semibold max-w-xs">
            XP = Early Access on Wavelord Website — Coming Soon
          </div>
        </div>

        <div className="mt-5">
          <div className="flex items-center justify-between text-xs text-slate-300 mb-1.5">
            <span>{explored} / {TOTAL_DEVICES_COUNT} Devices Explored</span>
            <span>{levelInfo.pct}% to next rank</span>
          </div>
          <div className="h-3 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#00F0FF] via-[#7B2CFF] to-[#D946EF] transition-all duration-500"
              style={{ width: `${levelInfo.pct}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 mt-5">
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-center">
            <div className="text-xl sm:text-2xl font-black text-cyan-300">{explored}/{TOTAL_DEVICES_COUNT}</div>
            <div className="text-[11px] text-slate-300">Explored</div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-center">
            <div className="text-xl sm:text-2xl font-black text-purple-300">{exploded}/{TOTAL_DEVICES_COUNT}</div>
            <div className="text-[11px] text-slate-300">Exploded 100%</div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-center">
            <div className="text-xl sm:text-2xl font-black text-fuchsia-300">{broken}/{TOTAL_DEVICES_COUNT}</div>
            <div className="text-[11px] text-slate-300">Break It Tests</div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5 mt-5">
          <button
            type="button"
            onClick={onGoVRRoom}
            className="min-h-[42px] px-4 rounded-xl bg-gradient-to-r from-[#00F0FF] to-[#7B2CFF] text-slate-950 text-xs font-extrabold cursor-pointer"
          >
            Enter VR Room (17 Devices)
          </button>
          <button
            type="button"
            onClick={onOpenPhotoCheck}
            className="min-h-[42px] px-4 rounded-xl border border-cyan-300/40 bg-cyan-400/15 text-cyan-100 text-xs font-bold cursor-pointer"
          >
            📸 Ask Buddy by Photo (+{XP_RULES.firstPhotoCheck} XP)
          </button>
          <button
            type="button"
            onClick={onGoScamDetector}
            className="min-h-[42px] px-4 rounded-xl border border-purple-300/40 bg-purple-500/15 text-purple-100 text-xs font-bold cursor-pointer"
          >
            🛡️ Scam Detector
          </button>
        </div>
      </div>

      {/* Badges */}
      <div className="rounded-3xl border border-white/10 bg-slate-950/75 p-5 sm:p-6">
        <h2 className="text-lg sm:text-xl font-black text-white mb-4">My Badges</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {badges.map((badge) => (
            <div
              key={badge.id}
              className={`rounded-2xl border p-4 transition-all ${
                badge.unlocked
                  ? "border-cyan-300/45 bg-gradient-to-br from-cyan-400/10 via-purple-500/10 to-transparent"
                  : "border-white/10 bg-white/[0.02] opacity-70"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-2xl">{badge.icon}</span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    badge.unlocked
                      ? "bg-emerald-400/20 text-emerald-200 border border-emerald-400/40"
                      : "bg-white/10 text-slate-300"
                  }`}
                >
                  {badge.unlocked ? "UNLOCKED" : badge.progress}
                </span>
              </div>
              <h3 className="text-sm font-black text-white mt-2.5">{badge.name}</h3>
              <p className="text-xs text-slate-300 mt-1">{badge.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* How to Earn XP */}
      <div className="rounded-3xl border border-white/10 bg-slate-950/75 p-5 sm:p-6">
        <h2 className="text-lg font-black text-white mb-3">How XP Works</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-200">
          <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3 flex justify-between">
            <span>First Device Opened</span>
            <span className="font-bold text-cyan-300">+{XP_RULES.firstDeviceOpened} XP</span>
          </div>
          <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3 flex justify-between">
            <span>Per Device Exploded to 100%</span>
            <span className="font-bold text-cyan-300">+{XP_RULES.perDeviceExploded100} XP</span>
          </div>
          <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3 flex justify-between">
            <span>Read All 3 Levels (B/I/E) on a Device</span>
            <span className="font-bold text-cyan-300">+{XP_RULES.perDeviceAllLevels} XP</span>
          </div>
          <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3 flex justify-between">
            <span>All 17 Devices Exploded Bonus</span>
            <span className="font-bold text-purple-300">+{XP_RULES.all17Exploded} XP</span>
          </div>
          <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3 flex justify-between">
            <span>Per Break It Mode Test</span>
            <span className="font-bold text-fuchsia-300">+{XP_RULES.perBreakItTest} XP</span>
          </div>
          <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3 flex justify-between">
            <span>First Photo Check</span>
            <span className="font-bold text-emerald-300">+{XP_RULES.firstPhotoCheck} XP</span>
          </div>
          <div className="rounded-xl bg-white/[0.03] border border-amber-400/25 p-3 flex justify-between sm:col-span-2">
            <span>Master Builder (All 17 Exploded + All 17 Break It Tests)</span>
            <span className="font-bold text-amber-300">+{XP_RULES.masterBuilder} XP</span>
          </div>
        </div>
      </div>

      {/* Photo Check History ("My Checks") */}
      <div className="rounded-3xl border border-white/10 bg-slate-950/75 p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2 mb-4">
          <h2 className="text-lg font-black text-white">My Checks (Photo History)</h2>
          <button
            type="button"
            onClick={onOpenPhotoCheck}
            className="text-xs font-bold text-cyan-300 hover:underline cursor-pointer"
          >
            + New Photo Check
          </button>
        </div>

        {state.photoChecks.length === 0 ? (
          <p className="text-xs text-slate-400">
            No photo checks saved yet. Tap "Ask Buddy by Photo" to snap a laptop sticker or listing.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {state.photoChecks.map((chk) => (
              <div
                key={chk.id}
                className="flex gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3"
              >
                {chk.thumbnail ? (
                  <img
                    src={chk.thumbnail}
                    alt={chk.itemName}
                    className="w-16 h-16 rounded-xl object-cover shrink-0 border border-white/10"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-xl bg-slate-800 flex items-center justify-center shrink-0 text-xl">
                    📸
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-black text-white truncate">{chk.itemName}</p>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                        chk.tier === "green"
                          ? "bg-emerald-400/20 text-emerald-200"
                          : chk.tier === "red"
                            ? "bg-red-400/20 text-red-200"
                            : "bg-amber-400/20 text-amber-200"
                      }`}
                    >
                      {chk.verdict}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 truncate mt-0.5">
                    {chk.ttPriceRange} • {chk.score}/100
                  </p>
                  <p className="text-[10px] text-slate-400 mt-1">{chk.date}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
