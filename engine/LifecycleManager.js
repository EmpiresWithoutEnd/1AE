// ============================================================
// LIFECYCLE MANAGER — v2 stub
// ============================================================
// Will auto-register/deregister standing card listeners as cards
// enter and leave in-play zones. Full implementation pending.

export function createLifecycleManager(eb, zm) {
  // eslint-disable-next-line no-unused-vars
  const onCardMoved = (card, fromZone, toZone) => {
    // TODO: register/deregister card effects based on zone transitions
  };
  return { onCardMoved };
}
