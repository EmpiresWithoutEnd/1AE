import { useState } from "react";
import { CARD_DEFS, cardSlotType } from "../cards/index.js";
import { MONO, RARITY_COLORS, CARD_DIMENSIONS, SLOT_TYPES, DRAG_SOURCE_TYPES } from "../engine/constants.js";
import { setDragImageToCursor } from "../engine/utils.js";
import { shipSlotZone, shipCoreSlotZone } from "../engine/zones.js";
import { CardView } from "./CardView.jsx";

const DT_KEY = "application/x-ship-drag"; // dataTransfer key for source JSON

// ── EmptySlot ─────────────────────────────────────────────────
function EmptySlot({ label, color, onDragOver, onDrop }) {
  const [hovered, setHovered] = useState(false);
  return (
    <div
      onDragOver={onDragOver}
      onDragEnter={() => setHovered(true)}
      onDragLeave={() => setHovered(false)}
      onDrop={(e) => { setHovered(false); onDrop(e); }}
      style={{
        width: CARD_DIMENSIONS.WIDTH, height: CARD_DIMENSIONS.HEIGHT, flexShrink: 0,
        border: `1.5px dashed ${hovered ? color : color + "33"}`,
        borderRadius: 8,
        display: "flex", alignItems: "center", justifyContent: "center",
        background: hovered ? color + "11" : "#0c1019",
        transition: "border-color 0.15s, background 0.15s",
      }}
    >
      <span style={{ fontSize: 9, fontFamily: MONO, textTransform: "uppercase", letterSpacing: "0.12em", color: hovered ? color + "99" : "#2a3a4a" }}>
        {label}
      </span>
    </div>
  );
}

// ── SlotSection ───────────────────────────────────────────────
function SlotSection({ title, slotType, slots, color, draggingId, onDragStart, onDragEnd, onDrop, onDropEnd }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8, flex: 1, minWidth: 0 }}>
      <div style={{ fontSize: 9, fontFamily: MONO, textTransform: "uppercase", letterSpacing: "0.15em", color: "#4a5568", flexShrink: 0 }}>
        {title}
      </div>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignContent: "flex-start" }}>
        {slots.map((card, n) => {
          if (card) {
            return (
              <div
                key={card.instanceId}
                draggable
                onDragStart={(e) => onDragStart(e, { type: DRAG_SOURCE_TYPES.SLOT, slotN: n, instanceId: card.instanceId, defId: card.defId })}
                onDragEnd={onDragEnd}
                style={{ opacity: draggingId === card.instanceId ? 0.7 : 1, cursor: "grab" }}
              >
                <CardView card={card} />
              </div>
            );
          }
          return (
            <EmptySlot
              key={`empty-${n}`}
              label={`Empty ${slotType === SLOT_TYPES.MODULE ? "Module" : "Core"} Slot`}
              color={color}
              onDragOver={(e) => {
                // Only accept drops of the matching card type
                const raw = e.dataTransfer.getData(DT_KEY);
                if (!raw) { e.preventDefault(); return; } // allow during dragover (getData may be empty)
                try {
                  const src = JSON.parse(raw);
                  if (cardSlotType(src.defId) === slotType) e.preventDefault();
                } catch { /* ignore */ }
              }}
              onDrop={(e) => {
                e.preventDefault();
                try {
                  const src = JSON.parse(e.dataTransfer.getData(DT_KEY));
                  if (cardSlotType(src.defId) === slotType) {
                    onDrop(src, n, slotType);
                    onDropEnd?.();
                  }
                } catch { /* ignore */ }
              }}
            />
          );
        })}
      </div>
    </div>
  );
}

