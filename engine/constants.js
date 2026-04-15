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
  SPLASH:       "splash",
  SETUP:        "setup",
  PLANET_PLAY:  "planet_play",
  DEPLOYMENT:   "deployment",
  COMBAT:       "combat",
  END_OF_ROUND: "end_of_round",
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
  CORVETTE:    { hp: 1, speed: 5 },
  FRIGATE:     { hp: 2, speed: 4 },
  DESTROYER:   { hp: 3, speed: 3 },
  CRUISER:     { hp: 4, speed: 2 },
  DREADNOUGHT: { hp: 5, speed: 1 },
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
