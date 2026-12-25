import React, { Suspense } from 'react';
import type { ModuleSceneVariant } from './ModuleSalesScene';
import { usePerformanceTier } from './PerformanceTierContext';
import { useTheme } from '../../utils/themeContext';

const LazyModuleSalesScene = React.lazy(() =>
  import('./ModuleSalesScene').then((m) => ({ default: m.ModuleSalesScene }))
);

/**
 * Compact lazy-loaded 3D visual chamber for module setup hubs.
 * Keeps Three.js strictly outside the initial bundle and never places backdrop-blur over WebGL.
 */
export const ModuleSceneSlot: React.FC<{
  variant: ModuleSceneVariant;
  className?: string;
}> = ({ variant, className = 'w-44 h-28 hidden sm:block' }) => {
  const { tier } = usePerformanceTier();
  const { isDark } = useTheme();

  return (
    <div
      className={`rounded-2xl border border-[var(--hs-border-glass)] bg-[var(--hs-bg-elevated-solid)] overflow-hidden shrink-0 ${className}`}
    >
      <Suspense fallback={<div className="w-full h-full hs-skeleton" />}>
        <LazyModuleSalesScene variant={variant} tier={tier} isDark={isDark} />
      </Suspense>
    </div>
  );
};
