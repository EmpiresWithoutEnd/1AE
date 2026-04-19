import { useState, useCallback } from "react";

export function useDragDrop() {
  const [activeDrag, setActiveDrag] = useState(null);

  const startDrag = useCallback((e, kind, instanceId) => {
    e.dataTransfer.setData("kind", kind);
    e.dataTransfer.setData("instanceId", instanceId);
    setActiveDrag({ kind, instanceId });
  }, []);

  const endDrag = useCallback(() => setActiveDrag(null), []);

  const isDroppable = useCallback((allowedKinds) => {
    if (!activeDrag) return false;
    return allowedKinds.includes(activeDrag.kind);
  }, [activeDrag]);

  const getDropData = useCallback((e) => ({
    kind:       e.dataTransfer.getData("kind"),
    instanceId: e.dataTransfer.getData("instanceId"),
  }), []);

  return { activeDrag, startDrag, endDrag, isDroppable, getDropData };
}
