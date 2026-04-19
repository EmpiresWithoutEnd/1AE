import { MODAL_OVERLAY } from "../engine/styles.js";

// Props: open, shipName, borders, onConfirm(border), onCancel
export function ShipMoveModal({ open, shipName, borders, onConfirm, onCancel }) {
  if (!open) return null;
  return (
    <div style={MODAL_OVERLAY}>
      <div style={{ background: "#12121f", border: "1px solid #ffd700", borderRadius: 8, padding: 24, minWidth: 280 }}>
        <div style={{ fontSize: 14, fontWeight: "bold", marginBottom: 4, color: "#e0e0e0" }}>Fleet Command</div>
        {shipName && (
          <div style={{ fontSize: 12, color: "#ffd700", marginBottom: 8 }}>{shipName}</div>
        )}
        <div style={{ fontSize: 12, color: "#aaa", marginBottom: 16 }}>Choose a border to deploy this ship:</div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
          {borders.map(border => (
            <button
              key={border}
              onClick={() => onConfirm(border)}
              style={{ padding: "6px 14px", background: "#1a1a2e", border: "1px solid #ffd700", borderRadius: 4, cursor: "pointer", color: "#ffd700", fontSize: 12 }}
            >
              {border.toUpperCase()}
            </button>
          ))}
        </div>
        <button
          onClick={onCancel}
          style={{ width: "100%", padding: "6px 0", background: "transparent", border: "1px solid #444", borderRadius: 4, cursor: "pointer", color: "#888", fontSize: 12 }}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
