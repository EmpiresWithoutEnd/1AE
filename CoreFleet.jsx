// Engine
import { useState, useEffect, useRef } from "react";
import { GAME_PHASE, ALL_BORDERS, SUB_PHASE, DRAG_KIND, Z_LAYERS } from "./engine/constants.js";

// Hooks
import { useGameState }                    from "./hooks/useGameState.js";
import { useCombatTargeting }              from "./hooks/useCombatTargeting.js";
import { useDragDrop }                     from "./hooks/useDragDrop.js";

// Components
import { AnimationLayer, useAnimations }   from "./components/Animations.jsx";
import { BorderZone }                      from "./components/BorderZone.jsx";
import { CombatLog }                       from "./components/CombatLog.jsx";
import { DesignBay }                       from "./components/DesignBay.jsx";
import { PhaseButton }                     from "./components/PhaseButton.jsx";
import { PlanetCard }                      from "./components/PlanetCard.jsx";
import { PoliticsModal }                   from "./components/PoliticsModal.jsx";
import { Reticule }                        from "./components/Reticule.jsx"; // eslint-disable-line no-unused-vars
import { ShipCard }                        from "./components/ShipCard.jsx";
import { ShipMoveModal }                   from "./components/ShipMoveModal.jsx";
import { TargetingLineOverlay }            from "./components/TargetingLineOverlay.jsx";
import { ShipRefProvider }                 from "./contexts/ShipRefContext.jsx";

// ============================================================
// MAIN APP — v2 shell — Command Bridge layout
// ============================================================

