import { useState, useCallback } from "react";
import { RED, KEYWORD_COLORS, Z_LAYERS } from "../engine/constants.js";

const GLOBAL_KEYFRAMES = `@keyframes dashFlow { to { stroke-dashoffset: -14; } }`;

// ── CardFlyAnim ───────────────────────────────────────────────
// variant="deplete" (default): red ghost flies from→to, then ✕ impact at destination.
//   Used for structure depletion / card-cancel animations.
// variant="condition": ghost flies from hand to system and fades out on arrival — no ✕,
//   communicating "this hand card hits your system" without animating the system card itself.
export function CardFlyAnim({ anim, zIndex, kfPrefix, variant = "deplete" }) {
  if (!anim) return null;
  const { from, to, phase } = anim;
  const dx = Math.round(from.left - to.left);
  const dy = Math.round(from.top  - to.top);

  if (variant === "condition") {
    const kf = `@keyframes ${kfPrefix}Fly{from{transform:translate(${dx}px,${dy}px);opacity:1}to{transform:translate(0,0);opacity:0}}`;
    return (
      <div style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex }}>
        <style>{kf}</style>
        <div style={{ position: "absolute", left: to.left, top: to.top, width: to.width, height: to.height, background: `${RED}55`, border: `2px solid ${RED}cc`, borderRadius: 8, animation: `${kfPrefix}Fly 0.45s ease-in forwards` }} />
      </div>
    );
  }

  // "deplete" variant: fly then ✕ impact
  const kf = phase === "fly"
    ? `@keyframes ${kfPrefix}Fly{from{transform:translate(${dx}px,${dy}px);opacity:1}to{transform:translate(0,0);opacity:0.9}}`
    : `@keyframes ${kfPrefix}X{0%{transform:scale(0.4);opacity:1}60%{transform:scale(1.15);opacity:1}100%{transform:scale(1);opacity:0}}`;
  return (
    <div style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex }}>
      <style>{kf}</style>
      {phase === "fly" && (
        <div style={{ position: "absolute", left: to.left, top: to.top, width: to.width, height: to.height, background: `${RED}88`, border: `2px solid ${RED}`, borderRadius: 8, animation: `${kfPrefix}Fly 0.35s ease forwards` }} />
      )}
      {phase === "impact" && (
        <div style={{ position: "absolute", left: to.left, top: to.top, width: to.width, height: to.height, display: "flex", alignItems: "center", justifyContent: "center", animation: `${kfPrefix}X 0.55s ease forwards` }}>
          <span style={{ fontSize: Math.min(to.width, to.height) * 0.85, fontWeight: 900, color: RED, lineHeight: 1, userSelect: "none" }}>✕</span>
        </div>
      )}
    </div>
  );
}

// ── AutoplayAnim ──────────────────────────────────────────────
// A condition card that auto-fires on activation (e.g. Riot) slides from its hand
// position up to the play area, as if the game played it on the player's behalf.
// from / to are plain { left, top, width, height } rects.
export function AutoplayAnim({ anim }) {
  if (!anim) return null;
  const { from, to } = anim;
  const dx = Math.round(from.left - to.left);
  const dy = Math.round(from.top  - to.top);
  // Slide from hand (offset) to play-area center, then fade out
  const kf = `@keyframes _apFly{` +
    `0%{transform:translate(${dx}px,${dy}px);opacity:1}` +
    `75%{transform:translate(0,0);opacity:1}` +
    `100%{transform:translate(0,0);opacity:0}` +
  `}`;
  return (
    <div style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 9997 /* no Z_LAYERS entry — between ANIMATIONS and OVERLAY */ }}>
      <style>{kf}</style>
      <div style={{
        position: "absolute",
        left: to.left, top: to.top, width: to.width, height: to.height,
        background: `${RED}44`,
        border: `2px solid ${RED}`,
        borderRadius: 8,
        boxShadow: `0 0 24px ${RED}88`,
        animation: "_apFly 0.6s ease-out forwards",
      }} />
    </div>
  );
}

