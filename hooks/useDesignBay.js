// ============================================================
// useDesignBay — v2
// ============================================================
// Core Design Bay logic: attaching cards to design slots and
// snapshotting designs into built ship instances.
//
// Takes zmRef (the ZoneManager ref) and resync so it can
// mutate zones and push a fresh snapshot into React state.
//
// Returned API:
//   attachCard(designInstanceId, slotType, cardInstanceId)
//     — moves a weapon/module/core card from its sub-deck into
//       the matching design zone; evicts any occupant back to
//       its deck first; calls resync().
//   buildShip(hullSlotIndex)
//     — reads hull + attachments, snapshots them into a new
//       ship card instance, places it in RESERVES_ZONE; calls
//       resync(). The design template is unchanged.
//   getDesignsWithAttachments(zonesSnapshot)
//     — pure function; returns the array useGameState needs for
//       the shipDesigns prop: [{ hull, slotIndex, weapon,
//       module, core }] where each attachment is the card
//       object currently in that design zone (or null).

import { useCallback } from "react";
import {
  DECK,
  RESERVES_ZONE,
  shipDesignSlotZone,
  designWeaponZone,
  designModuleZone,
  designCoreZone,
} from "../engine/zones.js";
import { createCardInstance } from "../cards/index.js";
import { HULL_ORDER } from "../engine/constants.js";

export function useDesignBay(zmRef, ebRef, resync) {
  // ── attachCard ────────────────────────────────────────────
  // Moves cardInstanceId from its sub-deck into the design's
  // weapon / module / core zone. If that zone is already
  // occupied the previous card is returned to its deck.
  const attachCard = useCallback((designInstanceId, slotType, cardInstanceId) => {
    const zm = zmRef.current;

    const targetZone =
      slotType === "weapon" ? designWeaponZone(designInstanceId) :
      slotType === "module" ? designModuleZone(designInstanceId) :
                              designCoreZone(designInstanceId);

    const deckZone =
      slotType === "weapon" ? DECK.WEAPONS :
      slotType === "module" ? DECK.MODULES :
                              DECK.CORES;

    // Evict any existing card back to its source deck
    const existingIds = zm.getZoneIds(targetZone);
    if (existingIds.length) zm.moveCard(existingIds[0], deckZone);

    zm.moveCard(cardInstanceId, targetZone);
    resync();
  }, [zmRef, resync]);

  // ── buildShip ─────────────────────────────────────────────
  // Reads the hull template from shipDesignSlotZone(hullSlotIndex)
  // plus whatever weapon/module/core are currently attached.
  // Creates a new ship instance with all stats snapshotted and
  // places it in RESERVES_ZONE. Design template is untouched.
  const buildShip = useCallback((hullSlotIndex) => {
    const zm = zmRef.current;

    const hullIds = zm.getZoneIds(shipDesignSlotZone(hullSlotIndex));
    if (!hullIds.length) return;
    const hull = zm.getCard(hullIds[0]);

    const weaponCards = zm.getZone(designWeaponZone(hull.instanceId));
    const moduleCards = zm.getZone(designModuleZone(hull.instanceId));
    const coreCards   = zm.getZone(designCoreZone(hull.instanceId));

    const shipInstance = createCardInstance(hull.defId, {
      name:   hull.name,
      hp:     hull.hp,
      speed:  hull.speed,
      slots:  hull.slots,
      kind:   "ship",
      weapon: weaponCards[0] ? { defId: weaponCards[0].defId, name: weaponCards[0].name } : null,
      module: moduleCards[0] ? { defId: moduleCards[0].defId, name: moduleCards[0].name } : null,
      core:   coreCards[0]   ? { defId: coreCards[0].defId,   name: coreCards[0].name   } : null,
    });

    zm.addCard(shipInstance, RESERVES_ZONE);
    ebRef.current.emit({ type: "ShipBuilt", instanceId: shipInstance.instanceId, name: shipInstance.name });
    resync();
  }, [zmRef, ebRef, resync]);

  // ── getDesignsWithAttachments ──────────────────────────────
  // Pure derivation from a zonesSnapshot. Returns the array
  // consumed by DesignBay as shipDesigns.
  const getDesignsWithAttachments = useCallback((zonesSnapshot) =>
    HULL_ORDER.map((_, i) => {
      const hull = (zonesSnapshot[shipDesignSlotZone(i)] ?? [])[0] ?? null;
      if (!hull) return null;
      return {
        hull,
        slotIndex: i,
        weapon: (zonesSnapshot[designWeaponZone(hull.instanceId)] ?? [])[0] ?? null,
        module: (zonesSnapshot[designModuleZone(hull.instanceId)] ?? [])[0] ?? null,
        core:   (zonesSnapshot[designCoreZone(hull.instanceId)]   ?? [])[0] ?? null,
      };
    }),
  []);

  return { attachCard, buildShip, getDesignsWithAttachments };
}
