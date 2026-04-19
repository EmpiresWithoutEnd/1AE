import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import CoreFleet from "./CoreFleet.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <CoreFleet />
  </StrictMode>
);
