import { createContext } from "react";

// Global card viewer context — any card anywhere can trigger the detail overlay.
// Provider lives in CoreFleet; value is the setViewedCard setter.
export const CardViewerContext = createContext(null);
