// ============================================================
// useGameState — v2
// ============================================================
// Owns ZoneManager + EventBus refs. Initialises game state on
// startGame and derives rendering-friendly slices from the zone
// snapshot so components never touch the ZoneManager directly.

import { useState, useRef, useCallback, useMemo } from "react";

import { GAME_PHASE, ALL_BORDERS, BORDER, SUB_PHASE, HULL_ORDER, DRONE_ORDER } from "../engine/constants.js";
import { createZoneManager }                           from "../engine/ZoneManager.js";
import { createEventBus }                              from "../engine/EventBus.js";
import { createLifecycleManager }                      from "../engine/LifecycleManager.js";
import {
  DECK,
  HAND_ZONE,
  RESERVES_ZONE,
  borderPlanetZone,
  borderShipsZone,
  borderFlagshipZone,
  shipDesignSlotZone,
  droneDesignSlotZone,
  MENACE_DECK_ZONE,
  MENACE_SHIPS_ZONE,
  MENACE_PLANET_ZONE,
  findNextPlanetSlot,
}                                                      from "../engine/zones.js";
import { PLANET_DEFS }                                 from "../cards/planets.js";
import { HULL_DEFS, DRONE_DEFS }                       from "../cards/ships.js";
import { WEAPON_DEFS }                                 from "../cards/weapons.js";
import { MODULE_DEFS }                                 from "../cards/modules.js";
import { CORE_DEFS }                                   from "../cards/cores.js";
import { createCardInstance }                          from "../cards/index.js";
import { MENACE_DEFS }                                 from "../cards/menace.js";
import { usePlanetActions }                            from "./usePlanetActions.js";
import { useDesignBay }                                from "./useDesignBay.js";
import { useCombat }                                   from "./useCombat.js";

