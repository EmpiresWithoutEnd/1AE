import { CARD_DEFS } from "../cards/index.js";
import { RARITY_COLORS, MONO } from "../engine/constants.js";
import { CardView } from "./CardView.jsx";

// Full-screen celebration overlay shown when a new ship design is unlocked.
export function DesignUnlockedOverlay({ defId, onClose }) {
  if (!defId) return null;
  const def = CARD_DEFS[defId];
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 200, background: "rgba(10,14,23,0.93)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 24 }}>
      <div style={{ textAlign: "center" }}>
        <div style={{ fontSize: 9, fontFamily: MONO, textTransform: "uppercase", letterSpacing: "0.25em", color: RARITY_COLORS[def?.rarity] ?? "#4a5568", marginBottom: 6 }}>Design Unlocked</div>
        <div style={{ fontSize: 22, fontWeight: 800, letterSpacing: "0.1em", color: "#d4dce8" }}>{def?.name}</div>
        <div style={{ fontSize: 10, color: "#4a5568", fontFamily: MONO, marginTop: 6 }}>Add to your build queue via Fleet → Shipyard</div>
      </div>
      <CardView card={{ instanceId: `unlock-preview-${defId}`, defId }} />
      <button
        onClick={onClose}
        style={{ padding: "10px 36px", border: "none", borderRadius: 4, fontFamily: MONO, fontSize: 12, fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase", cursor: "pointer", background: RARITY_COLORS[def?.rarity] ?? "#4fc3f7", color: "#0a0e17" }}
      >
        Got It
      </button>
    </div>
  );
}
