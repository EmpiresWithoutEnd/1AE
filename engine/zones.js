// ============================================================
// ZONE NAME HELPERS
// ============================================================
// All zone name construction and parsing lives here so callers
// never hand-craft zone strings.

export const GRID_STEP = 160; // px between system card centers

export const empireGridZone   = (x, y)   => `EmpireGrid:${x},${y}`;
export const systemSlotZone   = (id, n)  => `SystemSlot:${id}:${n}`;
export const featureSlotZone  = (id, n)  => `FeatureSlot:${id}:${n}`;
export const conditionSlotZone  = (id, n) => `ConditionSlot:${id}:${n}`;
export const captureTokenZone   = (id)    => `CaptureTokens:${id}`;
export const shipSlotZone       = (id, n) => `ShipSlot:${id}:${n}`;
export const shipCoreSlotZone   = (id, n) => `ShipCoreSlot:${id}:${n}`;

export const parseEmpireGridZone = (z) => {
  const m = z.match(/^EmpireGrid:(-?\d+),(-?\d+)$/);
  return m ? { x: parseInt(m[1], 10), y: parseInt(m[2], 10) } : null;
};

// Generic slot zone parser — returns slot index or null.
// RegExp instances are cached by (prefix, id) key to avoid re-allocating on every call.
const _slotRegexCache = new Map();
const parseSlotZone = (prefix, z, id) => {
  const key = `${prefix}:${id}`;
  if (!_slotRegexCache.has(key)) _slotRegexCache.set(key, new RegExp(`^${prefix}:${id}:(\\d+)$`));
  const m = z.match(_slotRegexCache.get(key));
  return m ? parseInt(m[1], 10) : null;
};

export const parseSystemSlotZone    = (z, id) => parseSlotZone("SystemSlot",    z, id);
export const parseFeatureSlotZone   = (z, id) => parseSlotZone("FeatureSlot",   z, id);
export const parseConditionSlotZone = (z, id) => parseSlotZone("ConditionSlot", z, id);

// Returns the index of the first empty condition slot for a system.
// Pass zm.getZone so this helper doesn't need a zm reference directly.
export const findNextConditionSlot = (getZone, systemId) => {
  let n = 0;
  while (getZone(conditionSlotZone(systemId, n)).length > 0) n++;
  return n;
};
