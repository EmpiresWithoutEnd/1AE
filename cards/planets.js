// ============================================================
// PLANET CARDS — v2
// ============================================================
// Each starting planet has a tap action and deploys one drone
// of its associated type when first played.
//
// HP is stored directly (derived from rarity at definition time
// so callers don't need to import RARITY for basic card data).
//
// deployDrone: defId of the drone created when this planet is played.
// action: human-readable description; game logic lives in usePlanetActions.

export const PLANET_DEFS = {
  research_planet: {
    id:          "research_planet",
    name:        "Research Planet",
    rarity:      "COMMON",
    hp:          5,
    action:      "Draw 1 card from your Tech Deck",
    deployDrone: "utility_drone",
    keywords:    [],
    flavour:     "Data mined from a hundred dead civilisations.",
  },

  shipyard: {
    id:          "shipyard",
    name:        "Shipyard",
    rarity:      "COMMON",
    hp:          5,
    action:      "Reduce the build cost of your next ship by 1",
    deployDrone: "combat_drone",
    keywords:    [],
    flavour:     "Hull plates stamped out by the million. Quality optional.",
  },

  fleet_command: {
    id:          "fleet_command",
    name:        "Fleet Command",
    rarity:      "COMMON",
    hp:          5,
    action:      "Move 1 ship from Reserves to any Border",
    deployDrone: "combat_drone",
    keywords:    [],
    flavour:     "Every order echoes across a hundred light-years.",
  },

  fleet_logistics: {
    id:          "fleet_logistics",
    name:        "Fleet Logistics",
    rarity:      "COMMON",
    hp:          5,
    action:      "Repair 1 damage on any ship or planet you control",
    deployDrone: "utility_drone",
    keywords:    [],
    flavour:     "Ammunition runs dry. Supply lines never should.",
  },

  ship_design: {
    id:          "ship_design",
    name:        "Ship Design",
    rarity:      "COMMON",
    hp:          5,
    action:      "Redesign one Design Bay slot at no cost this round",
    deployDrone: "guardian_drone",
    keywords:    [],
    flavour:     "The blueprint outlasts the ship.",
  },
};
