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
    description: "On next Activation: negate the first Structure to fire.",
    topTags: ["Deplete"], bottomAbilities: ["Negates first Structure"],
    conditionIcon: "deplete",
  },
  condUnrest: {
    id: "condUnrest", name: "Unrest",
    keywords: ["Condition", "Strike"],
    rarity: "Uncommon", duplicate: true,
    description: "On next Activation: no Structures fire at all.",
    topTags: ["Strike"], bottomAbilities: ["Negates first Structure, persists"],
    conditionIcon: "unrest",
  },
  condRiot: {
    id: "condRiot", name: "Riot",
    keywords: ["Condition", "Riot"],
    rarity: "Rare", duplicate: true,
    description: "On next Activation: deal 1 Damage to this system, then goes away.",
    topTags: ["Riot"], bottomAbilities: ["Deal 1 Damage"],
    conditionIcon: "riot",
  },
  condDamage: {
    id: "condDamage", name: "Damage",
    keywords: ["Condition", "Damage"],
    rarity: "Unlimited", duplicate: false,
    description: "Blocks one structure per Damage counter. If Damage > Structures, colony is lost.",
    topTags: ["Damage"], bottomAbilities: ["Block Structure", "Colony Lost if Damage > Structures"],
    conditionIcon: "damage",
  },
  condInsurrection: {
    id: "condInsurrection", name: "Insurrection",
    keywords: ["Condition", "Capture", "Insurrection"],
    rarity: "Legendary", duplicate: true,
    description: "On next Activation: add 1 Capture Token. If Capture Tokens > Structures, system reverts to Frontier.",
    topTags: ["Capture", "Insurrection"], bottomAbilities: ["Add Capture Token", "Frontier if Capture > Structures"],
    conditionIcon: "insurrection",
  },
  condDisaster: {
    id: "condDisaster", name: "Disaster",
    keywords: ["Condition", "Disaster"],
    rarity: "Unique", duplicate: true,
    description: "On next Activation: destroy the first Structure to fire — removed from system, returned to Tech Deck.",
    topTags: ["Disaster"], bottomAbilities: ["Destroy first Structure"],
    conditionIcon: "disaster",
  },
  captureToken: {
    id: "captureToken", name: "Capture Token",
    keywords: ["Token", "Capture"],
    rarity: "Unlimited", duplicate: false,
    description: "Placed by Insurrection. Persists until Maintenance. If Capture Tokens > Structures, colony reverts to Frontier.",
    conditionIcon: "insurrection",
  },
};
