// ============================================================
// ZONE NAME HELPERS — v2
// ============================================================
// All zone name construction lives here. No caller hand-crafts zone strings.
//
// Zone name conventions:
//   Border:<side>:planets:<n>   — nth planet card at a border
//   Border:<side>:ships         — all ships/drones deployed at a border
//   Border:<side>:flagship      — leader card attached to flagship at a border
//   HomeRegion:planets:<n>      — nth planet in the Home Region
//   HomeRegion:reserves         — built ships waiting to be deployed
//   DesignBay:ship:<n>          — nth ship design slot
//   DesignBay:drone:<n>         — nth drone design slot
//   Design:<id>:weapon          — weapon attached to a design
//   Design:<id>:module          — module attached to a design
//   Design:<id>:core            — core attached to a design
//   Deck:planets                — personal planet draw pile
//   Deck:weapons                — weapons sub-deck (from Tech Deck)
//   Deck:modules                — modules sub-deck
//   Deck:cores                  — cores sub-deck
//   Deck:leaders                — leaders sub-deck
//   Deck:politics               — politics sub-deck
//   Menace:deck                 — Menace draw pile (visible)
//   Menace:ships                — active Menace ships at Core
//   Menace:planet               — currently revealed Menace planet
//   Destroyed                   — removed from play

// ── Border zones ─────────────────────────────────────────────
export const borderPlanetZone  = (border, n) => `Border:${border}:planets:${n}`;
export const borderShipsZone   = (border)    => `Border:${border}:ships`;
export const borderFlagshipZone = (border)   => `Border:${border}:flagship`;

// ── Home Region ──────────────────────────────────────────────
export const homeRegionPlanetZone = (n) => `HomeRegion:planets:${n}`;
export const RESERVES_ZONE = "HomeRegion:reserves";

// ── Design Bay ───────────────────────────────────────────────
export const shipDesignSlotZone  = (n)        => `DesignBay:ship:${n}`;
export const droneDesignSlotZone = (n)        => `DesignBay:drone:${n}`;
export const designWeaponZone    = (designId) => `Design:${designId}:weapon`;
export const designModuleZone    = (designId) => `Design:${designId}:module`;
export const designCoreZone      = (designId) => `Design:${designId}:core`;

// ── Personal decks ───────────────────────────────────────────
export const DECK = {
  PLANETS:  "Deck:planets",
  WEAPONS:  "Deck:weapons",
  MODULES:  "Deck:modules",
  CORES:    "Deck:cores",
  LEADERS:  "Deck:leaders",
  POLITICS: "Deck:politics",
};

export const discardZone = (deckZone) => `${deckZone}:discard`;

// ── Menace ───────────────────────────────────────────────────
export const MENACE_DECK_ZONE   = "Menace:deck";
export const MENACE_SHIPS_ZONE  = "Menace:ships";
export const MENACE_PLANET_ZONE = "Menace:planet";

// ── Misc ─────────────────────────────────────────────────────
export const DESTROYED_ZONE = "Destroyed";
export const HAND_ZONE      = "Hand";   // transient — cards in transit between zones

// ── Zone pattern matching (for LifecycleManager) ─────────────
// Zones where standing listeners should be active
export const IN_PLAY_ZONE_PATTERNS = [
  /^Border:/,
  /^HomeRegion:/,
  /^DesignBay:/,
  /^Design:/,
  /^Menace:/,
];

export const isInPlayZone = (zoneName) =>
  zoneName != null && IN_PLAY_ZONE_PATTERNS.some(p => p.test(zoneName));

// ── Helpers ──────────────────────────────────────────────────
// Returns all planet zones for a given border (0-indexed up to maxPlanets)
export const getBorderPlanetZones = (border, maxPlanets = 10) =>
  Array.from({ length: maxPlanets }, (_, i) => borderPlanetZone(border, i));

// Find the next empty planet slot at a border
export const findNextPlanetSlot = (getZone, border, maxPlanets = 10) => {
  for (let i = 0; i < maxPlanets; i++) {
    if ((getZone(borderPlanetZone(border, i)) ?? []).length === 0) return i;
  }
  return maxPlanets; // full
};
