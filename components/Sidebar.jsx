import { CARD_DEFS } from "../cards/index.js";

export function Sidebar({ zoneSnapshot, zoneNames, inspectedZone, setInspectedZone, eventLog, logEndRef }) {
  return (
    <div style={{ borderLeft: "1px solid #1e2a3a", display: "flex", flexDirection: "column", overflow: "hidden" }}>
      {/* Zones */}
      <div style={{ padding: "12px 14px", borderBottom: "1px solid #1e2a3a", overflowY: "auto", maxHeight: "40%" }}>
        <div style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.15em", color: "#4a5568", marginBottom: 8 }}>Zones</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 1 }}>
          {zoneNames.map((name) => {
            const count = zoneSnapshot[name]?.length || 0;
            const isA = inspectedZone === name;
            return (
              <div key={name} onClick={() => setInspectedZone(isA ? null : name)} style={{ fontSize: 9, padding: "3px 6px", borderRadius: 3, cursor: "pointer", display: "flex", justifyContent: "space-between", background: isA ? "#4fc3f722" : "transparent", color: isA ? "#4fc3f7" : "#7d8a9a" }}>
                <span>{name}</span><span style={{ color: "#4a5568" }}>{count}</span>
              </div>
            );
          })}
        </div>
        {inspectedZone && zoneSnapshot[inspectedZone] && (
          <div style={{ marginTop: 6, padding: 6, background: "#131926", borderRadius: 4, maxHeight: 90, overflowY: "auto" }}>
            {zoneSnapshot[inspectedZone].length === 0
              ? <div style={{ fontSize: 9, color: "#4a5568" }}>Empty</div>
              : zoneSnapshot[inspectedZone].map((c) => (
                <div key={c.instanceId} style={{ fontSize: 9, color: "#7d8a9a", padding: "1px 0" }}>
                  {CARD_DEFS[c.defId]?.name || c.defId} <span style={{ color: "#4a5568" }}>({c.instanceId})</span>
                </div>
              ))
            }
          </div>
        )}
      </div>

      {/* Event Log */}
      <div style={{ flex: 1, overflow: "hidden", display: "flex", flexDirection: "column" }}>
        <div style={{ padding: "10px 14px 6px", fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.15em", color: "#4a5568" }}>Event Log</div>
        <div style={{ flex: 1, overflowY: "auto", padding: "0 14px 10px" }}>
          {eventLog.length === 0
            ? <div style={{ fontSize: 9, color: "#4a5568" }}>No events yet</div>
            : eventLog.map((evt, i) => (
              <div key={i} style={{ fontSize: 9, color: "#7d8a9a", padding: "3px 0", borderBottom: "1px solid #1e2a3a", lineHeight: 1.4 }}>
                <span style={{ color: "#4a5568", marginRight: 4 }}>{String(i).padStart(2, "0")}</span>
                <span style={{ color: "#4fc3f7", fontSize: 8, marginRight: 3 }}>[{evt.keywords.join(", ")}]</span>
                {evt.description}
              </div>
            ))
          }
          <div ref={logEndRef} />
        </div>
      </div>
    </div>
  );
}
