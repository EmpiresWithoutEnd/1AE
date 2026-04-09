// ============================================================
// CARD REGISTRY
// ============================================================
// Single source of truth for all card definitions.
// Import CARD_DEFS anywhere you need to look up a card by defId.

import { modules }    from "./modules.js";
import { cores }      from "./cores.js";
import { systems }    from "./systems.js";
import { structures } from "./structures.js";
import { conditions } from "./conditions.js";
import { actions }    from "./actions.js";

export { CARD_EFFECTS } from "./effects.js";

export const CARD_DEFS = {
  ...modules,
  ...cores,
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

// ============================================================
// DRAFT CONFIG
// ============================================================
// Sections presented to the player during the draft phase.
// cardDefs: which defIds appear as choices in this section.

export const DRAFT_SECTIONS = [
  {
    id: "weapons", label: "Starting Weapons", icon: "⚔",
    deckId: "InitialWeaponDeck",
    cardDefs: ["laser", "railgun", "autocannon", "missile"],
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
