// ============================================================
// usePlanetActions
// ============================================================
// Resolves each planet's tap action when activated during the
// Planet Play Phase. One handler per planet action type:
//
//   research      → draw 3 cards from Tech Deck sub-decks
//   shipyard      → assemble ship from current design template
//   fleetCommand  → deploy ship/drone from reserves to a border;
//                   optionally attach Leader to make flagship
//   fleetLogistics → return one ship from any border to reserves,
//                   clear damage & negative status tokens
//   shipDesign    → redesign one hull or drone template
//
// All starting planets also trigger a drone deploy on play.
// TODO: build out in dedicated session

export function usePlanetActions() {
  return {
    resolveResearch:       () => {},
    resolveShipyard:       () => {},
    resolveFleetCommand:   () => {},
    resolveFleetLogistics: () => {},
    resolveShipDesign:     () => {},
  };
}
