import { CARD_DEFS } from "../cards/index.js";
import { MONO, RARITY_COLORS, CARD_DIMENSIONS, BLUE, BORDER, TEXT_DIM, BG_PANEL } from "../engine/constants.js";
import { shipSlotZone, shipCoreSlotZone } from "../engine/zones.js";
import { CardView } from "./CardView.jsx";

// ── EmptySlot ─────────────────────────────────────────────────
function EmptySlot({ label, color }) {
  return (
    <div style={{
      width: CARD_DIMENSIONS.WIDTH, height: 48, flexShrink: 0,
      border: `1px dashed ${color}33`,
      borderRadius: 6,
      display: "flex", alignItems: "center", justifyContent: "center",
    }}>
      <span style={{ fontSize: 9, fontFamily: MONO, textTransform: "uppercase", letterSpacing: "0.12em", color: "#2a3a4a" }}>
        {label}
      </span>
    </div>
  );
}

// ── ShipColumn (designs mode) ─────────────────────────────────
// Ship card on top, then installed cards, then empty slot placeholders.
function ShipColumn({ ship, zoneSnapshot }) {
  const def = CARD_DEFS[ship.defId];
  if (!def) return null;

  const color = RARITY_COLORS[def.rarity] ?? RARITY_COLORS.Common;
  const { moduleSlots = 0, coreSlots = 0 } = def.stats ?? {};

  // Collect raw slot arrays (may contain null for empty slots)
  const rawModules = Array.from({ length: moduleSlots }, (_, n) =>
    (zoneSnapshot[shipSlotZone(ship.instanceId, n)] ?? [])[0] ?? null
  );
  const rawCores = Array.from({ length: coreSlots }, (_, n) =>
    (zoneSnapshot[shipCoreSlotZone(ship.instanceId, n)] ?? [])[0] ?? null
  );

  // Filled slots first, empty placeholders last
  const sortedModules = [...rawModules.filter(Boolean), ...rawModules.filter(c => !c)];
  const sortedCores   = [...rawCores.filter(Boolean),   ...rawCores.filter(c => !c)];

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, flexShrink: 0 }}>
      <CardView card={ship} />

      {moduleSlots > 0 && (
        <>
          <div style={{ fontSize: 8, fontFamily: MONO, textTransform: "uppercase", letterSpacing: "0.14em", color: "#4a5568", alignSelf: "flex-start" }}>
            Modules
          </div>
          {sortedModules.map((card, i) =>
            card
              ? <CardView key={card.instanceId} card={card} />
              : <EmptySlot key={`mod-empty-${i}`} label="Empty Module Slot" color={color} />
          )}
        </>
      )}

      {coreSlots > 0 && (
        <>
          <div style={{ fontSize: 8, fontFamily: MONO, textTransform: "uppercase", letterSpacing: "0.14em", color: "#4a5568", alignSelf: "flex-start", marginTop: 4 }}>
            Core Augments
          </div>
          {sortedCores.map((card, i) =>
            card
              ? <CardView key={card.instanceId} card={card} />
              : <EmptySlot key={`core-empty-${i}`} label="Empty Core Slot" color={color} />
          )}
        </>
      )}
    </div>
  );
}

// ── ReservesView ──────────────────────────────────────────────
// One card per ship type with a count badge. No slot details.
function ReservesView({ zoneSnapshot }) {
  const reserves = zoneSnapshot["Reserves"] ?? [];

  // Group instances by defId, keep one representative instance per type
  const byType = {};
  for (const ship of reserves) {
    if (!byType[ship.defId]) byType[ship.defId] = { ship, count: 0 };
    byType[ship.defId].count++;
  }

  const entries = Object.values(byType);

  return (
    <div style={{
      flex: 1, overflowY: "auto", overflowX: "auto",
      display: "flex", alignItems: "flex-start",
      gap: 32, padding: "28px 32px",
    }}>
      {entries.length === 0
        ? <div style={{ margin: "auto", color: TEXT_DIM, fontFamily: MONO, fontSize: 12 }}>
            No ships in Reserves.
          </div>
        : entries.map(({ ship, count }) => {
            const color = RARITY_COLORS[CARD_DEFS[ship.defId]?.rarity] ?? RARITY_COLORS.Common;
            return (
              <div key={ship.defId} style={{ position: "relative", flexShrink: 0 }}>
                <CardView card={ship} />
                {/* Count badge */}
                <div style={{
                  position: "absolute", top: 10, right: 10,
                  minWidth: 22, height: 22, borderRadius: 11,
                  background: color, color: "#0a0e17",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 11, fontWeight: 800, fontFamily: MONO,
                  padding: "0 5px",
                  boxShadow: `0 0 8px ${color}88`,
                }}>
                  {count}
                </div>
              </div>
            );
          })
      }
    </div>
  );
}

// ── DesignsView ───────────────────────────────────────────────
function DesignsView({ zoneSnapshot, unlockedDesigns }) {
  const reserveShips = zoneSnapshot["Reserves"] ?? [];

  // For each unlocked design, use the real Reserves instance (shows installed modules)
  // or a placeholder if not yet built (shows empty slots).
  const displayShips = [...unlockedDesigns].map(defId => {
    const reserved = reserveShips.find(c => c.defId === defId);
    return reserved ?? { instanceId: `design-${defId}`, defId };
  });

  return (
    <div style={{
      flex: 1, overflowY: "auto", overflowX: "auto",
      display: "flex", alignItems: "flex-start",
      gap: 32, padding: "28px 32px",
    }}>
      {displayShips.length === 0
        ? <div style={{ margin: "auto", color: TEXT_DIM, fontFamily: MONO, fontSize: 12 }}>
            No designs unlocked.
          </div>
        : displayShips.map(ship => (
            <ShipColumn key={ship.defId} ship={ship} zoneSnapshot={zoneSnapshot} />
          ))
      }
    </div>
  );
}

// ── FleetPanel ────────────────────────────────────────────────
// mode: "reserves" — ship cards + count badges, no slot details
// mode: "designs"  — full column layout with installed cards
export function FleetPanel({ zoneSnapshot, unlockedDesigns = new Set(), mode = "designs", onClose }) {
  const isReserves = mode === "reserves";

  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 90,
      background: "rgba(10,14,23,0.95)",
      display: "flex", flexDirection: "column",
    }}>
      {/* Header */}
      <div style={{
        height: 52, flexShrink: 0,
        borderBottom: `1px solid ${BORDER}`,
        background: BG_PANEL,
        display: "flex", alignItems: "center", padding: "0 24px", gap: 12,
      }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.2em", color: BLUE, fontFamily: MONO }}>
            {isReserves ? "Reserves" : "Fleet Designs"}
          </div>
          <div style={{ fontSize: 9, color: TEXT_DIM, fontFamily: MONO, marginTop: 2 }}>
            {isReserves ? "Ships available for deployment" : "Installed modules and core augments · Read-only"}
          </div>
        </div>
        <button
          onClick={onClose}
          style={{
            background: "transparent", border: `1px solid ${BORDER}`,
            color: TEXT_DIM, fontFamily: MONO, fontSize: 11,
            padding: "4px 14px", borderRadius: 4, cursor: "pointer",
            letterSpacing: "0.1em",
          }}
        >
          ✕ Close
        </button>
      </div>

      {isReserves
        ? <ReservesView zoneSnapshot={zoneSnapshot} />
        : <DesignsView  zoneSnapshot={zoneSnapshot} unlockedDesigns={unlockedDesigns} />
      }
    </div>
  );
}
