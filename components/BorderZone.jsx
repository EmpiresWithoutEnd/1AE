// ============================================================
// BORDER ZONE
// ============================================================
// Renders a single border location: planet stack on the left,
// deployed ships/drones on the right, flagship leader indicator.
// Props: { border, planets, ships, flagship, onPlanetTap, onShipClick }
// TODO: build out in dedicated session

export function BorderZone({ border, planets = [], ships = [], flagship = null, onPlanetTap, onShipClick }) {
  return (
    <div style={{ border: "1px dashed #555", padding: 8, margin: 4 }}>
      <div style={{ fontSize: 11, color: "#aaa", marginBottom: 4 }}>
        {border.toUpperCase()} BORDER
      </div>
      <div>Planets: {planets.length} | Ships: {ships.length}{flagship ? " | Flagship" : ""}</div>
    </div>
  );
}
