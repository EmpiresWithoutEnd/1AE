// ============================================================
// EVENT BUS
// ============================================================
// Keyword-based pub/sub with priority tiers (INTERRUPT → DEFAULT → REACT).
// Pure JS — no React.
//
// Usage:
//   const eb = createEventBus();
//   const unsub = eb.on(["StructureFiring"], handler, { timing: TIMING.INTERRUPT });
//   const evt = eb.emit({ keywords: ["StructureFiring"], cardId });
//   if (evt.cancelled) { ... }

import { TIMING } from "./constants.js";

export function createEventBus() {
  const listeners = [];
  const log = [];

  // kws: string[] — event keywords this listener responds to.
  // optionsOrPriority: number (legacy) | { timing?, priority? }
  // Returns an unsubscribe function.
  const on = (kws, cb, optionsOrPriority = {}) => {
    const opts = typeof optionsOrPriority === "number"
      ? { priority: optionsOrPriority }
      : optionsOrPriority;
    const priority = opts.timing ?? opts.priority ?? TIMING.DEFAULT;
    const entry = { keywords: kws, callback: cb, priority };
    listeners.push(entry);
    listeners.sort((a, b) => b.priority - a.priority);
    return () => { const i = listeners.indexOf(entry); if (i !== -1) listeners.splice(i, 1); };
  };

  // Fires all matching listeners in priority order.
  // Any listener may set evt.cancelled = true; all tiers still run.
  const emit = (evt) => {
    const event = { cancelled: false, ...evt, timestamp: Date.now() };
    log.push(event);
    for (const l of listeners) {
      if (l.keywords.some(k => event.keywords.includes(k))) l.callback(event);
    }
    return event;
  };

  const getLog = () => [...log];
  return { on, emit, getLog };
}
