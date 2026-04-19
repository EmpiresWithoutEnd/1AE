// ============================================================
// BORDER ZONE
// ============================================================
// Renders a single border location: placed planets on the left,
// deployed ships/drones on the right. Highlights as a drop
// target when the player has a planet selected and this border
// is a valid placement destination.
//
// Props:
//   border        — string ("left" | "right" | "core" | "home")
//   planets       — array of card objects
//   ships         — array of card objects
//   flagship      — card object or null
//   isDropTarget  — boolean, highlight this border for planet placement
//   onDrop        — (planetInstanceId: string) => void, called on successful drag-drop
//   onPlanetTap   — (instanceId) => void
//   onShipClick   — (instanceId) => void
//   tappedCards   — Set<instanceId> of tapped cards (renders at half opacity, non-interactive)

import { useState, useRef } from "react";
import { PlanetCard }    from "./PlanetCard.jsx";
import { ShipCard }      from "./ShipCard.jsx";
import { DRAG_KIND }     from "../engine/constants.js";

const DEFAULT_COMBAT_STATE = { damage: 0, tokens: [] };

export function BorderZone({
  border,
  planets             = [],
  ships               = [],
  flagship            = null,
  isDropTarget        = false,
  isShipDropTarget    = false,
  fleetCommandActive  = false,
  tappedCards         = new Set(),
  getCombatState,
  onDrop,
  onPlanetTap,
  onShipClick,
  onDragStart,
  onDragEnd,
  getDropData,
  onShipDrop,
  onAttackerMouseDown    = undefined,
  onAttackerDragStart    = undefined,
  onAttackerDropped      = undefined,
  lockedTargetIds        = new Set(),
  combatCursor           = false,
}) {
  const [dragHover, setDragHover] = useState(false);
  const shipRefsMap = useRef(new Map());

  const handleDragOver = (e) => {
    if (!isDropTarget && !isShipDropTarget) return;
    e.preventDefault();
    setDragHover(true);
  };

  const handleDragLeave = () => setDragHover(false);

  const handleDrop = (e) => {
    if (!isDropTarget && !isShipDropTarget) return;
    e.preventDefault();
    setDragHover(false);
    const { kind, instanceId } = getDropData ? getDropData(e) : {
      kind:       e.dataTransfer.getData("kind"),
      instanceId: e.dataTransfer.getData("instanceId"),
    };
    if (kind === DRAG_KIND.SHIP && isShipDropTarget) { onShipDrop?.(instanceId); return; }
    if (kind === DRAG_KIND.PLANET && isDropTarget) onDrop?.(instanceId);
  };

  const active = (isDropTarget || isShipDropTarget) && dragHover;

  const borderStyle = {
    border:            active           ? `2px solid ${isShipDropTarget ? "#ffd700" : "#42a5f5"}`
                     : isShipDropTarget ? "2px dashed rgba(255,215,0,0.5)"
                     : isDropTarget     ? "2px dashed rgba(66,165,245,0.5)"
                     :                   "1px dashed #555",
    borderRadius: 6,
    padding:      8,
    margin:       4,
    background:        active           ? (isShipDropTarget ? "rgba(255,215,0,0.1)" : "rgba(66,165,245,0.14)")
                     : isShipDropTarget ? "rgba(255,215,0,0.04)"
                     : isDropTarget     ? "rgba(66,165,245,0.04)"
                     :                   "transparent",
    transition:   "border-color 0.12s, background 0.12s",
  };

  return (
    <div
      style={borderStyle}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >

      {/* Header */}
      <div style={{ fontSize: 11, color: isShipDropTarget ? "#ffd700" : isDropTarget ? "#42a5f5" : "#aaa", marginBottom: 4, display: "flex", gap: 8, alignItems: "center" }}>
        <span>{border.toUpperCase()} BORDER</span>
        {isShipDropTarget && <span style={{ fontSize: 10, color: "#ffd700", opacity: 0.7 }}>[deploy here]</span>}
        {!isShipDropTarget && isDropTarget && <span style={{ fontSize: 10, color: "#42a5f5", opacity: 0.7 }}>[drop here]</span>}
      </div>

      {/* Combined row — planets, ships, and drones together */}
      {(planets.length > 0 || ships.length > 0) ? (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
          {planets.map(planet => (
            <PlanetCard
              key={planet.instanceId}
              planet={planet}
              tapped={tappedCards.has(planet.instanceId)}
              onTap={onPlanetTap ? () => onPlanetTap(planet.instanceId) : undefined}
            />
          ))}
          {ships.map(ship => {
            const cs = getCombatState
              ? getCombatState(ship.instanceId)
              : DEFAULT_COMBAT_STATE;
            const isMenace          = ship.kind === "menace";
            const moveable          = fleetCommandActive && ship.kind !== "drone" && !isMenace;
            const isAttacker        = !!onAttackerMouseDown && !isMenace;
            const isAttackerDrag    = !!onAttackerDragStart && !isMenace && !tappedCards.has(ship.instanceId);
            const isMenaceDropTarget = !!onAttackerDropped && isMenace;

            if (isAttacker && !shipRefsMap.current.has(ship.instanceId)) {
              shipRefsMap.current.set(ship.instanceId, { current: null });
            }
            const shipRef = isAttacker ? shipRefsMap.current.get(ship.instanceId) : undefined;

            let wrapStyle = moveable
              ? { cursor: "grab", borderRadius: 4, boxShadow: "0 0 0 2px #ffd700, 0 0 10px rgba(255,215,0,0.35)" }
              : undefined;
            if (isAttackerDrag) {
              wrapStyle = {
                ...wrapStyle,
                borderRadius: 8,
                cursor: "grab",
                ...(lockedTargetIds.has(ship.instanceId) ? { boxShadow: "0 0 0 2px #66bb6a" } : {}),
              };
            } else if (isAttacker) {
              wrapStyle = {
                ...wrapStyle,
                borderRadius: 8,
                ...(combatCursor ? { cursor: "crosshair" } : {}),
                ...(lockedTargetIds.has(ship.instanceId) ? { boxShadow: "0 0 0 2px #66bb6a" } : {}),
              };
            } else if (isMenaceDropTarget) {
              wrapStyle = {
                ...wrapStyle,
                borderRadius: 8,
                border: "1px dashed rgba(66,165,245,0.5)",
                cursor: "copy",
              };
            } else if (isMenace && lockedTargetIds.has(ship.instanceId)) {
              wrapStyle = { ...wrapStyle, boxShadow: "0 0 0 2px #42a5f5", borderRadius: 8 };
            }

            return (
              <div
                key={ship.instanceId}
                draggable={moveable || isAttackerDrag}
                onDragStart={
                  isAttackerDrag ? (e) => onAttackerDragStart(e, ship) :
                  moveable       ? (e) => onDragStart?.(e, DRAG_KIND.SHIP, ship.instanceId) :
                  undefined
                }
                onDragEnd={moveable || isAttackerDrag ? () => onDragEnd?.() : undefined}
                onDragOver={isMenaceDropTarget ? (e) => e.preventDefault() : undefined}
                onDrop={isMenaceDropTarget ? (e) => {
                  e.preventDefault();
                  const attackerId = e.dataTransfer.getData("attackerId");
                  if (attackerId) onAttackerDropped(attackerId, ship.instanceId);
                } : undefined}
                onMouseDown={isAttacker ? (e) => {
                  e.preventDefault();
                  onAttackerMouseDown(ship, shipRef?.current?.getBoundingClientRect());
                } : undefined}
                style={wrapStyle}
              >
                <ShipCard
                  ref={shipRef}
                  ship={ship}
                  damageCounters={cs.damage}
                  statusTokens={cs.tokens}
                  isLeader={flagship?.instanceId === ship.instanceId}
                  onClick={onShipClick ? () => onShipClick(ship.instanceId) : undefined}
                />
              </div>
            );
          })}
        </div>
      ) : (
        <div style={{ fontSize: 10, color: "#555", fontStyle: "italic" }}>empty</div>
      )}
    </div>
  );
}
