// ============================================================
// CARD EFFECTS — declarative effect descriptors
// ============================================================
//
// active: false (default) — one-shot effect, dispatched manually:
//   trigger "Activate"        → read by fireStructure
//   trigger "Play"            → read by resolveCardEffects on drag-to-play
//   trigger "SubActionChosen" → read by resolveCardEffects after sub-action pick
//
// active: true — standing listener, auto-registered by LifecycleManager when the
//   card enters an in-play zone (SystemSlot, FeatureSlot, ConditionSlot, ActionHand, etc.)
//   timing: TIMING.INTERRUPT  fires before the action resolves; can set evt.cancelled
//   timing: TIMING.DEFAULT    fires during resolution (default)
//   timing: TIMING.REACT      fires after the action resolves
//
// Verbs handled by LifecycleManager (active: true):
//   cancelAndSelfDestroy  — cancel trigger event, consume self
//   cancelAndReturn       — cancel trigger event, move to Limbo, return to condition slot after animation
//   cancelAndDestroy      — cancel trigger event, destroy triggered structure (→ TechDeck), consume self
//   spawnAndDestroy       — zone-guarded; spawn effect.spawnDefId into effect.spawnZone, then consume self
//                           spawnZone values: "conditionSlot" | "captureTokenZone" | literal zone string
//   spawnToZone / emit / moveCard — generic spawning/emitting/moving
//
// Verbs handled by resolveCardEffects (active: false):
//   openDrawKeep / openSystemSubAction / pendingAction / commitFleet — React state

import { TIMING } from "../engine/constants.js";

export const CARD_EFFECTS = {
  // --- Structures: player drags from hand during activation ---
  researchLab:  [{ trigger: "Activate", verb: "spawnToZone", defId: "actionTech",   emitKeywords: ["Activate", "Economic"] }],
  militaryBase: [{ trigger: "Activate", verb: "spawnToZone", defId: "actionFleet",  emitKeywords: ["Activate", "Military"] }],
  fab:          [{ trigger: "Activate", verb: "spawnToZone", defId: "actionSystem", emitKeywords: ["Activate", "Industrial"] }],
  spacedock:    [{ trigger: "Activate", verb: "emit",        emitKeywords: ["Activate", "Industrial", "Build"], description: "Spacedock activates — +1 Build", buildPoints: 1 }],

  // --- Action Cards: fire on Play ---
  actionTech: [{
    trigger: "Play", verb: "openDrawKeep",
    sourceDeck: "TechDeck", offeredZone: "Offered:tech",
    drawCount: 3, keepCount: 1,
    keepDest: "Hand:p0", discardZone: "TechDeck:Discard",
    deduplicateDefs: true, actionCardFate: "destroy",
    title: "Tech Action", subtitle: "Select a card to add to your collection",
    confirmLabel: "Acquire Card", autoConfirm: false,
  }],
  actionFleet: [{ trigger: "Play", verb: "openFleetSubAction" }],
  actionSystem: [{ trigger: "Play", verb: "openSystemSubAction" }],
  resilienceCard: [{
    trigger: "Play", verb: "openDrawKeep",
    spawnDefs: ["actionTech", "actionFleet", "actionSystem"],
    offeredZone: "Offered:resilience",
    keepCount: 1,
    keepDest: "ActionHand:p0", discardZone: "Destroyed",
    actionCardFate: "returnTo", actionCardReturnZone: "ActionHand:p0",
    title: "Homeworld", subtitle: "Click an action card to add it to your hand",
    autoConfirm: true, cardRenderer: "action",
  }],

  // --- Conditions: active listeners, fire while card is in ActionHand during activation ---
  condDepletion: [{
    trigger: "StructureFiring",
    active: true, timing: TIMING.INTERRUPT,        // 100 — fires first; consumed on trigger
    verb: "cancelAndSelfDestroy",
  }],
  condUnrest: [{
    trigger: "StructureFiring",
    active: true, timing: TIMING.INTERRUPT - 10,   // 90 — fires after Depletion; returns to system
    verb: "cancelAndReturn",
  }],
  condDamage: [{
    trigger: "StructureFiring",
    active: true, timing: TIMING.INTERRUPT - 20,   // 80 — fires after Unrest; returns to system
    verb: "cancelAndReturn",
  }],
  condRiot: [{
    trigger: "Activate",
    active: true, timing: TIMING.REACT,          // -100
    verb: "spawnAndDestroy",
    spawnDefId: "condDamage", spawnZone: "conditionSlot",
    emitKeywords: ["Condition", "Damage"], description: "Riot deals 1 Damage",
  }],
  condInsurrection: [{
    trigger: "Activate",
    active: true, timing: TIMING.REACT - 10,     // -110 — after Riot
    verb: "spawnAndDestroy",
    spawnDefId: "captureToken", spawnZone: "captureTokenZone",
    emitKeywords: ["Condition", "Capture"], description: "Insurrection adds 1 Capture Token",
  }],
  condDisaster: [{
    trigger: "StructureFiring",
    active: true, timing: TIMING.INTERRUPT - 5,  // 95 — after Depletion (100), before Unrest (90)
    verb: "cancelAndDestroy",  // cancels the structure, sends it to TechDeck, self-destructs
  }],

  // --- System Sub-Actions: fire on SubActionChosen ---
  subActivate:    [{ trigger: "SubActionChosen", verb: "pendingAction", type: "activate" }],
  subBuild:       [{ trigger: "SubActionChosen", verb: "pendingAction", type: "build" }],
  subMaintenance: [{ trigger: "SubActionChosen", verb: "pendingAction", type: "maintenance" }],
};
