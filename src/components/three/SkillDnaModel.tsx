import React, { useCallback } from 'react';
import * as THREE from 'three';
import { ThreeCanvas, SceneBuildContext } from './ThreeCanvas';
import { addStudioLighting, PerformanceTier } from './webglUtils';

export interface SkillDnaDimensionInput {
  label: string;
  score: number | null;
}

interface SkillDnaModelProps {
  tier: PerformanceTier;
  isDark?: boolean;
  dimensions: SkillDnaDimensionInput[];
  className?: string;
}

/**
 * 3D Double-Helix Skill DNA model where each rung spans proportionally
 * to the user's actual measured skill score (unmeasured rungs render subdued).
 */
export const SkillDnaModel: React.FC<SkillDnaModelProps> = ({
  tier,
  isDark = false,
  dimensions,
  className = '',
}) => {
  const buildScene = useCallback(
    ({ scene, camera, isDark: dark }: SceneBuildContext) => {
      camera.position.set(0, 0.2, 6.2);
      camera.lookAt(0, 0, 0);
      addStudioLighting(scene, { keyIntensity: 2.3, rimColor: 0x3b82f6 });

      const helix = new THREE.Group();
      scene.add(helix);

      const items = dimensions.slice(0, 12);
      const count = Math.max(items.length, 6);
      const height = 3.8;

      const railMatA = new THREE.MeshStandardMaterial({
        color: dark ? 0xcbd5e1 : 0x334155,
        metalness: 0.92,
        roughness: 0.22,
      });
      const railMatB = new THREE.MeshStandardMaterial({
        color: 0x2563eb,
        metalness: 0.78,
        roughness: 0.22,
        emissive: 0x1d4ed8,
        emissiveIntensity: 0.35,
      });

      const nodeGeo = new THREE.SphereGeometry(0.11, 16, 12);
      const rungGeo = new THREE.CylinderGeometry(0.022, 0.022, 1, 10);

      for (let i = 0; i < count; i++) {
        const d = items[i];
        const hasVal = d && d.score !== null;
        const pct = hasVal ? Math.max(0.15, (d.score as number) / 100) : 0.2;
        const y = -height / 2 + (i / Math.max(1, count - 1)) * height;
        const angle = (i / Math.max(1, count - 1)) * Math.PI * 2.2;
        const radius = 0.65 + pct * 0.55;

        const x1 = Math.cos(angle) * radius;
        const z1 = Math.sin(angle) * radius;
        const x2 = -x1;
        const z2 = -z1;

        const nodeMat = new THREE.MeshStandardMaterial({
          color: !hasVal ? 0x475569 : (d.score as number) >= 75 ? 0x10b981 : 0x3b82f6,
          metalness: 0.65,
          roughness: 0.2,
          emissive: !hasVal ? 0x0f172a : (d.score as number) >= 75 ? 0x059669 : 0x1d4ed8,
          emissiveIntensity: hasVal ? 0.55 : 0.05,
        });

        const n1 = new THREE.Mesh(nodeGeo, nodeMat);
        n1.position.set(x1, y, z1);
        helix.add(n1);

        const n2 = new THREE.Mesh(nodeGeo, hasVal ? railMatA : nodeMat);
        n2.position.set(x2, y, z2);
        helix.add(n2);

        const rungLen = radius * 2;
        const rung = new THREE.Mesh(rungGeo, i % 2 === 0 ? railMatA : railMatB);
        rung.position.set(0, y, 0);
        rung.scale.set(1, rungLen, 1);
        rung.rotation.z = Math.PI / 2;
        rung.rotation.y = -angle;
        helix.add(rung);
      }

      helix.rotation.z = 0.14;

      return {
        update(delta: number, elapsed: number, pointer: THREE.Vector2) {
          helix.rotation.y = elapsed * 0.28 + pointer.x * 0.35;
          helix.rotation.x = THREE.MathUtils.damp(helix.rotation.x, -pointer.y * 0.18, 2.5, delta);
        },
      };
    },
    [dimensions]
  );

  return (
    <ThreeCanvas
      tier={tier}
      isDark={isDark}
      ariaLabel="Interactive 3D Sales Skill DNA helix model"
      className={className}
      fallback={
        <div className="w-full h-full flex items-center justify-center text-xs text-slate-500 dark:text-slate-400">
          3D Skill DNA model paused in low-power mode — view the 2D radar chart below.
        </div>
      }
      buildScene={buildScene}
    />
  );
};
