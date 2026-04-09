import { CARD_DEFS } from "../cards/index.js";
import { ActionCardView } from "./ActionCardView.jsx";
import { CardView } from "./CardView.jsx";

export function CardDetailOverlay({ card, onClose }) {
  const def = CARD_DEFS[card.defId];
  if (!def) return null;
  const isAction = def.keywords.includes("Action");

  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 200, background: "rgba(10,14,23,0.88)", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div onClick={(e) => e.stopPropagation()} style={{ transform: "scale(1.8)", transformOrigin: "center" }}>
        {isAction
          ? <ActionCardView card={card} isDragging={false} />
          : <CardView card={card} />
        }
      </div>
    </div>
  );
}
