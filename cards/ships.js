// ============================================================
// SHIP & DRONE HULL DEFINITIONS — v2
// ============================================================
// Hull defs are the persistent design templates in the Design Bay.
// Built ships are instances snapshotted from the current design.
//
// Slots present on a hull determine which card types can be attached:
//   weapon  — one weapon card
//   module  — one module card
//   core    — one core augment card
//
// Drones: always 1 HP. Slot restrictions enforce their role.
//   Combat Drone   — weapon slot only
//   Utility Drone  — module slot only
//   Guardian Drone — core slot only; Guardian keyword = protects Flagship

// ── Hull defs ─────────────────────────────────────────────────
export const HULL_DEFS = {
  corvette: {
    id:      "corvette",
    name:    "Corvette",
    hp:      1,
    slots:   { weapon: true, module: true, core: true },
    keywords: [],
    flavour:  "Fast and expendable. The backbone of any frontier fleet.",
  },
  frigate: {
    id:      "frigate",
    name:    "Frigate",
    hp:      2,
    slots:   { weapon: true, module: true, core: true },
    keywords: [],
    flavour:  "Balanced firepower and durability for sustained patrol.",
  },
  destroyer: {
    id:      "destroyer",
    name:    "Destroyer",
    hp:      3,
    slots:   { weapon: true, module: true, core: true },
    keywords: [],
    flavour:  "Built to absorb punishment and keep firing.",
  },
};

// ── Drone defs ────────────────────────────────────────────────
export const DRONE_DEFS = {
  combat_drone: {
    id:      "combat_drone",
    name:    "Combat Drone",
    hp:      1,
    slots:   { weapon: true },
    keywords: [],
    flavour:  "Single purpose. Maximum aggression.",
  },
  utility_drone: {
    id:      "utility_drone",
    name:    "Utility Drone",
    hp:      1,
    slots:   { module: true },
    keywords: [],
    flavour:  "Support, salvage, or subterfuge — it does what it must.",
  },
  guardian_drone: {
    id:      "guardian_drone",
    name:    "Guardian Drone",
    hp:      1,
    slots:   { core: true },
    keywords: ["Guardian"],
    flavour:  "It does not attack. It endures.",
  },
};
