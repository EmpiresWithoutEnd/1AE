// ============================================================
// SHIP DESIGNS
// ============================================================
// Rarity drives the card border color (via RARITY_COLORS in constants.js):
//   Corvette    → Common    (#6b7280)
//   Frigate     → Uncommon  (#d4dce8)
//   Destroyer   → Rare      (#4caf50)
//   Cruiser     → Legendary (#2196f3)
//   Dreadnought → Unique    (#9c27b0)
//
// stats.moduleSlots / stats.coreSlots drives how many ShipSlot /
// ShipCoreSlot zones are valid for this ship.
// stats.hullPoints is used by the combat engine.
// stats.buildCost is the number of Build actions required to field this ship.
//
// MK upgrades are generated at runtime by unlockShipDesign() in 1AE.jsx.
// Each MK level above I adds +1 Module Slot, +1 Core Slot, +1 Build Cost.

export const ships = {
  corvette: {
    id: "corvette", name: "Corvette",
    keywords: ["Ship"],
    rarity: "Common",
    description: "Fast attack vessel. Light armament, minimal crew.",
    topTags: ["MKI"],
    bottomAbilities: ["1 Module Slot", "1 Core Slot"],
    stats: { speed: 10, hullPoints: 1, moduleSlots: 1, coreSlots: 1, buildCost: 1 },
    art: "/Assets/Ships/Corvette.jpg",
  },
  frigate: {
    id: "frigate", name: "Frigate",
    keywords: ["Ship"],
    rarity: "Uncommon",
    description: "Balanced mid-range vessel. Reliable in most engagements.",
    topTags: ["MKI"],
    bottomAbilities: ["2 Module Slots", "1 Core Slot"],
    stats: { speed: 8, hullPoints: 2, moduleSlots: 2, coreSlots: 1, buildCost: 2 },
    art: "/Assets/Ships/Frigate.jpg",
  },
  destroyer: {
    id: "destroyer", name: "Destroyer",
    keywords: ["Ship"],
    rarity: "Rare",
    description: "Heavy weapons platform. Slow but devastating.",
    topTags: ["MKI"],
    bottomAbilities: ["3 Module Slots", "1 Core Slot"],
    stats: { speed: 6, hullPoints: 3, moduleSlots: 3, coreSlots: 1, buildCost: 3 },
    art: "/Assets/Ships/Destroyer.jpg",
  },
  cruiser: {
    id: "cruiser", name: "Cruiser",
    keywords: ["Ship"],
    rarity: "Legendary",
    description: "Capital-class warship. Formidable firepower and resilience.",
    topTags: ["MKI"],
    bottomAbilities: ["4 Module Slots", "1 Core Slot"],
    stats: { speed: 4, hullPoints: 4, moduleSlots: 4, coreSlots: 1, buildCost: 4 },
    art: "/Assets/Ships/Cruiser.jpg",
  },
  dreadnought: {
    id: "dreadnought", name: "Dreadnought",
    keywords: ["Ship"],
    rarity: "Unique",
    description: "The apex of military engineering. Feared across the galaxy.",
    topTags: ["MKI"],
    bottomAbilities: ["5 Module Slots", "1 Core Slot"],
    stats: { speed: 2, hullPoints: 5, moduleSlots: 5, coreSlots: 1, buildCost: 5 },
    art: "/Assets/Ships/Dreadnought.jpg",
  },
};
