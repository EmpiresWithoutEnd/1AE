// ============================================================
// CORE CARDS — v2 stubs
// ============================================================
// Minimal entries to drive Design Bay attachment logic.
// Heavy ships (no module slot) will activate their core twice.

export const CORE_DEFS = {
  combat_core: {
    id:          "combat_core",
    name:        "Combat Core",
    kind:        "core",
    description: "+1 to all damage dealt by this ship.",
  },
  stealth_core: {
    id:          "stealth_core",
    name:        "Stealth Core",
    kind:        "core",
    description: "Cannot be targeted until it attacks.",
  },
  heavy_core: {
    id:          "heavy_core",
    name:        "Heavy Core",
    kind:        "core",
    description: "Doubles effective HP. Halves speed.",
  },
};
