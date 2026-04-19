import { Z_LAYERS } from "../engine/constants.js";

export function CombatLog({ log }) {
  if (!log || log.length === 0) return null;
  return (
    <div style={{
      position:      "absolute",
      bottom:        200,
      left:          0,
      right:         0,
      zIndex:        Z_LAYERS.COMBAT_LOG,
      padding:       "0 8px",
      pointerEvents: "none",
    }}>
      <div style={{
        pointerEvents: "auto",
        padding:       "6px 10px",
        background:    "#0d0d0d",
        border:        "1px solid #444",
        borderBottom:  "none",
        borderRadius:  "6px 6px 0 0",
        fontSize:      10,
        color:         "#ccc",
        maxHeight:     100,
        overflowY:     "auto",
      }}>
        <div style={{ color: "#888", marginBottom: 3, fontWeight: "bold", fontSize: 9, letterSpacing: 1 }}>COMBAT LOG</div>
        {log.map((entry, i) => {
          if (typeof entry === "string") {
            return <div key={i} style={{ color: entry.includes("destroyed") ? "#ef5350" : "#ccc" }}>{entry}</div>;
          }
          if (entry.type === "destroyed") {
            return <div key={i} style={{ color: "#ef5350" }}>{entry.name} is destroyed!</div>;
          }
          if (entry.type === "attack") {
            return (
              <div key={i} style={{ color: entry.side === "menace" ? "#ff8a80" : "#ccc" }}>
                {entry.attacker} fires {entry.weapon} → {entry.target} for {entry.dmg}
              </div>
            );
          }
          return null;
        })}
      </div>
    </div>
  );
}
