import { Z_LAYERS } from "./constants.js";

export const MODAL_OVERLAY = {
  position:       "fixed",
  inset:          0,
  background:     "rgba(0,0,0,0.6)",
  display:        "flex",
  alignItems:     "center",
  justifyContent: "center",
  zIndex:         Z_LAYERS.MODALS,
};
