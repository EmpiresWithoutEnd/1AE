// ============================================================
// CORE AUGMENT CARDS
// ============================================================

export const cores = {
  armorPlating: {
    id: "armorPlating", name: "Armor Plating",
    keywords: ["Core", "Defense", "StarterCore"], rarity: "Common",
    description: "Standard armor plating.", stats: { armor: 1 },
    topTags: ["Defense"], bottomAbilities: ["Armor 1"],
    art: "/Assets/Cores/ArmorPlating.jpg",
  },
  evasionThrusters: {
    id: "evasionThrusters", name: "Evasion Thrusters",
    keywords: ["Core", "Defense", "Engine", "StarterCore"], rarity: "Common",
    description: "Evasion thrusters.", stats: { evade: 1 },
    topTags: ["Defense", "Engine"], bottomAbilities: ["Evade 1"],
    art: "/Assets/Cores/EvasionThrusters.jpg",
  },
  reinforcedStructure: {
    id: "reinforcedStructure", name: "Reinforced Structure",
    keywords: ["Core", "Defense", "StarterCore"], rarity: "Common",
    description: "Reinforced ship structure.", stats: { structure: 2 },
    topTags: ["Defense"], bottomAbilities: ["Structure 2"],
    art: "/Assets/Cores/ReinforcedStructure.jpg",
  },
  pointDefenseArray: {
    id: "pointDefenseArray", name: "Point Defense Array",
    keywords: ["Core", "Defense", "StarterCore"], rarity: "Common",
    description: "Anti-ordinance emplacements.", stats: { pointDefense: 1 },
    topTags: ["Defense"], bottomAbilities: ["Point Defense 1"],
    art: "/Assets/Cores/PointDefense.jpg",
  },
};
