import { CARD_DEFS, CARD_EFFECTS } from "../cards/index.js";

// ── resolveCardEffects ────────────────────────────────────────
// Pure effect dispatcher — no React state.
// Triggers: "Play" (action cards), "SubActionChosen" (sub-actions).
// Structures use CARD_EFFECTS directly in fireStructure.
// Conditions are handled by LifecycleManager standing listeners.
//
// ctx shape:
//   { zm, eb, cardId, systemInstanceId?, handlers? }
//   handlers is a map of verb → function for non-emit verbs (e.g. openDrawKeep, pendingAction)
export function resolveCardEffects(defId, trigger, ctx) {
  const effects = CARD_EFFECTS[defId] || [];
  const { eb, cardId, systemInstanceId } = ctx;
  for (const effect of effects.filter(e => e.trigger === trigger)) {
    if (effect.verb === "emit") {
      eb.emit({ keywords: effect.emitKeywords, description: effect.description ?? `${CARD_DEFS[defId].name} activates` });
    } else {
      ctx.handlers?.[effect.verb]?.(effect, cardId, systemInstanceId);
    }
  }
}
