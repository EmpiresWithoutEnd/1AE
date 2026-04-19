import { useState, useEffect } from "react";
import { useShipRefs }         from "../contexts/ShipRefContext.jsx";
import { Z_LAYERS }            from "../engine/constants.js";

// Draws a dashed targeting line between attacker and target ships.
// Resolves DOM positions from ShipRefContext; renders nothing if either
// ship element is not yet mounted.
// Props: pendingActions — the current pendingActions slice from useGameState
export function TargetingLineOverlay({ pendingActions }) {
  const { getShipRef } = useShipRefs() ?? {};
  const [from, setFrom] = useState(null); // DOMRect | null
  const [to,   setTo]   = useState(null); // DOMRect | null

  useEffect(() => {
    if (!pendingActions?.player || !getShipRef) { setFrom(null); setTo(null); return; }
    const fromEl = getShipRef(pendingActions.player.attackerId);
    const toEl   = getShipRef(pendingActions.player.targetId);
    if (!fromEl || !toEl) { setFrom(null); setTo(null); return; }
    setFrom(fromEl.getBoundingClientRect());
    setTo(toEl.getBoundingClientRect());
  }, [pendingActions, getShipRef]);

  if (!from || !to) return null;
  return (
    <svg style={{ position: "fixed", inset: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: Z_LAYERS.TARGETING_LINE }}>
      <line
        x1={from.left + from.width  / 2} y1={from.top + from.height / 2}
        x2={to.left   + to.width    / 2} y2={to.top   + to.height   / 2}
        stroke="#ef5350" strokeDasharray="6 3" strokeWidth="1.5" opacity="0.8"
        style={{ animation: "dashFlow 0.4s linear infinite" }}
      />
    </svg>
  );
}