export default function StarEmpire() {
  const {
    phase, roundNumber, vp,
    borders, designs, subDecks, reserves, menace,
    planetHand,
    tappedCards, freeRedesignAvailable, shipCostDiscount,
    getCombatState,
    combatSubPhase, selectedAttacker, pendingActions, playerActedShips, menaceActedShips, combatLog,
    subPhase, subPhaseData, canInteract,
    dispatch,
  } = useGameState();

  // null | "design_bay" | "tech_decks"
  const [openPanel, setOpenPanel] = useState(null);
  // Which hull design is focused in the drawer (null = none)
  const [selectedDesignId, setSelectedDesignId] = useState(null);
  const { activeDrag, startDrag, endDrag, isDroppable, getDropData } = useDragDrop();
  const { autoplayAnim, depletionAnim, conditionTriggerAnim, systemZoomAnim } = useAnimations();

  const { draggingAttacker, mousePos, startAttackerDrag, endAttackerDrag } =
    useCombatTargeting({ combatSubPhase });

  const designBayPanelRef = useRef(null);
  const designBayBtnRef   = useRef(null);
  const designBayHandRef  = useRef(null);

  // Open design bay whenever entering ship design sub-phase
  useEffect(() => {
    if (subPhase === SUB_PHASE.SHIP_DESIGN) {
      setOpenPanel("design_bay");
    }
  }, [subPhase]);

  useEffect(() => {
    setSelectedDesignId(null);
  }, [openPanel]);

  // Close Design Bay when clicking outside it (blocked during SHIP_DESIGN)
  useEffect(() => {
    if (openPanel !== "design_bay") return;
    const handler = (e) => {
      if (subPhase === SUB_PHASE.SHIP_DESIGN) return;
      if (
        designBayPanelRef.current?.contains(e.target) ||
        designBayHandRef.current?.contains(e.target)  ||
        designBayBtnRef.current?.contains(e.target)
      ) return;
      setOpenPanel(null);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [openPanel, subPhase]);


  // ── Splash screen ─────────────────────────────────────────
  if (phase === GAME_PHASE.SPLASH) {
    return (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100vh", background: "#0d0d1a", color: "#e0e0e0", fontFamily: "sans-serif" }}>
        <h1 style={{ fontSize: 32, marginBottom: 8 }}>Core Fleet</h1>
        <p style={{ color: "#888", marginBottom: 32 }}>v2 — under construction</p>
        <button
          onClick={() => dispatch.startGame()}
          style={{ padding: "10px 32px", fontSize: 16, background: "#42a5f5", border: "none", borderRadius: 8, cursor: "pointer", color: "#fff" }}
        >
          Begin
        </button>
      </div>
    );
  }

  const inPlacementPhase = phase === GAME_PHASE.PLANET_DEPLOYMENT && planetHand.length > 0;

  const dragDropTargets = (() => {
    if (!isDroppable([DRAG_KIND.PLANET])) return new Set();
    const counts = Object.fromEntries(ALL_BORDERS.map(b => [b, borders[b].planets.length]));
    const min    = Math.min(...Object.values(counts));
    return new Set(ALL_BORDERS.filter(b => counts[b] === min));
  })();

  const designBayMode = canInteract("design_bay") ? "edit" : "view";

  const bz = (border) => ({
    border,
    planets:          borders[border]?.planets ?? [],
    ships:            borders[border]?.ships   ?? [],
    flagship:         borders[border]?.flagship ?? null,
    isDropTarget:     canInteract("hand") && dragDropTargets.has(border),
    isShipDropTarget: false,
    tappedCards,
    getCombatState,
    onDrop:           canInteract("hand") ? (instanceId) => dispatch.placePlanet(instanceId, border) : undefined,
    onPlanetTap:      canInteract("planets") ? dispatch.tapPlanet : undefined,
    onDragStart:      startDrag,
    onDragEnd:        endDrag,
    getDropData,
    onShipDrop:       undefined,
  });

  // Core player ships for combat targeting (menace ships rendered separately)
  const corePlayerShips = borders.core?.ships?.filter(s => s.kind !== "menace") ?? [];

  // tappedCards for core border — dims acted ships during combat
  const coreTappedCards = phase === GAME_PHASE.COMBAT
    ? new Set([...tappedCards, ...playerActedShips])
    : tappedCards;

  // Ship name for the move modal
  const movingShipName = subPhaseData.shipId
    ? (borders.home?.ships?.find(s => s.instanceId === subPhaseData.shipId)?.name ?? null)
    : null;


  return (
    <ShipRefProvider>
    <div
      style={{
        display:       "flex",
        flexDirection: "column",
        height:        "100vh",
        overflow:      "hidden",
        background:    "#0d0d1a",
        color:         "#e0e0e0",
        fontFamily:    "sans-serif",
      }}
    >

      {/* ── Slim header ─────────────────────────────────────── */}
      <div style={{
        padding:      "4px 16px",
        borderBottom: "1px solid #222",
        display:      "flex",
        gap:          20,
        alignItems:   "center",
        flexShrink:   0,
        background:   "#0a0a12",
      }}>
        <span style={{ fontWeight: "bold", fontSize: 13, letterSpacing: 1 }}>Core Fleet</span>
        <span style={{ color: "#aaa", fontSize: 11 }}>Round {roundNumber}</span>
        <span style={{ color: "#ffd700", fontSize: 11 }}>VP: {vp}</span>
        <span style={{ color: "#556", fontSize: 11, letterSpacing: 1 }}>{phase.replace(/_/g, " ").toUpperCase()}</span>
        {subPhase && (
          <>
            <span style={{ color: "#444", fontSize: 11 }}>—</span>
            <span style={{ color: "#ffd700", fontSize: 11, letterSpacing: 1 }}>{subPhase.replace(/_/g, " ").toUpperCase()}</span>
            {subPhase !== SUB_PHASE.SHIP_DESIGN && (
              <button
                onClick={subPhase === SUB_PHASE.SHIP_MOVE ? dispatch.cancelShipMove : undefined}
                style={{ padding: "1px 8px", fontSize: 10, background: "transparent", border: "1px solid #555", borderRadius: 3, cursor: "pointer", color: "#888" }}
              >
                Cancel
              </button>
            )}
          </>
        )}
      </div>

      {/* ── Main grid — position:relative allows overlay banner ── */}
      <div style={{
        flex:                  1,
        display:               "grid",
        gridTemplateColumns:   "220px 1fr 220px",
        gridTemplateRows:      "1fr 40px 160px",
        overflow:              "hidden",
        position:              "relative",
      }}>

        {/* ════════════════════════════════════════════════════
            LEFT COLUMN — Left Wing
            ════════════════════════════════════════════════════ */}
        <div style={{
          gridColumn:     1,
          gridRow:        1,
          background:     "#0a0a14",
          borderRight:    "1px solid #1a1a28",
          display:        "flex",
          flexDirection:  "column",
          justifyContent: "center",
        }}>
          <div style={{ padding: "6px 4px" }}>
            <div style={{ fontSize: 9, color: "#445", letterSpacing: 2, textTransform: "uppercase", marginBottom: 4, paddingLeft: 6 }}>
              Left Flank
            </div>
            <div style={{ transform: "perspective(800px) rotateY(12deg)", transformOrigin: "left center" }}>
              <BorderZone {...bz("left")} />
            </div>
          </div>
        </div>

        {/* ════════════════════════════════════════════════════
            CENTER COLUMN — Galactic Core
            ════════════════════════════════════════════════════ */}
        <div style={{
          gridColumn:    2,
          gridRow:       1,
          background:    "#0c0c18",
          boxShadow:     "inset 0 0 40px rgba(239,83,80,0.15)",
          overflowY:     "auto",
          display:       "flex",
          flexDirection: "column",
        }}>
          <div style={{
            padding:       "5px 12px 4px",
            fontSize:      9,
            color:         "#ef5350",
            letterSpacing: 2,
            textTransform: "uppercase",
            borderBottom:  "1px solid #2a1010",
            flexShrink:    0,
          }}>
            Galactic Core
          </div>

          {menace.activePlanet && (
            <div style={{
              margin:       "10px 12px 2px",
              padding:      "8px 10px",
              background:   "rgba(239,83,80,0.08)",
              border:       "1px solid rgba(239,83,80,0.3)",
              borderRadius: 6,
              flexShrink:   0,
            }}>
              <div style={{ fontSize: 9, color: "#ef5350", letterSpacing: 1, textTransform: "uppercase", marginBottom: 4, opacity: 0.8 }}>
                Menace Planet
              </div>
              <div style={{ fontSize: 13, fontWeight: "bold", color: "#ff8a80" }}>{menace.activePlanet.name}</div>
              {menace.activePlanet.action && (
                <div style={{ fontSize: 10, color: "#c0806a", marginTop: 3 }}>{menace.activePlanet.action}</div>
              )}
            </div>
          )}

          {/* Menace ships — drop targets during combat player_targeting */}
          {menace.activeShips.length > 0 && (
            <div style={{ padding: "4px 8px 6px", borderBottom: "1px solid #2a1010", flexShrink: 0 }}>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                {menace.activeShips.map(ship => {
                  const cs = getCombatState(ship.instanceId);
                  const isActed = menaceActedShips.has(ship.instanceId);
                  const isDropTarget = canInteract("combat")
                    && combatSubPhase === "player_targeting"
                    && !isActed;
                  return (
                    <div
                      key={ship.instanceId}
                      onDragOver={isDropTarget ? (e) => e.preventDefault() : undefined}
                      onDrop={isDropTarget ? (e) => {
                        e.preventDefault();
                        const attackerId = e.dataTransfer.getData("attackerId");
                        if (attackerId) dispatch.onAttackerDropped(attackerId, ship.instanceId);
                        endAttackerDrag();
                      } : undefined}
                      style={{
                        opacity:      isActed ? 0.45 : 1,
                        cursor:       isDropTarget ? "copy" : "default",
                        border:       isDropTarget ? "1px dashed rgba(66,165,245,0.5)" : "1px solid transparent",
                        borderRadius: 8,
                        transition:   "border-color 0.15s",
                      }}
                    >
                      <ShipCard
                        ship={ship}
                        damageCounters={cs.damage}
                        statusTokens={cs.tokens}
                        isLeader={false}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Combat status bar */}
          {phase === GAME_PHASE.COMBAT && (
            <div style={{ padding: "6px 12px", borderBottom: "1px solid #2a1010", flexShrink: 0, background: "rgba(239,83,80,0.05)" }}>
              {combatSubPhase === "player_targeting" && (
                <div style={{ fontSize: 11, color: "#ef5350" }}>Drag one of your ships onto a Menace ship to attack</div>
              )}
              {combatSubPhase === "done" && (
                <div style={{ fontSize: 11, color: "#66bb6a", fontWeight: "bold" }}>Combat Complete</div>
              )}
            </div>
          )}

          {/* Core border — player ships */}
          <div style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0 }}>
            <div style={{
              maxHeight:  openPanel ? 0 : 200,
              overflow:   "hidden",
              opacity:    openPanel ? 0 : 1,
              flexShrink: 0,
              transition: "max-height 0.35s cubic-bezier(0.4,0,0.2,1), opacity 0.2s",
            }}>
            <div style={{ padding: "6px 8px", flexShrink: 0 }}>
              <BorderZone
                {...bz("core")}
                ships={corePlayerShips}
                tappedCards={coreTappedCards}
                onAttackerDragStart={
                  canInteract("combat") && combatSubPhase === "player_targeting"
                    ? (e, ship) => {
                        if (!playerActedShips.has(ship.instanceId)) startAttackerDrag(e, ship);
                      }
                    : undefined
                }
                onDragEnd={endAttackerDrag}
              />
            </div>

            </div>{/* end core shrink wrapper */}

            {/* Panel area */}
            <div style={{ flex: 1, minHeight: 0, position: "relative", overflow: "hidden" }}>

              <div ref={designBayPanelRef} style={{
                position:      "absolute",
                inset:         0,
                display:       "flex",
                flexDirection: "column",
                background:    "#0a0a14",
                borderTop:     "1px solid #1a1a28",
                transform:     openPanel === "design_bay" ? "translateY(0)" : "translateY(100%)",
                opacity:       openPanel === "design_bay" ? 1 : 0,
                pointerEvents: openPanel === "design_bay" ? "auto" : "none",
                transition:    "transform 0.35s cubic-bezier(0.4,0,0.2,1), opacity 0.2s",
              }}>
                <div style={{ display: "flex", justifyContent: "center", padding: "6px 0 2px", flexShrink: 0 }}>
                  <div style={{ width: 36, height: 4, background: "#2a2a3a", borderRadius: 2 }} />
                </div>
                <div style={{ padding: "2px 10px 4px", flexShrink: 0 }}>
                  <span style={{ fontSize: 9, color: "#445", letterSpacing: 2, textTransform: "uppercase" }}>
                    Design Bay{designBayMode === "edit" ? " — EDIT" : ""}
                  </span>
                </div>
                <div style={{ flex: 1, overflowY: "auto", padding: "0 10px 8px", position: "relative" }}>
                  <DesignBay
                    shipDesigns={designs.ships}
                    droneDesigns={designs.drones}
                    subDecks={subDecks}
                    freeRedesignAvailable={freeRedesignAvailable}
                    onAttach={dispatch.attachToDesign}
                    onBuild={designBayMode === "edit" ? (slotIndex) => dispatch.buildShip(slotIndex) : null}
                    onComplete={subPhase === SUB_PHASE.SHIP_DESIGN ? dispatch.exitShipDesign : null}
                    mode={designBayMode}
                    selectedDesignId={selectedDesignId}
                    onDesignSelect={setSelectedDesignId}
                    draggingCardKind={activeDrag?.kind}
                  />
                </div>
              </div>

              <div style={{
                position:      "absolute",
                inset:         0,
                display:       "flex",
                flexDirection: "column",
                background:    "#0a0a14",
                borderTop:     "1px solid #1a1a28",
                transform:     openPanel === "tech_decks" ? "translateY(0)" : "translateY(100%)",
                opacity:       openPanel === "tech_decks" ? 1 : 0,
                pointerEvents: openPanel === "tech_decks" ? "auto" : "none",
                transition:    "transform 0.35s cubic-bezier(0.4,0,0.2,1), opacity 0.2s",
              }}>
                <div style={{ display: "flex", justifyContent: "center", padding: "6px 0 2px", flexShrink: 0 }}>
                  <div style={{ width: 36, height: 4, background: "#2a2a3a", borderRadius: 2 }} />
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 10px 4px", flexShrink: 0 }}>
                  <span style={{ fontSize: 9, color: "#445", letterSpacing: 2, textTransform: "uppercase" }}>Tech Decks</span>
                  <button onClick={() => setOpenPanel(null)} style={{ fontSize: 11, background: "transparent", border: "none", color: "#556", cursor: "pointer", lineHeight: 1 }}>✕</button>
                </div>
                <div style={{ flex: 1, overflowY: "auto", padding: "0 10px 8px" }}>
                  {[
                    { label: "Weapons", count: subDecks.weapons.length },
                    { label: "Modules", count: subDecks.modules.length },
                    { label: "Cores",   count: subDecks.cores.length   },
                  ].map(({ label, count }) => (
                    <div key={label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 11, color: "#778", marginBottom: 6, paddingLeft: 4 }}>
                      <span>{label}</span>
                      <span style={{ color: "#556" }}>{count}</span>
                    </div>
                  ))}
                </div>
              </div>

            </div>

            {/* Shrinks down when a panel opens */}
            <div style={{
              maxHeight:  openPanel ? 0 : 200,
              overflow:   "hidden",
              opacity:    openPanel ? 0 : 1,
              flexShrink: 0,
              transition: "max-height 0.35s cubic-bezier(0.4,0,0.2,1), opacity 0.2s",
            }}>
              {/* Home Region */}
              <div style={{ borderTop: "1px solid #1a1a28", padding: "6px 8px", flexShrink: 0, background: "#0c0c18" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                  <div style={{ fontSize: 9, color: "#445", letterSpacing: 2, textTransform: "uppercase" }}>
                    Home Region
                  </div>
                  {subPhase === SUB_PHASE.SHIP_MOVE && !subPhaseData.shipId && (
                    <span style={{ fontSize: 10, color: "#ffd700" }}>← click a ship to move it</span>
                  )}
                </div>
                <BorderZone
                  {...bz("home")}
                  onShipClick={
                    subPhase === SUB_PHASE.SHIP_MOVE && !subPhaseData.shipId
                      ? (instanceId) => dispatch.enterShipMove(instanceId)
                      : undefined
                  }
                />
              </div>
            </div>

          </div>
        </div>

        {/* ════════════════════════════════════════════════════
            RIGHT COLUMN — Right Wing
            ════════════════════════════════════════════════════ */}
        <div style={{
          gridColumn:     3,
          gridRow:        1,
          background:     "#0a0a14",
          borderLeft:     "1px solid #1a1a28",
          display:        "flex",
          flexDirection:  "column",
          justifyContent: "center",
        }}>
          <div style={{ padding: "6px 4px" }}>
            <div style={{ fontSize: 9, color: "#445", letterSpacing: 2, textTransform: "uppercase", marginBottom: 4, paddingLeft: 6 }}>
              Right Flank
            </div>
            <div style={{ transform: "perspective(800px) rotateY(-12deg)", transformOrigin: "right center" }}>
              <BorderZone {...bz("right")} />
            </div>
          </div>
        </div>

        {/* ════════════════════════════════════════════════════
            BUTTON BAR
            ════════════════════════════════════════════════════ */}
        <div style={{
          gridColumn:    "1 / 4",
          gridRow:       2,
          display:       "flex",
          alignItems:    "center",
          background:    "rgba(8,8,18,0.98)",
          borderTop:     "1px solid rgba(66,165,245,0.25)",
          borderBottom:  "1px solid #1a1a28",
          padding:       "0 8px",
          gap:           8,
        }}>

          <button
            ref={designBayBtnRef}
            onClick={() => {
              if (openPanel === "design_bay") {
                if (subPhase === SUB_PHASE.SHIP_DESIGN) return;
                setOpenPanel(null);
              } else {
                setOpenPanel("design_bay");
              }
            }}
            style={{
              padding:      "3px 10px",
              fontSize:     11,
              background:   openPanel === "design_bay" ? "#1a2a1a" : "transparent",
              border:       `1px solid ${openPanel === "design_bay" ? "#2a5c2a" : "#333"}`,
              borderRadius: 4,
              cursor:       "pointer",
              color:        openPanel === "design_bay" ? "#66bb6a" : "#667",
              flexShrink:   0,
            }}
          >
            Design Bay
          </button>

          <div style={{ flex: 1, display: "flex", justifyContent: "center", alignItems: "center" }}>
            <PhaseButton
              phase={phase}
              subPhase={subPhase}
              combatSubPhase={combatSubPhase}
              onBeginCombat={dispatch.beginCombat}
              onEndRound={dispatch.endRound}
            />
          </div>

          <button
            onClick={() => setOpenPanel(p => p === "tech_decks" ? null : "tech_decks")}
            style={{
              padding:      "3px 10px",
              fontSize:     11,
              background:   openPanel === "tech_decks" ? "#0d1a2e" : "transparent",
              border:       `1px solid ${openPanel === "tech_decks" ? "#1a3a5c" : "#333"}`,
              borderRadius: 4,
              cursor:       "pointer",
              color:        openPanel === "tech_decks" ? "#42a5f5" : "#667",
              flexShrink:   0,
            }}
          >
            Decks
          </button>
        </div>

        {/* ════════════════════════════════════════════════════
            HAND AREA
            ════════════════════════════════════════════════════ */}
        <div style={{
          gridColumn:     "1 / 4",
          gridRow:        3,
          background:     "rgba(10,10,20,0.92)",
          backdropFilter: "blur(8px)",
          display:        "flex",
          overflow:       "hidden",
        }}>

          <div style={{
            flex:          1,
            padding:       "6px 8px",
            overflowY:     "auto",
            display:       "flex",
            flexDirection: "column",
            gap:           6,
          }}>
            {inPlacementPhase && (
              <>
                <div style={{ fontSize: 9, color: "#445", letterSpacing: 2, textTransform: "uppercase", flexShrink: 0 }}>
                  Place Planets
                  <span style={{ color: "#556", marginLeft: 6, textTransform: "none", letterSpacing: 0 }}>— drag to a border</span>
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", overflowY: "auto" }}>
                  {planetHand.map(planet => {
                    const isDragging = activeDrag?.kind === DRAG_KIND.PLANET && activeDrag.instanceId === planet.instanceId;
                    return (
                      <div
                        key={planet.instanceId}
                        draggable={canInteract("hand")}
                        onDragStart={canInteract("hand") ? (e) => startDrag(e, DRAG_KIND.PLANET, planet.instanceId) : undefined}
                        onDragEnd={endDrag}
                        style={{
                          cursor:  canInteract("hand") ? "grab" : "default",
                          opacity: isDragging ? 0.45 : 1,
                          flexShrink: 0,
                        }}
                      >
                        <PlanetCard planet={planet} />
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          {openPanel === "design_bay" && designBayMode === "edit" && selectedDesignId !== null && (
            <div ref={designBayHandRef} style={{
              flex:          1,
              borderLeft:    "1px solid #1a1a28",
              padding:       "6px 8px",
              overflowY:     "auto",
              display:       "flex",
              flexDirection: "column",
              gap:           6,
            }}>
              {[
                { label: "WEAPONS", cards: subDecks.weapons },
                { label: "MODULES", cards: subDecks.modules },
                { label: "CORES",   cards: subDecks.cores   },
              ].map(({ label, cards }) => (
                <div key={label}>
                  <div style={{ fontSize: 9, color: "#556", letterSpacing: 1, marginBottom: 3 }}>{label}</div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                    {cards.map(card => (
                      <div
                        key={card.instanceId}
                        draggable
                        onDragStart={(e) => startDrag(e, card.kind, card.instanceId)}
                        onDragEnd={endDrag}
                        style={{
                          padding:      "2px 8px",
                          fontSize:     11,
                          background:   "rgba(30,50,30,0.5)",
                          border:       "1px solid #336633",
                          borderRadius: 3,
                          cursor:       "grab",
                          color:        "#99cc99",
                          userSelect:   "none",
                        }}
                      >
                        {card.name}
                      </div>
                    ))}
                    {cards.length === 0 && (
                      <span style={{ fontSize: 10, color: "#334" }}>None available</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ════════════════════════════════════════════════════
            OVERLAY BANNER
            ════════════════════════════════════════════════════ */}
        <CombatLog log={phase === GAME_PHASE.COMBAT ? combatLog : null} />

      </div>{/* end main grid */}

      {/* ── Ship Move modal ──────────────────────────────────── */}
      <ShipMoveModal
        open={subPhase === SUB_PHASE.SHIP_MOVE && !!subPhaseData.shipId}
        shipName={movingShipName}
        borders={ALL_BORDERS}
        onConfirm={dispatch.confirmShipMove}
        onCancel={dispatch.cancelShipMove}
      />

      {/* Animation overlay */}
      <AnimationLayer
        depletionAnim={depletionAnim}
        conditionTriggerAnim={conditionTriggerAnim}
        systemZoomAnim={systemZoomAnim}
        autoplayAnim={autoplayAnim}
      />

      {/* Politics modal */}
      <PoliticsModal card={null} onPlay={() => {}} onPass={() => {}} />

      {/* ── Drag targeting line — tracks mouse while dragging attacker ─── */}
      {draggingAttacker && mousePos && (
        <svg style={{ position: "fixed", inset: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: Z_LAYERS.TARGETING_LINE }}>
          <line
            x1={draggingAttacker.rect.left + draggingAttacker.rect.width  / 2}
            y1={draggingAttacker.rect.top  + draggingAttacker.rect.height / 2}
            x2={mousePos.x}
            y2={mousePos.y}
            stroke="#ef5350" strokeDasharray="6 3" strokeWidth="1.5" opacity="0.8"
          />
        </svg>
      )}

      {/* ── Static targeting line (pending actions) ─── */}
      <TargetingLineOverlay pendingActions={pendingActions} />

    </div>
    </ShipRefProvider>
  );
}