export function useGameState() {
  // Engine singletons — created once, never recreated
  const zmRef = useRef(null);
  const ebRef = useRef(null);
  if (!zmRef.current) {
    zmRef.current = createZoneManager();
    ebRef.current = createEventBus();
  }

  const lmRef = useRef(null);
  if (!lmRef.current) {
    lmRef.current = createLifecycleManager(ebRef.current, zmRef.current);
  }

  // combatState — mutates mid-combat; useRef avoids spurious re-renders.
  const combatStateRef = useRef(new Map());

  const getCombatState = useCallback((instanceId) =>
    combatStateRef.current.get(instanceId) ?? { damage: 0, tokens: [] },
  []);

  const applyDamage = useCallback((instanceId, amount) => {
    const prev = combatStateRef.current.get(instanceId) ?? { damage: 0, tokens: [] };
    combatStateRef.current.set(instanceId, { ...prev, damage: prev.damage + amount });
  }, []);

  const addToken = useCallback((instanceId, token) => {
    const prev = combatStateRef.current.get(instanceId) ?? { damage: 0, tokens: [] };
    combatStateRef.current.set(instanceId, { ...prev, tokens: [...prev.tokens, token] });
  }, []);

  const removeToken = useCallback((instanceId, token) => {
    const prev = combatStateRef.current.get(instanceId) ?? { damage: 0, tokens: [] };
    combatStateRef.current.set(instanceId, { ...prev, tokens: prev.tokens.filter(t => t !== token) });
  }, []);

  const [phase,            setPhase]           = useState(GAME_PHASE.SPLASH);
  const [roundNumber,      setRoundNumber]      = useState(0);
  const [vp,               setVp]               = useState(0);        // eslint-disable-line no-unused-vars
  const [zonesSnapshot,    setZonesSnapshot]    = useState({});
  const [selectedPlanetId, setSelectedPlanetId] = useState(null);
  const [tappedCards,      setTappedCards]      = useState(() => new Set());

  // ── Modal sub-phase state ────────────────────────────────────
  const [subPhase,     setSubPhase]     = useState(SUB_PHASE.NONE);
  const [subPhaseData, setSubPhaseData] = useState({});

  // ── Bonus flags (not phase locks) ───────────────────────────
  const [shipCostDiscount,      setShipCostDiscount]      = useState(false);
  const [freeRedesignAvailable, setFreeRedesignAvailable] = useState(false);

  // ── Combat sub-phase state ───────────────────────────────────
  const [combatSubPhase,   setCombatSubPhase]   = useState("idle");
  const [playerActedShips, setPlayerActedShips] = useState(() => new Set());
  const [menaceActedShips, setMenaceActedShips] = useState(() => new Set());
  const [selectedAttacker, setSelectedAttacker] = useState(null);
  const [pendingActions,   setPendingActions]   = useState({ player: null, menace: null });
  const [combatLog,        setCombatLog]        = useState(null);

  // Re-snapshot zones into React state so renders stay in sync
  const resync = useCallback(() => {
    setZonesSnapshot(zmRef.current.snapshot());
  }, []);

  // ── Sub-phase actions (defined before usePlanetActions) ──────

  const enterShipDesign = useCallback(() => {
    if (phase !== GAME_PHASE.PLANET_ACTIVATION && !freeRedesignAvailable) return;
    setSubPhase(SUB_PHASE.SHIP_DESIGN);
    setSubPhaseData({});
  }, [phase, freeRedesignAvailable]);

  const exitShipDesign = useCallback(() => {
    setSubPhase(SUB_PHASE.NONE);
    setSubPhaseData({});
    setFreeRedesignAvailable(false);
  }, []);

  const enterShipMove = useCallback((shipId) => {
    setSubPhase(SUB_PHASE.SHIP_MOVE);
    setSubPhaseData({ shipId });
  }, []);

  // Planet action hook — receives callbacks instead of owning modal flags
  const { executePlanetAction } = usePlanetActions(zmRef.current, ebRef.current, resync, {
    onEnterShipMove:       enterShipMove,
    onEnterShipDesign:     enterShipDesign,
    setShipCostDiscount,
    setFreeRedesignAvailable,
  });

  // Design Bay hook
  const {
    attachCard,
    buildShip: dbBuildShip,
    getDesignsWithAttachments,
  } = useDesignBay(zmRef, ebRef, resync);

  // Combat hook
  const { resolveActionRound } = useCombat(zmRef, combatStateRef, applyDamage, resync, ebRef);

  // ── canInteract helper ───────────────────────────────────────
  // Returns true if the player can interact with the given feature right now.
  // feature: "hand" | "planets" | "design_bay" | "borders" | "reserves" | "combat"
  const canInteract = useCallback((feature) => {
    if (feature === "design_bay" && freeRedesignAvailable) return true;
    switch (phase) {
      case GAME_PHASE.PLANET_DEPLOYMENT:
        if (subPhase !== SUB_PHASE.NONE) return false;
        return ["hand", "borders"].includes(feature);
      case GAME_PHASE.PLANET_ACTIVATION:
        if (subPhase === SUB_PHASE.NONE || subPhase === SUB_PHASE.SHIP_DESIGN) {
          return ["planets", "design_bay"].includes(feature);
        }
        if (subPhase === SUB_PHASE.SHIP_MOVE) {
          return ["borders", "reserves"].includes(feature);
        }
        return false;
      case GAME_PHASE.COMBAT:
        if (subPhase !== SUB_PHASE.NONE) return false;
        return ["combat"].includes(feature);
      default: return false;
    }
  }, [phase, subPhase, freeRedesignAvailable]);

  // ── Actions ──────────────────────────────────────────────────

  const startGame = useCallback(() => {
    const zm = zmRef.current;

    HULL_ORDER.forEach((hullId, i) => {
      const def = HULL_DEFS[hullId];
      zm.addCard(createCardInstance(hullId, { name: def.name, hp: def.hp, slots: def.slots, kind: "hull" }), shipDesignSlotZone(i));
    });

    DRONE_ORDER.forEach((droneId, i) => {
      const def = DRONE_DEFS[droneId];
      zm.addCard(createCardInstance(droneId, { name: def.name, hp: def.hp, slots: def.slots, keywords: def.keywords, kind: "drone" }), droneDesignSlotZone(i));
    });

    Object.keys(WEAPON_DEFS).forEach(defId => {
      const def = WEAPON_DEFS[defId];
      zm.addCard(createCardInstance(defId, { name: def.name, kind: "weapon", description: def.description }), DECK.WEAPONS);
    });
    Object.keys(MODULE_DEFS).forEach(defId => {
      const def = MODULE_DEFS[defId];
      zm.addCard(createCardInstance(defId, { name: def.name, kind: "module", description: def.description }), DECK.MODULES);
    });
    Object.keys(CORE_DEFS).forEach(defId => {
      const def = CORE_DEFS[defId];
      zm.addCard(createCardInstance(defId, { name: def.name, kind: "core", description: def.description }), DECK.CORES);
    });

    Object.keys(PLANET_DEFS).forEach(defId => {
      const def = PLANET_DEFS[defId];
      zm.addCard(
        createCardInstance(defId, { name: def.name, rarity: def.rarity, hp: def.hp, action: def.action, deployDrone: def.deployDrone }),
        DECK.PLANETS,
      );
    });
    zm.shuffle(DECK.PLANETS);
    [...zm.getZoneIds(DECK.PLANETS)].forEach(id => zm.moveCard(id, HAND_ZONE));

    combatStateRef.current.clear();
    const mcDef = MENACE_DEFS.menace_corvette;
    zm.addCard(
      createCardInstance("menace_corvette", {
        name:       mcDef.name,
        hp:         mcDef.hp,
        damage:     mcDef.damage,
        damageType: mcDef.damageType,
        kind:       "menace",
      }),
      MENACE_SHIPS_ZONE,
    );

    setPhase(GAME_PHASE.PLANET_DEPLOYMENT);
    ebRef.current.emit({ type: "RoundStart", round: 1 });
    setRoundNumber(1);
    setZonesSnapshot(zm.snapshot());
  }, []);

  const selectPlanet = useCallback((instanceId) => {
    setSelectedPlanetId(prev => prev === instanceId ? null : instanceId);
  }, []);

  const placePlanet = useCallback((instanceId, border) => {
    if (phase !== GAME_PHASE.PLANET_DEPLOYMENT || subPhase !== SUB_PHASE.NONE) return;
    const zm = zmRef.current;
    const card = zm.getCard(instanceId);

    const slot = findNextPlanetSlot((z) => zm.getZone(z), border);
    zm.moveCard(instanceId, borderPlanetZone(border, slot));
    ebRef.current.emit({ type: "CardPlaced", instanceId, border, zone: borderPlanetZone(border, slot) });

    if (card?.deployDrone && DRONE_DEFS[card.deployDrone]) {
      const droneDef = DRONE_DEFS[card.deployDrone];
      const droneInstance = createCardInstance(card.deployDrone, {
        name:     droneDef.name,
        hp:       droneDef.hp,
        slots:    droneDef.slots,
        keywords: droneDef.keywords,
        kind:     "drone",
      });
      zm.addCard(droneInstance, borderShipsZone(border));
    }

    setSelectedPlanetId(null);
    resync();

    if (zm.getZoneIds(HAND_ZONE).length === 0) {
      setPhase(GAME_PHASE.PLANET_ACTIVATION);
    }
  }, [phase, subPhase, resync]);

  const tapCard = useCallback((instanceId) => {
    setTappedCards(prev => new Set([...prev, instanceId]));
  }, []);

  const tapPlanet = useCallback((instanceId) => {
    if (phase !== GAME_PHASE.PLANET_ACTIVATION || subPhase !== SUB_PHASE.NONE) return;
    tapCard(instanceId);
    const card = zmRef.current.getCard(instanceId);
    if (card) executePlanetAction(card);
    resync();
  }, [phase, subPhase, tapCard, executePlanetAction, resync]);

  const untapAll = useCallback(() => {
    setTappedCards(new Set());
  }, []);

  const attachToDesign = useCallback((designId, slotType, cardInstanceId) => {
    attachCard(designId, slotType, cardInstanceId);
    if (freeRedesignAvailable) {
      console.log("[attachToDesign] free redesign consumed");
      setFreeRedesignAvailable(false);
    }
  }, [attachCard, freeRedesignAvailable]);

  const buildShip = useCallback((slotIndex) => {
    dbBuildShip(slotIndex);
    if (shipCostDiscount) {
      setShipCostDiscount(false);
    }
  }, [dbBuildShip, shipCostDiscount, setShipCostDiscount]);

  const confirmShipMove = useCallback((border) => {
    const { shipId } = subPhaseData;
    if (!shipId) return;
    zmRef.current.moveCard(shipId, borderShipsZone(border));
    setSubPhase(SUB_PHASE.NONE);
    setSubPhaseData({});
    resync();
  }, [subPhaseData, resync]);

  const cancelShipMove = useCallback(() => {
    setSubPhase(SUB_PHASE.NONE);
    setSubPhaseData({});
  }, []);

  const beginCombat = useCallback(() => {
    if (phase !== GAME_PHASE.PLANET_ACTIVATION || subPhase !== SUB_PHASE.NONE) return;
    setPhase(GAME_PHASE.COMBAT);
    setCombatSubPhase("player_targeting");
    setPlayerActedShips(new Set());
    setMenaceActedShips(new Set());
    setSelectedAttacker(null);
    setPendingActions({ player: null, menace: null });
  }, [phase, subPhase]);

  const endRound = useCallback(() => {
    const zm = zmRef.current;

    setTappedCards(new Set());

    const mcDef = MENACE_DEFS.menace_corvette;
    zm.addCard(
      createCardInstance("menace_corvette", {
        name:       mcDef.name,
        hp:         mcDef.hp,
        damage:     mcDef.damage,
        damageType: mcDef.damageType,
        kind:       "menace",
      }),
      MENACE_SHIPS_ZONE,
    );

    ebRef.current.emit({ type: "RoundEnd", round: roundNumber });
    setRoundNumber(prev => prev + 1);
    setPhase(GAME_PHASE.PLANET_DEPLOYMENT);
    ebRef.current.emit({ type: "RoundStart", round: roundNumber + 1 });
    setCombatLog(null);
    setCombatSubPhase("idle");
    setPlayerActedShips(new Set());
    setMenaceActedShips(new Set());
    setSelectedAttacker(null);
    setPendingActions({ player: null, menace: null });
    setSubPhase(SUB_PHASE.NONE);
    setSubPhaseData({});
    resync();
  }, [resync, roundNumber]);

  // ── Combat targeting actions ─────────────────────────────────

  const selectAttacker = useCallback((instanceId) => {
    if (phase !== GAME_PHASE.COMBAT) return;
    if (combatSubPhase !== "player_targeting") return;
    if (playerActedShips.has(instanceId)) return;
    setSelectedAttacker(instanceId);
  }, [phase, combatSubPhase, playerActedShips]);

  const onAttackerDropped = useCallback((attackerId, targetId) => {
    if (subPhase !== SUB_PHASE.NONE || phase !== GAME_PHASE.COMBAT) return;
    if (combatSubPhase !== "player_targeting") return;
    if (playerActedShips.has(attackerId)) return;

    const zm = zmRef.current;
    const unActedMenace = (zm.getZone(MENACE_SHIPS_ZONE) ?? [])
      .filter(s => !menaceActedShips.has(s.instanceId));
    const menaceAttacker = unActedMenace[0] ?? null;

    let menaceAction = null;
    if (menaceAttacker) {
      const playerShips = (zm.getZone(borderShipsZone(BORDER.CORE)) ?? [])
        .filter(s => s.kind !== "menace");
      const target = playerShips.length > 0
        ? playerShips.reduce((best, s) => {
            const bHp = (best.hp ?? 1) - getCombatState(best.instanceId).damage;
            const sHp = (s.hp ?? 1) - getCombatState(s.instanceId).damage;
            return sHp < bHp ? s : best;
          })
        : null;
      if (target) {
        menaceAction = { attackerId: menaceAttacker.instanceId, targetId: target.instanceId };
      }
    }

    const actions = { player: { attackerId, targetId }, menace: menaceAction };
    const newLog = resolveActionRound(actions);
    setCombatLog(prev => [...(prev ?? []), ...newLog]);

    const newPlayerActed = new Set([...playerActedShips, attackerId]);
    const newMenaceActed = menaceAction
      ? new Set([...menaceActedShips, menaceAction.attackerId])
      : new Set([...menaceActedShips]);

    setPlayerActedShips(newPlayerActed);
    setMenaceActedShips(newMenaceActed);
    setSelectedAttacker(null);
    setPendingActions({ player: null, menace: null });

    const survivingPlayer = (zm.getZone(borderShipsZone(BORDER.CORE)) ?? [])
      .filter(s => s.kind !== "menace");
    const survivingMenace = zm.getZone(MENACE_SHIPS_ZONE) ?? [];
    const unActedPlayer = survivingPlayer.filter(s => !newPlayerActed.has(s.instanceId));
    const unActedMenace2 = survivingMenace.filter(s => !newMenaceActed.has(s.instanceId));

    if (unActedPlayer.length === 0 || unActedMenace2.length === 0) {
      setCombatSubPhase("done");
    } else {
      setCombatSubPhase("player_targeting");
    }
  }, [phase, subPhase, combatSubPhase, playerActedShips, menaceActedShips, resolveActionRound, getCombatState]);

  // ── Derived state ────────────────────────────────────────────

  const borders = useMemo(() => {
    const result = {};
    for (const border of ALL_BORDERS) {
      const deployed = zonesSnapshot[borderShipsZone(border)] ?? [];
      let ships = border === "home"
        ? [...(zonesSnapshot[RESERVES_ZONE] ?? []), ...deployed]
        : deployed;
      if (border === BORDER.CORE) {
        ships = [...ships, ...(zonesSnapshot[MENACE_SHIPS_ZONE] ?? [])];
      }
      result[border] = {
        planets: Array.from({ length: 10 }, (_, n) =>
          zonesSnapshot[borderPlanetZone(border, n)] ?? []
        ).flat(),
        ships,
        flagship: (zonesSnapshot[borderFlagshipZone(border)] ?? [])[0] ?? null,
      };
    }
    return result;
  }, [zonesSnapshot]);

  const planetHand = useMemo(() => zonesSnapshot[HAND_ZONE] ?? [], [zonesSnapshot]);

  const validDropTargets = useMemo(() => {
    if (!selectedPlanetId) return new Set();
    const counts   = Object.fromEntries(ALL_BORDERS.map(b => [b, borders[b].planets.length]));
    const minCount = Math.min(...ALL_BORDERS.map(b => counts[b]));
    return new Set(ALL_BORDERS.filter(b => counts[b] === minCount));
  }, [selectedPlanetId, borders]);

  const designs = useMemo(() => ({
    ships:  getDesignsWithAttachments(zonesSnapshot),
    drones: DRONE_ORDER.map((_, i) => (zonesSnapshot[droneDesignSlotZone(i)] ?? [])[0] ?? null),
  }), [zonesSnapshot, getDesignsWithAttachments]);

  const subDecks = useMemo(() => ({
    weapons: zonesSnapshot[DECK.WEAPONS] ?? [],
    modules: zonesSnapshot[DECK.MODULES] ?? [],
    cores:   zonesSnapshot[DECK.CORES]   ?? [],
  }), [zonesSnapshot]);

  const reserves = useMemo(() => zonesSnapshot[RESERVES_ZONE] ?? [], [zonesSnapshot]);

  const menace = useMemo(() => ({
    deck:         zonesSnapshot[MENACE_DECK_ZONE]  ?? [],
    activeShips:  zonesSnapshot[MENACE_SHIPS_ZONE] ?? [],
    activePlanet: (zonesSnapshot[MENACE_PLANET_ZONE] ?? [])[0] ?? null,
  }), [zonesSnapshot]);

  return {
    phase,
    roundNumber,
    vp: 0,
    borders,
    designs,
    subDecks,
    reserves,
    menace,
    planetHand,
    selectedPlanetId,
    validDropTargets,
    tappedCards,
    shipCostDiscount,
    freeRedesignAvailable,
    combatStateRef,
    getCombatState,
    combatSubPhase,
    selectedAttacker,
    pendingActions,
    playerActedShips,
    menaceActedShips,
    combatLog,
    subPhase,
    subPhaseData,
    canInteract,
    dispatch: {
      startGame,
      tapPlanet,
      selectPlanet,
      placePlanet,
      tapCard,
      attachToDesign,
      buildShip,
      enterShipDesign,
      exitShipDesign,
      enterShipMove,
      confirmShipMove,
      cancelShipMove,
      beginCombat,
      endRound,
      untapAll,
      selectAttacker,
      onAttackerDropped,
      addToken,
      removeToken,
    },
  };
}
