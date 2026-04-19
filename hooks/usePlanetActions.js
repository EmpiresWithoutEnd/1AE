// ============================================================
// usePlanetActions — v2
// ============================================================
// Returns executePlanetAction(card) which fires the tap effect
// for whichever planet was tapped.
//
// Accepts callbacks and setters from useGameState instead of
// owning flag state, so useGameState can define sub-phase
// transitions before calling this hook.

import { useCallback } from "react";
import { DECK }        from "../engine/zones.js";

export function usePlanetActions(zm, eb, resync, {
  onEnterShipMove,
  onEnterShipDesign,
  setShipCostDiscount,
  setFreeRedesignAvailable,
}) {
  const executePlanetAction = useCallback((card) => {
    eb.emit({ type: "PlanetTapped", defId: card.defId, instanceId: card.instanceId });
    switch (card.defId) {

      case "research_planet": {
        // stub — draw logic unbuilt
        break;
      }

      case "shipyard": {
        setShipCostDiscount(true);
        break;
      }

      case "fleet_command": {
        onEnterShipMove(null);
        break;
      }

      case "fleet_logistics": {
        // stub — repair logic unbuilt
        break;
      }

      case "ship_design": {
        setFreeRedesignAvailable(true);
        onEnterShipDesign();
        break;
      }

      default:
        console.warn("[usePlanetActions] unknown planet defId:", card.defId);
    }
  }, [zm, eb, onEnterShipMove, onEnterShipDesign, setShipCostDiscount, setFreeRedesignAvailable]); // eslint-disable-line react-hooks/exhaustive-deps

  return { executePlanetAction };
}
