// ============================================================
// CONSTANTS — v2
// ============================================================

// EventBus listener timing tiers (keep for LifecycleManager compatibility)
export const TIMING = {
  INTERRUPT: 100,
  DEFAULT:   0,
  REACT:    -100,
};

// ── Game phases ──────────────────────────────────────────────
export const GAME_PHASE = {
  SPLASH:             "splash",
  SETUP:              "setup",
  PLANET_DEPLOYMENT:  "planet_deployment",
  PLANET_ACTIVATION:  "planet_activation",
  COMBAT:             "combat",
  END_OF_ROUND:       "end_of_round",
};

// ── Sub-phases (interrupt any main phase) ────────────────────
export const SUB_PHASE = {
  NONE:        null,
  SHIP_DESIGN: "ship_design",
  SHIP_MOVE:   "ship_move",
};

// ── Borders / locations ──────────────────────────────────────
export const BORDER = {
  LEFT:  "left",
  RIGHT: "right",
  CORE:  "core",
  HOME:  "home",   // Home Region — protected, max 1/4 of planets
};

export const ALL_BORDERS = [BORDER.LEFT, BORDER.RIGHT, BORDER.CORE, BORDER.HOME];

// ── Damage types ─────────────────────────────────────────────
export const DAMAGE_TYPE = {
  EXPLOSIVE: "explosive",
  KINETIC:   "kinetic",
  ENERGY:    "energy",
};

// ── Weapon types ─────────────────────────────────────────────
export const WEAPON_TYPE = {
  MISSILE:    "missile",
  LASER:      "laser",
  AUTOCANNON: "autocannon",
  RAILGUN:    "railgun",
};

// ── Planet rarities & base HP ────────────────────────────────
export const RARITY = {
  COMMON:   { label: "Common",   hp: 5 },
  UNCOMMON: { label: "Uncommon", hp: 4 },
  RARE:     { label: "Rare",     hp: 3 },
  UNIQUE:   { label: "Unique",   hp: 1 },
};

// ── Hull types & base stats ──────────────────────────────────
export const HULL = {
  CORVETTE:    { hp: 1 },
  FRIGATE:     { hp: 2 },
  DESTROYER:   { hp: 3 },
  CRUISER:     { hp: 4 },
  DREADNOUGHT: { hp: 5 },
};

// ── Colors (used by animations and card rendering) ───────────
export const RED    = "#ef5350";
export const GOLD   = "#ffd700";
export const MONO   = "#90a4ae";
export const BLUE   = "#42a5f5";
export const GREEN  = "#66bb6a";
export const PURPLE = "#ab47bc";

export const DAMAGE_TYPE_COLORS = {
  [DAMAGE_TYPE.EXPLOSIVE]: "#ff7043",
  [DAMAGE_TYPE.KINETIC]:   "#78909c",
  [DAMAGE_TYPE.ENERGY]:    "#42a5f5",
};

// Stub — v1 remnant referenced by Animations.jsx; populate when keyword display is built
export const KEYWORD_COLORS = {};

// ── Card dimensions ──────────────────────────────────────────
export const CARD_DIMENSIONS = { W: 90, H: 126 }; // 2.5:3.5 ratio

// ── Card colors ──────────────────────────────────────────────
export const BG_CARD   = "#0d0d1a";
export const TEXT_MAIN = "#c0c8d8";
export const TEXT_BODY = "#8899aa";

export const RARITY_COLORS = {
  COMMON:   "#8899aa",
  UNCOMMON: "#42a5f5",
  RARE:     "#ffd700",
  UNIQUE:   "#ef5350",
};

// ── Planet card border colors by rarity ──────────────────────
export const RARITY_BORDER = {
  Common:   "#78909c",
  Uncommon: "#66bb6a",
  Rare:     "#42a5f5",
  Unique:   "#ffd700",
};

// ── Ship card border and token colors ────────────────────────
export const SHIP_BORDER_COLOR = { menace: "#c62828", drone: "#78909c", ship: "#2a3a50" };

export const TOKEN_COLORS = {
  Jammed:   "#ff7043",
  Cloaked:  "#7e57c2",
  Shielded: "#42a5f5",
};

// ── Design Bay / ship build order ────────────────────────────
export const HULL_ORDER  = ["corvette", "frigate", "destroyer"];
export const DRONE_ORDER = ["combat_drone", "utility_drone", "guardian_drone"];

// ── Drag-and-drop kind tokens ─────────────────────────────────
export const DRAG_KIND = {
  PLANET: "planet",
  SHIP:   "ship",
  WEAPON: "weapon",
  MODULE: "module",
  CORE:   "core",
};

// ── Z-index layers ────────────────────────────────────────────
export const Z_LAYERS = {
  COMBAT_LOG:     20,
  MODALS:         100,
  TARGETING_LINE: 8400,
  DRAG_ARROW:     8500,
  MENACE_DOT:     9000,
  ANIMATIONS:     9996,
  OVERLAY:        9999,
};
