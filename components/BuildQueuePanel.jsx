import { useState } from "react";
import { CARD_DEFS } from "../cards/index.js";
import { MONO, GOLD, RED, CARD_DIMENSIONS, BG_DARK, BG_PANEL, BORDER, TEXT_DIM } from "../engine/constants.js";
import { setDragImageToCursor } from "../engine/utils.js";
import { CardView } from "./CardView.jsx";

const DT_KEY = "application/x-queue-drag";

// ── BuildProgress ─────────────────────────────────────────────
function BuildProgress({ current, total, color }) {
  const MAX_PIPS = 12;
  const pips     = Math.min(total, MAX_PIPS);
  const overflow  = Math.max(0, total - MAX_PIPS);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 3, flexWrap: "wrap", justifyContent: "center", maxWidth: CARD_DIMENSIONS.WIDTH }}>
      {Array.from({ length: pips }, (_, i) => (
        <div key={i} style={{
          width: 10, height: 10, borderRadius: 2, flexShrink: 0,
          background: i < current ? color : "transparent",
          border: `1.5px solid ${i < current ? color : color + "44"}`,
          transition: "background 0.25s",
        }} />
      ))}
      {overflow > 0 && (
        <span style={{ fontSize: 8, fontFamily: MONO, color: `${color}88` }}>+{overflow}</span>
      )}
    </div>
  );
}

// ── DropZone ──────────────────────────────────────────────────
// The "add to queue" target shown at the end of the queue row.
function DropZone({ active, hovered, onDragOver, onDrop, onDragEnter, onDragLeave }) {
  return (
    <div
      onDragOver={onDragOver} onDrop={onDrop}
      onDragEnter={onDragEnter} onDragLeave={onDragLeave}
      style={{
        width: CARD_DIMENSIONS.WIDTH, height: CARD_DIMENSIONS.HEIGHT, flexShrink: 0,
        border: `1.5px dashed ${active ? (hovered ? GOLD : `${GOLD}66`) : `${BORDER}22`}`,
        borderRadius: 8,
        display: "flex", alignItems: "center", justifyContent: "center",
        background: hovered ? `${GOLD}0a` : "transparent",
        transition: "border-color 0.15s, background 0.15s",
        opacity: active ? 1 : 0,
        pointerEvents: active ? "all" : "none",
      }}
    >
      <span style={{ fontSize: 9, fontFamily: MONO, textTransform: "uppercase", letterSpacing: "0.12em", color: hovered ? GOLD : `${GOLD}55` }}>
        Drop to Add
      </span>
    </div>
  );
}

