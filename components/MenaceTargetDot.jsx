import { useState, useEffect } from "react";
import { Z_LAYERS } from "../engine/constants.js";

export function MenaceTargetDot({ from, to, onDone }) {
  const [pos, setPos] = useState(from);

  useEffect(() => {
    // Small delay so the initial position renders before transition starts
    const t = setTimeout(() => setPos(to), 30);
    return () => clearTimeout(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const t = setTimeout(onDone, 800 + 400); // 800ms travel + 400ms pause
    return () => clearTimeout(t);
  }, [onDone]);

  return (
    <div style={{
      position:      "fixed",
      left:          pos.x - 6,
      top:           pos.y - 6,
      width:         12,
      height:        12,
      borderRadius:  "50%",
      background:    "#ef5350",
      zIndex:        Z_LAYERS.MENACE_DOT,
      pointerEvents: "none",
      transition:    "left 0.8s ease, top 0.8s ease",
      boxShadow:     "0 0 8px rgba(239,83,80,0.8)",
    }} />
  );
}
