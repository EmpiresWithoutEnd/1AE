// ============================================================
// ACTION CARDS, SUB-ACTIONS, and FEATURE CARDS
// ============================================================

export const actions = {
  // --- System Sub-Action cards (drawn from ActionDeck:system:p0) ---
  subActivate: {
    id: "subActivate", name: "Activate",
    keywords: ["SystemSubAction", "Activate"],
    rarity: "Unlimited", description: "Activate one system.",
    topTags: ["Activate"], actionColor: "#66bb6a",
  },
  subMaintenance: {
    id: "subMaintenance", name: "Maintenance",
    keywords: ["SystemSubAction", "Maintenance"],
    rarity: "Unlimited", description: "Remove one Condition from a system.",
    topTags: ["Maintenance"], actionColor: "#29b6f6",
  },
  subBuild: {
    id: "subBuild", name: "Build",
    keywords: ["SystemSubAction", "Build"],
    rarity: "Unlimited", description: "Add a Structure or Governor to a system.",
    topTags: ["Build"], actionColor: "#ff9800",
  },

  // --- Feature cards (granted by system features, not in any deck) ---
  homeworldResilience: {
    id: "homeworldResilience", name: "Homeworld Resilience",
    keywords: ["Feature", "Homeworld", "ActionCard"],
    rarity: "Unique", description: "Add a Resilience Card to your hand.",
    topTags: ["Homeworld"], bottomAbilities: ["+1 Resilience Card"],
  },

  // --- Fleet sub-action cards (spawned on demand, never in a deck) ---
  subDesign: {
    id: "subDesign", name: "Design",
    keywords: ["FleetSubAction", "Design"],
    rarity: "Unlimited",
    description: "Modify a ship's weapon modules and core augments.",
    topTags: ["Design"], actionColor: "#ef5350",
  },
  subShipyard: {
    id: "subShipyard", name: "Shipyard",
    keywords: ["FleetSubAction", "Shipyard"],
    rarity: "Unlimited",
    description: "Manage your ship construction queue.",
    topTags: ["Shipyard"], actionColor: "#f6c90e",
  },
  subRally: {
    id: "subRally", name: "Rally",
    keywords: ["FleetSubAction", "Rally"],
    rarity: "Unlimited",
    description: "Move ships between systems. (Coming soon)",
    topTags: ["Rally"], actionColor: "#4a5568",
  },
  subOrders: {
    id: "subOrders", name: "Orders",
    keywords: ["FleetSubAction", "Orders"],
    rarity: "Unlimited",
    description: "Issue combat orders to your fleet. (Coming soon)",
    topTags: ["Orders"], actionColor: "#4a5568",
  },

  // --- Player action cards (live in ActionHand:p0) ---
  resilienceCard: {
    id: "resilienceCard", name: "Homeworld",
    keywords: ["Action", "Tech", "Homeworld", "Persistent"],
    rarity: "Common", description: "Draw one of each Action Card type. Keep 1.",
    actionColor: "#26c6da", icon: "multi",
    art: "/Assets/Actions/Homeworld.jpg",
  },
  actionTech: {
    id: "actionTech", name: "Tech",
    keywords: ["Action", "ActionTech"],
    rarity: "Unlimited", description: "Draw from the Tech Deck.",
    actionColor: "#4fc3f7", icon: "⚙",
    art: "/Assets/Actions/TechAction.jpg",
  },
  actionFleet: {
    id: "actionFleet", name: "Fleet",
    keywords: ["Action", "ActionFleet"],
    rarity: "Unlimited", description: "Move, rally, and deploy ships.",
    actionColor: "#ef5350", icon: "⚔",
    art: "/Assets/Actions/FleetAction.jpg",
  },
  actionSystem: {
    id: "actionSystem", name: "System",
    keywords: ["Action", "ActionSystem"],
    rarity: "Unlimited", description: "Activate, maintain, and construct.",
    actionColor: "#43a047", icon: "🏛",
    art: "/Assets/Actions/SystemAction.jpg",
  },
};
