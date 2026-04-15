// ============================================================
// useCombat
// ============================================================
// Resolves a full combat step. Collects all ships across all
// borders, sorts by speed (high → low), then activates each
// unit once in order. Ties resolve simultaneously.
//
// Damage pipeline per attack:
//   1. Resistance / Vulnerability of target
//   2. Barrier (only if also has Shields)
//   3. Shields
//   4. Armor
//   5. Hull HP (damage counters → destroy at 0)
//
// Special rules: Guardian must be destroyed before non-Guardian
// ships at the same border; Satellite units attacked last.
// TODO: build out in dedicated session

export function useCombat() {
  const resolveCombat = () => {
    // TODO
  };

  return { resolveCombat };
}
