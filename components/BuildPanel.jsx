import { useState } from "react";
import { CARD_DEFS } from "../cards/index.js";
import { MONO, GOLD, CARD_DIMENSIONS, BG_DARK, BG_PANEL, BORDER, TEXT_DIM } from "../engine/constants.js";
import { systemSlotZone } from "../engine/zones.js";
import { CardView } from "./CardView.jsx";

export function BuildPanel({ systemInstanceId, zoneSnapshot, onSlotDrop, onHandDrop, onComplete }) {
  const [dragging, setDragging] = useState(null);

  const sysZone = Object.entries(zoneSnapshot).find(([, cards]) => cards.some(c => c.instanceId === systemInstanceId));
  const sysCard = sysZone?.[1].find(c => c.instanceId === systemInstanceId);
  const sysDef = sysCard ? CARD_DEFS[sysCard.defId] : null;
  const capacity = sysDef?.carryingCapacity ?? 0;

  const slots = Array.from({ length: capacity }, (_, i) => {
    const cards = zoneSnapshot[systemSlotZone(systemInstanceId, i)] || [];
    return cards[0] ?? null;
  });
  const occupiedCount = slots.filter(Boolean).length;

  const handStructures = (zoneSnapshot["Hand:p0"] || []).filter(c => CARD_DEFS[c.defId]?.keywords.includes("Structure"));

  const dragProps = (source) => ({
    draggable: true,
    onDragStart: (e) => { e.dataTransfer.effectAllowed = "move"; setDragging(source); },
    onDragEnd: () => setDragging(null),
  });

  const slotDropProps = (slotN) => ({
    onDragOver: (e) => { e.preventDefault(); e.dataTransfer.dropEffect = "move"; },
    onDrop: (e) => { e.preventDefault(); if (dragging) onSlotDrop(dragging, slotN, systemInstanceId, capacity); setDragging(null); },
  });

  const handAreaDropProps = {
    onDragOver: (e) => { e.preventDefault(); e.dataTransfer.dropEffect = "move"; },
    onDrop: (e) => { e.preventDefault(); if (dragging) onHandDrop(dragging, systemInstanceId); setDragging(null); },
  };

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 50, background: BG_DARK, display: "flex", flexDirection: "column", fontFamily: MONO }}>
      {/* Header */}
      <div style={{ padding: "12px 24px", borderBottom: `1px solid ${BORDER}`, display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
        <div>
          <span style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.15em", color: GOLD }}>Build — {sysDef?.name ?? "System"}</span>
          <span style={{ fontSize: 9, color: TEXT_DIM, marginLeft: 12 }}>{occupiedCount} / {capacity} slots occupied</span>
        </div>
        <button onClick={onComplete} style={{ padding: "7px 22px", border: "none", borderRadius: 4, fontFamily: MONO, fontSize: 11, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", cursor: "pointer", background: GOLD, color: BG_DARK }}>
          Build Complete
        </button>
      </div>

      {/* Structure slots */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "16px 24px", borderBottom: `1px solid ${BORDER}`, overflow: "hidden" }}>
        <div style={{ fontSize: 9, color: TEXT_DIM, textTransform: "uppercase", letterSpacing: "0.15em", marginBottom: 12, flexShrink: 0 }}>Structure Slots</div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, overflowX: "auto", overflowY: "hidden", maxWidth: "100%", paddingBottom: 4 }}>
          {slots.map((card, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
              <div {...slotDropProps(i)} style={{ width: CARD_DIMENSIONS.WIDTH, height: CARD_DIMENSIONS.HEIGHT, border: `1.5px dashed ${card ? GOLD + "66" : BORDER}`, borderRadius: 8, background: card ? "#0f1620" : BG_PANEL, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: card ? "flex-start" : "center", position: "relative", transition: "border-color 0.15s", overflow: "hidden", flexShrink: 0 }}>
                <div style={{ position: "absolute", top: 5, left: 7, fontSize: 8, color: TEXT_DIM, fontWeight: 700, zIndex: 1 }}>{i + 1}</div>
                {card
                  ? <div {...dragProps({ type: "slot", slotN: i, instanceId: card.instanceId, defId: card.defId })} style={{ opacity: dragging?.instanceId === card.instanceId ? 0.7 : 1 }}>
                      <CardView card={card} />
                    </div>
                  : <div style={{ fontSize: 9, color: "#4a5568" }}>Empty</div>
                }
              </div>
              {i < capacity - 1 && <div style={{ fontSize: 14, color: BORDER, flexShrink: 0 }}>→</div>}
            </div>
          ))}
        </div>
      </div>

      {/* Hand structures */}
      <div {...handAreaDropProps} style={{ flex: 1, display: "flex", flexDirection: "column", padding: "16px 24px", overflow: "hidden" }}>
        <div style={{ fontSize: 9, color: TEXT_DIM, textTransform: "uppercase", letterSpacing: "0.15em", marginBottom: 16 }}>Structure Hand — drag to install</div>
        <div style={{ flex: 1, display: "flex", gap: 16, flexWrap: "wrap", alignContent: "flex-start", overflowY: "auto" }}>
          {handStructures.length === 0
            ? <div style={{ fontSize: 10, color: TEXT_DIM, fontStyle: "italic" }}>No structures in hand.</div>
            : handStructures.map(card => (
              <div key={card.instanceId} {...dragProps({ type: "hand", instanceId: card.instanceId, defId: card.defId })} style={{ opacity: dragging?.instanceId === card.instanceId ? 0.7 : 1 }}>
                <CardView card={card} />
              </div>
            ))
          }
        </div>
      </div>
    </div>
  );
}
