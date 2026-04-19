import { useState, useCallback, useEffect } from "react";

// Manages drag-based attacker selection and live targeting line state.
// draggingAttacker: { instanceId, name, rect } | null
export function useCombatTargeting({ combatSubPhase }) { // eslint-disable-line no-unused-vars
  const [draggingAttacker, setDraggingAttacker] = useState(null);
  const [mousePos,         setMousePos]         = useState(null);

  const startAttackerDrag = useCallback((e, ship) => {
    e.dataTransfer.setData("attackerId", ship.instanceId);
    const rect = e.currentTarget.getBoundingClientRect();
    setDraggingAttacker({ ...ship, rect });
  }, []);

  const endAttackerDrag = useCallback(() => {
    setDraggingAttacker(null);
    setMousePos(null);
  }, []);

  useEffect(() => {
    if (!draggingAttacker) return;
    const handleMouseMove = (e) => setMousePos({ x: e.clientX, y: e.clientY });
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, [draggingAttacker]);

  return { draggingAttacker, mousePos, startAttackerDrag, endAttackerDrag };
}
