import { CardView } from "./CardView.jsx";

export function CollectionPanel({ cards, title, accentColor, emptyText, onClose }) {
  return (
    <div onClick={onClose} style={{ position: "absolute", inset: 0, zIndex: 20, background: "rgba(10,14,23,0.7)", display: "flex", alignItems: "flex-end" }}>
      <div onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxHeight: "75%", background: "#0c1019", borderTop: "1px solid #1e2a3a", display: "flex", flexDirection: "column", overflow: "hidden" }}>
        <div style={{ padding: "12px 20px", borderBottom: "1px solid #1e2a3a", flexShrink: 0 }}>
          <span style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.15em", color: accentColor }}>{title}</span>
          <span style={{ fontSize: 9, color: "#4a5568", marginLeft: 10 }}>{cards.length} card{cards.length !== 1 ? "s" : ""}</span>
        </div>
        <div style={{ overflowY: "auto", padding: "20px 24px", display: "flex", gap: 16, flexWrap: "wrap", alignContent: "flex-start" }}>
          {cards.length === 0
            ? <div style={{ fontSize: 10, color: "#4a5568", fontStyle: "italic" }}>{emptyText}</div>
            : cards.map((card) => <CardView key={card.instanceId} card={card} />)
          }
        </div>
      </div>
    </div>
  );
}
