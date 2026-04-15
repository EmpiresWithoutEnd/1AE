// ============================================================
// LIFECYCLE MANAGER
// ============================================================
// Auto-registers/deregisters standing listeners (active: true effects)
// as cards move in and out of "in-play" zones.
//
// Wire up: zm.onMove(lm.onCardMoved)
// After that, every addCard/moveCard automatically handles listeners.

import { TIMING } from "./constants.js";
import { conditionSlotZone, captureTokenZone, findNextConditionSlot } from "./zones.js";
// These are imported at call time to avoid circular init issues.
// LifecycleManager is created after CARD_DEFS and CARD_EFFECTS are loaded.
import { CARD_DEFS, CARD_EFFECTS, createCardInstance } from "../cards/index.js";

export const IN_PLAY_ZONE_PATTERNS = [
  /^EmpireGrid:/,
  /^SystemSlot:/,
  /^FeatureSlot:/,
  /^ConditionSlot:/,
  /^ActionHand:/,     // conditions in hand during activation register their listeners
  /^ShipSlot:/,       // future: module slots on ship designs
  /^ShipCoreSlot:/,   // future: core augment slots on ship designs
];

export const isInPlayZone = (zoneName) =>
  zoneName != null && IN_PLAY_ZONE_PATTERNS.some(p => p.test(zoneName));

export function createLifecycleManager(eb, zm) {
  const activeListeners = new Map(); // instanceId → [unsub fns]

  const register = (card) => {
    if (activeListeners.has(card.instanceId)) return;
    const effects = (CARD_EFFECTS[card.defId] || []).filter(e => e.active);
    if (effects.length === 0) return;
    const unsubs = effects.map(effect =>
      eb.on(
        Array.isArray(effect.trigger) ? effect.trigger : [effect.trigger],
        (evt) => {
          if (effect.verb === "emit") {
            eb.emit({
              keywords: effect.emitKeywords,
              description: effect.description ?? `${CARD_DEFS[card.defId]?.name} reacts`,
              sourceCardId: card.instanceId,
            });

          } else if (effect.verb === "spawnToZone") {
            const spawned = createCardInstance(effect.defId);
            zm.addCard(spawned, effect.targetZone);
            eb.emit({
              keywords: effect.emitKeywords ?? ["Spawn", "CardMoved"],
              description: effect.description ?? `${CARD_DEFS[effect.defId]?.name} spawned`,
              sourceCardId: card.instanceId,
            });

          } else if (effect.verb === "moveCard") {
            const targetId = effect.target === "self" ? card.instanceId : effect.target;
            zm.moveCard(targetId, effect.targetZone);
            eb.emit({
              keywords: effect.emitKeywords ?? ["CardMoved"],
              description: effect.description ?? `${CARD_DEFS[card.defId]?.name} moved`,
              sourceCardId: card.instanceId,
            });

          } else if (effect.verb === "cancelAndSelfDestroy") {
            // Zone guard: only fire during this system's own activation.
            const currentCard = zm.getCard(card.instanceId);
            if (!currentCard || !currentCard.zone.startsWith("ActionHand:")) return;
            // Only the first condition to fire on this event wins.
            if (evt.cancelled) return;
            // Cancel the triggering event, stamp the condition card ID, destroy self.
            evt.cancelled = true;
            evt.conditionCardId = card.instanceId;
            zm.moveCard(card.instanceId, "Destroyed");
            eb.emit({
              keywords: ["Condition", "Cancelled"],
              description: `${CARD_DEFS[card.defId]?.name} cancels and is consumed`,
              sourceCardId: card.instanceId,
            });

          } else if (effect.verb === "cancelAndReturn") {
            // Zone guard: only fire during this system's own activation.
            const currentCard = zm.getCard(card.instanceId);
            if (!currentCard || !currentCard.zone.startsWith("ActionHand:")) return;
            // Only the first condition to fire on this event wins.
            if (evt.cancelled) return;
            evt.cancelled = true;
            evt.conditionCardId = card.instanceId;
            // Move immediately to Limbo — this removes it from ActionHand so a second
            // StructureFiring event fired during the 950ms animation window cannot
            // re-trigger this listener.  fireStructure's timeout moves it from Limbo
            // to the first free condition slot.
            zm.moveCard(card.instanceId, "Limbo");
            eb.emit({
              keywords: ["Condition", "Cancelled"],
              description: `${CARD_DEFS[card.defId]?.name} blocks — returns to system`,
              sourceCardId: card.instanceId,
            });

          } else if (effect.verb === "spawnAndDestroy") {
            // Generic: spawn a card into a target zone, then self-destruct.
            // Zone-guard: only fires for the system currently activating (ActionHand).
            // effect.spawnDefId  — defId of card to spawn
            // effect.spawnZone   — "conditionSlot" | "captureTokenZone" | any literal zone name
            const currentCard = zm.getCard(card.instanceId);
            if (!currentCard || !currentCard.zone.startsWith("ActionHand:")) return;
            const sysId = evt.systemInstanceId;
            if (sysId) {
              let spawnZone;
              if (effect.spawnZone === "conditionSlot") {
                spawnZone = conditionSlotZone(sysId, findNextConditionSlot(zm.getZone, sysId));
              } else if (effect.spawnZone === "captureTokenZone") {
                spawnZone = captureTokenZone(sysId);
              } else {
                spawnZone = effect.spawnZone;
              }
              zm.addCard(createCardInstance(effect.spawnDefId), spawnZone);
              eb.emit({
                keywords: effect.emitKeywords ?? ["Condition"],
                description: effect.description ?? `${CARD_DEFS[card.defId]?.name} spawns ${CARD_DEFS[effect.spawnDefId]?.name}`,
                sourceCardId: card.instanceId,
                systemInstanceId: sysId,
              });
            }
            zm.moveCard(card.instanceId, "Destroyed");
            eb.emit({
              keywords: ["Condition", "Cancelled"],
              description: `${CARD_DEFS[card.defId]?.name} consumed`,
              sourceCardId: card.instanceId,
            });

          } else if (effect.verb === "cancelAndDestroy") {
            // Zone guard: only fire during this system's own activation.
            const currentCard = zm.getCard(card.instanceId);
            if (!currentCard || !currentCard.zone.startsWith("ActionHand:")) return;
            // Disaster: cancel the triggering structure AND destroy it (→ TechDeck).
            if (evt.cancelled) return;
            evt.cancelled = true;
            evt.conditionCardId = card.instanceId;
            evt.destroyStructure = true;   // fireStructure reads this to route the card to TechDeck
            zm.moveCard(card.instanceId, "Destroyed");
            eb.emit({
              keywords: ["Condition", "Cancelled"],
              description: `Disaster destroys ${CARD_DEFS[evt.defId]?.name ?? "structure"} — returned to Tech Deck`,
              sourceCardId: card.instanceId,
            });
          }
          // Add new verbs here as new card mechanics are introduced.
        },
        { timing: effect.timing ?? TIMING.DEFAULT }
      )
    );
    activeListeners.set(card.instanceId, unsubs);
  };

  const deregister = (instanceId) => {
    const unsubs = activeListeners.get(instanceId);
    if (unsubs) { unsubs.forEach(fn => fn()); activeListeners.delete(instanceId); }
  };

  const onCardMoved = (card, fromZone, toZone) => {
    if (isInPlayZone(fromZone) && !isInPlayZone(toZone)) deregister(card.instanceId);
    if (!isInPlayZone(fromZone) && isInPlayZone(toZone)) register(card);
  };

  return { onCardMoved, register, deregister };
}