// ── SystemZoomAnim ────────────────────────────────────────────
// Renders a colored frame at the system card's DOMRect that scales outward
// and fades, giving a "zoom in on this system" feel when activating/building/maintaining.
export function SystemZoomAnim({ anim }) {
  if (!anim) return null;
  const { rect, color } = anim;
  const kf = `@keyframes _szoom{from{transform:scale(1);opacity:1}to{transform:scale(4.5);opacity:0}}`;
  return (
    <div style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: Z_LAYERS.ANIMATIONS }}>
      <style>{kf}</style>
      <div style={{
        position: "absolute",
        left: rect.left, top: rect.top, width: rect.width, height: rect.height,
        border: `3px solid ${color}`,
        boxShadow: `0 0 24px ${color}66, inset 0 0 16px ${color}22`,
        borderRadius: 8,
        transformOrigin: "center center",
        animation: "_szoom 0.5s ease-out forwards",
      }} />
    </div>
  );
}

// ── AnimationLayer ────────────────────────────────────────────
// Single mount point for all active animations. Render once at the root.
export function AnimationLayer({ depletionAnim, conditionTriggerAnim, systemZoomAnim, autoplayAnim }) {
  return (
    <>
      <style>{GLOBAL_KEYFRAMES}</style>
      <SystemZoomAnim anim={systemZoomAnim} />
      {/* Autoplay: condition card slides from hand to play area (e.g. Riot auto-firing) */}
      <AutoplayAnim anim={autoplayAnim} />
      {/* Condition auto-trigger: card ghost flies from hand to system and fades — no ✕ */}
      <CardFlyAnim anim={conditionTriggerAnim} zIndex={9998 /* no Z_LAYERS entry */} kfPrefix="_ct" variant="condition" />
      {/* Depletion / cancel: card ghost flies to target then shows ✕ */}
      <CardFlyAnim anim={depletionAnim} zIndex={Z_LAYERS.OVERLAY} kfPrefix="_dep" />
    </>
  );
}

// ── useAnimations ─────────────────────────────────────────────
// Manages all animation state. Returns stable trigger functions and current state.
// Pass the state values to <AnimationLayer /> for rendering.
//
// Available triggers:
//   triggerDepletion(from, to)          — card flies from→to then shows ✕ impact
//   triggerCondition(from, to)          — card flies from hand to system and fades (no ✕)
//   triggerSystemZoom(rect, color)      — system card frame expands outward (zoomToCard)
//   triggerAutoplay(fromRect, areaEl)   — autoplayCard: condition slides from hand to play area center
export function useAnimations() {
  const [depletionAnim,        setDepletionAnim]        = useState(null);
  const [conditionTriggerAnim, setConditionTriggerAnim] = useState(null);
  const [systemZoomAnim,       setSystemZoomAnim]       = useState(null);
  const [autoplayAnim,         setAutoplayAnim]         = useState(null);

  // Depletion / card-cancel: fly phase then ✕ impact
  const triggerDepletion = useCallback((from, to) => {
    setDepletionAnim({ from, to, phase: "fly" });
    setTimeout(() => setDepletionAnim(p => p ? { ...p, phase: "impact" } : null), 350);
    setTimeout(() => setDepletionAnim(null), 900);
  }, []);

  // Condition auto-trigger: fly from hand card position to system card, fade out on arrival
  const triggerCondition = useCallback((from, to) => {
    setConditionTriggerAnim({ from, to });
    setTimeout(() => setConditionTriggerAnim(null), 500);
  }, []);

  // zoomToCard: system card frame expands toward screen when a mode action fires on it
  const triggerSystemZoom = useCallback((rect, color) => {
    setSystemZoomAnim({ rect, color });
    setTimeout(() => setSystemZoomAnim(null), 520);
  }, []);

  // autoplayCard: condition card slides from its hand position to the center of the play area,
  // as if the game played it automatically.
  // fromRect — DOMRect of the card in the hand.
  // areaEl   — the play area DOM element (used to compute center destination).
  const triggerAutoplay = useCallback((fromRect, areaEl) => {
    if (!areaEl) return;
    const area = areaEl.getBoundingClientRect();
    // Center the card ghost in the play area
    const to = {
      left:   area.left + area.width  / 2 - fromRect.width  / 2,
      top:    area.top  + area.height / 2 - fromRect.height / 2,
      width:  fromRect.width,
      height: fromRect.height,
    };
    setAutoplayAnim({ from: fromRect, to });
    setTimeout(() => setAutoplayAnim(null), 650);
  }, []);

  return {
    // State (pass to AnimationLayer)
    depletionAnim,
    conditionTriggerAnim,
    systemZoomAnim,
    autoplayAnim,
    // Triggers
    triggerDepletion,
    triggerCondition,
    triggerSystemZoom,
    triggerAutoplay,
  };
}
