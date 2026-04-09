import { useContext } from "react";
import { CardViewerContext } from "./CardViewerContext.js";
import { StatBadge } from "./StatBadge.jsx";
import { CARD_DEFS } from "../cards/index.js";
import { RARITY_COLORS, KEYWORD_COLORS } from "../engine/constants.js";

export function CardView({ card, onClick, selected, dimmed, cardColor }) {
  const def = CARD_DEFS[card.defId];
  if (!def) return null;
  const setViewedCard = useContext(CardViewerContext);
  const rarityColor = RARITY_COLORS[def.rarity] || RARITY_COLORS.Common;
  const borderColor = cardColor || rarityColor;
  const accentBlue = "#4fc3f7";
  const topTags = def.topTags || [];
  const bottomAbilities = def.bottomAbilities || [];

  const isModule = def.keywords.includes("Module");
  const isCore = def.keywords.includes("Core");
  const isStructure = def.keywords.includes("Structure");
  const isWeapon = def.keywords.includes("Weapon");
  const typeLine = isModule ? `${def.rarity} Module${isWeapon ? " — Weapon" : ""}`
    : isCore ? `${def.rarity} Core Augment`
    : isStructure ? `${def.rarity} Structure`
    : `${def.rarity}`;

  const handleClick = () => { if (onClick) onClick(); else setViewedCard?.(card); };
  const handleContextMenu = (e) => { e.preventDefault(); setViewedCard?.(card); };

  return (
    <div
      onClick={handleClick}
      onContextMenu={handleContextMenu}
      style={{
        width: 215, height: 301,
        background: "#131926", border: selected ? `2px solid ${accentBlue}` : `2px solid ${borderColor}`,
        borderRadius: 8, padding: 10, cursor: onClick ? "pointer" : "default",
        display: "flex", flexDirection: "column", gap: 5,
        transition: "all 0.2s ease", transform: selected ? "translateY(-6px)" : "none",
        boxShadow: selected ? `0 8px 24px ${accentBlue}33` : "0 2px 8px rgba(0,0,0,0.2)",
        position: "relative", overflow: "hidden", flexShrink: 0,
        opacity: dimmed ? 0.35 : 1, filter: dimmed ? "grayscale(0.6)" : "none",
      }}>
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 3, background: borderColor }} />
      <div style={{ flexShrink: 0 }}>
        <div style={{ fontFamily: "'Courier New', monospace", fontWeight: 700, fontSize: 13, color: "#d4dce8", lineHeight: 1.3 }}>{def.name}</div>
        <div style={{ fontSize: 8, fontFamily: "'Courier New', monospace", textTransform: "uppercase", letterSpacing: "0.1em", color: rarityColor, marginTop: 1 }}>{typeLine}</div>
      </div>
      {topTags.length > 0 && (
        <div style={{ display: "flex", gap: 3, flexWrap: "wrap", flexShrink: 0 }}>
          {topTags.map((kw) => (
            <span key={kw} style={{ fontSize: 8, fontFamily: "'Courier New', monospace", textTransform: "uppercase", letterSpacing: "0.06em", padding: "1px 5px", borderRadius: 3, background: `${KEYWORD_COLORS[kw] || "#555"}22`, color: KEYWORD_COLORS[kw] || "#999", border: `1px solid ${KEYWORD_COLORS[kw] || "#555"}44` }}>{kw}</span>
          ))}
        </div>
      )}
      {def.art && (
        <div style={{ margin: "2px -10px", height: 82, overflow: "hidden", flexShrink: 0 }}>
          <img src={def.art} alt={def.name} onError={(e) => { e.target.parentElement.style.display = "none"; }}
            style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "center top", display: "block" }} />
        </div>
      )}
      {def.stats && Object.keys(def.stats).length > 0 && (
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", padding: "5px 0", borderTop: "1px solid #1e2a3a", borderBottom: "1px solid #1e2a3a", flexShrink: 0 }}>
          {def.stats.speed        != null && <StatBadge label="SPD"  value={def.stats.speed}        color="#43a047" />}
          {def.stats.damage       != null && <StatBadge label="DMG"  value={def.stats.damage}       color="#e53935" />}
          {def.stats.multiAttack  != null && <StatBadge label="×ATK" value={def.stats.multiAttack}  color="#1e88e5" />}
          {def.stats.armor        != null && <StatBadge label="ARM"  value={def.stats.armor}        color="#78909c" />}
          {def.stats.evade        != null && <StatBadge label="EVD"  value={def.stats.evade}        color="#29b6f6" />}
          {def.stats.structure    != null && <StatBadge label="STR"  value={def.stats.structure}    color="#ffb74d" />}
          {def.stats.pointDefense != null && <StatBadge label="PD"   value={def.stats.pointDefense} color="#ef5350" />}
        </div>
      )}
      <div style={{ fontSize: 11, color: "#7d8a9a", lineHeight: 1.35, flex: 1, fontStyle: "italic", overflow: "hidden" }}>{def.description}</div>
      {bottomAbilities.length > 0 && (
        <div style={{ borderTop: "1px solid #1e2a3a", paddingTop: 5, flexShrink: 0, display: "flex", flexDirection: "column", gap: 2 }}>
          {bottomAbilities.map((ab) => (
            <div key={ab} style={{ fontSize: 10, fontFamily: "'Courier New', monospace", color: "#26c6da", fontWeight: 600 }}>◆ {ab}</div>
          ))}
        </div>
      )}
      {selected && (
        <div style={{ position: "absolute", top: 7, right: 7, width: 18, height: 18, borderRadius: "50%", background: accentBlue, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, color: "#0a0e17", fontWeight: 700 }}>✓</div>
      )}
    </div>
  );
}
