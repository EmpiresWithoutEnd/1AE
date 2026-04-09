// ============================================================
// STRUCTURE CARDS  (installed on System cards)
// ============================================================
// Each structure fires its effect during System Activation.
// Effects are declared in cards/effects.js.

export const structures = {
  researchLab: {
    id: "researchLab", name: "Research Lab",
    keywords: ["Structure", "StarterStructure", "Economic"],
    rarity: "Common", description: "Generate 1 Tech Action card.",
    topTags: ["Economic"], bottomAbilities: ["+1 Tech Action"],
    art: "/Assets/Structures/ResearchLab.png",
  },
  militaryBase: {
    id: "militaryBase", name: "Military Base",
    keywords: ["Structure", "StarterStructure", "Military"],
    rarity: "Common", description: "Generate 1 Fleet Action card.",
    topTags: ["Military"], bottomAbilities: ["+1 Fleet Action"],
    art: "/Assets/Structures/MilitaryBase.png",
  },
  fab: {
    id: "fab", name: "Fab",
    keywords: ["Structure", "StarterStructure", "Industrial"],
    rarity: "Common", description: "Generate 1 System Action card.",
    topTags: ["Industrial"], bottomAbilities: ["+1 System Action"],
    art: "/Assets/Structures/Fab.png",
  },
  spacedock: {
    id: "spacedock", name: "Spacedock",
    keywords: ["Structure", "StarterStructure", "Industrial"],
    rarity: "Common", description: "Advance construction queue 1 step.",
    topTags: ["Industrial"], bottomAbilities: ["+1 Build"],
    art: "/Assets/Structures/Spacedock.png",
  },
};
