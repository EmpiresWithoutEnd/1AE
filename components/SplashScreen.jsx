import { MONO } from "../engine/constants.js";

export function SplashScreen({ onStartGame }) {
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 24 }}>
      <div style={{ fontSize: 32, fontWeight: 800, letterSpacing: "0.2em", textTransform: "uppercase", color: "#4fc3f7" }}>Single Action Empires</div>
      <div style={{ fontSize: 12, color: "#7d8a9a", textAlign: "center", maxWidth: 420, lineHeight: 1.6 }}>
        Slay the Spire meets Race for the Galaxy by way of Twilight Imperium.
      </div>
      <button
        onClick={onStartGame}
        style={{ padding: "12px 32px", background: "transparent", border: "1px solid #4fc3f7", color: "#4fc3f7", fontFamily: MONO, fontSize: 13, fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase", cursor: "pointer", borderRadius: 4 }}
        onMouseEnter={(e) => { e.target.style.background = "#4fc3f7"; e.target.style.color = "#0a0e17"; }}
        onMouseLeave={(e) => { e.target.style.background = "transparent"; e.target.style.color = "#4fc3f7"; }}
      >Begin Draft</button>
    </div>
  );
}
