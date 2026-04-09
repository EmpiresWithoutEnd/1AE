// ============================================================
// CONDITION ICON
// ============================================================
// Small SVG icons rendered inside SystemCard condition rows.
// Add a new entry to `icons` whenever a new conditionIcon key is defined.

export function ConditionIcon({ type, size = 14 }) {
  const s = size;
  const icons = {
    deplete: ( // Drain arrow — downward with base line
      <svg width={s} height={s} viewBox="0 0 14 14" fill="none">
        <line x1="7" y1="1" x2="7" y2="10" stroke="#6b7280" strokeWidth="2" strokeLinecap="round"/>
        <polyline points="4,7 7,11 10,7" stroke="#6b7280" strokeWidth="2" strokeLinejoin="round" fill="none"/>
        <line x1="3" y1="13" x2="11" y2="13" stroke="#6b7280" strokeWidth="2" strokeLinecap="round"/>
      </svg>
    ),
    unrest: ( // Crossed-out gear
      <svg width={s} height={s} viewBox="0 0 14 14" fill="none">
        <circle cx="7" cy="7" r="2.5" stroke="#d4dce8" strokeWidth="1.5"/>
        <circle cx="7" cy="7" r="5" stroke="#d4dce8" strokeWidth="1.2" strokeDasharray="2.5 2"/>
        <line x1="2" y1="2" x2="12" y2="12" stroke="#ef5350" strokeWidth="1.8" strokeLinecap="round"/>
      </svg>
    ),
    riot: ( // Lightning bolt
      <svg width={s} height={s} viewBox="0 0 14 14" fill="none">
        <polyline points="9,1 5,7 8,7 5,13" stroke="#ffa726" strokeWidth="2" strokeLinejoin="round" fill="none"/>
      </svg>
    ),
    damage: ( // Red X
      <svg width={s} height={s} viewBox="0 0 14 14" fill="none">
        <line x1="2" y1="2" x2="12" y2="12" stroke="#ef5350" strokeWidth="2.2" strokeLinecap="round"/>
        <line x1="12" y1="2" x2="2" y2="12" stroke="#ef5350" strokeWidth="2.2" strokeLinecap="round"/>
      </svg>
    ),
    insurrection: ( // Raised fist
      <svg width={s} height={s} viewBox="0 0 14 14" fill="none">
        <rect x="4" y="6" width="6" height="5" rx="1.5" fill="#2196f3"/>
        <rect x="5" y="3" width="2" height="4" rx="1" fill="#2196f3"/>
        <rect x="8" y="4" width="2" height="3" rx="1" fill="#2196f3"/>
        <rect x="5" y="10" width="5" height="2" rx="1" fill="#2196f3"/>
      </svg>
    ),
    disaster: ( // Skull
      <svg width={s} height={s} viewBox="0 0 14 14" fill="none">
        <path d="M7 2C4.5 2 2.5 4 2.5 6.5C2.5 8.2 3.4 9.7 4.8 10.4V12H9.2V10.4C10.6 9.7 11.5 8.2 11.5 6.5C11.5 4 9.5 2 7 2Z" stroke="#9c27b0" strokeWidth="1.2" fill="#9c27b022"/>
        <circle cx="5.2" cy="6.5" r="1.2" fill="#9c27b0"/>
        <circle cx="8.8" cy="6.5" r="1.2" fill="#9c27b0"/>
        <line x1="5.5" y1="12" x2="5.5" y2="10.5" stroke="#9c27b0" strokeWidth="1"/>
        <line x1="8.5" y1="12" x2="8.5" y2="10.5" stroke="#9c27b0" strokeWidth="1"/>
      </svg>
    ),
  };
  return icons[type] || null;
}
