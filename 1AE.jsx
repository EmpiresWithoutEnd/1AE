import { useState, useCallback, useRef, useEffect, useMemo } from "react";

// Engine
import { TIMING, RARITY_COPIES, RARITY_COLORS, GAME_PHASE, ROUND_PHASE, MONO, GOLD, KEYWORD_COLORS, MK_ROMAN, TECH_DECK_TYPES, TECH_DECK_BLOCK } from "./engine/constants.js";
import { resolveCardEffects } from "./engine/cardEffectResolver.js";
import { shuffleInPlace, drawAndReshuffle, setDragImageToCursor } from "./engine/utils.js";
import { createZoneManager } from "./engine/ZoneManager.js";
import { createEventBus }    from "./engine/EventBus.js";
import { createLifecycleManager } from "./engine/LifecycleManager.js";
import {
  GRID_STEP,
  empireGridZone, parseEmpireGridZone,
  systemSlotZone, featureSlotZone, conditionSlotZone, captureTokenZone,
  shipSlotZone, shipCoreSlotZone,
  parseSystemSlotZone, parseFeatureSlotZone, parseConditionSlotZone,
  findNextConditionSlot,
} from "./engine/zones.js";

// Cards
import {
  CARD_DEFS, CARD_EFFECTS, DRAFT_SECTIONS,
  createCardInstance, resetUid, cardSlotType,
} from "./cards/index.js";

// Components
import { CardViewerContext }  from "./components/CardViewerContext.js";
import { CardView }           from "./components/CardView.jsx";
import { ActionCardView }     from "./components/ActionCardView.jsx";
import { DrawKeepModal }      from "./components/DrawKeepModal.jsx";
import { CollectionPanel }    from "./components/CollectionPanel.jsx";
import { SystemCard }         from "./components/SystemCard.jsx";
import { BuildPanel }         from "./components/BuildPanel.jsx";
import { ShipBuildPanel }     from "./components/ShipBuildPanel.jsx";
import { DeckWidget }         from "./components/DeckWidget.jsx";
import { CardDetailOverlay }  from "./components/CardDetailOverlay.jsx";
import { FleetPanel }         from "./components/FleetPanel.jsx";
import { BuildQueuePanel }    from "./components/BuildQueuePanel.jsx";
import { Sidebar }            from "./components/Sidebar.jsx";
import { AnimationLayer, useAnimations } from "./components/Animations.jsx";
import { SplashScreen }           from "./components/SplashScreen.jsx";
import { DraftPhase }             from "./components/DraftPhase.jsx";
import { SystemDetailsPanel }     from "./components/SystemDetailsPanel.jsx";
import { DesignUnlockedOverlay }  from "./components/DesignUnlockedOverlay.jsx";

// ============================================================
// MAIN APP
// ============================================================

