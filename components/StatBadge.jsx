export function StatBadge({ label, value, color }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 1 }}>
      <span style={{ fontSize: 7, fontFamily: "'Courier New', monospace", textTransform: "uppercase", letterSpacing: "0.1em", color: `${color}99` }}>{label}</span>
      <span style={{ fontSize: 15, fontWeight: 800, color, fontFamily: "'Courier New', monospace" }}>{value}</span>
    </div>
  );
}
