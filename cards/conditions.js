// ============================================================
// CONDITION CARDS
// ============================================================
// duplicate: true  — on draw a copy is spawned; the original
//                    stays in the ConditionDeck (deck never depletes).
// duplicate: false — spawned fresh by game effects, not drawn.
//
// conditionIcon: key into ConditionIcon component icon map.

export const conditions = {
  condDepletion: {
    id: "condDepletion", name: "Depletion",
    keywords: ["Condition", "Deplete"],
    rarity: "Common", duplicate: true,
    description: "Negate the first Structure to fire.",
    topTags: ["Deplete"], bottomAbilities: ["Negates first Structure activation"],
    conditionIcon: "deplete",
  },
  condUnrest: {
    id: "condUnrest", name: "Unrest",
    keywords: ["Condition", "Strike"],
    rarity: "Uncommon", duplicate: true,
    description: "Negates the first structure to fire.",
    topTags: ["Strike"], bottomAbilities: ["Negates first Structure activation, persists"],
    conditionIcon: "unrest",
  },
  condRiot: {
    id: "condRiot", name: "Riot",
    keywords: ["Condition", "Riot"],
    rarity: "Rare", duplicate: true,
    description: "On next Activation: deal 1 Damage to this system.",
    topTags: ["Riot"], bottomAbilities: ["Deal 1 Damage"],
    conditionIcon: "riot",
  },
  condDamage: {
    id: "condDamage", name: "Damage",
    keywords: ["Condition", "Damage"],
    rarity: "Unlimited", duplicate: false,
    description: "Negates first structure activation. If Damage > Structures, colony is lost.",
    topTags: ["Damage"], bottomAbilities: ["Block Structure", "Colony Lost if Damage > Structures"],
    conditionIcon: "damage",
  },
  condInsurrection: {
    id: "condInsurrection", name: "Insurrection",
    keywords: ["Condition", "Capture", "Insurrection"],
    rarity: "Legendary", duplicate: true,
    description: "Add 1 Capture Token. If Capture Tokens > Structures, system reverts to Frontier.",
    topTags: ["Capture", "Insurrection"], bottomAbilities: ["Add Capture Token", "Frontier if Capture > Structures"],
    conditionIcon: "insurrection",
  },
  condDisaster: {
    id: "condDisaster", name: "Disaster",
    keywords: ["Condition", "Disaster"],
    rarity: "Unique", duplicate: true,
    description: "Destroy the first Structure to activate.",
    topTags: ["Disaster"], bottomAbilities: ["Destroy first Structure"],
    conditionIcon: "disaster",
  },
  captureToken: {
    id: "captureToken", name: "Capture Token",
    keywords: ["Token", "Capture"],
    rarity: "Unlimited", duplicate: false,
    description: "If Capture Tokens > Structures, colony reverts to Frontier.",
    conditionIcon: "insurrection",
  },
};
