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

// Core UI palette — use these instead of repeating hex literals
export const GOLD       = "#f6c90e"; // primary accent / build / economic
export const BLUE       = "#4fc3f7"; // secondary accent / tech / info
export const RED        = "#ef5350"; // danger / military / combat
export const BG_DARK    = "#0a0e17"; // root background
export const BG_PANEL   = "#0c1019"; // panel / header background
export const BG_CARD    = "#131926"; // card face background
export const BORDER     = "#1e2a3a"; // standard border / divider
export const TEXT_DIM   = "#4a5568"; // muted / label text
export const TEXT_BODY  = "#7d8a9a"; // secondary body text
export const TEXT_MAIN  = "#d4dce8"; // primary readable text

// TechDeck seeding: allowlist + blocklist.
// Any card that matches the allowlist AND does not match the blocklist is eligible.
export const TECH_DECK_TYPES = new Set(["Module", "Core", "Ship", "Leader", "Politics", "Victory"]);
export const TECH_DECK_BLOCK  = new Set(["Action", "Feature", "System", "Condition", "Token", "SystemSubAction"]);

// Standard playing card dimensions in pixels
export const CARD_DIMENSIONS = { WIDTH: 215, HEIGHT: 301 };

// Slot type identifiers — used for drag-and-drop type checking
export const SLOT_TYPES = { MODULE: "module", CORE: "core" };

// Drag source type identifiers — where a drag originated
export const DRAG_SOURCE_TYPES = { SLOT: "slot", HAND: "hand" };

// Top-level game phases
export const GAME_PHASE = { SPLASH: 0, DRAFT: 1, PLAY: 2 };

// Sub-phases within GAME_PHASE.PLAY
export const ROUND_PHASE = {
  ACTION_SELECT:  "action_select",
  ACTION_RESOLVE: "action_resolve",
  COMBAT:         "combat",
  ROUND_END:      "round_end",
};

// Roman numeral labels for ship MK levels (MKI through MKX)
export const MK_ROMAN = ["I","II","III","IV","V","VI","VII","VIII","IX","X"];
