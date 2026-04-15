import { CARD_DEFS, DRAFT_SECTIONS } from "../cards/index.js";
import { RARITY_COLORS, MONO } from "../engine/constants.js";
import { CardView } from "./CardView.jsx";
import { Sidebar } from "./Sidebar.jsx";

export function DraftPhase({
  draftState, activeSection, allComplete,
  onSetActiveSection, onToggleCard, onFinalizeDraft,
  zoneSnapshot, zoneNames, inspectedZone, setInspectedZone, eventLog, logEndRef,
}) {
  const activeCfg   = DRAFT_SECTIONS.find((s) => s.id === activeSection);
  const activeDraft = activeSection ? draftState[activeSection] : null;

  return (
    <div style={{ flex: 1, display: "grid", gridTemplateColumns: "1fr 220px", overflow: "hidden" }}>
      <div style={{ display: "flex", flexDirection: "column", overflow: "hidden" }}>

        {/* Tabs */}
        <div style={{ display: "flex", borderBottom: "1px solid #1e2a3a", background: "#0c1019", flexShrink: 0 }}>
          {DRAFT_SECTIONS.map((section) => {
            const ds = draftState[section.id];
            const isActive   = activeSection === section.id;
            const isComplete = ds && ds.selected.size === ds.keepCount;
            return (
              <div key={section.id} onClick={() => onSetActiveSection(section.id)} style={{ padding: "10px 20px", cursor: "pointer", borderBottom: isActive ? "2px solid #4fc3f7" : "2px solid transparent", color: isActive ? "#4fc3f7" : isComplete ? "#43a047" : "#4a5568", fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", display: "flex", alignItems: "center", gap: 6 }}>
                <span>{section.icon}</span><span>{section.label}</span>
                {isComplete && <span style={{ fontSize: 10 }}>✓</span>}
              </div>
            );
          })}
        </div>

        {/* Cards */}
        <div style={{ flex: 1, padding: 24, overflowY: "auto" }}>
          {activeCfg && activeDraft && (
            <div>
              <div style={{ fontSize: 13, color: "#7d8a9a", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.1em" }}>{activeCfg.label}</div>
              <div style={{ fontSize: 11, color: "#4a5568", marginBottom: 20 }}>
                {activeCfg.description}
                <span style={{ marginLeft: 12, color: activeDraft.selected.size === activeDraft.keepCount ? "#43a047" : "#7d8a9a" }}>
                  {activeDraft.selected.size} / {activeDraft.keepCount} selected
                </span>
              </div>
              <div style={{ display: "flex", gap: 16, flexWrap: "wrap", justifyContent: "center" }}>
                {activeDraft.offered.map((card) => {
                  const isSel  = activeDraft.selected.has(card.instanceId);
                  const canSel = isSel || activeDraft.selected.size < activeDraft.keepCount;
                  return <CardView key={card.instanceId} card={card} selected={isSel} dimmed={!canSel} onClick={canSel ? () => onToggleCard(activeSection, card.instanceId) : undefined} />;
                })}
              </div>
            </div>
          )}
        </div>

        {/* Bottom tray */}
        <div style={{ borderTop: "1px solid #1e2a3a", background: "#0c1019", padding: "12px 24px", display: "flex", alignItems: "center", gap: 16, minHeight: 56, flexShrink: 0 }}>
          <div style={{ flex: 1, display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            {DRAFT_SECTIONS.map((section) => {
              const ds = draftState[section.id]; if (!ds) return null;
              const picks = ds.offered.filter((c) => ds.selected.has(c.instanceId));
              return (
                <div key={section.id} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <span style={{ fontSize: 9, color: "#4a5568", textTransform: "uppercase", letterSpacing: "0.08em", minWidth: 55 }}>{section.icon} {section.label.split(" ").pop()}:</span>
                  {picks.map((card) => {
                    const def = CARD_DEFS[card.defId];
                    const rc  = RARITY_COLORS[def?.rarity] ?? RARITY_COLORS.Common;
                    return (
                      <div key={card.instanceId} onClick={() => onSetActiveSection(section.id)} style={{ padding: "4px 10px", borderRadius: 4, border: `1px solid ${rc}66`, background: `${rc}11`, fontSize: 10, fontWeight: 600, color: "#d4dce8", cursor: "pointer", display: "flex", alignItems: "center", gap: 4 }}>
                        {def?.name}<span style={{ fontSize: 8, color: "#4fc3f7" }}>↩</span>
                      </div>
                    );
                  })}
                  {Array.from({ length: ds.keepCount - picks.length }).map((_, i) => (
                    <div key={`e-${i}`} style={{ width: 60, height: 24, borderRadius: 4, border: "1px dashed #1e2a3a", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, color: "#4a5568" }}>?</div>
                  ))}
                </div>
              );
            })}
          </div>
          <button onClick={allComplete ? onFinalizeDraft : undefined} disabled={!allComplete} style={{ padding: "8px 24px", border: "none", borderRadius: 4, fontFamily: MONO, fontSize: 11, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", cursor: allComplete ? "pointer" : "default", background: allComplete ? "#4fc3f7" : "#1e2a3a", color: allComplete ? "#0a0e17" : "#4a5568", whiteSpace: "nowrap" }}>Confirm Draft</button>
        </div>

      </div>
      <Sidebar zoneSnapshot={zoneSnapshot} zoneNames={zoneNames} inspectedZone={inspectedZone} setInspectedZone={setInspectedZone} eventLog={eventLog} logEndRef={logEndRef} />
    </div>
  );
}
