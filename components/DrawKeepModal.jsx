import { CardViewerContext } from "./CardViewerContext.js";
import { CardView } from "./CardView.jsx";
import { MONO } from "../engine/constants.js";

// ============================================================
// DRAW-KEEP MODAL
// ============================================================
// Generic pick-one modal reused for Tech, Resilience, Maintenance,
// and System sub-action selection.  Fully controlled — no internal state.

export function DrawKeepModal({
  title, subtitle, drawCount, keepCount, offered, selectedId,
  onSelect, onConfirm,
  confirmLabel = "Confirm",
  autoConfirm = false,
  cardRenderer,
  disabledIds = new Set(),
}) {
  return (
    <CardViewerContext.Provider value={null}>
      <div style={{
        position: "fixed", inset: 0, zIndex: 100,
        background: "rgba(10,14,23,0.92)",
        display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
        gap: 28,
      }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontSize: 11, color: "#4fc3f7", textTransform: "uppercase", letterSpacing: "0.2em", fontWeight: 700 }}>{title}</div>
          {drawCount != null && keepCount != null && (
            <div style={{ fontSize: 20, fontWeight: 800, color: "#d4dce8", marginTop: 4, letterSpacing: "0.1em" }}>
              Draw {drawCount} — Keep {keepCount}
            </div>
          )}
          <div style={{ fontSize: 10, color: "#4a5568", marginTop: 6 }}>
            {selectedId ? "1 / 1 selected — confirm to continue" : subtitle}
          </div>
        </div>

        <div style={{ display: "flex", gap: 24, alignItems: "center" }}>
          {offered.map((card) => {
            const isSel = selectedId === card.instanceId;
            const isDisabled = disabledIds.has(card.instanceId);
            const canSel = !isDisabled && (isSel || !selectedId);
            const handleClick = () => {
              if (isDisabled) return;
              const newId = isSel ? null : card.instanceId;
              onSelect(newId);
              if (autoConfirm && newId) onConfirm(newId);
            };

            if (cardRenderer) {
              return (
                <div key={card.instanceId} onClick={handleClick} style={{
                  position: "relative", cursor: "pointer",
                  opacity: !canSel ? 0.35 : 1,
                  transform: isSel ? "translateY(-6px)" : "none",
                  transition: "transform 0.2s",
                  outline: isSel ? "2px solid #4fc3f7" : "none",
                  borderRadius: 10,
                }}>
                  {cardRenderer(card)}
                  {isSel && (
                    <div style={{ position: "absolute", top: 7, right: 7, width: 18, height: 18, borderRadius: "50%", background: "#4fc3f7", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, color: "#0a0e17", fontWeight: 700 }}>✓</div>
                  )}
                </div>
              );
            }

            return (
              <CardView
                key={card.instanceId}
                card={card}
                selected={isSel}
                dimmed={!canSel}
                onClick={handleClick}
              />
            );
          })}
        </div>

        {!autoConfirm && (
          <button
            onClick={selectedId ? () => onConfirm() : undefined}
            disabled={!selectedId}
            style={{
              padding: "10px 36px", border: "none", borderRadius: 4,
              fontFamily: MONO, fontSize: 12, fontWeight: 700,
              letterSpacing: "0.15em", textTransform: "uppercase",
              cursor: selectedId ? "pointer" : "default",
              background: selectedId ? "#4fc3f7" : "#1e2a3a",
              color: selectedId ? "#0a0e17" : "#4a5568",
              transition: "all 0.15s",
            }}
          >
            {confirmLabel}
          </button>
        )}
      </div>
    </CardViewerContext.Provider>
  );
}
