import { useState, useCallback, useRef, useEffect, useMemo } from "react";

// Engine
import { TIMING, RARITY_COPIES, GAME_PHASE, ROUND_PHASE, TECH_DECK_TYPES, TECH_DECK_BLOCK } from "./engine/constants.js";
import { createZoneManager } from "./engine/ZoneManager.js";
import { createEventBus }    from "./engine/EventBus.js";
import { createLifecycleManager } from "./engine/LifecycleManager.js";
import {
  GRID_STEP,
  empireGridZone, parseEmpireGridZone,
  systemSlotZone, featureSlotZone, conditionSlotZone, captureTokenZone,
  parseSystemSlotZone, parseFeatureSlotZone, parseConditionSlotZone,
  findNextConditionSlot,
} from "./engine/zones.js";

// Cards
import {
  CARD_DEFS, CARD_EFFECTS, DRAFT_SECTIONS,
  createCardInstance, resetUid,
} from "./cards/index.js";

// Components
import { CardViewerContext }  from "./components/CardViewerContext.js";
import { CardView }           from "./components/CardView.jsx";
import { ActionCardView }     from "./components/ActionCardView.jsx";
import { DrawKeepModal }      from "./components/DrawKeepModal.jsx";
import { CollectionPanel }    from "./components/CollectionPanel.jsx";
import { SystemCard }         from "./components/SystemCard.jsx";
import { BuildPanel }         from "./components/BuildPanel.jsx";
import { DeckWidget }         from "./components/DeckWidget.jsx";
import { CardDetailOverlay }  from "./components/CardDetailOverlay.jsx";
import { Sidebar }            from "./components/Sidebar.jsx";