// ── BuildQueuePanel ───────────────────────────────────────────
export function BuildQueuePanel({ queue, available, buildProgress, readOnly = false, onAdd, onRemove, onReorder, onClose }) {
  // What type of card is currently being dragged: null | "queue" | "available"
  const [draggingType, setDraggingType] = useState(null);
  const [draggingIdx, setDraggingIdx]   = useState(null);
  const [dropZoneHovered, setDropZoneHovered] = useState(false);
  const [reorderTarget, setReorderTarget] = useState(null); // index being hovered for reorder


  const handleDragEnd = () => {
    setDraggingType(null);
    setDraggingIdx(null);
    setDropZoneHovered(false);
    setReorderTarget(null);
  };

  const hasQueue     = queue.length > 0;
  const hasAvailable = available.length > 0;

  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 90,
      background: `${BG_DARK}f2`,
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
          <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.2em", color: GOLD, fontFamily: MONO }}>
            Build Queue
          </div>
          <div style={{ fontSize: 9, color: TEXT_DIM, fontFamily: MONO, marginTop: 2 }}>
            {queue.length} ship{queue.length !== 1 ? "s" : ""} queued
            {readOnly ? " · Use Fleet → Shipyard to edit" : " · Drag to reorder · First slot locked"}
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
        >✕ Close</button>
      </div>

      {/* Body */}
      <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column" }}>

        {/* ── Queue section ── */}
        <div style={{ padding: "24px 32px", borderBottom: `1px solid ${BORDER}` }}>
          <div style={{ fontSize: 9, fontFamily: MONO, textTransform: "uppercase", letterSpacing: "0.2em", color: GOLD, marginBottom: 20 }}>
            Queue Order
          </div>

          {hasQueue || (!readOnly && draggingType === "available") ? (
            <div style={{ display: "flex", gap: 24, overflowX: "auto", paddingBottom: 8, alignItems: "flex-start" }}>

              {queue.map((defId, i) => {
                const def       = CARD_DEFS[defId];
                const buildCost = def?.stats?.buildCost ?? 1;
                const isLocked  = i === 0;
                const isDragging = draggingType === "queue" && draggingIdx === i;
                const isTarget   = reorderTarget === i && draggingType === "queue" && draggingIdx !== i && !isLocked;

                return (
                  <div
                    key={defId}
                    style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, flexShrink: 0 }}
                  >
                    {/* Position label */}
                    <div style={{ fontSize: 8, fontFamily: MONO, textTransform: "uppercase", letterSpacing: "0.15em", color: isLocked ? GOLD : TEXT_DIM }}>
                      {isLocked ? "▶ Building" : `#${i + 1}`}
                    </div>

                    {/* Card wrapper — drag source (non-locked) + drop target (non-locked) */}
                    <div
                      draggable={!isLocked && !readOnly}
                      onDragStart={!isLocked && !readOnly ? (e) => {
                        setDragImageToCursor(e);
                        e.dataTransfer.effectAllowed = "move";
                        e.dataTransfer.setData(DT_KEY, JSON.stringify({ type: "queue", index: i, defId }));
                        setDraggingType("queue");
                        setDraggingIdx(i);
                      } : undefined}
                      onDragEnd={handleDragEnd}
                      onDragOver={!isLocked && !readOnly && draggingType === "queue" && draggingIdx !== i ? (e) => {
                        e.preventDefault();
                        setReorderTarget(i);
                      } : undefined}
                      onDragLeave={!isLocked && !readOnly ? () => setReorderTarget(prev => prev === i ? null : prev) : undefined}
                      onDrop={!isLocked && !readOnly ? (e) => {
                        e.preventDefault();
                        try {
                          const src = JSON.parse(e.dataTransfer.getData(DT_KEY));
                          if (src.type === "queue" && src.index !== i) onReorder(src.index, i);
                        } catch { /* ignore */ }
                        setReorderTarget(null);
                        handleDragEnd();
                      } : undefined}
                      style={{
                        position: "relative", cursor: isLocked || readOnly ? "default" : "grab",
                        opacity: isDragging ? 0.4 : 1,
                        outline: isTarget ? `2px solid ${GOLD}` : "none",
                        outlineOffset: 3,
                        borderRadius: 10,
                        transition: "opacity 0.15s, outline 0.1s",
                      }}
                    >
                      <div style={{ opacity: isLocked ? 0.6 : 1 }}>
                        <CardView card={{ instanceId: `queue-${defId}`, defId }} />
                      </div>

                      {/* Lock overlay */}
                      {isLocked && (
                        <div style={{
                          position: "absolute", inset: 0, borderRadius: 8,
                          display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
                          background: "rgba(10,14,23,0.55)",
                          pointerEvents: "none",
                        }}>
                          <div style={{ fontSize: 20 }}>🔒</div>
                          <div style={{ fontSize: 7, fontFamily: MONO, color: `${GOLD}aa`, textTransform: "uppercase", letterSpacing: "0.1em", marginTop: 4 }}>
                            First Up
                          </div>
                        </div>
                      )}

                      {/* Remove button (non-locked, non-readOnly only) */}
                      {!isLocked && !readOnly && (
                        <button
                          onMouseDown={(e) => e.stopPropagation()} // prevent drag start
                          onClick={(e) => { e.stopPropagation(); onRemove(i); }}
                          style={{
                            position: "absolute", top: 6, right: 6,
                            width: 20, height: 20,
                            background: "rgba(10,14,23,0.8)",
                            border: `1px solid ${RED}55`,
                            color: RED, borderRadius: 4,
                            cursor: "pointer", fontFamily: MONO, fontSize: 10,
                            display: "flex", alignItems: "center", justifyContent: "center",
                            lineHeight: 1,
                          }}
                        >✕</button>
                      )}
                    </div>

                    {/* Progress / spacer */}
                    {isLocked
                      ? <BuildProgress current={buildProgress ?? 0} total={buildCost} color={GOLD} />
                      : <div style={{ height: 20 }} />
                    }
                  </div>
                );
              })}

              {/* Drop zone — accepts available cards */}
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, flexShrink: 0 }}>
                <div style={{ fontSize: 8, fontFamily: MONO, color: "transparent", userSelect: "none" }}>·</div>
                <DropZone
                  active={draggingType === "available"}
                  hovered={dropZoneHovered}
                  onDragEnter={() => setDropZoneHovered(true)}
                  onDragLeave={() => setDropZoneHovered(false)}
                  onDragOver={(e) => { if (draggingType === "available") e.preventDefault(); }}
                  onDrop={(e) => {
                    e.preventDefault();
                    try {
                      const src = JSON.parse(e.dataTransfer.getData(DT_KEY));
                      if (src.type === "available") onAdd(src.defId);
                    } catch { /* ignore */ }
                    setDropZoneHovered(false);
                    handleDragEnd();
                  }}
                />
                <div style={{ height: 20 }} />
              </div>
            </div>
          ) : (
            <div style={{ color: TEXT_DIM, fontFamily: MONO, fontSize: 11, fontStyle: "italic" }}>
              Queue is empty — drag a ship design from below to add it.
            </div>
          )}
        </div>

        {/* ── Available designs section (edit mode only) ── */}
        {!readOnly && <div style={{ padding: "24px 32px" }}>
          <div style={{ fontSize: 9, fontFamily: MONO, textTransform: "uppercase", letterSpacing: "0.2em", color: TEXT_DIM, marginBottom: 20 }}>
            Available to Add — drag into queue
          </div>
          {hasAvailable ? (
            <div style={{ display: "flex", gap: 24, overflowX: "auto", paddingBottom: 8, alignItems: "flex-start" }}>
              {available.map((defId) => {
                const isDragging = draggingType === "available" && draggingIdx === defId;
                return (
                  <div
                    key={defId}
                    style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, flexShrink: 0 }}
                  >
                    <div style={{ fontSize: 8, fontFamily: MONO, textTransform: "uppercase", letterSpacing: "0.15em", color: TEXT_DIM }}>
                      Unlocked
                    </div>
                    <div
                      draggable
                      onDragStart={(e) => {
                        setDragImageToCursor(e);
                        e.dataTransfer.effectAllowed = "move";
                        e.dataTransfer.setData(DT_KEY, JSON.stringify({ type: "available", defId }));
                        setDraggingType("available");
                        setDraggingIdx(defId);
                      }}
                      onDragEnd={handleDragEnd}
                      style={{ opacity: isDragging ? 0.4 : 1, cursor: "grab", transition: "opacity 0.15s" }}
                    >
                      <CardView card={{ instanceId: `avail-${defId}`, defId }} />
                    </div>
                    <div style={{ fontSize: 8, fontFamily: MONO, color: TEXT_DIM, textTransform: "uppercase", letterSpacing: "0.1em" }}>
                      Drag to queue ↑
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ color: TEXT_DIM, fontFamily: MONO, fontSize: 11, fontStyle: "italic" }}>
              All unlocked designs are already in the queue.
            </div>
          )}
        </div>}
      </div>
    </div>
  );
}
