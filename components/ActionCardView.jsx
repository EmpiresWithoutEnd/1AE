import { useRef, useContext } from "react";
import { CardViewerContext } from "./CardViewerContext.js";
import { CARD_DEFS } from "../cards/index.js";
import { MONO, CARD_DIMENSIONS, BG_CARD, TEXT_BODY } from "../engine/constants.js";
import { setDragImageToCursor } from "../engine/utils.js";

export function ActionCardView({ card, isDragging, onDragStart }) {
  const def = CARD_DEFS[card.defId];
  if (!def) return null;
  const color = def.actionColor || "#4fc3f7";
  const setViewedCard = useContext(CardViewerContext);
  const pressStart = useRef(null);

  return (
    <div
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", card.instanceId);
        e.dataTransfer.effectAllowed = "move";
        setDragImageToCursor(e);
        onDragStart?.(card.instanceId);
      }}
      onMouseDown={() => { pressStart.current = Date.now(); }}
      onMouseUp={() => {
        if (pressStart.current && Date.now() - pressStart.current < 200) {
          setViewedCard?.(card);
        }
        pressStart.current = null;
      }}
      style={{
        width: CARD_DIMENSIONS.WIDTH, height: CARD_DIMENSIONS.HEIGHT, background: BG_CARD,
        border: `2px solid ${color}`, borderRadius: 8,
        padding: 0, cursor: "grab",
        display: "flex", flexDirection: "column",
        position: "relative", overflow: "hidden",
        opacity: isDragging ? 0.7 : 1,
        transition: "opacity 0.15s, box-shadow 0.15s",
        boxShadow: `0 2px 12px ${color}22`,
        userSelect: "none", flexShrink: 0,
      }}
    >
      {/* Top accent */}
      <div style={{ height: 3, background: color, flexShrink: 0 }} />

      {/* Name */}
      <div style={{
        fontFamily: MONO, fontWeight: 800,
        fontSize: def.name.length > 10 ? 13 : def.name.length > 7 ? 15 : 18,
        color, letterSpacing: "0.08em", textTransform: "uppercase",
        textAlign: "center", padding: "7px 10px 4px",
        lineHeight: 1.2, flexShrink: 0,
      }}>
        {def.name}
      </div>

      {/* Keywords */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 2, justifyContent: "center", padding: "0 6px 4px", flexShrink: 0 }}>
        {(def.keywords || []).filter(k => k !== "Action").map(k => (
          <span key={k} style={{ fontSize: 7, fontFamily: MONO, textTransform: "uppercase", letterSpacing: "0.05em", color: `${color}99`, lineHeight: 1.2 }}>{k}</span>
        )).reduce((acc, el, i) => i === 0 ? [el] : [...acc,
          <span key={`dot-${i}`} style={{ fontSize: 7, color: `${color}44` }}> · </span>, el
        ], [])}
      </div>

      {/* Art */}
      <div style={{ flex: 1, overflow: "hidden", position: "relative" }}>
        {def.art
          ? <img src={def.art} alt={def.name} draggable={false}
              onError={(e) => { e.target.style.display = "none"; e.target.nextSibling.style.display = "flex"; }}
              style={{ width: "100%", height: "100%", objectFit: "cover", display: "block", pointerEvents: "none" }} />
          : null
        }
        <div style={{ width: "100%", height: "100%", display: def.art ? "none" : "flex", alignItems: "center", justifyContent: "center" }}>
          {def.icon === "multi"
            ? <div style={{ display: "flex", gap: 4, alignItems: "center", fontSize: 16, color }}>⚙ ⚔ 🏛</div>
            : <span style={{ fontSize: 28, lineHeight: 1 }}>{def.icon ?? "?"}</span>
          }
        </div>
      </div>

      {/* Description */}
      <div style={{ fontSize: 10, color: TEXT_BODY, textAlign: "center", fontFamily: MONO, lineHeight: 1.4, padding: "5px 10px 8px", flexShrink: 0, borderTop: `1px solid ${color}22` }}>
        {def.description}
      </div>

      {/* Bottom accent */}
      <div style={{ height: 2, background: `${color}44`, flexShrink: 0 }} />
    </div>
  );
}
