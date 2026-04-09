import { CARD_DEFS } from "../cards/index.js";
import { ConditionIcon } from "./ConditionIcon.jsx";

export function SystemCard({
  card, structureCount, featureCount, conditionCards,
  damageCount = 0, captureCount = 0, isFrontier = false,
  activateMode, buildMode, maintenanceMode, onClick,
}) {
  const def = CARD_DEFS[card.defId];
  if (!def) return null;
  const isHomeworld   = def.keywords.includes("Homeworld");
  const accentColor   = isHomeworld ? "#f6c90e" : "#4fc3f7";
  const activeColor   = "#66bb6a";
  const buildColor    = "#ff9800";
  const maintColor    = "#29b6f6";
  const frontierColor = "#ef5350";
  const borderColor   = isFrontier ? frontierColor
    : activateMode    ? activeColor
    : buildMode       ? buildColor
    : maintenanceMode ? maintColor
    : accentColor;
  const modeActive = activateMode || buildMode || maintenanceMode;

  return (
    <div
      onClick={onClick}
      style={{
        width: 140, height: 140, background: "#0f1620",
        border: `1.5px solid ${borderColor}${modeActive ? "88" : "55"}`,
        borderRadius: 6, display: "flex", flexDirection: "column",
        position: "relative", overflow: "hidden", flexShrink: 0,
        cursor: onClick ? "pointer" : "default",
        transition: "box-shadow 0.2s, border-color 0.2s",
        boxShadow: activateMode    ? `0 0 0 2px ${activeColor}44, 0 0 20px ${activeColor}33`
          : buildMode              ? `0 0 0 2px ${buildColor}44, 0 0 20px ${buildColor}33`
          : maintenanceMode        ? `0 0 0 2px ${maintColor}44, 0 0 20px ${maintColor}33`
          : isHomeworld            ? `0 0 18px ${accentColor}22`
          : "none",
      }}
    >
      {/* Top accent bar */}
      <div style={{ height: 3, background: borderColor, flexShrink: 0, transition: "background 0.2s" }} />

      {/* Header */}
      <div style={{ padding: "7px 10px 4px", flexShrink: 0 }}>
        <div style={{ fontSize: 11, fontWeight: 800, fontFamily: "'Courier New', monospace", color: "#d4dce8", letterSpacing: "0.05em", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {def.name}
        </div>
        <div style={{ fontSize: 8, textTransform: "uppercase", letterSpacing: "0.12em", color: borderColor, marginTop: 1, fontFamily: "'Courier New', monospace", transition: "color 0.2s" }}>
          {isFrontier      ? "Frontier — Colony Lost"
           : activateMode  ? "Click to Activate"
           : buildMode     ? "Click to Build"
           : maintenanceMode ? "Click to Maintain"
           : def.keywords.find(k => k !== "System") || "System"}
        </div>
      </div>

      {/* Divider */}
      <div style={{ height: 1, background: "#1e2a3a", flexShrink: 0 }} />

      {/* Body */}
      <div style={{ flex: 1, padding: "8px 10px", display: "flex", flexDirection: "column", gap: 6 }}>
        {/* Capacity pips */}
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <div style={{ fontSize: 8, textTransform: "uppercase", letterSpacing: "0.1em", color: "#4a5568", fontFamily: "'Courier New', monospace", whiteSpace: "nowrap" }}>Cap</div>
          <div style={{ flex: 1, display: "flex", gap: 3, flexWrap: "wrap" }}>
            {Array.from({ length: def.carryingCapacity }).map((_, i) => (
              <div key={i} style={{ width: 10, height: 10, borderRadius: 2, border: `1px solid ${i < structureCount ? accentColor + "88" : "#1e2a3a"}`, background: i < structureCount ? accentColor + "33" : "#131926" }} />
            ))}
          </div>
        </div>

        {/* Feature pips */}
        {def.featureCapacity > 0 && (
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <div style={{ fontSize: 8, textTransform: "uppercase", letterSpacing: "0.1em", color: "#4a5568", fontFamily: "'Courier New', monospace", whiteSpace: "nowrap" }}>Feat</div>
            <div style={{ flex: 1, display: "flex", gap: 3, flexWrap: "wrap" }}>
              {Array.from({ length: def.featureCapacity }).map((_, i) => (
                <div key={i} style={{ width: 10, height: 10, borderRadius: "50%", border: `1px solid ${i < featureCount ? "#26c6da88" : "#1e2a3a"}`, background: i < featureCount ? "#26c6da33" : "#131926" }} />
              ))}
            </div>
          </div>
        )}

        {/* Damage counter */}
        {damageCount > 0 && (
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <div style={{ fontSize: 8, textTransform: "uppercase", letterSpacing: "0.1em", color: "#ef5350", fontFamily: "'Courier New', monospace", whiteSpace: "nowrap" }}>Dmg</div>
            <div style={{ flex: 1, display: "flex", gap: 3, flexWrap: "wrap", alignItems: "center" }}>
              <span style={{ fontSize: 11, fontWeight: 800, color: "#ef5350", fontFamily: "'Courier New', monospace" }}>{damageCount}</span>
              {damageCount > structureCount && (
                <span style={{ fontSize: 8, color: "#ef535099", fontFamily: "'Courier New', monospace" }}>&gt;{structureCount}</span>
              )}
            </div>
          </div>
        )}

        {/* Capture token counter */}
        {captureCount > 0 && (
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <div style={{ fontSize: 8, textTransform: "uppercase", letterSpacing: "0.1em", color: "#2196f3", fontFamily: "'Courier New', monospace", whiteSpace: "nowrap" }}>Capt</div>
            <div style={{ flex: 1, display: "flex", gap: 3, flexWrap: "wrap", alignItems: "center" }}>
              <span style={{ fontSize: 11, fontWeight: 800, color: "#2196f3", fontFamily: "'Courier New', monospace" }}>{captureCount}</span>
              {captureCount > structureCount && (
                <span style={{ fontSize: 8, color: "#2196f399", fontFamily: "'Courier New', monospace" }}>&gt;{structureCount}</span>
              )}
            </div>
          </div>
        )}

        {/* Condition icons (excluding damage counters, which have their own row) */}
        {conditionCards && conditionCards.filter(c => c.defId !== "condDamage").length > 0 && (
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <div style={{ fontSize: 8, textTransform: "uppercase", letterSpacing: "0.1em", color: "#ef5350", fontFamily: "'Courier New', monospace", whiteSpace: "nowrap" }}>Cond</div>
            <div style={{ flex: 1, display: "flex", gap: 3, flexWrap: "wrap" }}>
              {conditionCards.filter(c => c.defId !== "condDamage").map(c => (
                <ConditionIcon key={c.instanceId} type={CARD_DEFS[c.defId]?.conditionIcon} size={12} />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Star-field texture */}
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none", backgroundImage: "radial-gradient(circle, #ffffff08 1px, transparent 1px)", backgroundSize: "12px 12px" }} />
    </div>
  );
}
