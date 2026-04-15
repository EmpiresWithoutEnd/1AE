// ============================================================
// DESIGN BAY
// ============================================================
// Shows persistent ship and drone design templates.
// Each design displays its hull type and currently attached
// weapon / module / core. Selecting a design opens the redesign flow.
// Props: { shipDesigns, droneDesigns, onRedesign, onBuild }
// TODO: build out in dedicated session

export function DesignBay({ shipDesigns = [], droneDesigns = [], onRedesign, onBuild }) {
  return (
    <div style={{ border: "1px dashed #555", padding: 8, margin: 4 }}>
      <div style={{ fontSize: 11, color: "#aaa", marginBottom: 4 }}>DESIGN BAY</div>
      <div>Ship designs: {shipDesigns.length} | Drone designs: {droneDesigns.length}</div>
    </div>
  );
}
