// ============================================================
// DESIGN BAY
// ============================================================
// Props:
//   shipDesigns       — array of { hull, slotIndex, weapon, module, core } | null
//   droneDesigns      — array of hull card objects | null
//   subDecks          — { weapons: [], modules: [], cores: [] }
//   freeRedesignAvailable — bool
//   onAttach(designId, slotType, cardInstanceId)
//   onBuild(slotIndex)
//   mode              — "view" | "edit"

import { useState } from "react";
import { CARD_DIMENSIONS, DRAG_KIND } from "../engine/constants.js";

// Snap keyframe — injected once into the document
const SNAP_CSS = `
@keyframes dbSnap {
  0%   { transform: scale(1.18); }
  60%  { transform: scale(0.95); }
  100% { transform: scale(1); }
}
`;

// ── Slot row — ghost (empty) or filled chip ───────────────────
// Both states accept drag-drop in edit mode.

function SlotRow({ label, slotType, attached, designId, onAttach, isEdit, draggingCardKind }) {
  const [dragOver, setDragOver]   = useState(false);
  const [snapping, setSnapping]   = useState(false);

  const isTarget = isEdit && draggingCardKind === slotType;

  const handleDragOver = (e) => {
    if (!isEdit) return;
    if (draggingCardKind && draggingCardKind !== slotType) return;
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => setDragOver(false);

  const handleDrop = (e) => {
    if (!isEdit) return;
    e.preventDefault();
    setDragOver(false);
    const cardKind = e.dataTransfer.getData("kind");
    if (cardKind && cardKind !== slotType) return;
    const cardId = e.dataTransfer.getData("instanceId");
    if (cardId) {
      onAttach(designId, slotType, cardId);
      setSnapping(true);
      setTimeout(() => setSnapping(false), 250);
      // TODO: mechanical click sound via Web Audio API
    }
  };

  const isEmpty = !attached;

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 4, marginBottom: 2 }}>
      <span style={{ color: "#556", fontSize: 9, width: 10, flexShrink: 0, fontWeight: "bold" }}>
        {label}
      </span>
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        style={{
          display:        "inline-flex",
          alignItems:     "center",
          justifyContent: isEmpty ? "center" : "flex-start",
          minWidth:       64,
          height:         18,
          padding:        isEmpty ? 0 : "1px 5px",
          border:         dragOver
            ? "1px solid #42a5f5"
            : isTarget
              ? "1px solid #66bb6a"
              : isEmpty
                ? "1px dashed #334"
                : "1px solid #336633",
          borderRadius:   3,
          fontSize:       9,
          color:          isEmpty ? (isTarget ? "#66bb6a" : "#334") : "#99cc99",
          background:     dragOver
            ? "rgba(66,165,245,0.1)"
            : isTarget
              ? "rgba(102,187,106,0.08)"
              : isEmpty
                ? "transparent"
                : "rgba(40,80,40,0.5)",
          cursor:         isEdit ? (isEmpty ? "copy" : "default") : "default",
          animation:      snapping ? "dbSnap 0.2s ease" : "none",
          transition:     "border-color 0.1s, background 0.1s",
          userSelect:     "none",
        }}
      >
        {isEmpty ? label : attached.name}
      </div>
    </div>
  );
}

// ── Single hull design card ───────────────────────────────────
// isSelected: null (no active focus), true (this card focused), false (another card focused → dim)

