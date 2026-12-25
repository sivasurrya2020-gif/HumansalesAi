import React, { createContext, useCallback, useContext, useState } from 'react';
import {
  loadPerformanceTier,
  PerformanceTier,
  savePerformanceTier,
} from './performanceTier';

interface PerformanceTierContextValue {
  tier: PerformanceTier;
  setTier: (tier: PerformanceTier) => void;
  cycleTier: () => void;
}

const PerformanceTierContext = createContext<PerformanceTierContextValue>({
  tier: 'balanced',
  setTier: () => {},
  cycleTier: () => {},
});

const ORDER: PerformanceTier[] = ['high', 'balanced', 'low'];

export const PerformanceTierProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [tier, setTierState] = useState<PerformanceTier>(() => loadPerformanceTier());

  const setTier = useCallback((next: PerformanceTier) => {
    setTierState(next);
    savePerformanceTier(next);
  }, []);

  const cycleTier = useCallback(() => {
    setTierState((prev) => {
      const next = ORDER[(ORDER.indexOf(prev) + 1) % ORDER.length];
      savePerformanceTier(next);
      return next;
    });
  }, []);

  return (
    <PerformanceTierContext.Provider value={{ tier, setTier, cycleTier }}>
      {children}
    </PerformanceTierContext.Provider>
  );
};

export function usePerformanceTier(): PerformanceTierContextValue {
  return useContext(PerformanceTierContext);
}