// ── ShipBuildPanel ────────────────────────────────────────────
export function ShipBuildPanel({ shipInstanceId, zoneSnapshot, onSlotDrop, onHandDrop, onComplete }) {
  const [draggingId, setDraggingId] = useState(null);

  // Resolve ship
  const shipCard = Object.values(zoneSnapshot).flat().find(c => c.instanceId === shipInstanceId);
  const shipDef  = shipCard ? CARD_DEFS[shipCard.defId] : null;
  const { moduleSlots = 0, coreSlots = 0 } = shipDef?.stats ?? {};
  const color = RARITY_COLORS[shipDef?.rarity] ?? RARITY_COLORS.Common;

  // Raw slots → filled-first sort
  const rawModules = Array.from({ length: moduleSlots }, (_, n) =>
    (zoneSnapshot[shipSlotZone(shipInstanceId, n)] ?? [])[0] ?? null
  );
  const rawCores = Array.from({ length: coreSlots }, (_, n) =>
    (zoneSnapshot[shipCoreSlotZone(shipInstanceId, n)] ?? [])[0] ?? null
  );
  const moduleSlotCards = [...rawModules.filter(Boolean), ...rawModules.filter(c => !c)];
  const coreSlotCards   = [...rawCores.filter(Boolean),   ...rawCores.filter(c => !c)];

  const hand = zoneSnapshot["Hand:p0"] ?? [];
  const handModules = hand.filter(c => CARD_DEFS[c.defId]?.keywords.includes("Module"));
  const handCores   = hand.filter(c => CARD_DEFS[c.defId]?.keywords.includes("Core"));

  const installedModules = rawModules.filter(Boolean).length;
  const installedCores   = rawCores.filter(Boolean).length;

  // Shared drag start — writes source into dataTransfer so onDrop closures never go stale
  const handleDragStart = (e, source) => {
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData(DT_KEY, JSON.stringify(source));
    setDragImageToCursor(e);
    setDraggingId(source.instanceId);
  };

  const handleDragEnd = () => setDraggingId(null);

  // During dragover getData returns empty string in most browsers — accept conservatively;
  // onDrop performs the actual type check before acting.
  const handDragOverConservative = (e) => e.preventDefault();

  const handOnDrop = (e) => {
    e.preventDefault();
    try {
      const src = JSON.parse(e.dataTransfer.getData(DT_KEY));
      if (src.type === DRAG_SOURCE_TYPES.SLOT) onHandDrop(src, shipInstanceId);
    } catch { /* ignore */ }
    setDraggingId(null);
  };

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 50, background: "#0a0e17", display: "flex", flexDirection: "column", fontFamily: MONO }}>

      {/* Header */}
      <div style={{ padding: "12px 24px", borderBottom: "1px solid #1e2a3a", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
        <div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
            <span style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.15em", color }}>
              Design — {shipDef?.name ?? "Ship"}
            </span>
            <span style={{ fontSize: 9, color: "#4a5568" }}>
              {installedModules}/{moduleSlots} modules · {installedCores}/{coreSlots} cores
            </span>
          </div>
          <div style={{ fontSize: 9, color: "#4a5568", marginTop: 2 }}>
            Drag cards between slots and hand to modify the loadout
          </div>
        </div>
        <button onClick={onComplete} style={{
          padding: "7px 22px", border: "none", borderRadius: 4,
          fontFamily: MONO, fontSize: 11, fontWeight: 700,
          letterSpacing: "0.12em", textTransform: "uppercase",
          cursor: "pointer", background: color, color: "#0a0e17",
        }}>
          Design Complete
        </button>
      </div>

      {/* Slots area */}
      <div style={{ flex: 1, display: "flex", gap: 32, padding: "20px 24px", borderBottom: "1px solid #1e2a3a", overflowY: "auto", overflowX: "auto" }}>
        {moduleSlots > 0 && (
          <SlotSection
            title="Module Slots" slotType="module"
            slots={moduleSlotCards} color={color} draggingId={draggingId}
            onDragStart={handleDragStart} onDragEnd={handleDragEnd}
            onDrop={onSlotDrop} onDropEnd={handleDragEnd}
          />
        )}
        {coreSlots > 0 && (
          <SlotSection
            title="Core Slots" slotType="core"
            slots={coreSlotCards} color={color} draggingId={draggingId}
            onDragStart={handleDragStart} onDragEnd={handleDragEnd}
            onDrop={onSlotDrop} onDropEnd={handleDragEnd}
          />
        )}
      </div>

      {/* Hand area */}
      <div
        onDragOver={handDragOverConservative}
        onDrop={handOnDrop}
        style={{ flex: 1, display: "flex", flexDirection: "column", padding: "16px 24px", overflow: "hidden" }}
      >
        <div style={{ fontSize: 9, color: "#4a5568", textTransform: "uppercase", letterSpacing: "0.15em", marginBottom: 16, flexShrink: 0 }}>
          Hand — drag to install · drag installed cards here to remove
        </div>
        <div style={{ flex: 1, display: "flex", gap: 16, flexWrap: "wrap", alignContent: "flex-start", overflowY: "auto" }}>
          {handModules.length === 0 && handCores.length === 0
            ? <div style={{ fontSize: 10, color: "#4a5568", fontStyle: "italic" }}>No modules or cores in hand.</div>
            : <>
                {handModules.map(card => (
                  <div
                    key={card.instanceId}
                    draggable
                    onDragStart={(e) => handleDragStart(e, { type: DRAG_SOURCE_TYPES.HAND, instanceId: card.instanceId, defId: card.defId, cardType: SLOT_TYPES.MODULE })}
                    onDragEnd={handleDragEnd}
                    style={{ opacity: draggingId === card.instanceId ? 0.7 : 1, cursor: "grab" }}
                  >
                    <CardView card={card} />
                  </div>
                ))}
                {handCores.map(card => (
                  <div
                    key={card.instanceId}
                    draggable
                    onDragStart={(e) => handleDragStart(e, { type: DRAG_SOURCE_TYPES.HAND, instanceId: card.instanceId, defId: card.defId, cardType: SLOT_TYPES.CORE })}
                    onDragEnd={handleDragEnd}
                    style={{ opacity: draggingId === card.instanceId ? 0.7 : 1, cursor: "grab" }}
                  >
                    <CardView card={card} />
                  </div>
                ))}
              </>
          }
        </div>
      </div>
    </div>
  );
}
