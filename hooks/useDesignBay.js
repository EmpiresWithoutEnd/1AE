// ============================================================
// useDesignBay
// ============================================================
// Manages the Design Bay: persistent ship and drone design
// templates. Each design has a hull type and up to one each of
// weapon / module / core attached from the player's collection.
//
// Key operations:
//   redesign(designId, slot, cardId) — attach/swap a card in a slot
//   buildShip(designId)              — snapshot current design → new ship
//                                      instance added to reserves
//   unlockHull(hullType)             — add a new design slot (from Tech Deck)
//
// Drones always have exactly 1 HP and 0 Speed; only one slot each.
// TODO: build out in dedicated session

export function useDesignBay() {
  return {
    redesign:   () => {},
    buildShip:  () => {},
    unlockHull: () => {},
  };
}
