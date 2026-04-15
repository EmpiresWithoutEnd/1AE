// ============================================================
// useGameState
// ============================================================
// Master game state hook. Owns the ZoneManager, EventBus, and
// LifecycleManager refs. Exposes derived state (borders, designs,
// menace) and the top-level action dispatchers.
//
// Rough shape of returned state:
//   { phase, roundNumber, vp, borders, designs, menace,
//     dispatch: { startGame, nextPhase, tapPlanet, deployShip,
//                 buildShip, redesignShip, endRound } }
// TODO: build out in dedicated session

export function useGameState() {
  return {
    phase: "splash",
    roundNumber: 0,
    vp: 0,
    borders: {},
    designs: { ships: [], drones: [] },
    menace:  { deck: [], activeShips: [], activePlanet: null },
    dispatch: {},
  };
}
