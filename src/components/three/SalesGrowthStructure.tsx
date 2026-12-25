import React, { useCallback } from 'react';
import * as THREE from 'three';
import { ThreeCanvas, SceneBuildContext } from './ThreeCanvas';
import { addStudioLighting, PerformanceTier } from './webglUtils';

interface SalesGrowthStructureProps {
  tier: PerformanceTier;
  isDark?: boolean;
  /** Last 7 real session counts or normalized progress values (0..N). */
  values: number[];
  className?: string;
}

/**
 * Architectural stepped prism array representing real recent training cadence.
 */
export const SalesGrowthStructure: React.FC<SalesGrowthStructureProps> = ({
  tier,
  isDark = false,
  values,
  className = '',
}) => {
  const buildScene = useCallback(
    ({ scene, camera, isDark: dark }: SceneBuildContext) => {
      camera.position.set(2.8, 2.3, 4.6);
      camera.lookAt(0, 0.45, 0);
      addStudioLighting(scene, { keyIntensity: 2.2, rimColor: 0x10b981 });

      const group = new THREE.Group();
      scene.add(group);

      // Subtle grounded plinth
      const plinth = new THREE.Mesh(
        new THREE.BoxGeometry(3.8, 0.08, 1.3),
        new THREE.MeshStandardMaterial({
          color: dark ? 0x0f172a : 0xe2e8f0,
          metalness: 0.72,
          roughness: 0.42,
        })
      );
      plinth.position.y = -0.04;
      group.add(plinth);

      const safe = values.length > 0 ? values.slice(-7) : [0, 0, 0, 0, 0, 0, 0];
      const maxVal = Math.max(1, ...safe);

      safe.forEach((v, i) => {
        const h = v > 0 ? 0.25 + (v / maxVal) * 1.65 : 0.08;
        const barMat = new THREE.MeshPhysicalMaterial({
          color: v > 0 ? (i === safe.length - 1 ? 0x10b981 : 0x2563eb) : dark ? 0x1e293b : 0xcbd5e1,
          metalness: v > 0 ? 0.62 : 0.35,
          roughness: v > 0 ? 0.22 : 0.55,
          emissive: v > 0 ? (i === safe.length - 1 ? 0x059669 : 0x1d4ed8) : 0x000000,
          emissiveIntensity: v > 0 ? 0.3 : 0,
          clearcoat: v > 0 ? 0.8 : 0,
        });
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.36, h, 0.52), barMat);
        bar.position.set(-1.38 + i * 0.46, h / 2, 0);
        group.add(bar);
      });

      return {
        update(delta: number, elapsed: number, pointer: THREE.Vector2) {
          group.rotation.y = THREE.MathUtils.damp(
            group.rotation.y,
            pointer.x * 0.32 + Math.sin(elapsed * 0.35) * 0.08,
            2.5,
            delta
          );
        },
      };
    },
    [values]
  );

  return (
    <ThreeCanvas
      tier={tier}
      isDark={isDark}
      ariaLabel="3D Sales Growth stepped prism structure"
      className={className}
      fallback={null}
      buildScene={buildScene}
    />
  );
};
