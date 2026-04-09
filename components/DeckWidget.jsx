export function DeckWidget({ count, label, singularLabel, color, bottom, svgIcon, onClick, onDragOver, onDrop }) {
  const MONO = "'Courier New', monospace";
  return (
    <div onClick={onClick} onDragOver={onDragOver} onDrop={onDrop} style={{ position: "absolute", bottom, right: 20, width: 56, height: 68, cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 5, zIndex: 10 }}>
      <div style={{ position: "relative", width: 38, height: 48 }}>
        {[2, 1, 0].map((offset) => (
          <div key={offset} style={{ position: "absolute", top: offset * 2, left: offset * 2, width: 34, height: 44, borderRadius: 4, background: offset === 0 ? "#1a2535" : "#131926", border: `1px solid ${offset === 0 ? `${color}55` : "#1e2a3a"}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
            {offset === 0 && svgIcon}
          </div>
        ))}
      </div>
      <div style={{ fontSize: 9, fontFamily: MONO, color: count > 0 ? color : "#4a5568", fontWeight: 700, letterSpacing: "0.05em" }}>
        {count} {count === 1 ? singularLabel : label}
      </div>
    </div>
  );
}
