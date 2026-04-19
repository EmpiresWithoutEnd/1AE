// ============================================================
// MODULE CARDS — v2 stubs
// ============================================================
// Minimal entries to drive Design Bay attachment logic.
// Support ships (no weapon slot) will activate their module twice.

export const MODULE_DEFS = {
  shield_booster: {
    id:          "shield_booster",
    name:        "Shield Booster",
    kind:        "module",
    description: "+1 HP when this ship enters combat.",
  },
  afterburner: {
    id:          "afterburner",
    name:        "Afterburner",
    kind:        "module",
    description: "+2 Speed during combat maneuvers.",
  },
  repair_bay: {
    id:          "repair_bay",
    name:        "Repair Bay",
    kind:        "module",
    description: "Restore 1 damage at the start of each round.",
  },
};
