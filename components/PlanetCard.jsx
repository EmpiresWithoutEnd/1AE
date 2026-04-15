// ============================================================
// PLANET CARD
// ============================================================
// Renders a single planet card with its name, rarity, HP bar,
// tap action label, and tapped/disabled state.
// Props: { planet, tapped, disabled, onTap }
// TODO: build out in dedicated session

export function PlanetCard({ planet, tapped = false, disabled = false, onTap }) {
  return (
    <div
      onClick={!tapped && !disabled ? onTap : undefined}
      style={{ border: "1px solid #666", borderRadius: 6, padding: 6, margin: 4, opacity: tapped || disabled ? 0.5 : 1, cursor: tapped || disabled ? "default" : "pointer" }}
    >
      <div style={{ fontSize: 12, fontWeight: "bold" }}>{planet?.name ?? "Planet"}</div>
      <div style={{ fontSize: 10, color: "#aaa" }}>{planet?.rarity} • {planet?.action}</div>
    </div>
  );
}
