import { CardView } from "./CardView.jsx";

// Slide-up panel showing structures, features, and conditions for the selected system.
// selectedSystemData shape: { sysDef, structureCards, featureCards, conditionCards }
export function SystemDetailsPanel({ selectedSystemData, onClose }) {
  if (!selectedSystemData) return null;
  const { sysDef, structureCards, featureCards, conditionCards } = selectedSystemData;
  return (
    <div onClick={onClose} style={{ position: "absolute", inset: 0, zIndex: 20, background: "rgba(10,14,23,0.7)", display: "flex", alignItems: "flex-end" }}>
      <div onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxHeight: "75%", background: "#0c1019", borderTop: "1px solid #1e2a3a", display: "flex", flexDirection: "column", overflow: "hidden" }}>
        <div style={{ padding: "12px 20px", borderBottom: "1px solid #1e2a3a", flexShrink: 0 }}>
          <span style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.15em", color: "#f6c90e" }}>{sysDef?.name ?? "System"}</span>
        </div>
        <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", borderRight: "1px solid #1e2a3a", overflow: "hidden" }}>
            <div style={{ padding: "8px 20px", borderBottom: "1px solid #1e2a3a", flexShrink: 0 }}>
              <span style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: "#f6c90e" }}>Structures</span>
              <span style={{ fontSize: 9, color: "#4a5568", marginLeft: 8 }}>{structureCards.length} installed</span>
            </div>
            <div style={{ overflowY: "auto", padding: "16px 20px", display: "flex", gap: 16, flexWrap: "wrap", alignContent: "flex-start" }}>
              {structureCards.length === 0
                ? <div style={{ fontSize: 10, color: "#4a5568", fontStyle: "italic" }}>No structures installed.</div>
                : structureCards.map(card => <CardView key={card.instanceId} card={card} />)
              }
            </div>
          </div>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", borderRight: conditionCards.length > 0 ? "1px solid #1e2a3a" : "none" }}>
            <div style={{ padding: "8px 20px", borderBottom: "1px solid #1e2a3a", flexShrink: 0 }}>
              <span style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: "#26c6da" }}>Features</span>
              <span style={{ fontSize: 9, color: "#4a5568", marginLeft: 8 }}>{featureCards.length} installed</span>
            </div>
            <div style={{ overflowY: "auto", padding: "16px 20px", display: "flex", gap: 16, flexWrap: "wrap", alignContent: "flex-start" }}>
              {featureCards.length === 0
                ? <div style={{ fontSize: 10, color: "#4a5568", fontStyle: "italic" }}>No features.</div>
                : featureCards.map(card => <CardView key={card.instanceId} card={card} />)
              }
            </div>
          </div>
          {conditionCards.length > 0 && (
            <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
              <div style={{ padding: "8px 20px", borderBottom: "1px solid #1e2a3a", flexShrink: 0 }}>
                <span style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: "#ef5350" }}>Conditions</span>
                <span style={{ fontSize: 9, color: "#4a5568", marginLeft: 8 }}>{conditionCards.length} active</span>
              </div>
              <div style={{ overflowY: "auto", padding: "16px 20px", display: "flex", gap: 16, flexWrap: "wrap", alignContent: "flex-start" }}>
                {conditionCards.map(card => <CardView key={card.instanceId} card={card} />)}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
