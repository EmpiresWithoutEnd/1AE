// ============================================================
// PLANET CARD
// ============================================================
import { CARD_DIMENSIONS, RARITY_BORDER } from "../engine/constants.js";

export function PlanetCard({ planet, tapped = false, disabled = false, onTap, damage = 0 }) {
  const hp        = planet?.hp ?? 5;
  const remaining = Math.max(0, hp - damage);
  const pct       = hp > 0 ? remaining / hp : 1;
  const barColor  = pct > 0.6 ? "#66bb6a" : pct > 0.3 ? "#ffd700" : "#ef5350";
  const rarity      = planet?.rarity ?? "Common";
  const rarityColor = RARITY_BORDER[rarity] ?? RARITY_BORDER.Common;

  return (
    <div
      onClick={!tapped && !disabled ? onTap : undefined}
      style={{
        width:        CARD_DIMENSIONS.W,
        height:       CARD_DIMENSIONS.H,
        borderRadius: 8,
        border:       `2px solid ${rarityColor}`,
        background:   "#0d1a0d",
        flexShrink:   0,
        position:     "relative",
        display:      "flex",
        flexDirection:"column",
        overflow:     "hidden",
        transform:    tapped ? "rotate(90deg)" : "none",
        opacity:      tapped || disabled ? 0.6 : 1,
        transition:   "transform 0.2s, opacity 0.2s",
        cursor:       !tapped && !disabled && onTap ? "pointer" : "default",
        userSelect:   "none",
      }}
    >
      {/* Top */}
      <div style={{ padding: "5px 6px 3px", position: "relative", flexShrink: 0 }}>
        <div style={{
          fontSize:        9,
          fontWeight:      "bold",
          color:           "#b0c8b0",
          lineHeight:      1.3,
          display:         "-webkit-box",
          WebkitLineClamp: 2,
          WebkitBoxOrient: "vertical",
          overflow:        "hidden",
        }}>
          {planet?.name ?? "Planet"}
        </div>
      </div>

      {/* Divider */}
      <div style={{ height: 1, background: rarityColor, opacity: 0.25, margin: "0 6px", flexShrink: 0 }} />

      {/* Middle — action text */}
      <div style={{ padding: "4px 6px", flex: 1, overflow: "hidden" }}>
        <div style={{
          fontSize:   9,
          color:      "#6a8a6a",
          fontStyle:  "italic",
          lineHeight: 1.4,
          display:    "-webkit-box",
          WebkitLineClamp: 5,
          WebkitBoxOrient: "vertical",
          overflow:   "hidden",
        }}>
          {planet?.action ?? ""}
        </div>
      </div>

      {/* Divider */}
      <div style={{ height: 1, background: rarityColor, opacity: 0.25, margin: "0 6px", flexShrink: 0 }} />

      {/* Bottom — HP bar */}
      <div style={{ padding: "4px 6px 5px", flexShrink: 0 }}>
        <div style={{ fontSize: 8, color: "#445", letterSpacing: 1, marginBottom: 3 }}>
          HP {remaining}/{hp}
        </div>
        <div style={{ height: 5, background: "#1a2a1a", borderRadius: 3, overflow: "hidden" }}>
          <div style={{
            height:     "100%",
            width:      `${pct * 100}%`,
            background: barColor,
            borderRadius: 3,
            transition: "width 0.3s, background 0.3s",
          }} />
        </div>
      </div>
    </div>
  );
}
