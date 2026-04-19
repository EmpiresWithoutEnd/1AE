import { GAME_PHASE, SUB_PHASE } from "../engine/constants.js";

export function PhaseButton({
  phase, subPhase, combatSubPhase,
  onBeginCombat, onEndRound,
}) {
  if (phase === GAME_PHASE.PLANET_ACTIVATION) {
    if (subPhase !== SUB_PHASE.NONE) {
      const label = {
        [SUB_PHASE.SHIP_DESIGN]: "DESIGNING",
        [SUB_PHASE.SHIP_MOVE]:   "MOVING SHIP",
      }[subPhase] ?? subPhase;
      return (
        <span style={{ fontSize: 11, color: "#556", letterSpacing: 1 }}>— {label} active —</span>
      );
    }
    return (
      <button onClick={onBeginCombat} style={{ padding: "3px 12px", fontSize: 11, background: "#2a0d0d", border: "1px solid #ef5350", borderRadius: 4, cursor: "pointer", color: "#ef5350" }}>
        Begin Combat →
      </button>
    );
  }

  if (phase === GAME_PHASE.COMBAT && combatSubPhase === "done") {
    return (
      <button onClick={onEndRound} style={{ padding: "3px 12px", fontSize: 11, background: "#0a2a0a", border: "1px solid #66bb6a", borderRadius: 4, cursor: "pointer", color: "#66bb6a" }}>
        End Round →
      </button>
    );
  }

  return null;
}
