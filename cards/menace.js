// ============================================================
// MENACE DECK
// ============================================================
// 30 public cards: 10 Corvettes, 8 Frigates, 6 Destroyers,
// 4 Cruisers, 2 Dreadnoughts + Menace Planet cards.
// Each Menace has its own targeting rules.
// Menace Deck is fully visible to all players.

export const MENACE_DEFS = {
  menace_corvette: {
    id:         "menace_corvette",
    name:       "Menace Corvette",
    hp:         2,
    damage:     3,
    damageType: "kinetic",
    kind:       "menace",
  },
};
