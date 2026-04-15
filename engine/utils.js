// ============================================================
// ENGINE UTILITIES — pure functions shared across the codebase
// ============================================================

/**
 * Fisher-Yates in-place shuffle. Mutates the array.
 */
export const shuffleInPlace = (arr) => {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
};

/**
 * Reshuffle the discard pile back into the deck if fewer than `drawCount`
 * cards remain, then move the top `drawCount` cards into `offeredZone`.
 * Emits a "Draw" event when a reshuffle occurs.
 *
 * @param {object} zm         - ZoneManager instance
 * @param {object} eb         - EventBus instance
 * @param {string} deckZone   - source deck zone name
 * @param {number} drawCount  - number of cards to draw
 * @param {string} offeredZone - destination zone for drawn cards
 */
export const drawAndReshuffle = (zm, eb, deckZone, drawCount, offeredZone) => {
  if (zm.getZoneIds(deckZone).length < drawCount) {
    const discardIds = [...zm.getZoneIds(`${deckZone}:Discard`)];
    for (const id of discardIds) zm.moveCard(id, deckZone);
    zm.shuffle(deckZone);
    eb.emit({ keywords: ["Draw"], description: `${deckZone} reshuffled` });
  }
  const toDraw = zm.getZoneIds(deckZone).slice(0, drawCount);
  for (const id of toDraw) zm.moveCard(id, offeredZone);
};

/**
 * Sets the HTML5 drag image to follow the cursor position on the element.
 * Silently no-ops on browsers that don't support setDragImage.
 *
 * @param {React.DragEvent} e - React drag event from onDragStart
 */
export const setDragImageToCursor = (e) => {
  try {
    e.dataTransfer.setDragImage(e.currentTarget, e.nativeEvent.offsetX, e.nativeEvent.offsetY);
  } catch { /* not supported in all browsers */ }
};
