import { useState } from "react";

const TODAY_ITEMS = [
  { id: "t_2fa", label: "Turn on 2FA for Gmail + Instagram + Facebook" },
  { id: "t_perms", label: "Check Permissions — Remove Contacts / Location from games" },
  { id: "t_hibp", label: "Check haveibeenpwned.com" },
  { id: "t_update", label: "Update phone + apps" },
];

const WEEK_ITEMS = [
  { id: "w_google", label: "Check Google My Activity — Delete what you don't want" },
  { id: "w_fb", label: "Check Facebook Off-Facebook Activity — Turn off" },
  { id: "w_pw", label: "Change any password you reuse in 3+ places" },
];

const BUILDER_ITEMS = [
  { id: "b_secrets", label: "No secrets in code" },
  { id: "b_https", label: "HTTPS only" },
  { id: "b_perms", label: "Least permission" },
  { id: "b_old", label: "Delete old data" },
  { id: "b_delete", label: "Delete My Data button" },
];

const STORAGE_PROTECT_KEY = "wavelord_protect_checks_v1";

function loadProtectChecks(): Record<string, boolean> {
  try {
    const raw = window.localStorage.getItem(STORAGE_PROTECT_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export default function ProtectYourselfSection({
  onBackToPart1,
  onNextToPart3,
  onDataDeleted,
}: {
  onBackToPart1: () => void;
  onNextToPart3?: () => void;
  onDataDeleted?: () => void;
}) {
  const [checks, setChecks] = useState<Record<string, boolean>>(() =>
    typeof window !== "undefined" ? loadProtectChecks() : {}
  );
  const [copyMsg, setCopyMsg] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deletedMsg, setDeletedMsg] = useState("");

  const toggle = (id: string) => {
    setChecks((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        window.localStorage.setItem(STORAGE_PROTECT_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  };

  const copyChecklist = async () => {
    const formatGroup = (title: string, items: { id: string; label: string }[]) =>
      `${title}:\n` + items.map((i) => `[${checks[i.id] ? "x" : " "}] ${i.label}`).join("\n");
    const text = [
      "HOW TO PROTECT YOURSELF — QUICK CHECKLIST (WAVELORD TECH)",
      "",
      formatGroup("TODAY", TODAY_ITEMS),
      "",
      formatGroup("THIS WEEK", WEEK_ITEMS),
      "",
      formatGroup("IF YOU BUILD APPS", BUILDER_ITEMS),
      "",
      "Learn. Verify. Build honestly. — WAVELORD TECH / Viresh Singh / Wavelord",
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopyMsg("Checklist copied — paste into Notes or WhatsApp.");
    } catch {
      setCopyMsg("Could not auto-copy on this browser — select items manually.");
    }
    window.setTimeout(() => setCopyMsg(""), 3200);
  };

  const handleDeleteAllMyData = () => {
    try {
      const toRemove: string[] = [];
      for (let i = 0; i < window.localStorage.length; i++) {
        const key = window.localStorage.key(i);
        if (key && key.startsWith("wavelord")) {
          toRemove.push(key);
        }
      }
      toRemove.forEach((k) => window.localStorage.removeItem(k));
    } catch {
      // Ignore storage errors
    }
    setChecks({});
    setConfirmDelete(false);
    setDeletedMsg("All local Wavelord Tech data on this device has been deleted.");
    onDataDeleted?.();
    window.setTimeout(() => setDeletedMsg(""), 4500);
  };

  const totalItems = TODAY_ITEMS.length + WEEK_ITEMS.length + BUILDER_ITEMS.length;
  const doneCount = [...TODAY_ITEMS, ...WEEK_ITEMS, ...BUILDER_ITEMS].filter((i) => checks[i.id]).length;

  return (
    <div style={{ display: "grid", gap: 24 }}>
      {/* Part 2 Hero */}
      <section
        className="card"
        style={{
          padding: "28px 22px",
          display: "grid",
          gap: 10,
          borderColor: "rgba(212,175,55,0.45)",
          background:
            "radial-gradient(circle at 85% 0%, rgba(212,175,55,0.14), rgba(10,10,31,0.96) 58%)",
        }}
      >
        <div>
          <span className="badge badge-gold">Part 2 — Defence Guide</span>
        </div>
        <h2 style={{ margin: 0, fontSize: "clamp(23px, 4.8vw, 34px)", lineHeight: 1.15 }}>
          How To Protect Yourself — <span style={{ color: "#D4AF37" }}>Tricks, Tools &amp; Big Tech Secrets</span>
        </h2>
        <p style={{ margin: 0, color: "#DCEEFF", fontSize: 14.5, maxWidth: "66ch", lineHeight: 1.6 }}>
          From beginner 5-minute fixes to legal browser tools and how honest builders protect their users from day one.
        </p>
        <div style={{ fontSize: 12.5, color: "var(--muted)" }}>
          By WAVELORD TECH / Viresh Singh / Wavelord
        </div>
      </section>

      {/* 1. Where Is Your Information Stored? */}
      <section style={{ display: "grid", gap: 14 }}>
        <h3 style={{ margin: 0, fontSize: 21 }}>
          1. Where Is Your Information <span className="cyber-text">Stored?</span>
        </h3>
        <p style={{ margin: 0, fontSize: 14.5, color: "var(--muted)" }}>
          Most people think: <em>"It's in my phone."</em> Real answer: It is in <strong style={{ color: "#FFFFFF" }}>3 places</strong>.
        </p>
        <div className="grid-auto">
          <div className="card" style={{ display: "grid", gap: 8, alignContent: "start" }}>
            <span className="badge badge-purple" style={{ width: "fit-content" }}>A) On Your Phone</span>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13.5, color: "#DCEEFF", lineHeight: 1.65 }}>
              <li>Photos, messages, contacts, app data</li>
              <li>If someone gets your phone unlocked, they get all of this.</li>
            </ul>
          </div>
          <div className="card" style={{ display: "grid", gap: 8, alignContent: "start" }}>
            <span className="badge badge-purple" style={{ width: "fit-content" }}>B) On The App's Server</span>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13.5, color: "#DCEEFF", lineHeight: 1.65 }}>
              <li>Your account, lessons, streak, and friends</li>
              <li>Duolingo, Google, and Facebook keep a copy on their computers.</li>
              <li>Even if you delete the app, the server copy can still be there.</li>
            </ul>
          </div>
          <div className="card" style={{ display: "grid", gap: 8, alignContent: "start" }}>
            <span className="badge badge-gold" style={{ width: "fit-content" }}>C) Backups &amp; Logs</span>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13.5, color: "#DCEEFF", lineHeight: 1.65 }}>
              <li>Crash reports, analytics, old backups</li>
              <li>Apps keep logs of what went wrong — often forgotten.</li>
              <li>Logs can contain your WiFi code, phone model, and time zone.</li>
            </ul>
          </div>
        </div>
        <div
          style={{
            padding: "12px 14px",
            borderRadius: 10,
            background: "rgba(212,175,55,0.08)",
            border: "1px solid rgba(212,175,55,0.35)",
            fontSize: 14,
            color: "#F5E6B3",
          }}
        >
          <strong>Simple truth:</strong> Deleting an app does NOT always delete your data. Go to <strong>Settings &gt; Delete My Data</strong>, or request deletion.
        </div>
      </section>

      {/* 2. What Do Big Companies Do That Most People Don't Know? */}
      <section style={{ display: "grid", gap: 14 }}>
        <h3 style={{ margin: 0, fontSize: 21 }}>
          2. What Big Companies Do That <span className="cyber-purple">Most People Don't Know</span>
        </h3>
        <div className="grid-auto">
          <div className="card" style={{ display: "grid", gap: 6, alignContent: "start" }}>
            <strong style={{ fontSize: 16, color: "#00F0FF" }}>Google</strong>
            <p style={{ margin: 0, fontSize: 13.5, color: "var(--muted)", lineHeight: 1.6 }}>
              Keeps your searches, YouTube watches, Maps places, and voice searches to guess what ads you want. Most people never check years of stored data in{" "}
              <a href="https://myactivity.google.com" target="_blank" rel="noopener noreferrer" style={{ color: "#00F0FF" }}>
                Google My Activity ↗
              </a>.
            </p>
          </div>
          <div className="card" style={{ display: "grid", gap: 6, alignContent: "start" }}>
            <strong style={{ fontSize: 16, color: "#00F0FF" }}>Facebook / Instagram / Meta</strong>
            <p style={{ margin: 0, fontSize: 13.5, color: "var(--muted)", lineHeight: 1.6 }}>
              Tracks likes, watches, pauses, and how long you look. Uses <strong style={{ color: "#E8F6FF" }}>"shadow" signals</strong>: pausing 3 seconds on a video counts as interest even if you never click.
            </p>
          </div>
          <div className="card" style={{ display: "grid", gap: 6, alignContent: "start" }}>
            <strong style={{ fontSize: 16, color: "#00F0FF" }}>TikTok / YouTube</strong>
            <p style={{ margin: 0, fontSize: 13.5, color: "var(--muted)", lineHeight: 1.6 }}>
              The "For You" page is a test, not random. It shows 10 videos, checks which ones you finish, then serves more — learning your taste faster in 1 hour than a friend does in 1 year.
            </p>
          </div>
          <div className="card" style={{ display: "grid", gap: 6, alignContent: "start" }}>
            <strong style={{ fontSize: 16, color: "#00F0FF" }}>Amazon / Shopping Apps</strong>
            <p style={{ margin: 0, fontSize: 13.5, color: "var(--muted)", lineHeight: 1.6 }}>
              Watches what you search, not just what you buy. Search baby clothes 3 times and ads shift fast — not mind reading, pattern reading.
            </p>
          </div>
          <div className="card" style={{ display: "grid", gap: 6, alignContent: "start" }}>
            <strong style={{ fontSize: 16, color: "#00F0FF" }}>Duolingo / Games / Learning Apps</strong>
            <p style={{ margin: 0, fontSize: 13.5, color: "var(--muted)", lineHeight: 1.6 }}>
              Uses streaks, leaderboards, and WiFi fingerprints (from Part 1) with one goal: bring you back every day.
            </p>
          </div>
        </div>
        <div style={{ fontSize: 14, color: "#DCEEFF" }}>
          All of them do this. The trick is not to be scared — the trick is to know, and to choose.
        </div>
      </section>

      {/* 3. How Do Hackers Get In? */}
      <section style={{ display: "grid", gap: 14 }}>
        <h3 style={{ margin: 0, fontSize: 21 }}>
          3. How Do Hackers Get In? — <span style={{ color: "#FF8A8A" }}>The 5 Real Ways</span>
        </h3>
        <div className="grid-auto">
          {[
            {
              n: "1",
              t: "PHISHING — Fake Links (~80%)",
              d: '"You won a prize! Click here!" or "Verify your account!" The link looks like Instagram, but it is fake. Most hacking is tricking you, not movie code.',
            },
            {
              n: "2",
              t: "PASSWORD REUSE",
              d: "Same password for Instagram, Gmail, and a game. One game gets hacked — now they have your Gmail password too.",
            },
            {
              n: "3",
              t: "PUBLIC WIFI",
              d: "Free WiFi at malls, airports, or cafes with no password lets others sniff unprotected traffic — especially sites without HTTPS (no lock icon).",
            },
            {
              n: "4",
              t: "OLD APPS / OLD PHONE",
              d: "Old software has known security holes. Ignoring updates for months leaves the front door unlocked.",
            },
            {
              n: "5",
              t: "PERMISSIONS YOU GAVE AWAY",
              d: "Giving Contacts, Photos, Mic, or Location to a simple game hands over the keys. If that app gets breached, your private data goes too.",
            },
          ].map((way) => (
            <div key={way.n} className="card" style={{ display: "grid", gap: 6, borderColor: "rgba(255,107,107,0.28)", alignContent: "start" }}>
              <strong style={{ fontSize: 15, color: "#FF9F9F" }}>
                {way.n}. {way.t}
              </strong>
              <p style={{ margin: 0, fontSize: 13.5, color: "var(--muted)", lineHeight: 1.6 }}>{way.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Beginner Tips */}
      <section className="card" style={{ display: "grid", gap: 12, borderColor: "rgba(0,255,136,0.35)" }}>
        <h3 style={{ margin: 0, fontSize: 21 }}>
          4. Tips &amp; Tricks to Stop Hackers — <span className="cyber-green">Beginner (5 Minutes)</span>
        </h3>
        <div style={{ display: "grid", gap: 10 }}>
          {[
            ["1. Turn on 2FA (Two-Factor Authentication)", "Password + phone code. Even if someone steals your password, they cannot enter without your phone. Turn on for Gmail, Instagram, Facebook, WhatsApp, and Bank."],
            ["2. Use different passwords (3 groups minimum)", "Bank / Email = Strong + unique. Social = Different from bank. Games / fun apps = Different again. Use your phone's built-in password manager."],
            ["3. Check your permissions now", "Phone > Settings > Apps > Permissions. Game needs Contacts? NO. Flashlight needs Location? NO. Photo app needs Mic? NO. Most apps still work when turned off."],
            ["4. Look for HTTPS + Lock icon", "No lock = do NOT type a password, card number, or personal info."],
            ["5. Never click SMS / WhatsApp links from strangers", "If your 'bank' messages you, close the message and open the real bank app or type the address yourself."],
            ["6. Update your phone + apps", "Updates close security holes hackers already know about. Don't delay them for 6 months."],
          ].map(([head, body]) => (
            <div key={head} style={{ borderTop: "1px solid rgba(255,255,255,0.08)", paddingTop: 10, display: "grid", gap: 3 }}>
              <strong style={{ fontSize: 14.5, color: "#00FF88" }}>{head}</strong>
              <span style={{ fontSize: 13.5, color: "#DCEEFF", lineHeight: 1.55 }}>{body}</span>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Intermediate Dev Tools */}
      <section style={{ display: "grid", gap: 14 }}>
        <h3 style={{ margin: 0, fontSize: 21 }}>
          5. Intermediate — <span className="cyber-text">Legal Developer Tools</span>
        </h3>
        <p style={{ margin: 0, fontSize: 14, color: "var(--muted)" }}>
          Already on your phone and computer. Hackers know them — good builders know them too, to defend.
        </p>
        <div className="grid-auto">
          <div className="card" style={{ display: "grid", gap: 6, alignContent: "start" }}>
            <strong style={{ color: "#E8F6FF" }}>1. Browser DevTools (Inspect Element)</strong>
            <span style={{ fontSize: 13.5, color: "var(--muted)", lineHeight: 1.55 }}>
              Right-click any website &gt; Inspect. See page structure and trackers. <em>Builder rule:</em> never put passwords or secret keys in frontend code.
            </span>
          </div>
          <div className="card" style={{ display: "grid", gap: 6, alignContent: "start" }}>
            <strong style={{ color: "#E8F6FF" }}>2. Network Tab</strong>
            <span style={{ fontSize: 13.5, color: "var(--muted)", lineHeight: 1.55 }}>
              DevTools &gt; Network shows what a site sends to servers — many apps ping every 10 seconds. Only send what you need, and tell users.
            </span>
          </div>
          <div className="card" style={{ display: "grid", gap: 6, alignContent: "start" }}>
            <strong style={{ color: "#E8F6FF" }}>3. App Permissions Audit</strong>
            <span style={{ fontSize: 13.5, color: "var(--muted)", lineHeight: 1.55 }}>
              Android: Settings &gt; Privacy &gt; Permission Manager. iPhone: Settings &gt; Privacy &amp; Security. Check once a week who used Mic or Location.
            </span>
          </div>
          <div className="card" style={{ display: "grid", gap: 6, alignContent: "start" }}>
            <strong style={{ color: "#E8F6FF" }}>4. Google My Activity &amp; Off-Facebook Activity</strong>
            <span style={{ fontSize: 13.5, color: "var(--muted)", lineHeight: 1.55 }}>
              Visit{" "}
              <a href="https://myactivity.google.com" target="_blank" rel="noopener noreferrer" style={{ color: "#00F0FF" }}>
                myactivity.google.com ↗
              </a>{" "}
              and Facebook &gt; Settings &gt; Your Activity Off Facebook to see and clear outside tracking.
            </span>
          </div>
          <div className="card" style={{ display: "grid", gap: 6, alignContent: "start" }}>
            <strong style={{ color: "#E8F6FF" }}>5. Have I Been Pwned</strong>
            <span style={{ fontSize: 13.5, color: "var(--muted)", lineHeight: 1.55 }}>
              Check{" "}
              <a href="https://haveibeenpwned.com" target="_blank" rel="noopener noreferrer" style={{ color: "#00F0FF" }}>
                haveibeenpwned.com ↗
              </a>{" "}
              to see if your email appeared in a known breach. If yes: change password NOW and turn on 2FA.
            </span>
          </div>
        </div>
      </section>

      {/* 6. Advanced: How To Prevent It In Your Own App */}
      <section className="card card-purple" style={{ display: "grid", gap: 14 }}>
        <h3 style={{ margin: 0, fontSize: 21 }}>
          6. Advanced — <span style={{ color: "#D4AF37" }}>How To Build It Right In Your Own App</span>
        </h3>
        <div className="grid-auto">
          {[
            ["1. Never store plain-text passwords", "Store only a strong one-way hash (like bcrypt). If hacked, attackers get hashes, not passwords."],
            ["2. Never put secret keys in app code", "Keep API keys, tokens, and passwords on the server only — never in files users download."],
            ["3. Use HTTPS everywhere", "Encrypt all traffic between app and server. No HTTP. No exceptions."],
            ["4. Ask for least permission", "No Contacts or Location unless needed. Only request Microphone when a user taps a voice button — and say why in one line."],
            ["5. Delete old data", "Don't keep WiFi fingerprints forever (e.g., 30 days max) or logs forever (7 days max). Less stored = less to steal."],
            ["6. Let users delete their data", "Show a real [Delete My Data] button instead of hiding it — and wipe it from phone AND server."],
            ["7. Log what matters, not what's private", "Good: 'App crashed on Android 14, Museum page.' Bad: 'User [name], on WiFi XXX at 11pm, opened Museum.'"],
            ["8. Test like a hacker, build like a guard", "If a phone is lost or a server is breached, what leaks? If a user denies permissions, does it still work?"],
          ].map(([head, body]) => (
            <div key={head} style={{ padding: "12px 14px", borderRadius: 10, background: "rgba(0,0,0,0.28)", border: "1px solid rgba(255,255,255,0.1)", display: "grid", gap: 4 }}>
              <strong style={{ fontSize: 14, color: "#F5E6B3" }}>{head}</strong>
              <span style={{ fontSize: 13, color: "var(--muted)", lineHeight: 1.55 }}>{body}</span>
            </div>
          ))}
        </div>

        {/* Real Working [Delete My Data] Control */}
        <div
          style={{
            marginTop: 4,
            padding: "14px",
            borderRadius: 10,
            border: "1px solid rgba(255,107,107,0.35)",
            background: "rgba(255,107,107,0.06)",
            display: "grid",
            gap: 10,
          }}
        >
          <div style={{ fontSize: 13.5, color: "#DCEEFF" }}>
            <strong>Practicing Rule #6 right here:</strong> Delete all Wavelord Tech data saved locally in this browser (XP, badges, museum honours, Wave Buddy preference, and checklists).
          </div>
          {!confirmDelete ? (
            <div>
              <button
                type="button"
                className="ghost"
                onClick={() => setConfirmDelete(true)}
                style={{ minHeight: 44, padding: "0 16px", fontSize: 13.5, borderColor: "rgba(255,107,107,0.55)", color: "#FF9F9F" }}
              >
                Delete My Data (This Device)
              </button>
            </div>
          ) : (
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
              <span style={{ fontSize: 13, color: "#FF9F9F", fontWeight: 700 }}>Are you sure? This cannot be undone.</span>
              <button
                type="button"
                onClick={handleDeleteAllMyData}
                style={{
                  minHeight: 44,
                  padding: "0 16px",
                  fontSize: 13.5,
                  fontWeight: 700,
                  borderRadius: 10,
                  background: "#C1272D",
                  color: "#FFFFFF",
                  border: "1px solid #FF6B6B",
                }}
              >
                Yes, Delete All Local Data
              </button>
              <button
                type="button"
                className="ghost"
                onClick={() => setConfirmDelete(false)}
                style={{ minHeight: 44, padding: "0 14px", fontSize: 13 }}
              >
                Cancel
              </button>
            </div>
          )}
          {deletedMsg && (
            <div style={{ fontSize: 13, color: "#00FF88", fontWeight: 700 }}>{deletedMsg}</div>
          )}
        </div>
      </section>

      {/* 7. Quick Checklist */}
      <section className="card" style={{ display: "grid", gap: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 21 }}>
              7. Quick Checklist — <span className="cyber-text">Copy This To Your Phone</span>
            </h3>
            <div style={{ fontSize: 12.5, color: "#00FF88", fontWeight: 700, marginTop: 2 }}>
              {doneCount} / {totalItems} completed
            </div>
          </div>
          <button type="button" className="gold" onClick={copyChecklist} style={{ minHeight: 44, padding: "0 16px", fontSize: 13 }}>
            Copy Checklist
          </button>
        </div>
        {copyMsg && <div style={{ fontSize: 13, color: "#00FF88", fontWeight: 600 }}>{copyMsg}</div>}

        {[
          { heading: "TODAY", items: TODAY_ITEMS },
          { heading: "THIS WEEK", items: WEEK_ITEMS },
          { heading: "IF YOU BUILD APPS", items: BUILDER_ITEMS },
        ].map((group) => (
          <div key={group.heading} style={{ display: "grid", gap: 8 }}>
            <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: "0.1em", color: "#D4AF37" }}>
              {group.heading}
            </div>
            {group.items.map((item) => {
              const done = !!checks[item.id];
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggle(item.id)}
                  style={{
                    textAlign: "left",
                    width: "100%",
                    minHeight: 46,
                    padding: "10px 12px",
                    borderRadius: 10,
                    background: done ? "rgba(0,255,136,0.1)" : "rgba(255,255,255,0.03)",
                    border: done ? "1px solid rgba(0,255,136,0.45)" : "1px solid rgba(255,255,255,0.12)",
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    color: done ? "#FFFFFF" : "#DCEEFF",
                    fontSize: 14,
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: 5,
                      border: done ? "1px solid #00FF88" : "1px solid rgba(255,255,255,0.3)",
                      background: done ? "#00FF88" : "transparent",
                      color: "#0A0A0F",
                      display: "inline-grid",
                      placeItems: "center",
                      fontWeight: 900,
                      fontSize: 13,
                      flexShrink: 0,
                    }}
                  >
                    {done ? "✓" : ""}
                  </span>
                  <span style={{ textDecoration: done ? "line-through" : "none", opacity: done ? 0.85 : 1 }}>
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        ))}
      </section>

      {/* Footer Pledge */}
      <section
        className="card"
        style={{
          textAlign: "center",
          display: "grid",
          gap: 8,
          borderColor: "rgba(212,175,55,0.4)",
        }}
      >
        <strong style={{ fontSize: 16, color: "#FFFFFF" }}>
          We do not teach hacking to harm. We teach defence to protect.
        </strong>
        <span style={{ fontSize: 14, color: "var(--muted)" }}>
          Learn how it works, so you cannot be tricked by it.
        </span>
        <div style={{ fontSize: 13.5, fontWeight: 700, color: "#D4AF37", marginTop: 4 }}>
          WAVELORD TECH / Viresh Singh / Wavelord • Learn. Verify. Build honestly.
        </div>
        <div style={{ marginTop: 6, display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
          <button type="button" className="ghost" onClick={onBackToPart1} style={{ minHeight: 44, padding: "0 16px", fontSize: 13 }}>
            ← Back to Part 1: How Big Apps Track
          </button>
          {onNextToPart3 && (
            <button type="button" className="purple" onClick={onNextToPart3} style={{ minHeight: 44, padding: "0 16px", fontSize: 13 }}>
              Next: Part 3 — Jailbreaks - The Truth →
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
