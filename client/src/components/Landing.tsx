export default function Landing({ onStart }: { onStart: () => void }) {
  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", padding: 20 }}>
      <img src="/assets/icons/icon-512.png" alt="Wavelord Tech" style={{ width: 120, height: 120, borderRadius: 24, boxShadow: "0 0 30px rgba(0,240,255,0.6)" }} />
      <h1 style={{ fontSize: 38, margin: "16px 0 6px" }}>Wavelord <span className="cyber-text">Tech</span></h1>
      <p style={{ opacity: 0.85, margin: 0, fontSize: 16 }}>Tap. Fix. Done. — Cyber PC Health, Tools & AI Help.</p>
      <p style={{ opacity: 0.6, fontSize: 14, maxWidth: 340 }}>Beginner / Intermediate / Advanced. Wave Buddy guides you. No ending screen.</p>
      <button className="gold" onClick={onStart} data-act="skipSplash" style={{ marginTop: 22, minHeight: 56, padding: "0 32px", borderRadius: 14, fontSize: 17 }}>TAP TO CREATE →</button>
      <p style={{ opacity: 0.5, fontSize: 12, marginTop: 14 }}>Wavelord Tech • wavelord-tech.netlify.app</p>
    </div>
  );
}
