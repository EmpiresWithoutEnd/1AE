// ============================================================
// ENGINE CONSTANTS
// ============================================================

// Event timing tiers
// INTERRUPT (100): fires before the triggering action resolves; listener can cancel.
// DEFAULT   (0):   standard resolution order.
// REACT     (-100): fires after the action resolves.
export const TIMING = { INTERRUPT: 100, DEFAULT: 0, REACT: -100 };

// How many copies of a card seed into its deck, by rarity.
// Unlimited = spawned on demand, never pre-seeded.
export const RARITY_COPIES = {
  Common: 5, Uncommon: 4, Rare: 3, Legendary: 2, Unique: 1, Unlimited: 0,
};

export const RARITY_COLORS = {
  Common: "#6b7280", Uncommon: "#d4dce8", Rare: "#4caf50",
  Legendary: "#2196f3", Unique: "#9c27b0", Unlimited: "#4a5568",
};

export const KEYWORD_COLORS = {
  Energy: "#ff6b4a", Kinetic: "#8b9dc3", Explosive: "#ffa726",
  Missile: "#ff7043", Laser: "#ff6b4a", Deferred: "#ab47bc",
  ArmorPiercing: "#26c6da", HardnessPiercing: "#4fc3f7",
  Defense: "#66bb6a", Engine: "#29b6f6",
  Economic: "#f6c90e", Military: "#ef5350", Industrial: "#ff9800",
  Activate: "#66bb6a", Maintenance: "#29b6f6", Build: "#ff9800",
};

// Shared monospace font stack used throughout the UI
export const MONO = "'Courier New', monospace";

// TechDeck seeding: allowlist + blocklist.
// Any card that matches the allowlist AND does not match the blocklist is eligible.
export const TECH_DECK_TYPES = new Set(["Module", "Core", "Ship", "Leader", "Politics", "Victory"]);
export const TECH_DECK_BLOCK  = new Set(["Action", "Feature", "System", "Condition", "Token", "SystemSubAction"]);

// Top-level game phases
export const GAME_PHASE = { SPLASH: 0, DRAFT: 1, PLAY: 2 };

// Sub-phases within GAME_PHASE.PLAY
export const ROUND_PHASE = {
  ACTION_SELECT:  "action_select",
  ACTION_RESOLVE: "action_resolve",
  COMBAT:         "combat",
  ROUND_END:      "round_end",
};