export default function StarEmpire() {
  const [phase, setPhase] = useState(GAME_PHASE.SPLASH);
  const [eventLog, setEventLog] = useState([]);
  const [zoneSnapshot, setZoneSnapshot] = useState({});
  const [inspectedZone, setInspectedZone] = useState(null);
  const logEndRef = useRef(null);

  // Global card viewer
  const [viewedCard, setViewedCard] = useState(null);

  // Draft
  const [draftState, setDraftState] = useState({});
  const [activeSection, setActiveSection] = useState(null);

  // Play phase
  const [draggingId, setDraggingId] = useState(null);
  const [dropHover, setDropHover] = useState(false);
  const {
    depletionAnim, conditionTriggerAnim, systemZoomAnim, autoplayAnim,
    triggerDepletion, triggerSystemZoom, triggerAutoplay,
  } = useAnimations();
  const [pendingActivationId, setPendingActivationId] = useState(null);   // deferred Activate emit after re-render
  const cardRefs       = useRef(new Map()); // instanceId → DOM element, for animation positioning
  const systemCardRefs = useRef(new Map()); // systemInstanceId → DOM element, for condition-trigger animation
  const playAreaRef    = useRef(null);      // play area DOM element, for autoplay animation destination

  // Round loop
  const [roundPhase, setRoundPhase] = useState(ROUND_PHASE.ACTION_SELECT);
  const [roundNumber, setRoundNumber] = useState(1);

  // Generic draw-keep modal: null | { effect, offered, selectedId, actionCardId }
  const [drawKeepModal, setDrawKeepModal] = useState(null);
  // System action modal: null | { offered, selectedId, actionCardId }
  const [systemModal, setSystemModal] = useState(null);
  // Fleet sub-action modal: null | { offered, selectedId, actionCardId }
  const [fleetSubModal, setFleetSubModal] = useState(null);
  // Ship picker modal: null | { ships, selectedId }
  const [shipPickModal, setShipPickModal] = useState(null);
  // Ship design build screen: null | shipInstanceId
  const [designShipId, setDesignShipId] = useState(null);
  const designShipIdRef = useRef(null);

  // Collection panels
  const [collectionOpen, setCollectionOpen] = useState(false);
  const [coreOpen, setCoreOpen] = useState(false);
  const [structureOpen, setStructureOpen] = useState(false);
  const [fleetOpen, setFleetOpen] = useState(false);
  const [reservesOpen, setReservesOpen] = useState(false);
  // null = closed, "view" = read-only (DeckWidget click), "edit" = full editing (Fleet → Shipyard)
  const [buildQueueMode, setBuildQueueMode] = useState(null);

  // Ordered list of ship defIds in the build queue
  const [buildQueue, setBuildQueue] = useState([]);
  // Build points accumulated toward the front-of-queue ship
  const [buildProgress, setBuildProgress] = useState(0);
  // Set of all ship defIds that have been unlocked (via start or Tech Action)
  const [unlockedDesigns, setUnlockedDesigns] = useState(new Set());
  // null | defId — shows the "Design Unlocked" overlay after a Tech Action ship pick
  const [unlockedCardModal, setUnlockedCardModal] = useState(null);

  // Refs so applyBuildPoints always reads current values without stale closures
  const buildQueueRef    = useRef([]);
  const buildProgressRef = useRef(0);

  // Selected system for structure panel (instanceId | null)
  const [selectedSystem, setSelectedSystem] = useState(null);

  // Active activation sequence: systemInstanceId | null
  const [activationSystemId, setActivationSystemId] = useState(null);

  // Pending sub-action awaiting target selection
  // null | { type: "activate"|"build"|"maintenance", subActionCardId, targetSystemId? }
  const [pendingSubAction, setPendingSubAction] = useState(null);

  const zmRef  = useRef(null);
  const ebRef  = useRef(null);
  const lmRef  = useRef(null);
  const handScrollRef = useRef(null);

  // Tracks current MK level per base ship: { corvette: 1, destroyer: 2, ... }
  // Mutated in place — never stale, no sync needed.
  const shipMkLevelsRef = useRef({});

  // Keep refs in sync with state
  useEffect(() => { buildQueueRef.current    = buildQueue;    }, [buildQueue]);
  useEffect(() => { buildProgressRef.current = buildProgress; }, [buildProgress]);

  // Track scroll position for arrow dimming
  const [handScrollPos, setHandScrollPos] = useState({ atStart: true, atEnd: true });

  // Derived from zoneSnapshot — single source of truth
  const actionHand    = zoneSnapshot["ActionHand:p0"] || [];
  const playedCard    = (zoneSnapshot["PlayArea:p0"] || [])[0] ?? null;
  const allHand       = zoneSnapshot["Hand:p0"] || [];
  const handModules   = allHand.filter(c => CARD_DEFS[c.defId]?.keywords.includes("Module"));
  const handCores     = allHand.filter(c => CARD_DEFS[c.defId]?.keywords.includes("Core"));
  const handStructures = allHand.filter(c => CARD_DEFS[c.defId]?.keywords.includes("Structure"));

  useEffect(() => { logEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [eventLog]);

  // ── Deferred Activate emit (runs after cards are rendered in ActionHand) ──
  // Emitting here (post-render) means condition card DOM rects are real,
  // so the fly animation can go from the card's actual hand position to the play area.
  //
  // Sequence for auto-firing conditions (Riot, Insurrection):
  //   t=0       eb.emit fires synchronously — effects apply immediately in ZoneManager
  //             (condDamage spawned, Riot moved to Destroyed), but zoneSnapshot not yet refreshed
  //             so the card stays visible in the DOM for the whole animation window.
  //   t=500ms   autoplay animation starts — card ghost slides to play area over 600ms
  //   t=1100ms  animation ends; 500ms pause so the player can read what happened
  //   t=1600ms  refreshLog() — zoneSnapshot updates, card disappears, new condition appears on system
  //
  //   Multiple conditions (e.g. Riot + Insurrection both fire) are animated sequentially;
  //   each starts 650ms after the previous one, and refreshLog fires after the last one settles.
  useEffect(() => {
    if (!pendingActivationId) return;
    const zm = zmRef.current; const eb = ebRef.current;
    if (!zm || !eb) return;

    const isCondition = id => CARD_DEFS[zm.getCard(id)?.defId]?.keywords.includes("Condition");
    const condsBefore = zm.getZoneIds("ActionHand:p0").filter(isCondition);

    // Emit Activate — Riot/Insurrection REACT listeners fire synchronously here,
    // moving those cards to Destroyed and spawning their effects in ZoneManager.
    const sysCard = zm.getCard(pendingActivationId);
    eb.emit({ keywords: ["Activate"], description: `Activating ${CARD_DEFS[sysCard?.defId]?.name ?? "system"}`, systemInstanceId: pendingActivationId });

    // Which conditions fired? (moved out of ActionHand during the emit)
    const condsAfter = new Set(zm.getZoneIds("ActionHand:p0").filter(isCondition));
    const firedIds   = condsBefore.filter(id => !condsAfter.has(id));

    // Capture DOM rects NOW — cards are still in DOM because zoneSnapshot hasn't refreshed.
    const firedRects = firedIds
      .map(id => cardRefs.current.get(id)?.getBoundingClientRect())
      .filter(Boolean);

    // Clear pending state so this effect doesn't re-run.
    setPendingActivationId(null);

    if (firedRects.length === 0) {
      // Nothing auto-fired — update UI immediately.
      refreshLog();
      return;
    }

    // Animate each fired condition sequentially:
    //   500ms pre-delay, then 650ms per card (600ms fly + 50ms buffer between cards).
    firedRects.forEach((rect, i) => {
      setTimeout(() => triggerAutoplay(rect, playAreaRef.current), 500 + i * 650);
    });

    // Refresh the UI as soon as the last animation lands.
    const refreshDelay = 500 + firedRects.length * 650;
    setTimeout(() => refreshLog(), refreshDelay);
  }, [pendingActivationId, triggerAutoplay]); // refreshLog omitted: stable useCallback(()=>{}, []) — safe

  // Scroll hand to the far left whenever a system activation begins so that
  // conditions (loaded first) are immediately visible rather than hidden behind structures.
  useEffect(() => {
    if (activationSystemId && handScrollRef.current) {
      handScrollRef.current.scrollLeft = 0;
    }
  }, [activationSystemId]);

  useEffect(() => {
    const el = handScrollRef.current;
    if (!el) return;
    const update = () => setHandScrollPos({ atStart: el.scrollLeft <= 0, atEnd: el.scrollLeft + el.clientWidth >= el.scrollWidth - 1 });
    update();
    el.addEventListener("scroll", update);
    return () => el.removeEventListener("scroll", update);
  }, [actionHand]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") {
        setPendingSubAction(prev => {
          if (prev) {
            const zm = zmRef.current; const eb = ebRef.current;
            if (zm && eb) {
              zm.moveCard(prev.subActionCardId, "ActionDeck:system:p0:Discard");
              eb.emit({ keywords: ["Discard"], description: `${prev.type} cancelled` });
            }
          }
          return null;
        });
        setSelectedSystem(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const refreshLog = useCallback(() => {
    if (ebRef.current) setEventLog(ebRef.current.getLog());
    if (zmRef.current) setZoneSnapshot(zmRef.current.snapshot());
  }, []);

  // ── Start game (draft phase) ─────────────────────────────────
  const startGame = useCallback(() => {
    resetUid();
    const zm = createZoneManager();
    const eb = createEventBus();
    const lm = createLifecycleManager(eb, zm);
    zm.onMove(lm.onCardMoved);
    zmRef.current = zm; ebRef.current = eb; lmRef.current = lm;

    eb.emit({ keywords: ["GameInit"], description: "Game initialized" });

    // Seed TechDeck: Modules, Cores, Ships, Leaders, Politics, Victory only.
    // TECH_DECK_TYPES / TECH_DECK_BLOCK come from engine/constants.js.
    for (const [defId, def] of Object.entries(CARD_DEFS)) {
      const copies = RARITY_COPIES[def.rarity] ?? 0;
      if (copies === 0 || def.duplicate) continue;
      if (!def.keywords.some(k => TECH_DECK_TYPES.has(k))) continue;
      if (def.keywords.some(k => TECH_DECK_BLOCK.has(k))) continue;
      for (let i = 0; i < copies; i++) zm.addCard(createCardInstance(defId), "TechDeck");
    }
    zm.shuffle("TechDeck");
    eb.emit({ keywords: ["GameInit"], description: `TechDeck seeded: ${zm.getZoneIds("TechDeck").length} cards` });

    const newDraft = {};
    for (const section of DRAFT_SECTIONS) {
      for (const defId of section.cardDefs) zm.addCard(createCardInstance(defId), section.deckId);
      zm.shuffle(section.deckId);
      const effectiveDraw = Math.max(1, 3 + (section.drawMod || 0));
      const effectiveKeep = Math.max(1, Math.min(effectiveDraw, 1 + (section.keepMod || 0)));
      const drawnIds = zm.getZoneIds(section.deckId).slice(0, effectiveDraw);
      const offeredZone = `Offered:${section.id}`;
      for (const id of drawnIds) zm.moveCard(id, offeredZone);
      eb.emit({ keywords: ["DrawKeep", "Draw"], description: `${section.label}: Draw ${effectiveDraw}, keep ${effectiveKeep}` });
      newDraft[section.id] = { offered: zm.getZone(offeredZone), selected: new Set(), keepCount: effectiveKeep, sourceDeck: section.deckId, offeredZone };
    }

    setDraftState(newDraft);
    setActiveSection(DRAFT_SECTIONS[0].id);
    setPhase(GAME_PHASE.DRAFT);
    setEventLog(eb.getLog());
    setZoneSnapshot(zm.snapshot());
  }, []);

  // ── Draft toggle ─────────────────────────────────────────────
  const toggleCard = useCallback((sectionId, instanceId) => {
    setDraftState((prev) => {
      const s = prev[sectionId]; if (!s) return prev;
      const next = new Set(s.selected);
      if (next.has(instanceId)) next.delete(instanceId);
      else if (next.size < s.keepCount) next.add(instanceId);
      return { ...prev, [sectionId]: { ...s, selected: next } };
    });
  }, []);

  const allComplete = useMemo(() =>
    DRAFT_SECTIONS.every((s) => { const ds = draftState[s.id]; return ds && ds.selected.size === ds.keepCount; }),
  [draftState]);

  // ── Finalize draft → enter play phase ────────────────────────
  const finalizeDraft = useCallback(() => {
    const zm = zmRef.current; const eb = ebRef.current;
    if (!zm || !eb) return;

    for (const section of DRAFT_SECTIONS) {
      const ds = draftState[section.id]; if (!ds) continue;
      for (const id of ds.selected) {
        zm.moveCard(id, "Hand:p0");
        const kept = zm.getCard(id);
        eb.emit({ keywords: ["CardAcquired", "CardMoved"], description: `Drafted ${CARD_DEFS[kept.defId].name}` });
        if (section.doubleKeep) {
          const copy = createCardInstance(kept.defId);
          zm.addCard(copy, "Hand:p0");
          eb.emit({ keywords: ["CardAcquired"], description: `Duplicate copy of ${CARD_DEFS[kept.defId].name} added` });
        }
      }
      for (const c of ds.offered) {
        if (!ds.selected.has(c.instanceId)) {
          zm.moveCard(c.instanceId, `${ds.sourceDeck}:Discard`);
          eb.emit({ keywords: ["Discard", "CardMoved"], description: `Returned ${CARD_DEFS[c.defId].name}` });
        }
      }
    }

    // Seed System sub-action deck
    for (const defId of ["subActivate", "subMaintenance", "subBuild"])
      zm.addCard(createCardInstance(defId), "ActionDeck:system:p0");
    zm.shuffle("ActionDeck:system:p0");
    eb.emit({ keywords: ["GameInit"], description: "System action deck seeded" });

    // Starting action hand
    for (const defId of ["actionTech", "actionFleet", "actionSystem", "resilienceCard"])
      zm.addCard(createCardInstance(defId), "ActionHand:p0");

    // Create starting fleet — 1 of each ship type in Reserves
    const shipDefs = ["corvette", "frigate", "destroyer"];
    const shipInstances = shipDefs.map(defId => {
      const ship = createCardInstance(defId);
      zm.addCard(ship, "Reserves");
      return ship;
    });
    eb.emit({ keywords: ["GameInit"], description: "Starting fleet added to Reserves" });
    // Seed starting designs: MK I for each hull, canonical template instance in "Designs" zone
    shipMkLevelsRef.current = { corvette: 1, frigate: 1, destroyer: 1 };
    setUnlockedDesigns(new Set(shipDefs));
    for (const defId of shipDefs) zm.addCard(createCardInstance(defId), "Designs");
    setBuildQueue([...shipDefs]);
    setBuildProgress(0);

    // Randomly distribute drafted modules/cores into ship slots
    // Build a shuffled list of all available (ship, slotIndex, type) pairs
    const modulePairs = [];
    const corePairs   = [];
    for (const ship of shipInstances) {
      const def = CARD_DEFS[ship.defId];
      for (let n = 0; n < (def.stats?.moduleSlots ?? 0); n++) modulePairs.push({ ship, n });
      for (let n = 0; n < (def.stats?.coreSlots   ?? 0); n++) corePairs.push({ ship, n });
    }
    shuffleInPlace(modulePairs);
    shuffleInPlace(corePairs);

    const handIds = zm.getZoneIds("Hand:p0");
    const moduleIds = handIds.filter(id => CARD_DEFS[zm.getCard(id)?.defId]?.keywords.includes("Module"));
    const coreIds   = handIds.filter(id => CARD_DEFS[zm.getCard(id)?.defId]?.keywords.includes("Core"));

    moduleIds.forEach((id, i) => {
      if (i >= modulePairs.length) return;
      const { ship, n } = modulePairs[i];
      zm.moveCard(id, shipSlotZone(ship.instanceId, n));
      eb.emit({ keywords: ["CardMoved"], description: `${CARD_DEFS[zm.getCard(id).defId].name} → ${CARD_DEFS[ship.defId].name} module slot ${n}` });
    });
    coreIds.forEach((id, i) => {
      if (i >= corePairs.length) return;
      const { ship, n } = corePairs[i];
      zm.moveCard(id, shipCoreSlotZone(ship.instanceId, n));
      eb.emit({ keywords: ["CardMoved"], description: `${CARD_DEFS[zm.getCard(id).defId].name} → ${CARD_DEFS[ship.defId].name} core slot ${n}` });
    });

    eb.emit({ keywords: ["DraftComplete"], description: "Draft complete — entering play phase" });
    eb.emit({ keywords: ["ActionCardsDealt"], description: "Action cards dealt: Tech, Fleet, System, Resilience" });

    // Place Homeworld at grid origin
    const homeworld = createCardInstance("homeworld");
    zm.addCard(homeworld, empireGridZone(0, 0));
    eb.emit({ keywords: ["CardMoved"], description: "Homeworld placed at EmpireGrid:0,0" });

    // Install 4 starter structures (slot 4 left empty)
    ["researchLab", "militaryBase", "fab", "spacedock"].forEach((defId, i) => {
      const s = createCardInstance(defId);
      zm.addCard(s, systemSlotZone(homeworld.instanceId, i));
      eb.emit({ keywords: ["Construct", "CardMoved"], description: `Installed ${CARD_DEFS[defId].name} in Homeworld slot ${i}` });
    });

    // Install Homeworld Resilience feature
    const resilience = createCardInstance("homeworldResilience");
    zm.addCard(resilience, featureSlotZone(homeworld.instanceId, 0));
    eb.emit({ keywords: ["CardMoved"], description: "Homeworld Resilience installed in feature slot 0" });

    // Seed ConditionDeck (all duplicate:true cards)
    for (const [defId, def] of Object.entries(CARD_DEFS)) {
      if (!def.duplicate) continue;
      const copies = RARITY_COPIES[def.rarity] ?? 0;
      for (let i = 0; i < copies; i++) zm.addCard(createCardInstance(defId), "ConditionDeck");
    }
    zm.shuffle("ConditionDeck");
    eb.emit({ keywords: ["GameInit"], description: `ConditionDeck seeded: ${zm.getZoneIds("ConditionDeck").length} cards` });

    eb.emit({ keywords: ["RoundStart"], description: "Round 1 started" });
    setRoundNumber(1);
    setRoundPhase(ROUND_PHASE.ACTION_SELECT);
    setPhase(GAME_PHASE.PLAY);
    setEventLog(eb.getLog());
    setZoneSnapshot(zm.snapshot());
  }, [draftState]);

  // ── Generic DrawKeep resolver ─────────────────────────────────
  const resolveDrawKeep = useCallback((effect, actionCardId) => {
    const zm = zmRef.current; const eb = ebRef.current;
    if (!zm || !eb) return;
    const { offeredZone, drawCount = 3 } = effect;

    if (effect.sourceDeck) {
      drawAndReshuffle(zm, eb, effect.sourceDeck, drawCount, offeredZone);

      if (effect.deduplicateDefs) {
        let redraws = 0; let safety = 20;
        while (safety-- > 0) {
          const offered = zm.getZone(offeredZone);
          const seen = new Map(); let dupId = null;
          for (const c of offered) { if (seen.has(c.defId)) { dupId = c.instanceId; break; } seen.set(c.defId, c.instanceId); }
          if (!dupId) break;
          zm.moveCard(dupId, effect.sourceDeck);
          zm.shuffle(effect.sourceDeck);
          const remaining = zm.getZoneIds(effect.sourceDeck);
          if (!remaining.length) break;
          zm.moveCard(remaining[remaining.length - 1], offeredZone);
          redraws++;
        }
        if (redraws > 0) eb.emit({ keywords: ["Draw"], description: `Redrew ${redraws} duplicate${redraws > 1 ? "s" : ""} from ${effect.sourceDeck}` });
      }
    } else if (effect.spawnDefs) {
      for (const defId of effect.spawnDefs) zm.addCard(createCardInstance(defId), offeredZone);
    } else if (effect.sourceConditionSlots) {
      const czones = Object.keys(zm.snapshot()).filter(z => parseConditionSlotZone(z, effect.sourceConditionSlots) !== null);
      for (const zone of czones) {
        const cards = zm.getZone(zone);
        if (cards.length > 0) zm.moveCard(cards[0].instanceId, offeredZone);
      }
    }

    eb.emit({ keywords: ["DrawKeep", "Draw"], description: `${effect.title ?? "Draw"}: keep ${effect.keepCount ?? 1}` });
    const offered = zm.getZone(offeredZone);
    setDrawKeepModal({ effect, offered, selectedId: null, actionCardId });
    refreshLog();
  }, [refreshLog]);

  // ── Unlock a ship design ─────────────────────────────────────
  const unlockShipDesign = useCallback((keptDefId) => {
    const eb = ebRef.current;
    if (!eb) return null;

    const baseDefId = keptDefId.replace(/_mk\d+$/, "");
    const baseDef   = CARD_DEFS[baseDefId];
    if (!baseDef) return null;

    // Read current MK level directly — shipMkLevelsRef is mutated in place, never stale
    const currentMk = shipMkLevelsRef.current[baseDefId] ?? 0;
    const nextMk    = currentMk + 1;
    const newDefId  = nextMk === 1 ? baseDefId : `${baseDefId}_mk${nextMk}`;
    const mkLabel   = `MK${MK_ROMAN[nextMk - 1] ?? nextMk}`;

    // Generate the MKII+ def if it doesn't exist yet
    if (!CARD_DEFS[newDefId]) {
      const bonus = nextMk - 1;
      const mods  = baseDef.stats.moduleSlots + bonus;
      const cores = baseDef.stats.coreSlots   + bonus;
      CARD_DEFS[newDefId] = {
        ...baseDef,
        id: newDefId,
        name: `${baseDef.name} ${mkLabel}`,
        topTags: [mkLabel],
        bottomAbilities: [
          `${mods} Module Slot${mods  !== 1 ? "s" : ""}`,
          `${cores} Core Slot${cores !== 1 ? "s" : ""}`,
        ],
        stats: {
          ...baseDef.stats,
          speed:       (baseDef.stats.speed ?? 0) + bonus,
          moduleSlots: mods,
          coreSlots:   cores,
          buildCost:   (baseDef.stats.buildCost ?? 1) + bonus,
        },
      };
    }

    shipMkLevelsRef.current[baseDefId] = nextMk;
    setUnlockedDesigns(prev => new Set(prev).add(newDefId));
    // Add a canonical template instance to the Designs zone so Fleet → Design can find it
    const zm = zmRef.current;
    if (zm) zm.addCard(createCardInstance(newDefId), "Designs");
    eb.emit({ keywords: ["ShipUnlocked"], description: `${CARD_DEFS[newDefId].name} design unlocked — build via Shipyard` });
    return newDefId;
  }, []);

  // ── Confirm draw-keep selection ───────────────────────────────
  const confirmDrawKeep = useCallback((directId) => {
    const sid = directId ?? drawKeepModal?.selectedId;
    if (!sid || !drawKeepModal) return;
    const zm = zmRef.current; const eb = ebRef.current;
    if (!zm || !eb) return;
    const { effect, offered, actionCardId } = drawKeepModal;

    const keptDefId = zm.getCard(sid)?.defId;
    const isShip    = CARD_DEFS[keptDefId]?.keywords.includes("Ship");

    if (isShip) {
      // Ship cards: unlock a design, return the card to the tech deck, show what was unlocked
      const unlockedDefId = unlockShipDesign(keptDefId);
      zm.moveCard(sid, "TechDeck");
      if (unlockedDefId) setUnlockedCardModal(unlockedDefId);
    } else {
      zm.moveCard(sid, effect.keepDest);
      const kept = zm.getCard(sid);
      eb.emit({ keywords: ["CardAcquired", "CardMoved"], description: `Acquired ${CARD_DEFS[kept.defId]?.name}` });
    }

    // Non-kept cards: normal fate (discard / return to condition slots)
    for (const c of offered) {
      if (c.instanceId === sid) continue;
      if (effect.discardFate === "returnToConditionSlots" && effect.discardSystemId) {
        const cs = findNextConditionSlot(zm.getZone, effect.discardSystemId);
        zm.moveCard(c.instanceId, conditionSlotZone(effect.discardSystemId, cs));
      } else {
        zm.moveCard(c.instanceId, effect.discardZone ?? "Destroyed");
        if (effect.discardZone && effect.discardZone !== "Destroyed")
          eb.emit({ keywords: ["Discard", "CardMoved"], description: `Returned ${CARD_DEFS[c.defId]?.name}` });
      }
    }

    if (effect.actionCardFate === "destroy") {
      const actionDef = zm.getCard(actionCardId)?.defId;
      zm.moveCard(actionCardId, "Destroyed");
      eb.emit({ keywords: ["CardMoved"], description: `${CARD_DEFS[actionDef]?.name ?? "Action card"} destroyed` });
    } else if (effect.actionCardFate === "returnTo") {
      zm.moveCard(actionCardId, effect.actionCardReturnZone);
      eb.emit({ keywords: ["CardMoved"], description: "Action card returned to hand (Persistent)" });
    }

    setDrawKeepModal(null);
    setRoundPhase(ROUND_PHASE.COMBAT);
    refreshLog();
  }, [drawKeepModal, unlockShipDesign, refreshLog]);

  // ── System Action: draw 3 sub-actions, keep 1 ────────────────
  const resolveSystemAction = useCallback((actionCardId) => {
    const zm = zmRef.current; const eb = ebRef.current;
    if (!zm || !eb) return;
    const deckZone = "ActionDeck:system:p0";
    const effectiveDraw = 3;

    drawAndReshuffle(zm, eb, deckZone, effectiveDraw, "Offered:system");
    eb.emit({ keywords: ["DrawKeep", "Draw"], description: "System Action: draw 3, keep 1" });

    setSystemModal({ offered: zm.getZone("Offered:system"), selectedId: null, actionCardId });
    refreshLog();
  }, [refreshLog]);

  const confirmSystemPick = useCallback((directId) => {
    const selectedId = directId ?? systemModal?.selectedId;
    if (!selectedId) return;
    const zm = zmRef.current; const eb = ebRef.current;
    if (!zm || !eb) return;

    const offered = systemModal?.offered ?? zm.getZone("Offered:system");
    const actionCardId = systemModal?.actionCardId;
    const chosen = zm.getCard(selectedId);

    zm.moveCard(selectedId, "PlayArea:system:p0");
    eb.emit({ keywords: ["Activate", "CardMoved"], description: `System sub-action: ${CARD_DEFS[chosen.defId].name}` });

    for (const c of offered) {
      if (c.instanceId !== selectedId) {
        zm.moveCard(c.instanceId, "ActionDeck:system:p0:Discard");
        eb.emit({ keywords: ["Discard", "CardMoved"], description: `Returned ${CARD_DEFS[c.defId].name} to system deck` });
      }
    }

    zm.moveCard(actionCardId, "Destroyed");
    eb.emit({ keywords: ["CardMoved"], description: "System action card consumed" });
    setSystemModal(null);
    setSelectedSystem(null); // dismiss any open system panel so it can't block mode clicks

    const handlers = {
      pendingAction: (effect) => setPendingSubAction({ type: effect.type, subActionCardId: selectedId }),
    };
    resolveCardEffects(chosen.defId, "SubActionChosen", { zm, eb, cardId: selectedId, handlers });

    if (!CARD_EFFECTS[chosen.defId]?.some(e => e.trigger === "SubActionChosen")) {
      zm.moveCard(selectedId, "ActionDeck:system:p0:Discard");
      eb.emit({ keywords: ["Discard"], description: `${CARD_DEFS[chosen.defId].name} returned (not yet implemented)` });
    }

    refreshLog();
  }, [systemModal, refreshLog]);

  // ── Fleet Action: open sub-action modal ───────────────────────
  const resolveFleetAction = useCallback((actionCardId) => {
    const zm = zmRef.current;
    if (!zm) return;
    // Spawn one fresh instance of each fleet sub-action (no persistent deck)
    const offered = ["subDesign", "subShipyard", "subRally", "subOrders"].map(defId => {
      const inst = createCardInstance(defId);
      zm.addCard(inst, "Offered:fleet");
      return inst;
    });
    setFleetSubModal({ offered, selectedId: null, actionCardId });
    refreshLog();
  }, [refreshLog]);

  const confirmFleetPick = useCallback((directId) => {
    const selectedId = directId ?? fleetSubModal?.selectedId;
    if (!selectedId) return;
    const zm = zmRef.current; const eb = ebRef.current;
    if (!zm || !eb) return;

    const offered      = fleetSubModal?.offered ?? [];
    const actionCardId = fleetSubModal?.actionCardId;
    const chosen       = zm.getCard(selectedId);

    // Clean up all offered cards and consume the action card
    for (const c of offered) zm.moveCard(c.instanceId, "Destroyed");
    zm.moveCard(actionCardId, "Destroyed");
    eb.emit({ keywords: ["Fleet", "ActionCommit"], description: `Fleet: ${CARD_DEFS[chosen?.defId]?.name}` });
    setFleetSubModal(null);

    if (chosen?.defId === "subDesign") {
      // Show all unlocked designs from the Designs zone (one template instance per hull/MK)
      const ships = (zm.getZone("Designs") ?? []).filter(
        c => CARD_DEFS[c.defId]?.keywords.includes("Ship")
      );
      setShipPickModal({ ships, selectedId: null });
    } else if (chosen?.defId === "subShipyard") {
      setBuildQueueMode("edit");
    }
    refreshLog();
  }, [fleetSubModal, refreshLog]);

  const confirmShipPick = useCallback((shipInstanceId) => {
    setShipPickModal(null);
    designShipIdRef.current = shipInstanceId;
    setDesignShipId(shipInstanceId);
  }, []);

  const completeShipDesign = useCallback(() => {
    setDesignShipId(null);
    refreshLog();
  }, [refreshLog]);

  // ── Build queue handlers ──────────────────────────────────────

  // Apply N build points to the front of the queue, cascading overflow to the next ship.
  const applyBuildPoints = useCallback((points) => {
    const zm = zmRef.current; const eb = ebRef.current;
    if (!zm || !eb) return;

    let queue    = [...buildQueueRef.current];
    let progress = buildProgressRef.current;
    let remaining = points;

    while (remaining > 0 && queue.length > 0) {
      const frontDefId  = queue[0];
      const buildCost   = CARD_DEFS[frontDefId]?.stats?.buildCost ?? 1;
      const needed      = buildCost - progress;

      if (remaining >= needed) {
        // Ship complete — add to Reserves, advance queue
        remaining -= needed;
        progress   = 0;
        queue      = queue.slice(1);
        zm.addCard(createCardInstance(frontDefId), "Reserves");
        eb.emit({ keywords: ["ShipBuilt", "CardMoved"], description: `${CARD_DEFS[frontDefId]?.name ?? frontDefId} constructed → Reserves` });
      } else {
        progress += remaining;
        remaining = 0;
      }
    }

    // Sync refs immediately so rapid-fire calls stay consistent
    buildQueueRef.current    = queue;
    buildProgressRef.current = progress;
    setBuildQueue(queue);
    setBuildProgress(progress);
    refreshLog();
  }, [refreshLog]);

  const addToQueue    = useCallback((defId) => setBuildQueue(q => [...q, defId]), []);
  const removeFromQueue = useCallback((index) => {
    if (index === 0) return; // locked slot — can't remove
    setBuildQueue(q => q.filter((_, i) => i !== index));
  }, []);
  // Reorder: remove item at fromIndex, insert at toIndex.
  // Index 0 is always locked — neither source nor target may be 0.
  const reorderQueue = useCallback((fromIndex, toIndex) => {
    if (fromIndex === 0 || toIndex === 0 || fromIndex === toIndex) return;
    setBuildQueue(q => {
      const next = [...q];
      const [removed] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, removed);
      return next;
    });
  }, []);

  // ── Ship design slot handlers ─────────────────────────────────
  // source: { type, instanceId, defId, slotN? }
  // visSlotN: visual position in filled-first order
  // slotType: "module" | "core"
  const handleShipSlotDrop = useCallback((source, visSlotN, slotType) => {
    const zm = zmRef.current; const eb = ebRef.current;
    if (!zm || !eb) return;
    const ship    = zmRef.current.getCard(designShipIdRef.current);
    const shipId  = ship?.instanceId ?? designShipIdRef.current;
    const def     = CARD_DEFS[ship?.defId];
    const limit   = slotType === "module" ? (def?.stats?.moduleSlots ?? 0) : (def?.stats?.coreSlots ?? 0);
    const zoneFn  = slotType === "module" ? shipSlotZone : shipCoreSlotZone;

    // Map visual (filled-first) position back to raw zone index
    const rawSlots = Array.from({ length: limit }, (_, i) =>
      (zm.getZone(zoneFn(shipId, i)) ?? [])[0] ?? null
    );
    const orderedIndices = [
      ...rawSlots.map((c, i) => c ? i : -1).filter(i => i >= 0),
      ...rawSlots.map((c, i) => !c ? i : -1).filter(i => i >= 0),
    ];
    const targetRawN = orderedIndices[visSlotN] ?? visSlotN;
    const targetZone = zoneFn(shipId, targetRawN);

    // Swap existing card back to hand
    const existing = (zm.getZone(targetZone) ?? [])[0];
    if (existing && existing.instanceId !== source.instanceId) {
      zm.moveCard(existing.instanceId, "Hand:p0");
      eb.emit({ keywords: ["CardMoved"], description: `${CARD_DEFS[existing.defId]?.name} returned to hand` });
    }

    zm.moveCard(source.instanceId, targetZone);
    eb.emit({ keywords: ["CardMoved"], description: `${CARD_DEFS[source.defId]?.name} → ${def?.name ?? "ship"} ${slotType} slot ${targetRawN}` });
    refreshLog();
  }, [refreshLog]);

  const handleShipHandDrop = useCallback((source) => {
    const zm = zmRef.current; const eb = ebRef.current;
    if (!zm || !eb) return;
    // Accept both slot→hand (uninstall) and hand→hand (no-op drop)
    if (source.type !== "slot") return;
    zm.moveCard(source.instanceId, "Hand:p0");
    eb.emit({ keywords: ["CardMoved"], description: `${CARD_DEFS[source.defId]?.name} uninstalled → hand` });
    refreshLog();
  }, [refreshLog]);

  // ── Activate: system selected ─────────────────────────────────
  const handleActivateSystem = useCallback((systemInstanceId) => {
    const zm = zmRef.current; const eb = ebRef.current;
    if (!zm || !eb || !pendingSubAction) return;

    // Zoom animation: system card frame expands toward the screen when activated
    const sysEl = systemCardRefs.current.get(systemInstanceId);
    if (sysEl) triggerSystemZoom(sysEl.getBoundingClientRect(), KEYWORD_COLORS.Activate);

    const sysCard = zm.getCard(systemInstanceId);
    const sysDef  = sysCard ? CARD_DEFS[sysCard.defId] : null;
    const slotCount = sysDef?.carryingCapacity ?? 0;

    // Stash existing action hand cards
    for (const id of [...zm.getZoneIds("ActionHand:p0")])
      zm.moveCard(id, "ActionHandStash:p0");

    // Conditions load first — query slots directly so we don't miss any (snapshot
    // only includes zones that have been explicitly written to, which can skip gaps).
    // Scan slots 0‥N; stop only when we've checked all occupied slots.
    for (let csn = 0; csn < 20; csn++) {
      const condCards = zm.getZone(conditionSlotZone(systemInstanceId, csn));
      if (condCards.length > 0) {
        zm.moveCard(condCards[0].instanceId, "ActionHand:p0");
        eb.emit({ keywords: ["Condition", "CardMoved"], description: `${CARD_DEFS[condCards[0].defId].name} → hand` });
      }
    }

    // Structures load after — so conditions are leftmost and visible before anything fires
    for (let i = 0; i < slotCount; i++) {
      const slotCards = zm.getZone(systemSlotZone(systemInstanceId, i));
      if (slotCards.length === 0) continue;
      zm.moveCard(slotCards[0].instanceId, "ActionHand:p0");
      eb.emit({ keywords: ["CardMoved"], description: `${CARD_DEFS[slotCards[0].defId].name} → hand` });
    }

    // Return sub-action card to deck discard
    zm.moveCard(pendingSubAction.subActionCardId, "ActionDeck:system:p0:Discard");
    eb.emit({ keywords: ["Discard", "CardMoved"], description: "Activate returned to system deck" });

    setPendingSubAction(null);
    setActivationSystemId(systemInstanceId);

    // One-shot listener: cleans up when activation ends
    const unsub = eb.on(["SystemActivationEnd"], (evt) => {
      if (evt.systemInstanceId !== systemInstanceId) return;
      unsub();
      const cap2pre = sysDef?.carryingCapacity ?? 0;

      // Return unfired structures to their slots
      for (const id of [...zm.getZoneIds("ActionHand:p0")]) {
        const c = zm.getCard(id);
        if (!c || !CARD_DEFS[c.defId]?.keywords.includes("Structure")) continue;
        let slotN = 0;
        while (slotN < cap2pre && zm.getZone(systemSlotZone(systemInstanceId, slotN)).length > 0) slotN++;
        if (slotN < cap2pre) zm.moveCard(id, systemSlotZone(systemInstanceId, slotN));
        else zm.moveCard(id, "Destroyed");
      }

      // Return unresolved conditions to their slots (they accumulate)
      for (const id of [...zm.getZoneIds("ActionHand:p0")]) {
        const c = zm.getCard(id);
        if (!c || !CARD_DEFS[c.defId]?.keywords.includes("Condition")) continue;
        const cs = findNextConditionSlot(zm.getZone, systemInstanceId);
        zm.moveCard(id, conditionSlotZone(systemInstanceId, cs));
      }

      // Restore stash
      for (const id of [...zm.getZoneIds("ActionHandStash:p0")])
        zm.moveCard(id, "ActionHand:p0");

      // Draw a new condition to the system.
      // Move the top card out so it acts as a real draw, spawn a copy (all ConditionDeck
      // cards are duplicate:true so the deck must stay populated), then put the original
      // back and shuffle so the next draw is random.
      const sysCard2 = zm.getCard(systemInstanceId);
      const condIds  = zm.getZoneIds("ConditionDeck");
      if (condIds.length > 0) {
        const topId = condIds[0];
        const drawn = zm.getCard(topId);
        zm.moveCard(topId, "ConditionDeck:Discard");   // pull top card out
        const s = findNextConditionSlot(zm.getZone, systemInstanceId);
        zm.addCard(createCardInstance(drawn.defId), conditionSlotZone(systemInstanceId, s));
        eb.emit({ keywords: ["Condition", "CardMoved"], description: `Condition drawn: ${CARD_DEFS[drawn.defId].name} → slot ${s}` });
        zm.moveCard(topId, "ConditionDeck");            // return original to bottom
        zm.shuffle("ConditionDeck");                    // shuffle so next draw is random
      }

      // Colony-lost check: Damage > Structures OR Capture Tokens > Structures → Frontier
      const allCondZones2 = Object.keys(zm.snapshot()).filter(z => parseConditionSlotZone(z, systemInstanceId) !== null);
      const damageCount    = allCondZones2.reduce((acc, z) => acc + zm.getZone(z).filter(c => c.defId === "condDamage").length, 0);
      const captureCount2  = zm.getZone(captureTokenZone(systemInstanceId)).length;
      const structureCount2 = Array.from({ length: cap2pre }, (_, i) => zm.getZone(systemSlotZone(systemInstanceId, i)))
        .filter(slot => slot.length > 0).length;
      if (damageCount > structureCount2 || captureCount2 > structureCount2) {
        for (let i = 0; i < cap2pre; i++) {
          const slotCards2 = zm.getZone(systemSlotZone(systemInstanceId, i));
          for (const sc of slotCards2) zm.moveCard(sc.instanceId, "TechDeck");
        }
        for (const z of allCondZones2) {
          const condCards2 = [...zm.getZone(z)];
          for (const cc of condCards2) zm.moveCard(cc.instanceId, "Destroyed");
        }
        // Also clear capture tokens on colony loss
        for (const ct of [...zm.getZone(captureTokenZone(systemInstanceId))]) zm.moveCard(ct.instanceId, "Destroyed");
        const lostReason = damageCount > structureCount2 ? "Damage" : "Insurrection";
        eb.emit({ keywords: ["ColonyLost"], systemInstanceId, description: `${CARD_DEFS[sysCard2?.defId]?.name ?? "Colony"} has fallen to ${lostReason} — reverted to Frontier` });
      }

      eb.emit({ keywords: ["SystemActivated"], description: "Activation complete" });
      setActivationSystemId(null);
      setRoundPhase(ROUND_PHASE.COMBAT);
      refreshLog();
    });

    // Defer Activate emit until after re-render so condition card DOM positions are real
    setPendingActivationId(systemInstanceId);
    refreshLog();
  }, [pendingSubAction, refreshLog, triggerSystemZoom]);

  // ── Fire a single structure card ─────────────────────────────
  const fireStructure = useCallback((cardId) => {
    const zm = zmRef.current; const eb = ebRef.current;
    if (!zm || !eb) return;
    const card = zm.getCard(cardId);
    if (!card) return;
    const sysId  = activationSystemId;
    const sysCard = zm.getCard(sysId);
    const sysDef  = sysCard ? CARD_DEFS[sysCard.defId] : null;
    const cap     = sysDef?.carryingCapacity ?? 0;

    const structEl  = cardRefs.current.get(cardId);
    const firingEvt = eb.emit({ keywords: ["StructureFiring"], cardId, defId: card.defId });

    if (firingEvt.cancelled) {
      const condEl = firingEvt.conditionCardId ? cardRefs.current.get(firingEvt.conditionCardId) : null;
      if (structEl && condEl) {
        const from = condEl.getBoundingClientRect();
        const to   = structEl.getBoundingClientRect();
        triggerDepletion(from, to);
      }
      // Delay slot-return until animation finishes
      setTimeout(() => {
        const zm2 = zmRef.current; const eb2 = ebRef.current;
        if (!zm2 || !eb2) return;

        // Return the structure to a slot — or send it to TechDeck if Disaster destroyed it
        if (firingEvt.destroyStructure) {
          zm2.moveCard(cardId, "TechDeck");
          eb2.emit({ keywords: ["CardMoved"], description: `${CARD_DEFS[zm2.getCard(cardId)?.defId]?.name ?? "Structure"} destroyed by Disaster — returned to Tech Deck` });
        } else {
          let slotN = 0;
          while (slotN < cap && zm2.getZone(systemSlotZone(sysId, slotN)).length > 0) slotN++;
          if (slotN < cap) zm2.moveCard(cardId, systemSlotZone(sysId, slotN));
          else zm2.moveCard(cardId, "Destroyed");
        }

        // cancelAndReturn cards were moved to Limbo to prevent re-triggering.
        // Now return them to the first free condition slot.
        if (firingEvt.conditionCardId) {
          const condCard2 = zm2.getCard(firingEvt.conditionCardId);
          if (condCard2 && condCard2.zone === "Limbo") {
            const cs = findNextConditionSlot(zm2.getZone, sysId);
            zm2.moveCard(firingEvt.conditionCardId, conditionSlotZone(sysId, cs));
            eb2.emit({ keywords: ["Condition", "CardMoved"], description: `${CARD_DEFS[condCard2.defId]?.name} returned to system` });
          }
        }

        const handIds2 = zm2.getZoneIds("ActionHand:p0");
        const anyLeft2 = handIds2.some(id => {
          const kw = CARD_DEFS[zm2.getCard(id)?.defId]?.keywords || [];
          return kw.includes("Structure") || kw.includes("Condition");
        });
        if (!anyLeft2) eb2.emit({ keywords: ["SystemActivationEnd"], systemInstanceId: sysId, description: "All structures resolved" });
        refreshLog();
      }, 950);
      return;
    }

    // Fire effect
    const spawnEffect = (CARD_EFFECTS[card.defId] || []).find(e => e.trigger === "Activate" && e.verb === "spawnToZone");
    if (spawnEffect) {
      zm.addCard(createCardInstance(spawnEffect.defId), "ActionHandStash:p0");
      eb.emit({ keywords: spawnEffect.emitKeywords, description: `${CARD_DEFS[card.defId].name} fires → ${CARD_DEFS[spawnEffect.defId].name}` });
    } else {
      const emitEffect = (CARD_EFFECTS[card.defId] || []).find(e => e.trigger === "Activate" && e.verb === "emit");
      if (emitEffect) {
        eb.emit({ keywords: emitEffect.emitKeywords, description: emitEffect.description ?? `${CARD_DEFS[card.defId].name} activates` });
        if (emitEffect.buildPoints) applyBuildPoints(emitEffect.buildPoints);
      }
    }

    // Return structure to slot
    let slotN = 0;
    while (slotN < cap && zm.getZone(systemSlotZone(sysId, slotN)).length > 0) slotN++;
    if (slotN < cap) zm.moveCard(cardId, systemSlotZone(sysId, slotN));
    else zm.moveCard(cardId, "Destroyed");

    // Auto-finish when no structures or conditions remain
    const handIds = zm.getZoneIds("ActionHand:p0");
    const anyLeft = handIds.some(id => {
      const kw = CARD_DEFS[zm.getCard(id)?.defId]?.keywords || [];
      return kw.includes("Structure") || kw.includes("Condition");
    });
    if (!anyLeft) eb.emit({ keywords: ["SystemActivationEnd"], systemInstanceId: sysId, description: "All structures resolved" });

    refreshLog();
  }, [activationSystemId, applyBuildPoints, refreshLog, triggerDepletion]);

  // ── Done button — signals end of activation ───────────────────
  const finishActivation = useCallback(() => {
    const zm = zmRef.current; const eb = ebRef.current;
    if (!zm || !eb || !activationSystemId) return;
    eb.emit({ keywords: ["SystemActivationEnd"], systemInstanceId: activationSystemId, description: "Activation ended by player" });
    refreshLog();
  }, [activationSystemId, refreshLog]);

  // ── Build sub-action ──────────────────────────────────────────
  const handleBuildSystem = useCallback((systemInstanceId) => {
    if (!pendingSubAction) return;

    // Zoom animation on system selection for build
    const sysEl = systemCardRefs.current.get(systemInstanceId);
    if (sysEl) triggerSystemZoom(sysEl.getBoundingClientRect(), KEYWORD_COLORS.Build);

    setPendingSubAction(prev => ({ ...prev, targetSystemId: systemInstanceId }));
    refreshLog();
  }, [pendingSubAction, refreshLog, triggerSystemZoom]);

  const completeBuild = useCallback(() => {
    const zm = zmRef.current; const eb = ebRef.current;
    if (!zm || !eb || !pendingSubAction) return;
    zm.moveCard(pendingSubAction.subActionCardId, "ActionDeck:system:p0:Discard");
    eb.emit({ keywords: ["Discard", "CardMoved"], description: "Build complete — sub-action returned to system deck" });
    setPendingSubAction(null);
    setRoundPhase(ROUND_PHASE.COMBAT);
    refreshLog();
  }, [pendingSubAction, refreshLog]);

  // ── Maintenance sub-action ────────────────────────────────────
  const handleMaintenanceSystem = useCallback((systemInstanceId) => {
    const zm = zmRef.current; const eb = ebRef.current;
    if (!zm || !eb || !pendingSubAction) return;

    // Zoom animation on system selection for maintenance
    const sysEl = systemCardRefs.current.get(systemInstanceId);
    if (sysEl) triggerSystemZoom(sysEl.getBoundingClientRect(), KEYWORD_COLORS.Maintenance);

    const condZonesMaint = Object.keys(zm.snapshot()).filter(z => parseConditionSlotZone(z, systemInstanceId) !== null);
    const hasConditions = condZonesMaint.some(z => zm.getZone(z).length > 0);

    if (!hasConditions) {
      eb.emit({ keywords: ["Maintenance"], description: "No conditions to remove" });
      zm.moveCard(pendingSubAction.subActionCardId, "ActionDeck:system:p0:Discard");
      setPendingSubAction(null);
      setRoundPhase(ROUND_PHASE.COMBAT);
      refreshLog();
      return;
    }

    const subActionCardId = pendingSubAction.subActionCardId;
    setPendingSubAction(null);

    resolveDrawKeep({
      sourceConditionSlots: systemInstanceId,
      offeredZone: "Offered:maintenance",
      keepDest: "Destroyed",
      discardFate: "returnToConditionSlots",
      discardSystemId: systemInstanceId,
      actionCardFate: "returnTo",
      actionCardReturnZone: "ActionDeck:system:p0:Discard",
      title: "Maintenance",
      subtitle: "Select a condition to remove",
      confirmLabel: "Remove",
      autoConfirm: false,
    }, subActionCardId);

    refreshLog();
  }, [pendingSubAction, resolveDrawKeep, refreshLog, triggerSystemZoom]);

  // ── Advance round ─────────────────────────────────────────────
  const advanceRound = useCallback(() => {
    const eb = ebRef.current; if (!eb) return;
    const next = roundNumber + 1;
    eb.emit({ keywords: ["RoundEnd"],   description: `Round ${roundNumber} ended` });
    eb.emit({ keywords: ["RoundStart"], description: `Round ${next} started` });
    setRoundNumber(next);
    setRoundPhase(ROUND_PHASE.ACTION_SELECT);
    refreshLog();
  }, [roundNumber, refreshLog]);

  // ── Build slot drag logic ─────────────────────────────────────
  const handleBuildSlotDrop = useCallback((dragSource, targetSlotN, systemInstanceId, capacity) => {
    const zm = zmRef.current; const eb = ebRef.current;
    if (!zm || !eb) return;
    const { type: srcType, slotN: srcSlotN, instanceId: srcId } = dragSource;
    if (srcType === "slot" && targetSlotN === srcSlotN) return;

    if (srcType === "slot") {
      const targetCards = zm.getZone(systemSlotZone(systemInstanceId, targetSlotN));
      const targetId = targetCards[0]?.instanceId ?? null;
      zm.moveCard(srcId, "Limbo");
      if (targetId) zm.moveCard(targetId, systemSlotZone(systemInstanceId, srcSlotN));
      zm.moveCard(srcId, systemSlotZone(systemInstanceId, targetSlotN));
      eb.emit({ keywords: ["CardMoved"], description: `Swapped slot ${srcSlotN} ↔ slot ${targetSlotN}` });
    } else {
      const targetCards = zm.getZone(systemSlotZone(systemInstanceId, targetSlotN));
      if (targetCards.length === 0) {
        zm.moveCard(srcId, systemSlotZone(systemInstanceId, targetSlotN));
        eb.emit({ keywords: ["Construct", "CardMoved"], description: `Installed ${CARD_DEFS[zm.getCard(srcId).defId].name} in slot ${targetSlotN}` });
      } else {
        const displaced = [];
        for (let i = targetSlotN; i < capacity; i++) {
          const cards = zm.getZone(systemSlotZone(systemInstanceId, i));
          if (cards[0]) displaced.push({ slotN: i, instanceId: cards[0].instanceId });
        }
        for (const d of displaced) zm.moveCard(d.instanceId, "Limbo");
        zm.moveCard(srcId, systemSlotZone(systemInstanceId, targetSlotN));
        eb.emit({ keywords: ["Construct", "CardMoved"], description: `Installed ${CARD_DEFS[zm.getCard(srcId)?.defId]?.name ?? "card"} in slot ${targetSlotN}` });
        for (let i = 0; i < displaced.length; i++) {
          const newSlot = targetSlotN + 1 + i;
          if (newSlot < capacity) {
            zm.moveCard(displaced[i].instanceId, systemSlotZone(systemInstanceId, newSlot));
          } else {
            zm.moveCard(displaced[i].instanceId, "Hand:p0");
            eb.emit({ keywords: ["CardMoved"], description: `${CARD_DEFS[zm.getCard(displaced[i].instanceId)?.defId]?.name} bumped to hand` });
          }
        }
      }
    }
    refreshLog();
  }, [refreshLog]);

  const handleBuildHandDrop = useCallback((dragSource, systemInstanceId) => {
    const zm = zmRef.current; const eb = ebRef.current;
    if (!zm || !eb || dragSource.type !== "slot") return;
    zm.moveCard(dragSource.instanceId, "Hand:p0");
    eb.emit({ keywords: ["CardMoved"], description: `Uninstalled ${CARD_DEFS[zm.getCard(dragSource.instanceId)?.defId]?.name} → hand` });
    refreshLog();
  }, [refreshLog]);

  // ── Drag & drop (action hand) ─────────────────────────────────
  const handleDragStart = useCallback((instanceId) => { setDraggingId(instanceId); }, []);
  const handleDragEnd   = useCallback(() => { setDraggingId(null); }, []);

  const handlePlayAreaDrop = useCallback((e) => {
    e.preventDefault();
    const cardId = e.dataTransfer.getData("text/plain");
    if (!cardId) return;
    const zm = zmRef.current; const eb = ebRef.current;
    if (!zm || !eb) return;

    if (playedCard) {
      zm.moveCard(playedCard.instanceId, "ActionHand:p0");
      eb.emit({ keywords: ["CardMoved"], description: `Returned ${CARD_DEFS[playedCard.defId].name} to hand` });
    }

    const card = zm.getCard(cardId);
    const def  = CARD_DEFS[card.defId];

    // Structure dragged during activation → fire it directly
    if (def?.keywords.includes("Structure") && activationSystemId) {
      setDraggingId(null);
      setTimeout(() => fireStructure(cardId), 0);
      return;
    }

    zm.moveCard(cardId, "PlayArea:p0");
    eb.emit({ keywords: ["ActionCommit", "CardMoved"], description: `Played ${def.name}` });
    setDraggingId(null);
    setRoundPhase(ROUND_PHASE.ACTION_RESOLVE);
    refreshLog();

    const handlers = {
      openDrawKeep:        (effect, cId) => setTimeout(() => resolveDrawKeep(effect, cId), 0),
      openSystemSubAction: (effect, cId) => setTimeout(() => resolveSystemAction(cId), 0),
      openFleetSubAction:  (effect, cId) => setTimeout(() => resolveFleetAction(cId), 0),
    };
    resolveCardEffects(card.defId, "Play", { zm, eb, cardId, handlers });
  }, [playedCard, activationSystemId, fireStructure, refreshLog, resolveDrawKeep, resolveSystemAction, resolveFleetAction]);

  const handleHandDrop = useCallback((e) => {
    e.preventDefault();
    const cardId = e.dataTransfer.getData("text/plain");
    if (!cardId) return;
    const zm = zmRef.current; const eb = ebRef.current;
    if (!zm || !eb) return;
    if (playedCard && playedCard.instanceId === cardId) {
      zm.moveCard(cardId, "ActionHand:p0");
      eb.emit({ keywords: ["CardMoved"], description: `Returned ${CARD_DEFS[playedCard.defId].name} to hand` });
      setDraggingId(null);
      setRoundPhase(ROUND_PHASE.ACTION_SELECT);
      refreshLog();
    }
  }, [playedCard, refreshLog]);

  const handleDragOver = useCallback((e) => { e.preventDefault(); e.dataTransfer.dropEffect = "move"; }, []);

  // ── Derived state ─────────────────────────────────────────────
  const zoneNames    = useMemo(() => Object.keys(zoneSnapshot).sort(), [zoneSnapshot]);

  const activateMode  = pendingSubAction?.type === "activate";
  const buildMode     = pendingSubAction?.type === "build" && !pendingSubAction?.targetSystemId;
  const buildSystemId = pendingSubAction?.type === "build" ? pendingSubAction?.targetSystemId : null;
  const maintenanceMode = pendingSubAction?.type === "maintenance";

  const gridEntries = useMemo(() =>
    Object.entries(zoneSnapshot)
      .map(([zone, cards]) => ({ coords: parseEmpireGridZone(zone), cards }))
      .filter(e => e.coords && e.cards.length > 0),
  [zoneSnapshot]);

  const selectedSystemData = useMemo(() => {
    if (!selectedSystem) return null;
    const structureCards = Object.entries(zoneSnapshot).filter(([z]) => parseSystemSlotZone(z, selectedSystem) !== null).flatMap(([, cards]) => cards);
    const featureCards   = Object.entries(zoneSnapshot).filter(([z]) => parseFeatureSlotZone(z, selectedSystem) !== null).flatMap(([, cards]) => cards);
    const conditionCards = Object.entries(zoneSnapshot).filter(([z]) => parseConditionSlotZone(z, selectedSystem) !== null).flatMap(([, cards]) => cards);
    const sysEntry = Object.entries(zoneSnapshot).find(([, cards]) => cards.some(c => c.instanceId === selectedSystem));
    const sysCard  = sysEntry?.[1].find(c => c.instanceId === selectedSystem);
    const sysDef   = sysCard ? CARD_DEFS[sysCard.defId] : null;
    return { structureCards, featureCards, conditionCards, sysDef };
  }, [selectedSystem, zoneSnapshot]);

  // ============================================================
  // RENDER
  // ============================================================
  return (
    <CardViewerContext.Provider value={setViewedCard}>
    <div
      style={{ height: "100vh", background: "#0a0e17", color: "#d4dce8", fontFamily: MONO, display: "flex", flexDirection: "column", overflow: "hidden" }}
      onDragEnd={handleDragEnd}
    >
      {/* HEADER */}
      <div style={{ padding: "10px 24px", borderBottom: "1px solid #1e2a3a", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
        <div>
          <div style={{ fontSize: 16, fontWeight: 800, letterSpacing: "0.15em", textTransform: "uppercase", color: "#4fc3f7" }}>Single Action Empires</div>
          <div style={{ fontSize: 9, color: "#4a5568", marginTop: 1 }}>Engine v0.1</div>
        </div>
        <div style={{ fontSize: 11, color: "#7d8a9a", textTransform: "uppercase", letterSpacing: "0.1em" }}>
          {phase === GAME_PHASE.SPLASH && ""}
          {phase === GAME_PHASE.DRAFT  && "⚔ Empire Draft"}
          {phase === GAME_PHASE.PLAY   && (
            <span>
              Round {roundNumber} &nbsp;·&nbsp;{" "}
              {roundPhase === ROUND_PHASE.ACTION_SELECT  ? "Select Action" :
               roundPhase === ROUND_PHASE.ACTION_RESOLVE ? "Resolving" :
               roundPhase === ROUND_PHASE.COMBAT         ? "⚔ Combat" :
                                                           "End of Round"}
            </span>
          )}
        </div>
      </div>

      {/* SPLASH */}
      {phase === GAME_PHASE.SPLASH && <SplashScreen onStartGame={startGame} />}

      {/* DRAFT PHASE */}
      {phase === GAME_PHASE.DRAFT && (
        <DraftPhase
          draftState={draftState} activeSection={activeSection} allComplete={allComplete}
          onSetActiveSection={setActiveSection} onToggleCard={toggleCard} onFinalizeDraft={finalizeDraft}
          zoneSnapshot={zoneSnapshot} zoneNames={zoneNames}
          inspectedZone={inspectedZone} setInspectedZone={setInspectedZone}
          eventLog={eventLog} logEndRef={logEndRef}
        />
      )}

      {/* PLAY PHASE */}
      {phase === GAME_PHASE.PLAY && (
        <div style={{ flex: 1, display: "grid", gridTemplateColumns: "1fr 220px", overflow: "hidden" }}>
          <div style={{ display: "flex", flexDirection: "column", overflow: "hidden" }}>

            {/* PLAY AREA */}
            <div
              ref={playAreaRef}
              onDragOver={handleDragOver}
              onDrop={handlePlayAreaDrop}
              onDragEnter={() => setDropHover(true)}
              onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setDropHover(false); }}
              style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", position: "relative", overflow: "hidden", background: dropHover ? "#0f1a2a" : "#0a0e17", transition: "background 0.2s" }}
            >
              {!playedCard && !dropHover && (
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 12, color: "#1e2a3a", textTransform: "uppercase", letterSpacing: "0.15em", fontWeight: 700 }}>Empire View</div>
                  <div style={{ fontSize: 10, color: "#1e2a3a", marginTop: 4 }}>Drag an action card here to play it</div>
                </div>
              )}

              {playedCard && (
                <div draggable onDragStart={(e) => { e.dataTransfer.setData("text/plain", playedCard.instanceId); e.dataTransfer.effectAllowed = "move"; handleDragStart(playedCard.instanceId); }}>
                  <ActionCardView card={playedCard} isDragging={draggingId === playedCard.instanceId} onDragStart={handleDragStart} />
                </div>
              )}

              {/* STARMAP */}
              {gridEntries.length > 0 && (
                <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
                  {(activateMode || buildMode || maintenanceMode) && (
                    <div style={{ position: "absolute", top: 20, left: 0, right: 0, display: "flex", justifyContent: "center", pointerEvents: "none", zIndex: 5 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: "0.2em", textTransform: "uppercase", fontFamily: MONO, color: activateMode ? "#66bb6a66" : buildMode ? "#ff980066" : "#29b6f666" }}>
                        {activateMode ? "Select a System · Esc to cancel" : buildMode ? "Select a System to Build · Esc to cancel" : "Select a System for Maintenance · Esc to cancel"}
                      </div>
                    </div>
                  )}
                  {gridEntries.map(({ coords, cards }) => {
                    const systemCard = cards[0];
                    const structureCount = Object.keys(zoneSnapshot).filter(z => parseSystemSlotZone(z, systemCard.instanceId) !== null).reduce((sum, z) => sum + (zoneSnapshot[z]?.length || 0), 0);
                    const featureCount   = Object.keys(zoneSnapshot).filter(z => parseFeatureSlotZone(z, systemCard.instanceId) !== null).reduce((sum, z) => sum + (zoneSnapshot[z]?.length || 0), 0);
                    const conditionCards = Object.entries(zoneSnapshot).filter(([z]) => parseConditionSlotZone(z, systemCard.instanceId) !== null).flatMap(([, cs]) => cs);
                    const damageCount    = conditionCards.filter(c => c.defId === "condDamage").length;
                    const captureCount   = (zoneSnapshot[captureTokenZone(systemCard.instanceId)] || []).length;
                    const isFrontier     = structureCount > 0 && (damageCount > structureCount || captureCount > structureCount);
                    const handleClick    = activateMode
                      ? isFrontier ? undefined : () => handleActivateSystem(systemCard.instanceId)
                      : buildMode     ? () => handleBuildSystem(systemCard.instanceId)
                      : maintenanceMode ? () => handleMaintenanceSystem(systemCard.instanceId)
                      : () => setSelectedSystem(id => id === systemCard.instanceId ? null : systemCard.instanceId);
                    return (
                      <div key={`${coords.x},${coords.y}`} ref={el => { if (el) systemCardRefs.current.set(systemCard.instanceId, el); else systemCardRefs.current.delete(systemCard.instanceId); }} style={{ position: "absolute", transform: `translate(${coords.x * GRID_STEP}px, ${coords.y * GRID_STEP}px)`, pointerEvents: "all" }}>
                        <SystemCard card={systemCard} structureCount={structureCount} featureCount={featureCount} conditionCards={conditionCards} damageCount={damageCount} captureCount={captureCount} isFrontier={isFrontier} activateMode={activateMode && !isFrontier} maintenanceMode={maintenanceMode} buildMode={buildMode} onClick={handleClick} />
                      </div>
                    );
                  })}
                </div>
              )}

              {/* SYSTEM PANEL */}
              <SystemDetailsPanel selectedSystemData={selectedSystemData} onClose={() => setSelectedSystem(null)} />

              {/* Subtle grid background */}
              <div style={{ position: "absolute", inset: 0, pointerEvents: "none", backgroundImage: "radial-gradient(circle, #1e2a3a 1px, transparent 1px)", backgroundSize: "32px 32px", opacity: 0.3 }} />

              {/* DECK WIDGETS */}
              <DeckWidget count={handStructures.length} label="STRUCTS" singularLabel="STRUCT" color="#f6c90e" bottom={196}
                onClick={() => { setStructureOpen(o => !o); setCoreOpen(false); setCollectionOpen(false); }}
                onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = "move"; }}
                onDrop={(e) => { e.stopPropagation(); handlePlayAreaDrop(e); }}
                svgIcon={<svg width="18" height="20" viewBox="0 0 18 20" fill="none"><rect x="3" y="10" width="12" height="9" rx="1" fill="#f6c90e22" stroke="#f6c90e88" strokeWidth="1"/><rect x="7" y="13" width="4" height="6" fill="#f6c90e44"/><polygon points="1,10 9,3 17,10" fill="#f6c90e33" stroke="#f6c90e88" strokeWidth="1"/><rect x="5" y="10" width="3" height="4" rx="0.5" fill="#f6c90e55"/><rect x="10" y="10" width="3" height="4" rx="0.5" fill="#f6c90e55"/></svg>}
              />
              <DeckWidget count={handCores.length} label="CORES" singularLabel="CORE" color="#4fc3f7" bottom={108}
                onClick={() => { setCoreOpen(o => !o); setCollectionOpen(false); setStructureOpen(false); }}
                onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = "move"; }}
                onDrop={(e) => { e.stopPropagation(); handlePlayAreaDrop(e); }}
                svgIcon={<svg width="18" height="20" viewBox="0 0 18 20" fill="none"><path d="M9 2L3 5v5c0 3.5 2.5 6.5 6 7.5 3.5-1 6-4 6-7.5V5L9 2z" fill="#4fc3f722" stroke="#4fc3f788" strokeWidth="1.2"/><path d="M9 5L5.5 7v3.5c0 2 1.5 3.8 3.5 4.5 2-0.7 3.5-2.5 3.5-4.5V7L9 5z" fill="#4fc3f755"/><circle cx="9" cy="10" r="1.5" fill="#4fc3f7cc"/></svg>}
              />
              <DeckWidget count={handModules.length} label="MODULES" singularLabel="MODULE" color="#4fc3f7" bottom={20}
                onClick={() => { setCollectionOpen(o => !o); setCoreOpen(false); setStructureOpen(false); }}
                onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = "move"; }}
                onDrop={(e) => { e.stopPropagation(); handlePlayAreaDrop(e); }}
                svgIcon={<svg width="18" height="20" viewBox="0 0 18 20" fill="none"><rect x="6" y="13" width="6" height="6" rx="1" fill="#4fc3f733"/><rect x="4" y="10" width="10" height="5" rx="1.5" fill="#4fc3f755"/><rect x="8" y="4" width="2" height="8" rx="1" fill="#4fc3f7aa"/><rect x="5" y="7" width="8" height="3" rx="1" fill="#4fc3f788"/><circle cx="9" cy="10" r="2" fill="#4fc3f7cc"/></svg>}
              />

              {structureOpen && <CollectionPanel cards={handStructures} title="Structure Collection" accentColor="#f6c90e" emptyText="No structures in hand — acquire them via the Tech deck." onClose={() => setStructureOpen(false)} />}
              {coreOpen      && <CollectionPanel cards={handCores}      title="Core Augments"       accentColor="#4fc3f7" emptyText="No core augments collected yet."                     onClose={() => setCoreOpen(false)} />}
              {collectionOpen && <CollectionPanel cards={handModules}   title="Module Collection"   accentColor="#4fc3f7" emptyText="No modules collected yet — play a Tech action to acquire cards." onClose={() => setCollectionOpen(false)} />}

              {/* FLEET WIDGETS — bottom left */}
              <DeckWidget
                count={buildQueue.length}
                label="QUEUE" singularLabel="SHIP"
                color="#f6c90e" bottom={196} left={20}
                onClick={() => { setBuildQueueMode(m => m ? null : "view"); setFleetOpen(false); setReservesOpen(false); }}
                svgIcon={<svg width="18" height="20" viewBox="0 0 18 20" fill="none"><rect x="3" y="4" width="12" height="3" rx="1" fill="#f6c90e44" stroke="#f6c90e88" strokeWidth="1"/><rect x="3" y="9" width="9" height="3" rx="1" fill="#f6c90e33" stroke="#f6c90e66" strokeWidth="1"/><rect x="3" y="14" width="6" height="3" rx="1" fill="#f6c90e22" stroke="#f6c90e44" strokeWidth="1"/></svg>}
                progress={buildQueue.length > 0 ? {
                  current: buildProgress,
                  total: CARD_DEFS[buildQueue[0]]?.stats?.buildCost ?? 1,
                } : undefined}
              />
              <DeckWidget
                count={(zoneSnapshot["Reserves"] || []).length}
                label="RESERVES" singularLabel="SHIP"
                color="#ef5350" bottom={108} left={20}
                onClick={() => { setReservesOpen(o => !o); setFleetOpen(false); }}
                svgIcon={<svg width="18" height="20" viewBox="0 0 18 20" fill="none"><polygon points="9,2 14,8 16,14 9,18 2,14 4,8" fill="#ef535022" stroke="#ef535088" strokeWidth="1.2"/><polygon points="9,5 13,10 9,15 5,10" fill="#ef535044"/><circle cx="9" cy="10" r="2" fill="#ef5350cc"/></svg>}
              />
              <DeckWidget
                count={unlockedDesigns.size}
                label="DESIGNS" singularLabel="DESIGN"
                color="#4fc3f7" bottom={20} left={20}
                onClick={() => { setFleetOpen(o => !o); setReservesOpen(false); }}
                svgIcon={<svg width="18" height="20" viewBox="0 0 18 20" fill="none"><path d="M9 3 L15 8 L15 14 L9 18 L3 14 L3 8 Z" fill="#4fc3f722" stroke="#4fc3f788" strokeWidth="1.2"/><path d="M6 9 L9 6 L12 9 L12 14 L9 17 L6 14 Z" fill="#4fc3f744"/><rect x="7" y="11" width="4" height="4" rx="0.5" fill="#4fc3f766"/><circle cx="9" cy="9" r="1.5" fill="#4fc3f7cc"/></svg>}
              />
            </div>

            {/* HAND TRAY */}
            <div style={{ borderTop: `1px solid ${activationSystemId ? "#66bb6a44" : roundPhase === ROUND_PHASE.COMBAT ? "#ef535044" : "#1e2a3a"}`, background: activationSystemId ? "#0a1a0e" : "#0c1019", flexShrink: 0, display: "flex", flexDirection: "column", minHeight: 220, transition: "background 0.3s, border-color 0.3s" }}>
              {roundPhase === ROUND_PHASE.COMBAT && !activationSystemId && (
                <div style={{ padding: "5px 20px", borderBottom: "1px solid #ef535022", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
                  <span style={{ fontSize: 9, fontFamily: MONO, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.15em", color: "#ef535088" }}>⚔ Combat Phase</span>
                  <button onClick={advanceRound} style={{ padding: "4px 14px", border: "1px solid #ef535055", borderRadius: 3, background: "transparent", color: "#ef5350", cursor: "pointer", fontFamily: MONO, fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em" }}>End Round ✓</button>
                </div>
              )}
              {activationSystemId && (
                <div style={{ padding: "5px 20px", borderBottom: "1px solid #66bb6a22", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
                  <span style={{ fontSize: 9, fontFamily: MONO, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.15em", color: "#66bb6a88" }}>▶ System Activation</span>
                  <button onClick={finishActivation} style={{ padding: "4px 14px", border: "1px solid #66bb6a55", borderRadius: 3, background: "transparent", color: "#66bb6a", cursor: "pointer", fontFamily: MONO, fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em" }}>Done ✓</button>
                </div>
              )}

              {/* Scrollable cards */}
              <div style={{ flex: 1, display: "flex", alignItems: "center" }}>
                {!handScrollPos.atStart && (
                  <div onClick={() => handScrollRef.current?.scrollBy({ left: -235, behavior: "smooth" })} style={{ width: 32, height: "100%", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#4a5568", fontSize: 18, userSelect: "none", borderRight: "1px solid #1e2a3a" }}>◀</div>
                )}
                <div ref={handScrollRef} onDragOver={handleDragOver} onDrop={handleHandDrop} style={{ flex: 1, display: "flex", alignItems: "center", gap: 20, padding: "16px 24px", overflowX: "auto", overflowY: "hidden", scrollbarWidth: "none" }}>
                  {actionHand.length === 0 && !playedCard && (
                    <div style={{ fontSize: 10, color: "#4a5568", whiteSpace: "nowrap" }}>No action cards in hand</div>
                  )}
                  {actionHand.map(card => {
                    const def = CARD_DEFS[card.defId];
                    const isCondition = def?.keywords.includes("Condition");
                    const isStructure = def?.keywords.includes("Structure");
                    if (isCondition) {
                      return (
                        <div key={card.instanceId} ref={el => el ? cardRefs.current.set(card.instanceId, el) : cardRefs.current.delete(card.instanceId)} style={{ position: "relative", flexShrink: 0 }}>
                          <CardView card={card} />
                          <div style={{ position: "absolute", inset: 0, borderRadius: 8, border: "2px solid #ef535066", pointerEvents: "none" }} />
                          <div style={{ position: "absolute", bottom: 6, left: 0, right: 0, textAlign: "center", fontSize: 8, fontFamily: MONO, textTransform: "uppercase", letterSpacing: "0.1em", color: "#ef5350aa", pointerEvents: "none" }}>Will Trigger</div>
                        </div>
                      );
                    }
                    if (isStructure) {
                      return (
                        <div key={card.instanceId} ref={el => el ? cardRefs.current.set(card.instanceId, el) : cardRefs.current.delete(card.instanceId)} draggable onDragStart={(e) => { e.dataTransfer.setData("text/plain", card.instanceId); e.dataTransfer.effectAllowed = "move"; setDragImageToCursor(e); handleDragStart(card.instanceId); }} style={{ position: "relative", flexShrink: 0, cursor: "grab" }}>
                          <CardView card={card} />
                          <div style={{ position: "absolute", inset: 0, borderRadius: 8, border: "2px solid #f6c90e66", pointerEvents: "none" }} />
                          <div style={{ position: "absolute", bottom: 6, left: 0, right: 0, textAlign: "center", fontSize: 8, fontFamily: MONO, textTransform: "uppercase", letterSpacing: "0.1em", color: "#f6c90eaa", pointerEvents: "none" }}>Drag to Fire</div>
                        </div>
                      );
                    }
                    return (
                      <ActionCardView key={card.instanceId} card={card} isDragging={draggingId === card.instanceId} onDragStart={activationSystemId ? undefined : handleDragStart} />
                    );
                  })}
                  {draggingId && playedCard && draggingId === playedCard.instanceId && (
                    <div style={{ width: 170, minHeight: 240, borderRadius: 8, flexShrink: 0, border: "2px dashed #4a556844", display: "flex", alignItems: "center", justifyContent: "center", color: "#4a5568", fontSize: 9, textTransform: "uppercase", letterSpacing: "0.1em" }}>Return to hand</div>
                  )}
                </div>
                {!handScrollPos.atEnd && (
                  <div onClick={() => handScrollRef.current?.scrollBy({ left: 235, behavior: "smooth" })} style={{ width: 32, height: "100%", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#4a5568", fontSize: 18, userSelect: "none", borderLeft: "1px solid #1e2a3a" }}>▶</div>
                )}
              </div>
            </div>
          </div>

          <Sidebar zoneSnapshot={zoneSnapshot} zoneNames={zoneNames} inspectedZone={inspectedZone} setInspectedZone={setInspectedZone} eventLog={eventLog} logEndRef={logEndRef} />
        </div>
      )}

      {/* BUILD PANEL */}
      {buildSystemId && <BuildPanel systemInstanceId={buildSystemId} zoneSnapshot={zoneSnapshot} onSlotDrop={handleBuildSlotDrop} onHandDrop={handleBuildHandDrop} onComplete={completeBuild} />}

      {/* FLEET PANEL */}
      {fleetOpen    && <FleetPanel zoneSnapshot={zoneSnapshot} unlockedDesigns={unlockedDesigns} mode="designs"  onClose={() => setFleetOpen(false)} />}
      {reservesOpen && <FleetPanel zoneSnapshot={zoneSnapshot} mode="reserves" onClose={() => setReservesOpen(false)} />}

      {/* BUILD QUEUE PANEL */}
      {buildQueueMode && (
        <BuildQueuePanel
          queue={buildQueue}
          available={[...unlockedDesigns].filter(id => !buildQueue.includes(id))}
          buildProgress={buildProgress}
          readOnly={buildQueueMode === "view"}
          onAdd={addToQueue}
          onRemove={removeFromQueue}
          onReorder={reorderQueue}
          onClose={() => setBuildQueueMode(null)}
        />
      )}

      {/* DRAW-KEEP MODAL */}
      {drawKeepModal && (
        <DrawKeepModal
          title={drawKeepModal.effect.title ?? "Draw"}
          subtitle={drawKeepModal.effect.subtitle ?? "Select a card"}
          drawCount={drawKeepModal.effect.drawCount}
          keepCount={drawKeepModal.effect.keepCount}
          offered={drawKeepModal.offered}
          selectedId={drawKeepModal.selectedId}
          onSelect={(id) => setDrawKeepModal(prev => ({ ...prev, selectedId: id }))}
          onConfirm={confirmDrawKeep}
          confirmLabel={(() => {
            const selDefId = drawKeepModal.selectedId ? zmRef.current?.getCard(drawKeepModal.selectedId)?.defId : null;
            if (selDefId && CARD_DEFS[selDefId]?.keywords.includes("Ship")) return "Unlock Design";
            return drawKeepModal.effect.confirmLabel ?? "Confirm";
          })()}
          autoConfirm={drawKeepModal.effect.autoConfirm ?? false}
          cardRenderer={drawKeepModal.effect.cardRenderer === "action"
            ? (card) => <ActionCardView card={card} isDragging={false} />
            : undefined}
        />
      )}

      {/* SYSTEM ACTION MODAL */}
      {systemModal && (() => {
        const anyConditions = Object.entries(zoneSnapshot).some(([z, cards]) => z.startsWith("ConditionSlot:") && cards.length > 0);
        const maintCard = systemModal.offered.find(c => c.defId === "subMaintenance");
        const sysDisabledIds = (!anyConditions && maintCard) ? new Set([maintCard.instanceId]) : new Set();
        return (
          <DrawKeepModal
            title="System Action" subtitle="Select a sub-action to perform"
            offered={systemModal.offered} selectedId={systemModal.selectedId}
            onSelect={(id) => setSystemModal((prev) => ({ ...prev, selectedId: id }))}
            onConfirm={confirmSystemPick}
            autoConfirm disabledIds={sysDisabledIds}
          />
        );
      })()}

      {/* FLEET SUB-ACTION MODAL */}
      {fleetSubModal && (() => {
        const disabledFleetIds = new Set(
          fleetSubModal.offered.filter(c => c.defId === "subRally" || c.defId === "subOrders").map(c => c.instanceId)
        ); // subDesign and subShipyard are active; subRally/subOrders coming soon
        return (
          <DrawKeepModal
            title="Fleet Action" subtitle="Select a sub-action to perform"
            offered={fleetSubModal.offered} selectedId={fleetSubModal.selectedId}
            onSelect={(id) => setFleetSubModal(prev => ({ ...prev, selectedId: id }))}
            onConfirm={confirmFleetPick}
            autoConfirm disabledIds={disabledFleetIds}
            cardRenderer={(card) => <ActionCardView card={card} isDragging={false} />}
          />
        );
      })()}

      {/* SHIP PICKER MODAL */}
      {shipPickModal && (
        <DrawKeepModal
          title="Fleet: Design" subtitle="Choose a ship to modify"
          offered={shipPickModal.ships} selectedId={shipPickModal.selectedId}
          onSelect={(id) => setShipPickModal(prev => ({ ...prev, selectedId: id }))}
          onConfirm={(id) => confirmShipPick(id ?? shipPickModal.selectedId)}
          autoConfirm
        />
      )}

      {/* SHIP DESIGN PANEL */}
      {designShipId && (
        <ShipBuildPanel
          shipInstanceId={designShipId}
          zoneSnapshot={zoneSnapshot}
          onSlotDrop={handleShipSlotDrop}
          onHandDrop={handleShipHandDrop}
          onComplete={completeShipDesign}
        />
      )}

      {/* CARD DETAIL OVERLAY */}
      {viewedCard && <CardDetailOverlay card={viewedCard} onClose={() => setViewedCard(null)} />}

      {/* DESIGN UNLOCKED OVERLAY */}
      <DesignUnlockedOverlay defId={unlockedCardModal} onClose={() => setUnlockedCardModal(null)} />

      {/* ANIMATION LAYER — all card/system animations rendered here */}
      <AnimationLayer
        depletionAnim={depletionAnim}
        conditionTriggerAnim={conditionTriggerAnim}
        systemZoomAnim={systemZoomAnim}
        autoplayAnim={autoplayAnim}
      />
    </div>
    </CardViewerContext.Provider>
  );
}
