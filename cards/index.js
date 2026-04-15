// ============================================================
// CARD REGISTRY
// ============================================================
// Single source of truth for all card definitions.
// Import CARD_DEFS anywhere you need to look up a card by defId.

import { SLOT_TYPES } from "../engine/constants.js";
import { modules }    from "./modules.js";
import { cores }      from "./cores.js";
import { ships }      from "./ships.js";
import { systems }    from "./systems.js";
import { structures } from "./structures.js";
import { conditions } from "./conditions.js";
import { actions }    from "./actions.js";

export { CARD_EFFECTS } from "./effects.js";

export const CARD_DEFS = {
  ...modules,
  ...cores,
  ...ships,
  ...systems,
  ...structures,
  ...conditions,
  ...actions,
};

// UID generator — increments globally across the session
let _uid = 0;
export const resetUid = () => { _uid = 0; };
export const uid = () => `card_${++_uid}`;

export function createCardInstance(defId) {
  const def = CARD_DEFS[defId];
  if (!def) throw new Error(`Unknown card def: ${defId}`);
  return { instanceId: uid(), defId, zone: null };
}

/**
 * Returns "module", "core", or null based on a card def's keywords.
 * Used for drag-and-drop slot type enforcement.
 */
export const cardSlotType = (defId) => {
  const kw = CARD_DEFS[defId]?.keywords ?? [];
  if (kw.includes("Module")) return SLOT_TYPES.MODULE;
  if (kw.includes("Core"))   return SLOT_TYPES.CORE;
  return null;
};

// ============================================================
// DRAFT CONFIG
// ============================================================
// Sections presented to the player during the draft phase.
// cardDefs: which defIds appear as choices in this section.

export const DRAFT_SECTIONS = [
  {
    id: "weapons", label: "Starting Weapons", icon: "⚔",
    deckId: "InitialWeaponDeck",
    cardDefs: ["laserTurret", "railgun", "autocannon", "missileLauncher"],
    drawMod: 0, keepMod: 0, doubleKeep: true,
    description: "Choose 1 weapon — you'll receive 2 copies.",
  },
  {
    id: "augments", label: "Core Augments", icon: "🛡",
    deckId: "InitialCoreDeck",
    cardDefs: ["armorPlating", "evasionThrusters", "reinforcedStructure", "pointDefenseArray"],
    drawMod: 0, keepMod: 0, doubleKeep: true,
    description: "Choose 1 core augment — you'll receive 2 copies.",
  },
];
