// ============================================================
// MENACE PANEL
// ============================================================
// Displays the Menace Deck (fully visible), the currently active
// Menace ship(s) and revealed Menace Planet with its empire-wide
// negative effect. Shows combat targeting order.
// Props: { menaceDeck, activeShips, activePlanet }
// TODO: build out in dedicated session

export function MenacePanel({ menaceDeck = [], activeShips = [], activePlanet = null }) {
  return (
    <div style={{ border: "1px dashed #c62828", padding: 8, margin: 4 }}>
      <div style={{ fontSize: 11, color: "#ef5350", marginBottom: 4 }}>MENACE</div>
      <div style={{ fontSize: 10 }}>
        Deck: {menaceDeck.length} cards | Active ships: {activeShips.length}
      </div>
      {activePlanet && (
        <div style={{ fontSize: 10, color: "#ff7043", marginTop: 4 }}>
          Planet: {activePlanet.name}
        </div>
      )}
    </div>
  );
}
