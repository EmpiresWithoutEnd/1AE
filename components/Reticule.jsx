export function Reticule({ cx, cy, outer = 18, inner = 6, tickLen = 6, color = "#ef5350", opacity = 1 }) {
  const gap = 4;
  return (
    <g opacity={opacity}>
      <circle cx={cx} cy={cy} r={outer} stroke={color} strokeWidth="1.5" fill="none" />
      <circle cx={cx} cy={cy} r={inner} stroke={color} strokeWidth="1.5" fill="none" />
      {/* N */}
      <line x1={cx} y1={cy - outer - gap} x2={cx} y2={cy - outer - gap - tickLen} stroke={color} strokeWidth="1.5" />
      {/* S */}
      <line x1={cx} y1={cy + outer + gap} x2={cx} y2={cy + outer + gap + tickLen} stroke={color} strokeWidth="1.5" />
      {/* W */}
      <line x1={cx - outer - gap} y1={cy} x2={cx - outer - gap - tickLen} y2={cy} stroke={color} strokeWidth="1.5" />
      {/* E */}
      <line x1={cx + outer + gap} y1={cy} x2={cx + outer + gap + tickLen} y2={cy} stroke={color} strokeWidth="1.5" />
    </g>
  );
}
