// ============================================================
// SHIP CARD
// ============================================================
// Renders a deployed ship or drone with its hull type, speed,
// HP pips, attached weapon/module/core, damage counters,
// and status tokens (Jammed, Cloaked, etc.).
// Props: { ship, damageCounters, statusTokens, isLeader, onClick }
// TODO: build out in dedicated session

export function ShipCard({ ship, damageCounters = 0, statusTokens = [], isLeader = false, onClick }) {
  return (
    <div
      onClick={onClick}
      style={{ border: "1px solid #888", borderRadius: 6, padding: 6, margin: 4, cursor: onClick ? "pointer" : "default" }}
    >
      <div style={{ fontSize: 12, fontWeight: "bold" }}>{ship?.name ?? "Ship"}{isLeader ? " ★" : ""}</div>
      <div style={{ fontSize: 10, color: "#aaa" }}>
        SPD {ship?.speed} • HP {(ship?.hp ?? 0) - damageCounters}/{ship?.hp}
      </div>
      {statusTokens.length > 0 && (
        <div style={{ fontSize: 9, color: "#ff7043" }}>{statusTokens.join(", ")}</div>
      )}
    </div>
  );
}
