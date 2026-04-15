import { MONO } from "../engine/constants.js";

// progress: { current: number, total: number } | undefined
// Shows filled/empty pip boxes below the label when provided.
export function DeckWidget({ count, label, singularLabel, color, bottom, left, svgIcon, onClick, onDragOver, onDrop, progress }) {
  const side = left != null ? { left } : { right: 20 };
  const showProgress = progress && progress.total > 0;
  const height = showProgress ? 88 : 68;

  // Cap rendered pips at 10; show rest as "+N"
  const MAX_PIPS = 10;
  const pipCount   = showProgress ? Math.min(progress.total, MAX_PIPS) : 0;
  const overflow   = showProgress ? Math.max(0, progress.total - MAX_PIPS) : 0;

  return (
    <div onClick={onClick} onDragOver={onDragOver} onDrop={onDrop} style={{ position: "absolute", bottom, ...side, width: 56, height, cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 5, zIndex: 10 }}>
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
      {showProgress && (
        <div style={{ display: "flex", alignItems: "center", gap: 2, flexWrap: "wrap", justifyContent: "center", maxWidth: 54 }}>
          {Array.from({ length: pipCount }, (_, i) => (
            <div
              key={i}
              style={{
                width: 5, height: 5, borderRadius: 1, flexShrink: 0,
                background: i < progress.current ? color : "transparent",
                border: `1px solid ${i < progress.current ? color : color + "55"}`,
                transition: "background 0.2s",
              }}
            />
          ))}
          {overflow > 0 && (
            <span style={{ fontSize: 7, fontFamily: MONO, color: `${color}88`, lineHeight: 1 }}>
              +{overflow}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