function HullDesignCard({ design, onAttach, onBuild, mode, isSelected, onSelect, draggingCardKind }) {
  const { hull, slotIndex, weapon, module: mod, core } = design;
  const designId = hull.instanceId;
  const isEdit   = mode === "edit";
  const dimmed   = isSelected === false;
  const glowing  = isSelected === true;

  return (
    <div
      onClick={isEdit ? () => onSelect(designId) : undefined}
      style={{
        width:        CARD_DIMENSIONS.W,
        height:       CARD_DIMENSIONS.H,
        borderRadius: 8,
        border:       "1px solid #2a3040",
        background:   "#0d0d1a",
        flexShrink:   0,
        display:      "flex",
        flexDirection:"column",
        overflow:     "hidden",
        cursor:       isEdit ? "pointer" : "default",
        transition:   "opacity 0.2s, box-shadow 0.2s",
        opacity:      dimmed ? 0.35 : 1,
        pointerEvents: dimmed ? "none" : "auto",
        boxShadow:    glowing
          ? "0 0 0 2px #42a5f5, 0 0 16px rgba(66,165,245,0.3)"
          : "none",
        userSelect:   "none",
      }}
    >
      {/* Hull header */}
      <div style={{ padding: "5px 6px 3px", flexShrink: 0 }}>
        <div style={{ fontSize: 11, fontWeight: "bold", color: "#c0c8d8", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {hull.name}
        </div>
        <div style={{ fontSize: 9, color: "#556", marginTop: 1 }}>
          hp:{hull.hp}
        </div>
      </div>

      <div style={{ height: 1, background: "#2a3040", margin: "0 6px", flexShrink: 0 }} />

      {/* Slot rows */}
      <div style={{ padding: "3px 6px", flex: 1, overflow: "hidden", display: "flex", flexDirection: "column", gap: 0 }}>
        {hull.slots?.weapon && (
          <SlotRow label="W" slotType={DRAG_KIND.WEAPON} attached={weapon} designId={designId} onAttach={onAttach} isEdit={isEdit} draggingCardKind={draggingCardKind} />
        )}
        {hull.slots?.module && (
          <SlotRow label="M" slotType={DRAG_KIND.MODULE} attached={mod}    designId={designId} onAttach={onAttach} isEdit={isEdit} draggingCardKind={draggingCardKind} />
        )}
        {hull.slots?.core && (
          <SlotRow label="C" slotType={DRAG_KIND.CORE}   attached={core}   designId={designId} onAttach={onAttach} isEdit={isEdit} draggingCardKind={draggingCardKind} />
        )}
      </div>

      {/* Build button */}
      {onBuild && (
        <div style={{ padding: "0 6px 5px", flexShrink: 0 }}>
          <button
            onClick={(e) => { e.stopPropagation(); onBuild(slotIndex); }}
            style={{
              width:        "100%",
              padding:      "3px 0",
              fontSize:     9,
              background:   "#0a1a0a",
              border:       "1px solid #2a5c2a",
              borderRadius: 3,
              cursor:       "pointer",
              color:        "#66bb6a",
            }}
          >
            Build {hull.name}
          </button>
        </div>
      )}
    </div>
  );
}

// ── Main component ────────────────────────────────────────────

export function DesignBay({
  shipDesigns           = [],
  droneDesigns          = [],
  subDecks              = { weapons: [], modules: [], cores: [] },
  freeRedesignAvailable = false,
  onAttach,
  onBuild,
  onComplete            = null,
  mode                  = "view",
  selectedDesignId      = null,
  onDesignSelect,
  draggingCardKind      = null,
}) {
  const isEdit = mode === "edit";

  const handleSelect = (id) => {
    onDesignSelect?.(selectedDesignId === id ? null : id);
  };

  const validDesigns = shipDesigns.filter(Boolean);

  return (
    <>
      <style>{SNAP_CSS}</style>

      {/* Mode / status bar */}
      <div style={{ marginBottom: 8 }}>
        {isEdit && freeRedesignAvailable && (
          <span style={{ fontSize: 10, color: "#ffd700", border: "1px solid #554400", borderRadius: 3, padding: "1px 5px" }}>
            FREE REDESIGN
          </span>
        )}
        {isEdit && !freeRedesignAvailable && (
          <span style={{ fontSize: 9, color: "#556", letterSpacing: 1 }}>EDIT — drag cards onto slots</span>
        )}
        {!isEdit && (
          <span style={{ fontSize: 9, color: "#445", letterSpacing: 1 }}>VIEW ONLY</span>
        )}
      </div>

      {/* Ship designs */}
      {validDesigns.length === 0 && (
        <div style={{ fontSize: 11, color: "#445", padding: "4px 0" }}>No designs configured.</div>
      )}
      {validDesigns.map(design => {
        const id            = design.hull.instanceId;
        const hasSelection  = selectedDesignId !== null;
        const cardSelected  = isEdit
          ? (hasSelection ? (selectedDesignId === id ? true : false) : null)
          : null;
        return (
          <HullDesignCard
            key={id}
            design={design}
            onAttach={onAttach}
            onBuild={onBuild}
            mode={mode}
            isSelected={cardSelected}
            onSelect={handleSelect}
            draggingCardKind={draggingCardKind}
          />
        );
      })}

      {/* Complete Ship Design button — only shown when actively in design sub-phase */}
      {onComplete && (
        <div style={{ marginTop: 12 }}>
          <button
            onClick={onComplete}
            style={{
              width:        "100%",
              padding:      "6px 0",
              fontSize:     11,
              background:   "#0a2a0a",
              border:       "1px solid #66bb6a",
              borderRadius: 4,
              cursor:       "pointer",
              color:        "#66bb6a",
              letterSpacing: 0.5,
            }}
          >
            Complete Ship Design
          </button>
        </div>
      )}

      {/* Drone designs — editable in edit mode, view-only otherwise; no Build button */}
      {droneDesigns.filter(Boolean).length > 0 && (
        <>
          <div style={{ fontSize: 10, color: "#667", marginBottom: 4, marginTop: 8, textTransform: "uppercase", letterSpacing: 1 }}>
            Drones
          </div>
          {droneDesigns.filter(Boolean).map((drone, i) => {
            const id = drone.instanceId;
            const hasSelection = selectedDesignId !== null;
            const cardSelected = isEdit
              ? (hasSelection ? (selectedDesignId === id ? true : false) : null)
              : null;
            return (
              <HullDesignCard
                key={id}
                design={{ hull: drone, slotIndex: i, weapon: null, module: null, core: null }}
                onAttach={onAttach}
                onBuild={null}
                mode={mode}
                isSelected={cardSelected}
                onSelect={handleSelect}
                draggingCardKind={draggingCardKind}
              />
            );
          })}
        </>
      )}
    </>
  );
}
