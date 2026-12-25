import React, { useCallback } from 'react';
import * as THREE from 'three';
import { ThreeCanvas, SceneBuildContext } from './ThreeCanvas';
import { addStudioLighting, PerformanceTier } from './webglUtils';

interface ProspectIntelligenceNodesProps {
  tier: PerformanceTier;
  isDark?: boolean;
  /** Number of saved prospect memories or recent sessions (caps cleanly at 28). */
  nodeCount: number;
  className?: string;
}

const _dummy = new THREE.Object3D();

/**
 * Interconnected metallic network representing real prospect memory relationships.
 */
export const ProspectIntelligenceNodes: React.FC<ProspectIntelligenceNodesProps> = ({
  tier,
  isDark = false,
  nodeCount,
  className = '',
}) => {
  const count = Math.max(6, Math.min(28, nodeCount || 6));

  const buildScene = useCallback(
    ({ scene, camera, isDark: dark }: SceneBuildContext) => {
      camera.position.set(0, 0.1, 4.9);
      camera.lookAt(0, 0, 0);
      addStudioLighting(scene, { keyIntensity: 2.1, rimColor: 0x3b82f6 });

      const group = new THREE.Group();
      scene.add(group);

      const positions: THREE.Vector3[] = [];
      const golden = Math.PI * (3 - Math.sqrt(5));
      for (let i = 0; i < count; i++) {
        const y = 1 - (i / Math.max(1, count - 1)) * 2;
        const r = Math.sqrt(Math.max(0, 1 - y * y));
        const theta = golden * i;
        const rad = 1.15 + (i % 3) * 0.25;
        positions.push(new THREE.Vector3(Math.cos(theta) * r * rad, y * rad * 0.85, Math.sin(theta) * r * rad));
      }

      const nodes = new THREE.InstancedMesh(
        new THREE.SphereGeometry(0.085, 14, 10),
        new THREE.MeshStandardMaterial({
          color: dark ? 0xe2e8f0 : 0x334155,
          metalness: 0.78,
          roughness: 0.22,
          emissive: 0x2563eb,
          emissiveIntensity: 0.45,
        }),
        count
      );
      positions.forEach((p, i) => {
        _dummy.position.copy(p);
        _dummy.scale.setScalar(i === 0 ? 1.55 : i % 4 === 0 ? 1.2 : 0.85);
        _dummy.updateMatrix();
        nodes.setMatrixAt(i, _dummy.matrix);
      });
      nodes.instanceMatrix.needsUpdate = true;
      nodes.computeBoundingSphere();
      group.add(nodes);

      const segs: number[] = [];
      for (let i = 0; i < count; i++) {
        const a = positions[i];
        const b = positions[(i + 1) % count];
        const c = positions[(i + 3) % count];
        segs.push(a.x, a.y, a.z, b.x, b.y, b.z, a.x, a.y, a.z, c.x, c.y, c.z);
      }
      const lineGeo = new THREE.BufferGeometry();
      lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(segs, 3));
      const lines = new THREE.LineSegments(
        lineGeo,
        new THREE.LineBasicMaterial({ color: 0x3b82f6, transparent: true, opacity: dark ? 0.4 : 0.3 })
      );
      group.add(lines);

      return {
        update(delta: number, elapsed: number, pointer: THREE.Vector2) {
          group.rotation.y = elapsed * 0.16 + pointer.x * 0.25;
          group.rotation.x = THREE.MathUtils.damp(group.rotation.x, -pointer.y * 0.16, 2.5, delta);
        },
      };
    },
    [count]
  );

  return (
    <ThreeCanvas
      tier={tier}
      isDark={isDark}
      ariaLabel="3D Prospect Intelligence memory network"
      className={className}
      fallback={null}
      buildScene={buildScene}
    />
  );
};
