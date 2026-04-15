// ============================================================
// CARD REGISTRY — v2
// ============================================================
// Central re-export for all card definitions.
// Import from here in game logic; never import card files directly.

export { PLANET_DEFS }  from "./planets.js";
export { WEAPON_DEFS }  from "./weapons.js";
export { MODULE_DEFS }  from "./modules.js";
export { CORE_DEFS }    from "./cores.js";
export { LEADER_DEFS }  from "./leaders.js";
export { HULL_DEFS, DRONE_DEFS } from "./ships.js";
export { MENACE_DEFS }  from "./menace.js";
export { POLITICS_DEFS } from "./politics.js";

// ── Shared instance factory ──────────────────────────────────
// Creates a card instance from any def. Each instance gets a
// unique ID so ZoneManager can track it independently.
let _uid = 0;
export const resetUid = () => { _uid = 0; };
export const createCardInstance = (defId, overrides = {}) => ({
  instanceId: `card_${++_uid}`,
  defId,
  ...overrides,
});
