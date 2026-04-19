// ============================================================
// SHIP CARD
// ============================================================
import { forwardRef, useCallback } from "react";
import { WEAPON_DEFS } from "../cards/weapons.js";
import { useShipRefs } from "../contexts/ShipRefContext.jsx";
import { CARD_DIMENSIONS, SHIP_BORDER_COLOR, TOKEN_COLORS } from "../engine/constants.js";

export const ShipCard = forwardRef(function ShipCard(
  { ship, damageCounters = 0, statusTokens = [], isLeader = false, tapped = false, onClick },
  ref
) {
  const { registerShipRef } = useShipRefs() ?? {};

  const setRef = useCallback((el) => {
    if (typeof ref === "function") ref(el);
    else if (ref) ref.current = el;
    registerShipRef?.(ship?.instanceId, el);
  }, [ref, ship?.instanceId, registerShipRef]);

  const kind        = ship?.kind ?? "ship";
  const borderColor = SHIP_BORDER_COLOR[kind] ?? SHIP_BORDER_COLOR.ship;
  const hp          = ship?.hp ?? 1;
  const currentHp   = Math.max(0, hp - damageCounters);
  const hpColor     = currentHp === hp ? "#66bb6a" : "#ff7043";

  // Attack strength: menace ships carry .damage directly; player ships look up attached weapon
  const atkDmg = kind === "menace"
    ? (ship?.damage ?? 1)
    : (ship?.weapon?.defId ? (WEAPON_DEFS[ship.weapon.defId]?.damage ?? "—") : "—");


  return (
    <div
      ref={setRef}
      data-instanceid={ship?.instanceId}
      className="ship-card"
      onClick={onClick}
      style={{
        width:         CARD_DIMENSIONS.W,
        height:        CARD_DIMENSIONS.H,
        borderRadius:  8,
        border:        `2px solid ${borderColor}`,
        background:    "#0d1020",
        position:      "relative",
        flexShrink:    0,
        cursor:        onClick ? "pointer" : "default",
        transform:     tapped ? "rotate(90deg)" : "none",
        opacity:       tapped ? 0.6 : 1,
        transition:    "transform 0.2s, opacity 0.2s",
        display:       "flex",
        flexDirection: "column",
        overflow:      "hidden",
        userSelect:    "none",
      }}
    >
      {/* ── Top row: HP (left) · ATK (right) ── */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", padding: "5px 7px 2px", flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 3 }}>
          {isLeader && <span style={{ fontSize: 9, color: "#ffd700", lineHeight: 1 }}>★</span>}
          <span style={{ fontSize: 16, fontWeight: "bold", color: hpColor, lineHeight: 1 }}>
            {currentHp}
          </span>
          <span style={{ fontSize: 9, color: "#445", lineHeight: 1 }}>/{hp}</span>
        </div>
        <span style={{ fontSize: 14, fontWeight: "bold", color: "#ef5350", lineHeight: 1 }}>
          {atkDmg}
        </span>
      </div>

      {/* ── Name ── */}
      <div style={{ padding: "0 7px 4px", flexShrink: 0 }}>
        <div style={{
          fontSize:        9,
          fontWeight:      "bold",
          color:           "#c0c8d8",
          lineHeight:      1.3,
          display:         "-webkit-box",
          WebkitLineClamp: 2,
          WebkitBoxOrient: "vertical",
          overflow:        "hidden",
        }}>
          {ship?.name ?? "Ship"}
        </div>
      </div>

      {/* Divider */}
      <div style={{ height: 1, background: borderColor, opacity: 0.3, margin: "0 6px", flexShrink: 0 }} />

      {/* ── Middle: W/M/C chips + HP pips ── */}
      <div style={{ padding: "4px 7px", flex: 1, display: "flex", flexDirection: "column", gap: 4, overflow: "hidden" }}>
        <div style={{ display: "flex", gap: 3, flexWrap: "wrap" }}>
          {ship?.weapon && (
            <span style={{ fontSize: 8, color: "#ff7043", background: "rgba(255,112,67,0.12)", borderRadius: 3, padding: "1px 3px" }}>
              W·{ship.weapon.name?.slice(0, 5) ?? "Wpn"}
            </span>
          )}
          {ship?.module && (
            <span style={{ fontSize: 8, color: "#42a5f5", background: "rgba(66,165,245,0.12)", borderRadius: 3, padding: "1px 3px" }}>
              M·{ship.module.name?.slice(0, 5) ?? "Mod"}
            </span>
          )}
          {ship?.core && (
            <span style={{ fontSize: 8, color: "#ab47bc", background: "rgba(171,71,188,0.12)", borderRadius: 3, padding: "1px 3px" }}>
              C·{ship.core.name?.slice(0, 5) ?? "Cor"}
            </span>
          )}
        </div>
      </div>

      {/* Divider */}
      <div style={{ height: 1, background: borderColor, opacity: 0.3, margin: "0 6px", flexShrink: 0 }} />

      {/* ── Bottom: status tokens ── */}
      <div style={{ padding: "3px 7px 5px", flexShrink: 0, display: "flex", alignItems: "flex-end" }}>
        <div style={{ display: "flex", gap: 3, flexWrap: "wrap" }}>
          {statusTokens.map((tok, i) => (
            <span key={i} style={{
              fontSize:     8,
              padding:      "1px 3px",
              borderRadius: 3,
              background:   TOKEN_COLORS[tok] ?? "#444",
              color:        "#fff",
              lineHeight:   1.2,
            }}>
              {tok}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
});