// ============================================================
// resolveCardEffects — pure dispatcher, no React state
// ============================================================
// Triggers: "Play" (action cards), "SubActionChosen" (sub-actions).
// Structures use CARD_EFFECTS directly in fireStructure.
// Conditions are handled by LifecycleManager standing listeners.
function resolveCardEffects(defId, trigger, ctx) {
  const effects = CARD_EFFECTS[defId] || [];
  const { zm, eb, cardId, systemInstanceId } = ctx;
  for (const effect of effects.filter(e => e.trigger === trigger)) {
    if (effect.verb === "emit") {
      eb.emit({ keywords: effect.emitKeywords, description: effect.description ?? `${CARD_DEFS[defId].name} activates` });
    } else {
      ctx.handlers?.[effect.verb]?.(effect, cardId, systemInstanceId);
    }
  }
}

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
  const [depletionAnim, setDepletionAnim] = useState(null); // null | { from, to, phase: "fly"|"impact" }
  const cardRefs = useRef(new Map()); // instanceId → DOM element, for animation positioning

  // Round loop
  const [roundPhase, setRoundPhase] = useState(ROUND_PHASE.ACTION_SELECT);
  const [roundNumber, setRoundNumber] = useState(1);

  // Generic draw-keep modal: null | { effect, offered, selectedId, actionCardId }
  const [drawKeepModal, setDrawKeepModal] = useState(null);
  // System action modal: null | { offered, selectedId, actionCardId }
  const [systemModal, setSystemModal] = useState(null);

  // Collection panels
  const [collectionOpen, setCollectionOpen] = useState(false);
  const [coreOpen, setCoreOpen] = useState(false);
  const [structureOpen, setStructureOpen] = useState(false);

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
      if (zm.getZoneIds(effect.sourceDeck).length < drawCount) {
        const discardIds = [...zm.getZoneIds(`${effect.sourceDeck}:Discard`)];
        for (const id of discardIds) zm.moveCard(id, effect.sourceDeck);
        zm.shuffle(effect.sourceDeck);
        eb.emit({ keywords: ["Draw"], description: `${effect.sourceDeck} reshuffled` });
      }
      const toDraw = zm.getZoneIds(effect.sourceDeck).slice(0, drawCount);
      for (const id of toDraw) zm.moveCard(id, offeredZone);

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

  // ── Confirm draw-keep selection ───────────────────────────────
  const confirmDrawKeep = useCallback((directId) => {
    const sid = directId ?? drawKeepModal?.selectedId;
    if (!sid || !drawKeepModal) return;
    const zm = zmRef.current; const eb = ebRef.current;
    if (!zm || !eb) return;
    const { effect, offered, actionCardId } = drawKeepModal;

    zm.moveCard(sid, effect.keepDest);
    const kept = zm.getCard(sid);
    eb.emit({ keywords: ["CardAcquired", "CardMoved"], description: `Acquired ${CARD_DEFS[kept.defId]?.name}` });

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
  }, [drawKeepModal, refreshLog]);

  // ── System Action: draw 3 sub-actions, keep 1 ────────────────
  const resolveSystemAction = useCallback((actionCardId) => {
    const zm = zmRef.current; const eb = ebRef.current;
    if (!zm || !eb) return;
    const deckZone = "ActionDeck:system:p0";
    const effectiveDraw = 3;

    if (zm.getZoneIds(deckZone).length < effectiveDraw) {
      const discardIds = [...zm.getZoneIds(`${deckZone}:Discard`)];
      for (const id of discardIds) zm.moveCard(id, deckZone);
      zm.shuffle(deckZone);
      eb.emit({ keywords: ["Draw"], description: "System action deck reshuffled" });
    }

    const toDraw = zm.getZoneIds(deckZone).slice(0, effectiveDraw);
    for (const id of toDraw) zm.moveCard(id, "Offered:system");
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

  // ── Activate: system selected ─────────────────────────────────
  const handleActivateSystem = useCallback((systemInstanceId) => {
    const zm = zmRef.current; const eb = ebRef.current;
    if (!zm || !eb || !pendingSubAction) return;

    const sysCard = zm.getCard(systemInstanceId);
    const sysDef  = sysCard ? CARD_DEFS[sysCard.defId] : null;
    const slotCount = sysDef?.carryingCapacity ?? 0;

    // Stash existing action hand cards
    for (const id of [...zm.getZoneIds("ActionHand:p0")])
      zm.moveCard(id, "ActionHandStash:p0");

    // Move structure cards into ActionHand so player sees what will fire
    for (let i = 0; i < slotCount; i++) {
      const slotCards = zm.getZone(systemSlotZone(systemInstanceId, i));
      if (slotCards.length === 0) continue;
      zm.moveCard(slotCards[0].instanceId, "ActionHand:p0");
      eb.emit({ keywords: ["Activate", "CardMoved"], description: `${CARD_DEFS[slotCards[0].defId].name} → hand` });
    }

    // Move conditions into ActionHand BEFORE firing Activate event
    // (so Riot's spawned condDamage lands in a free ConditionSlot)
    const condZones = Object.keys(zm.snapshot()).filter(z => parseConditionSlotZone(z, systemInstanceId) !== null);
    for (const zone of condZones) {
      const condCards = zm.getZone(zone);
      if (condCards.length > 0) {
        zm.moveCard(condCards[0].instanceId, "ActionHand:p0");
        eb.emit({ keywords: ["Condition", "CardMoved"], description: `${CARD_DEFS[condCards[0].defId].name} → hand` });
      }
    }

    // Fire Activate event — Riot's REACT listener runs here, spawning condDamage
    eb.emit({ keywords: ["Activate"], description: `Activating ${sysDef?.name ?? "system"}`, systemInstanceId });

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

    refreshLog();
  }, [pendingSubAction, refreshLog]);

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
        setDepletionAnim({ from, to, phase: "fly" });
        setTimeout(() => setDepletionAnim(p => p ? { ...p, phase: "impact" } : null), 350);
        setTimeout(() => setDepletionAnim(null), 900);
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
      refreshLog();
      return;
    }

    // Fire effect
    const spawnEffect = (CARD_EFFECTS[card.defId] || []).find(e => e.trigger === "Activate" && e.verb === "spawnToZone");
    if (spawnEffect) {
      zm.addCard(createCardInstance(spawnEffect.defId), "ActionHandStash:p0");
      eb.emit({ keywords: spawnEffect.emitKeywords, description: `${CARD_DEFS[card.defId].name} fires → ${CARD_DEFS[spawnEffect.defId].name}` });
    } else {
      const emitEffect = (CARD_EFFECTS[card.defId] || []).find(e => e.trigger === "Activate" && e.verb === "emit");
      if (emitEffect) eb.emit({ keywords: emitEffect.emitKeywords, description: emitEffect.description ?? `${CARD_DEFS[card.defId].name} activates` });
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
  }, [activationSystemId, refreshLog]);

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
    setPendingSubAction(prev => ({ ...prev, targetSystemId: systemInstanceId }));
    refreshLog();
  }, [pendingSubAction, refreshLog]);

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
  }, [pendingSubAction, resolveDrawKeep, refreshLog]);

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
      commitFleet: (effect, cId) => {
        zm.moveCard(cId, "Destroyed");
        eb.emit({ keywords: ["Fleet", "ActionCommit"], description: "Fleet action committed" });
        setRoundPhase(ROUND_PHASE.COMBAT);
        refreshLog();
      },
    };
    resolveCardEffects(card.defId, "Play", { zm, eb, cardId, handlers });
  }, [playedCard, activationSystemId, fireStructure, refreshLog, resolveDrawKeep, resolveSystemAction]);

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
  const activeCfg    = DRAFT_SECTIONS.find((s) => s.id === activeSection);
  const activeDraft  = activeSection ? draftState[activeSection] : null;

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
      style={{ height: "100vh", background: "#0a0e17", color: "#d4dce8", fontFamily: "'Courier New', monospace", display: "flex", flexDirection: "column", overflow: "hidden" }}
      onDragEnd={handleDragEnd}
    >
      {/* HEADER */}
      <div style={{ padding: "10px 24px", borderBottom: "1px solid #1e2a3a", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
        <div>
          <div style={{ fontSize: 16, fontWeight: 800, letterSpacing: "0.15em", textTransform: "uppercase", color: "#4fc3f7" }}>Star Empire</div>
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
      {phase === GAME_PHASE.SPLASH && (
        <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 24 }}>
          <div style={{ fontSize: 32, fontWeight: 800, letterSpacing: "0.2em", textTransform: "uppercase", color: "#4fc3f7" }}>Star Empire</div>
          <div style={{ fontSize: 12, color: "#7d8a9a", textAlign: "center", maxWidth: 420, lineHeight: 1.6 }}>
            Slay the Spire meets Race for the Galaxy by way of Twilight Imperium.
          </div>
          <button onClick={startGame} style={{ padding: "12px 32px", background: "transparent", border: "1px solid #4fc3f7", color: "#4fc3f7", fontFamily: "'Courier New', monospace", fontSize: 13, fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase", cursor: "pointer", borderRadius: 4 }}
            onMouseEnter={(e) => { e.target.style.background = "#4fc3f7"; e.target.style.color = "#0a0e17"; }}
            onMouseLeave={(e) => { e.target.style.background = "transparent"; e.target.style.color = "#4fc3f7"; }}
          >Begin Draft</button>
        </div>
      )}

      {/* DRAFT PHASE */}
      {phase === GAME_PHASE.DRAFT && (
        <div style={{ flex: 1, display: "grid", gridTemplateColumns: "1fr 220px", overflow: "hidden" }}>
          <div style={{ display: "flex", flexDirection: "column", overflow: "hidden" }}>
            {/* Tabs */}
            <div style={{ display: "flex", borderBottom: "1px solid #1e2a3a", background: "#0c1019", flexShrink: 0 }}>
              {DRAFT_SECTIONS.map((section) => {
                const ds = draftState[section.id];
                const isActive   = activeSection === section.id;
                const isComplete = ds && ds.selected.size === ds.keepCount;
                return (
                  <div key={section.id} onClick={() => setActiveSection(section.id)} style={{ padding: "10px 20px", cursor: "pointer", borderBottom: isActive ? "2px solid #4fc3f7" : "2px solid transparent", color: isActive ? "#4fc3f7" : isComplete ? "#43a047" : "#4a5568", fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", display: "flex", alignItems: "center", gap: 6 }}>
                    <span>{section.icon}</span><span>{section.label}</span>
                    {isComplete && <span style={{ fontSize: 10 }}>✓</span>}
                  </div>
                );
              })}
            </div>
            {/* Cards */}
            <div style={{ flex: 1, padding: 24, overflowY: "auto" }}>
              {activeCfg && activeDraft && (
                <div>
                  <div style={{ fontSize: 13, color: "#7d8a9a", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.1em" }}>{activeCfg.label}</div>
                  <div style={{ fontSize: 11, color: "#4a5568", marginBottom: 20 }}>
                    {activeCfg.description}
                    <span style={{ marginLeft: 12, color: activeDraft.selected.size === activeDraft.keepCount ? "#43a047" : "#7d8a9a" }}>
                      {activeDraft.selected.size} / {activeDraft.keepCount} selected
                    </span>
                  </div>
                  <div style={{ display: "flex", gap: 16, flexWrap: "wrap", justifyContent: "center" }}>
                    {activeDraft.offered.map((card) => {
                      const isSel  = activeDraft.selected.has(card.instanceId);
                      const canSel = isSel || activeDraft.selected.size < activeDraft.keepCount;
                      return <CardView key={card.instanceId} card={card} selected={isSel} dimmed={!canSel} onClick={canSel ? () => toggleCard(activeSection, card.instanceId) : undefined} />;
                    })}
                  </div>
                </div>
              )}
            </div>
            {/* Bottom tray */}
            <div style={{ borderTop: "1px solid #1e2a3a", background: "#0c1019", padding: "12px 24px", display: "flex", alignItems: "center", gap: 16, minHeight: 56, flexShrink: 0 }}>
              <div style={{ flex: 1, display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                {DRAFT_SECTIONS.map((section) => {
                  const ds = draftState[section.id]; if (!ds) return null;
                  const picks = ds.offered.filter((c) => ds.selected.has(c.instanceId));
                  return (
                    <div key={section.id} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <span style={{ fontSize: 9, color: "#4a5568", textTransform: "uppercase", letterSpacing: "0.08em", minWidth: 55 }}>{section.icon} {section.label.split(" ").pop()}:</span>
                      {picks.map((card) => {
                        const def = CARD_DEFS[card.defId];
                        const rc  = (def?.rarity === "Common" ? "#6b7280" : def?.rarity === "Uncommon" ? "#d4dce8" : def?.rarity === "Rare" ? "#4caf50" : def?.rarity === "Legendary" ? "#2196f3" : "#9c27b0");
                        return (
                          <div key={card.instanceId} onClick={() => setActiveSection(section.id)} style={{ padding: "4px 10px", borderRadius: 4, border: `1px solid ${rc}66`, background: `${rc}11`, fontSize: 10, fontWeight: 600, color: "#d4dce8", cursor: "pointer", display: "flex", alignItems: "center", gap: 4 }}>
                            {def?.name}<span style={{ fontSize: 8, color: "#4fc3f7" }}>↩</span>
                          </div>
                        );
                      })}
                      {Array.from({ length: ds.keepCount - picks.length }).map((_, i) => (
                        <div key={`e-${i}`} style={{ width: 60, height: 24, borderRadius: 4, border: "1px dashed #1e2a3a", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, color: "#4a5568" }}>?</div>
                      ))}
                    </div>
                  );
                })}
              </div>
              <button onClick={allComplete ? finalizeDraft : undefined} disabled={!allComplete} style={{ padding: "8px 24px", border: "none", borderRadius: 4, fontFamily: "'Courier New', monospace", fontSize: 11, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", cursor: allComplete ? "pointer" : "default", background: allComplete ? "#4fc3f7" : "#1e2a3a", color: allComplete ? "#0a0e17" : "#4a5568", whiteSpace: "nowrap" }}>Confirm Draft</button>
            </div>
          </div>
          <Sidebar zoneSnapshot={zoneSnapshot} zoneNames={zoneNames} inspectedZone={inspectedZone} setInspectedZone={setInspectedZone} eventLog={eventLog} logEndRef={logEndRef} />
        </div>
      )}

      {/* PLAY PHASE */}
      {phase === GAME_PHASE.PLAY && (
        <div style={{ flex: 1, display: "grid", gridTemplateColumns: "1fr 220px", overflow: "hidden" }}>
          <div style={{ display: "flex", flexDirection: "column", overflow: "hidden" }}>

            {/* PLAY AREA */}
            <div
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
                      <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: "0.2em", textTransform: "uppercase", fontFamily: "'Courier New', monospace", color: activateMode ? "#66bb6a66" : buildMode ? "#ff980066" : "#29b6f666" }}>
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
                      <div key={`${coords.x},${coords.y}`} style={{ position: "absolute", transform: `translate(${coords.x * GRID_STEP}px, ${coords.y * GRID_STEP}px)`, pointerEvents: "all" }}>
                        <SystemCard card={systemCard} structureCount={structureCount} featureCount={featureCount} conditionCards={conditionCards} damageCount={damageCount} captureCount={captureCount} isFrontier={isFrontier} activateMode={activateMode && !isFrontier} maintenanceMode={maintenanceMode} buildMode={buildMode} onClick={handleClick} />
                      </div>
                    );
                  })}
                </div>
              )}

              {/* SYSTEM PANEL */}
              {selectedSystemData && (
                <div onClick={() => setSelectedSystem(null)} style={{ position: "absolute", inset: 0, zIndex: 20, background: "rgba(10,14,23,0.7)", display: "flex", alignItems: "flex-end" }}>
                  <div onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxHeight: "75%", background: "#0c1019", borderTop: "1px solid #1e2a3a", display: "flex", flexDirection: "column", overflow: "hidden" }}>
                    <div style={{ padding: "12px 20px", borderBottom: "1px solid #1e2a3a", flexShrink: 0 }}>
                      <span style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.15em", color: "#f6c90e" }}>{selectedSystemData.sysDef?.name ?? "System"}</span>
                    </div>
                    <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
                      <div style={{ flex: 1, display: "flex", flexDirection: "column", borderRight: "1px solid #1e2a3a", overflow: "hidden" }}>
                        <div style={{ padding: "8px 20px", borderBottom: "1px solid #1e2a3a", flexShrink: 0 }}>
                          <span style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: "#f6c90e" }}>Structures</span>
                          <span style={{ fontSize: 9, color: "#4a5568", marginLeft: 8 }}>{selectedSystemData.structureCards.length} installed</span>
                        </div>
                        <div style={{ overflowY: "auto", padding: "16px 20px", display: "flex", gap: 16, flexWrap: "wrap", alignContent: "flex-start" }}>
                          {selectedSystemData.structureCards.length === 0
                            ? <div style={{ fontSize: 10, color: "#4a5568", fontStyle: "italic" }}>No structures installed.</div>
                            : selectedSystemData.structureCards.map(card => <CardView key={card.instanceId} card={card} />)
                          }
                        </div>
                      </div>
                      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", borderRight: selectedSystemData.conditionCards.length > 0 ? "1px solid #1e2a3a" : "none" }}>
                        <div style={{ padding: "8px 20px", borderBottom: "1px solid #1e2a3a", flexShrink: 0 }}>
                          <span style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: "#26c6da" }}>Features</span>
                          <span style={{ fontSize: 9, color: "#4a5568", marginLeft: 8 }}>{selectedSystemData.featureCards.length} installed</span>
                        </div>
                        <div style={{ overflowY: "auto", padding: "16px 20px", display: "flex", gap: 16, flexWrap: "wrap", alignContent: "flex-start" }}>
                          {selectedSystemData.featureCards.length === 0
                            ? <div style={{ fontSize: 10, color: "#4a5568", fontStyle: "italic" }}>No features.</div>
                            : selectedSystemData.featureCards.map(card => <CardView key={card.instanceId} card={card} />)
                          }
                        </div>
                      </div>
                      {selectedSystemData.conditionCards.length > 0 && (
                        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
                          <div style={{ padding: "8px 20px", borderBottom: "1px solid #1e2a3a", flexShrink: 0 }}>
                            <span style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.12em", color: "#ef5350" }}>Conditions</span>
                            <span style={{ fontSize: 9, color: "#4a5568", marginLeft: 8 }}>{selectedSystemData.conditionCards.length} active</span>
                          </div>
                          <div style={{ overflowY: "auto", padding: "16px 20px", display: "flex", gap: 16, flexWrap: "wrap", alignContent: "flex-start" }}>
                            {selectedSystemData.conditionCards.map(card => <CardView key={card.instanceId} card={card} />)}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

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
            </div>

            {/* HAND TRAY */}
            <div style={{ borderTop: `1px solid ${activationSystemId ? "#66bb6a44" : roundPhase === ROUND_PHASE.COMBAT ? "#ef535044" : "#1e2a3a"}`, background: activationSystemId ? "#0a1a0e" : "#0c1019", flexShrink: 0, display: "flex", flexDirection: "column", minHeight: 220, transition: "background 0.3s, border-color 0.3s" }}>
              {roundPhase === ROUND_PHASE.COMBAT && !activationSystemId && (
                <div style={{ padding: "5px 20px", borderBottom: "1px solid #ef535022", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
                  <span style={{ fontSize: 9, fontFamily: "'Courier New', monospace", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.15em", color: "#ef535088" }}>⚔ Combat Phase</span>
                  <button onClick={advanceRound} style={{ padding: "4px 14px", border: "1px solid #ef535055", borderRadius: 3, background: "transparent", color: "#ef5350", cursor: "pointer", fontFamily: "'Courier New', monospace", fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em" }}>End Round ✓</button>
                </div>
              )}
              {activationSystemId && (
                <div style={{ padding: "5px 20px", borderBottom: "1px solid #66bb6a22", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
                  <span style={{ fontSize: 9, fontFamily: "'Courier New', monospace", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.15em", color: "#66bb6a88" }}>▶ System Activation</span>
                  <button onClick={finishActivation} style={{ padding: "4px 14px", border: "1px solid #66bb6a55", borderRadius: 3, background: "transparent", color: "#66bb6a", cursor: "pointer", fontFamily: "'Courier New', monospace", fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em" }}>Done ✓</button>
                </div>
              )}

              {/* Scrollable cards */}
              <div style={{ flex: 1, display: "flex", alignItems: "center" }}>
                {!handScrollPos.atStart && (
                  <div onClick={() => handScrollRef.current?.scrollBy({ left: -160, behavior: "smooth" })} style={{ width: 32, height: "100%", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#4a5568", fontSize: 18, userSelect: "none", borderRight: "1px solid #1e2a3a" }}>◀</div>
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
                          <div style={{ position: "absolute", bottom: 6, left: 0, right: 0, textAlign: "center", fontSize: 8, fontFamily: "'Courier New', monospace", textTransform: "uppercase", letterSpacing: "0.1em", color: "#ef5350aa", pointerEvents: "none" }}>Will Trigger</div>
                        </div>
                      );
                    }
                    if (isStructure) {
                      return (
                        <div key={card.instanceId} ref={el => el ? cardRefs.current.set(card.instanceId, el) : cardRefs.current.delete(card.instanceId)} draggable onDragStart={(e) => { e.dataTransfer.setData("text/plain", card.instanceId); e.dataTransfer.effectAllowed = "move"; handleDragStart(card.instanceId); }} style={{ position: "relative", flexShrink: 0, cursor: "grab" }}>
                          <CardView card={card} />
                          <div style={{ position: "absolute", inset: 0, borderRadius: 8, border: "2px solid #f6c90e66", pointerEvents: "none" }} />
                          <div style={{ position: "absolute", bottom: 6, left: 0, right: 0, textAlign: "center", fontSize: 8, fontFamily: "'Courier New', monospace", textTransform: "uppercase", letterSpacing: "0.1em", color: "#f6c90eaa", pointerEvents: "none" }}>Drag to Fire</div>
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
                  <div onClick={() => handScrollRef.current?.scrollBy({ left: 160, behavior: "smooth" })} style={{ width: 32, height: "100%", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#4a5568", fontSize: 18, userSelect: "none", borderLeft: "1px solid #1e2a3a" }}>▶</div>
                )}
              </div>
            </div>
          </div>

          <Sidebar zoneSnapshot={zoneSnapshot} zoneNames={zoneNames} inspectedZone={inspectedZone} setInspectedZone={setInspectedZone} eventLog={eventLog} logEndRef={logEndRef} />
        </div>
      )}

      {/* BUILD PANEL */}
      {buildSystemId && <BuildPanel systemInstanceId={buildSystemId} zoneSnapshot={zoneSnapshot} onSlotDrop={handleBuildSlotDrop} onHandDrop={handleBuildHandDrop} onComplete={completeBuild} />}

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
          confirmLabel={drawKeepModal.effect.confirmLabel ?? "Confirm"}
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

      {/* CARD DETAIL OVERLAY */}
      {viewedCard && <CardDetailOverlay card={viewedCard} onClose={() => setViewedCard(null)} />}

      {/* DEPLETION CANCEL ANIMATION */}
      {depletionAnim && (() => {
        const { from, to, phase } = depletionAnim;
        const dx = Math.round(from.left - to.left);
        const dy = Math.round(from.top  - to.top);
        const keyframes = phase === "fly"
          ? `@keyframes _depFly{from{transform:translate(${dx}px,${dy}px);opacity:1}to{transform:translate(0,0);opacity:0.9}}`
          : `@keyframes _depX{0%{transform:scale(0.4);opacity:1}60%{transform:scale(1.15);opacity:1}100%{transform:scale(1);opacity:0}}`;
        return (
          <div style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 9999 }}>
            <style>{keyframes}</style>
            {phase === "fly" && (
              <div style={{ position: "absolute", left: to.left, top: to.top, width: to.width, height: to.height, background: "#ef535088", border: "2px solid #ef5350", borderRadius: 8, animation: "_depFly 0.35s ease forwards" }} />
            )}
            {phase === "impact" && (
              <div style={{ position: "absolute", left: to.left, top: to.top, width: to.width, height: to.height, display: "flex", alignItems: "center", justifyContent: "center", animation: "_depX 0.55s ease forwards" }}>
                <span style={{ fontSize: 72, fontWeight: 900, color: "#ef5350", lineHeight: 1, userSelect: "none" }}>✕</span>
              </div>
            )}
          </div>
        );
      })()}
    </div>
    </CardViewerContext.Provider>
  );
}
