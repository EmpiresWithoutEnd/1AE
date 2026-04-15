import { useRef } from "react";

// Engine
import { GAME_PHASE, ALL_BORDERS }        from "./engine/constants.js";
import { createZoneManager }               from "./engine/ZoneManager.js";
import { createEventBus }                  from "./engine/EventBus.js";
import { createLifecycleManager }          from "./engine/LifecycleManager.js";

// Hooks
import { useGameState }                    from "./hooks/useGameState.js";

// Components
import { AnimationLayer, useAnimations }   from "./components/Animations.jsx";
import { BorderZone }                      from "./components/BorderZone.jsx";
import { DesignBay }                       from "./components/DesignBay.jsx";
import { MenacePanel }                     from "./components/MenacePanel.jsx";
import { PoliticsModal }                   from "./components/PoliticsModal.jsx";

// ============================================================
// MAIN APP — v2 shell
// ============================================================

export default function StarEmpire() {
  const { phase, roundNumber, vp, borders, designs, menace, dispatch } = useGameState();
  const { autoplayAnim, depletionAnim, conditionTriggerAnim, systemZoomAnim } = useAnimations();

  // Placeholder until game loop is wired up
  if (phase === "splash") {
    return (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100vh", background: "#0d0d1a", color: "#e0e0e0", fontFamily: "sans-serif" }}>
        <h1 style={{ fontSize: 32, marginBottom: 8 }}>Single Action Empires</h1>
        <p style={{ color: "#888", marginBottom: 32 }}>v2 — under construction</p>
        <button
          onClick={() => {}}
          style={{ padding: "10px 32px", fontSize: 16, background: "#42a5f5", border: "none", borderRadius: 8, cursor: "pointer", color: "#fff" }}
        >
          Begin
        </button>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100vh", background: "#0d0d1a", color: "#e0e0e0", fontFamily: "sans-serif" }}>

      {/* Header */}
      <div style={{ padding: "8px 16px", borderBottom: "1px solid #333", display: "flex", gap: 24, alignItems: "center" }}>
        <span style={{ fontWeight: "bold" }}>Single Action Empires</span>
        <span style={{ color: "#aaa", fontSize: 12 }}>Round {roundNumber}</span>
        <span style={{ color: "#ffd700", fontSize: 12 }}>VP: {vp}</span>
        <span style={{ color: "#888", fontSize: 12, marginLeft: "auto" }}>{phase.replace(/_/g, " ").toUpperCase()}</span>
      </div>

      {/* Main layout */}
      <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>

        {/* Borders */}
        <div style={{ flex: 1, padding: 12, overflowY: "auto" }}>
          {ALL_BORDERS.map(border => (
            <BorderZone
              key={border}
              border={border}
              planets={borders[border]?.planets ?? []}
              ships={borders[border]?.ships ?? []}
              flagship={borders[border]?.flagship ?? null}
            />
          ))}
        </div>

        {/* Right panel: Design Bay + Menace */}
        <div style={{ width: 260, borderLeft: "1px solid #333", padding: 12, overflowY: "auto", display: "flex", flexDirection: "column", gap: 12 }}>
          <DesignBay
            shipDesigns={designs.ships}
            droneDesigns={designs.drones}
          />
          <MenacePanel
            menaceDeck={menace.deck}
            activeShips={menace.activeShips}
            activePlanet={menace.activePlanet}
          />
        </div>
      </div>

      {/* Animation overlay */}
      <AnimationLayer
        depletionAnim={depletionAnim}
        conditionTriggerAnim={conditionTriggerAnim}
        systemZoomAnim={systemZoomAnim}
        autoplayAnim={autoplayAnim}
      />

      {/* Politics modal (renders nothing when card is null) */}
      <PoliticsModal card={null} onPlay={() => {}} onPass={() => {}} />
    </div>
  );
}
