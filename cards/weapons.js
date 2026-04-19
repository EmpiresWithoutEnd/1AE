// ============================================================
// WEAPON CARDS — v2
// ============================================================

export const WEAPON_DEFS = {
  autocannon: {
    id:          "autocannon",
    name:        "Autocannon",
    kind:        "weapon",
    damage:      2,
    damageType:  "kinetic",
    description: "Rapid-fire kinetic bursts. Fires twice per activation.",
  },
  laser_array: {
    id:          "laser_array",
    name:        "Laser Array",
    kind:        "weapon",
    damage:      2,
    damageType:  "energy",
    description: "Sustained energy beam. Ignores light armor.",
  },
  missile_pod: {
    id:          "missile_pod",
    name:        "Missile Pod",
    kind:        "weapon",
    damage:      3,
    damageType:  "explosive",
    description: "Explosive payload at range. High burst, limited shots.",
  },
};
