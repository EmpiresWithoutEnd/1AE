// ============================================================
// ZONE MANAGER
// ============================================================
// Tracks which cards are in which zones.  Pure JS — no React.
//
// Usage:
//   const zm = createZoneManager();
//   zm.onMove(lifecycleManager.onCardMoved);
//   zm.addCard(card, "Hand:p0");
//   zm.moveCard(card.instanceId, "PlayArea:p0");

export function createZoneManager() {
  const zones     = new Map(); // zoneName → [instanceId, ...]
  const cardIndex = new Map(); // instanceId → { instanceId, defId, zone }
  const moveHooks = [];        // [(card, fromZone, toZone) => void]

  const ensureZone = (n) => {
    if (!zones.has(n)) zones.set(n, []);
    return zones.get(n);
  };

  const addCard = (card, z) => {
    cardIndex.set(card.instanceId, { ...card, zone: z });
    ensureZone(z).push(card.instanceId);
    moveHooks.forEach(h => h({ instanceId: card.instanceId, defId: card.defId, zone: z }, null, z));
  };

  const moveCard = (id, toZ) => {
    const c = cardIndex.get(id);
    if (!c) throw new Error(`Card not found: ${id}`);
    const from = c.zone;
    if (from) {
      const a = zones.get(from);
      if (a) { const i = a.indexOf(id); if (i !== -1) a.splice(i, 1); }
    }
    c.zone = toZ;
    ensureZone(toZ).push(id);
    moveHooks.forEach(h => h({ instanceId: id, defId: c.defId, zone: toZ }, from, toZ));
    return { instanceId: id, fromZone: from, toZone: toZ };
  };

  // Register a hook called on every card move: hook(card, fromZone, toZone).
  // fromZone is null when a card is first added. Returns an unsubscribe fn.
  const onMove = (hook) => {
    moveHooks.push(hook);
    return () => { const i = moveHooks.indexOf(hook); if (i !== -1) moveHooks.splice(i, 1); };
  };

  const getCard    = (id) => cardIndex.get(id);
  const getZone    = (z)  => (zones.get(z) || []).map(id => cardIndex.get(id));
  const getZoneIds = (z)  => zones.get(z) || [];
  const shuffle    = (z)  => {
    const a = zones.get(z);
    if (!a) return;
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
  };
  const snapshot = () => {
    const s = {};
    for (const [n, ids] of zones.entries()) {
      s[n] = ids.map(id => {
        const c = cardIndex.get(id);
        return { instanceId: c.instanceId, defId: c.defId, zone: c.zone };
      });
    }
    return s;
  };

  return { addCard, moveCard, onMove, getCard, getZone, getZoneIds, shuffle, ensureZone, snapshot };
}
