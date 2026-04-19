// ============================================================
// POLITICS MODAL
// ============================================================
// Pops up when a Politics card is triggered. Shows the card,
// its effect, and Play / Pass buttons.
// Props: { card, onPlay, onPass }
// TODO: build out in dedicated session

import { MODAL_OVERLAY } from "../engine/styles.js";
import { Z_LAYERS }      from "../engine/constants.js";

export function PoliticsModal({ card, onPlay, onPass }) {
  if (!card) return null;
  return (
    <div style={{ ...MODAL_OVERLAY, background: "#000a", zIndex: Z_LAYERS.MENACE_DOT }}>
      <div style={{ background: "#1e1e2e", border: "1px solid #555", borderRadius: 10, padding: 24, maxWidth: 340 }}>
        <div style={{ fontSize: 14, fontWeight: "bold", marginBottom: 8 }}>{card.name}</div>
        <div style={{ fontSize: 12, color: "#aaa", marginBottom: 16 }}>{card.effect}</div>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={onPlay} style={{ flex: 1, padding: "6px 0", background: "#42a5f5", border: "none", borderRadius: 6, cursor: "pointer" }}>Play</button>
          <button onClick={onPass} style={{ flex: 1, padding: "6px 0", background: "#444", border: "none", borderRadius: 6, cursor: "pointer" }}>Pass</button>
        </div>
      </div>
    </div>
  );
}
