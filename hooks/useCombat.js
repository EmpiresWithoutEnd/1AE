// ============================================================
// useCombat
// ============================================================
// Resolves one action round: both the player and Menace attacks
// fire simultaneously, damage is applied, destroyed ships removed.
//
// Special rules TODO:
//   Guardian must be destroyed before non-Guardian ships at the same border.
//   Satellite units attacked last.

import { useCallback } from "react";
import { BORDER }                                             from "../engine/constants.js";
import { borderShipsZone, MENACE_SHIPS_ZONE, DESTROYED_ZONE } from "../engine/zones.js";
import { WEAPON_DEFS }                                        from "../cards/weapons.js";

export function useCombat(zmRef, combatStateRef, applyDamage, resync, ebRef) {
  const getCombatState = (id) =>
    combatStateRef.current.get(id) ?? { damage: 0, tokens: [] };

  // resolveActionRound(pendingActions) — fires one round of combat.
  // pendingActions: { player: {attackerId, targetId} | null, menace: {attackerId, targetId} | null }
  // Returns: structured log entries []
  const resolveActionRound = useCallback((pendingActions) => {
    const zm  = zmRef.current;
    const eb  = ebRef.current;
    const log = [];

    const pendingDamage = new Map();

    if (pendingActions.player) {
      const { attackerId, targetId } = pendingActions.player;
      const attacker = zm.getCard(attackerId);
      const target   = zm.getCard(targetId);
      let dmg = 1;
      let weaponLabel = "attack";
      if (attacker?.weapon?.defId) {
        const wDef = WEAPON_DEFS[attacker.weapon.defId];
        if (wDef) { dmg = wDef.damage ?? 1; weaponLabel = wDef.name; }
      }
      pendingDamage.set(targetId, (pendingDamage.get(targetId) ?? 0) + dmg);
      log.push({ type: "attack", attacker: attacker?.name ?? attackerId, weapon: weaponLabel, target: target?.name ?? targetId, dmg, side: "player" });
    }

    if (pendingActions.menace) {
      const { attackerId, targetId } = pendingActions.menace;
      const attacker = zm.getCard(attackerId);
      const target   = zm.getCard(targetId);
      const dmg = attacker?.damage ?? 1;
      pendingDamage.set(targetId, (pendingDamage.get(targetId) ?? 0) + dmg);
      log.push({ type: "attack", attacker: attacker?.name ?? attackerId, weapon: "Menace Attack", target: target?.name ?? targetId, dmg, side: "menace" });
    }

    // Apply damage simultaneously
    for (const [id, amt] of pendingDamage) {
      applyDamage(id, amt);
    }

    // Check all combatants for destruction
    const playerShips = zm.getZone(borderShipsZone(BORDER.CORE)) ?? [];
    const menaceShips = zm.getZone(MENACE_SHIPS_ZONE) ?? [];
    for (const ship of [...playerShips, ...menaceShips]) {
      if (getCombatState(ship.instanceId).damage >= (ship.hp ?? 1)) {
        zm.moveCard(ship.instanceId, DESTROYED_ZONE);
        log.push({ type: "destroyed", name: ship.name, instanceId: ship.instanceId });
        eb.emit({ type: "ShipDestroyed", instanceId: ship.instanceId, name: ship.name });
      }
    }

    resync();
    return log;
  }, [zmRef, combatStateRef, applyDamage, resync, ebRef]); // eslint-disable-line react-hooks/exhaustive-deps — zmRef and combatStateRef are stable refs, intentionally omitted

  return { resolveActionRound };
}
