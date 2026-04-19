import { createContext, useContext, useRef, useCallback } from "react";

const ShipRefContext = createContext(null);

export function ShipRefProvider({ children }) {
  const refsMap = useRef(new Map());

  const registerShipRef = useCallback((instanceId, el) => {
    if (el) refsMap.current.set(instanceId, el);
    else     refsMap.current.delete(instanceId);
  }, []);

  const getShipRef = useCallback((instanceId) =>
    refsMap.current.get(instanceId) ?? null,
  []);

  return (
    <ShipRefContext.Provider value={{ registerShipRef, getShipRef }}>
      {children}
    </ShipRefContext.Provider>
  );
}

export const useShipRefs = () => useContext(ShipRefContext);
