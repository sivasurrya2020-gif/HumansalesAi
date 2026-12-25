import React, { useCallback, useMemo } from 'react';
import * as THREE from 'three';
import { ThreeCanvas, SceneBuildContext, SceneController } from './ThreeCanvas';
import { addStudioLighting, PerformanceTier } from './webglUtils';

export type ModuleSceneVariant =
  | 'dm_setter'
  | 'closer'
  | 'cold_call'
  | 'discovery'
  | 'negotiation'
  | 'crm';

export interface ModuleSalesSceneProps {
  variant: ModuleSceneVariant;
  tier: PerformanceTier;
  isDark?: boolean;
  className?: string;
}

const VARIANT_META: Record<
  ModuleSceneVariant,
  { accent: number; secondary: number; accentHex: string; secondaryHex: string; label: string }
> = {
  dm_setter: {
    accent: 0x6366f1,
    secondary: 0x818cf8,
    accentHex: '#6366f1',
    secondaryHex: '#818cf8',
    label: 'DM Setter conversation threads and trust arc',
  },
  closer: {
    accent: 0x8b5cf6,
    secondary: 0x10b981,
    accentHex: '#8b5cf6',
    secondaryHex: '#10b981',
    label: 'Closer executive proposal and decision ring',
  },
  cold_call: {
    accent: 0x818cf8,
    secondary: 0x6366f1,
    accentHex: '#818cf8',
    secondaryHex: '#6366f1',
    label: 'Cold calling headset and acoustic signal arcs',
  },
  discovery: {
    accent: 0x10b981,
    secondary: 0x818cf8,
    accentHex: '#10b981',
    secondaryHex: '#818cf8',
    label: 'Discovery funnel and hidden buying-pain nodes',
  },
  negotiation: {
    accent: 0xf59e0b,
    secondary: 0x8b5cf6,
    accentHex: '#f59e0b',
    secondaryHex: '#8b5cf6',
    label: 'Negotiation balance beam and mutual-value slabs',
  },
  crm: {
    accent: 0x6366f1,
    secondary: 0x10b981,
    accentHex: '#6366f1',
    secondaryHex: '#10b981',
    label: 'CRM prospect cards connected along pipeline rail',
  },
};

const _dummy = new THREE.Object3D();

const ModuleFallback: React.FC<{ variant: ModuleSceneVariant; isDark: boolean }> = ({
  variant,
  isDark,
}) => {
  const m = VARIANT_META[variant];
  const cardFill = isDark ? '#0c0d12' : '#FFFFFF';
  const stroke = isDark ? 'rgba(255,255,255,0.14)' : 'rgba(13,20,34,0.12)';
  return (
    <div className="w-full h-full flex items-center justify-center">
      <svg viewBox="0 0 180 120" className="w-full h-full max-w-[190px]" aria-hidden="true">
        <defs>
          <radialGradient id={`hs-mod-${variant}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={m.accentHex} stopOpacity={isDark ? '0.32' : '0.18'} />
            <stop offset="100%" stopColor={m.accentHex} stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="90" cy="60" r="52" fill={`url(#hs-mod-${variant})`} />
        {variant === 'dm_setter' && (
          <>
            <rect x="28" y="28" width="76" height="24" rx="8" fill={cardFill} stroke={m.accentHex} strokeWidth="1.2" />
            <rect x="76" y="64" width="76" height="24" rx="8" fill={cardFill} stroke={m.secondaryHex} strokeWidth="1.2" />
            <path d="M 104 40 Q 134 40 134 64" fill="none" stroke={m.secondaryHex} strokeWidth="1.4" strokeDasharray="3 3" />
          </>
        )}
        {variant === 'closer' && (
          <>
            <rect x="64" y="28" width="52" height="64" rx="6" fill={cardFill} stroke={m.accentHex} strokeWidth="1.3" />
            <circle cx="90" cy="60" r="42" fill="none" stroke={m.secondaryHex} strokeWidth="1.2" strokeOpacity="0.6" strokeDasharray="8 6" />
            <path d="M 78 62 L 86 70 L 104 50" fill="none" stroke={m.secondaryHex} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </>
        )}
        {variant === 'cold_call' && (
          <>
            <path d="M 60 66 A 30 30 0 0 1 120 66" fill="none" stroke={m.accentHex} strokeWidth="3.5" strokeLinecap="round" />
            <rect x="52" y="60" width="12" height="24" rx="5" fill={m.secondaryHex} />
            <rect x="116" y="60" width="12" height="24" rx="5" fill={m.secondaryHex} />
            <circle cx="90" cy="60" r="44" fill="none" stroke={m.accentHex} strokeWidth="1" strokeOpacity="0.4" />
          </>
        )}
        {variant === 'discovery' && (
          <>
            <polygon points="44,30 136,30 108,88 72,88" fill={cardFill} stroke={m.accentHex} strokeWidth="1.3" />
            <circle cx="72" cy="48" r="5" fill={m.accentHex} />
            <circle cx="106" cy="48" r="5" fill={m.secondaryHex} />
            <circle cx="90" cy="70" r="6" fill="#10b981" />
          </>
        )}
        {variant === 'negotiation' && (
          <>
            <polygon points="90,82 78,98 102,98" fill={m.accentHex} opacity="0.85" />
            <line x1="42" y1="68" x2="138" y2="52" stroke={m.secondaryHex} strokeWidth="3" strokeLinecap="round" />
            <rect x="34" y="48" width="26" height="16" rx="4" fill={cardFill} stroke={m.accentHex} strokeWidth="1.3" />
            <rect x="120" y="34" width="26" height="16" rx="4" fill={cardFill} stroke={m.secondaryHex} strokeWidth="1.3" />
          </>
        )}
        {variant === 'crm' && (
          <>
            <line x1="42" y1="60" x2="138" y2="60" stroke={m.secondaryHex} strokeWidth="2" strokeOpacity="0.7" />
            {[46, 90, 134].map((x, i) => (
              <rect key={x} x={x - 16} y="38" width="32" height="44" rx="6" fill={cardFill} stroke={i === 2 ? m.secondaryHex : i === 0 ? m.accentHex : stroke} strokeWidth="1.3" />
            ))}
          </>
        )}
      </svg>
    </div>
  );
};

/**
 * Compact module-specific 3D sales diorama used inside key training hubs
 * (DM Setter, Closer, Cold Calling, Discovery, Negotiation, CRM).
 */
export const ModuleSalesScene: React.FC<ModuleSalesSceneProps> = ({
  variant,
  tier,
  isDark = false,
  className = '',
}) => {
  const meta = VARIANT_META[variant];

  const buildScene = useCallback(
    (ctx: SceneBuildContext): SceneController => {
      const { scene, camera, isDark: startDark } = ctx;
      camera.position.set(0, 1.05, 4.1);
      camera.lookAt(0, 0.08, 0);

      addStudioLighting(scene, {
        keyIntensity: startDark ? 2.1 : 2.4,
        fillSky: startDark ? 0x8fb8ff : 0xe4efff,
        rimColor: meta.accent,
      });

      const root = new THREE.Group();
      scene.add(root);

      const glassMat = new THREE.MeshPhysicalMaterial({
        color: startDark ? 0x14161f : 0xffffff,
        metalness: 0.16,
        roughness: 0.14,
        clearcoat: 0.9,
        transparent: true,
        opacity: startDark ? 0.85 : 0.92,
      });

      const accentMat = new THREE.MeshPhysicalMaterial({
        color: meta.accent,
        emissive: meta.accent,
        emissiveIntensity: startDark ? 0.55 : 0.25,
        metalness: 0.45,
        roughness: 0.22,
        clearcoat: 0.8,
      });

      const secondaryMat = new THREE.MeshPhysicalMaterial({
        color: meta.secondary,
        emissive: meta.secondary,
        emissiveIntensity: startDark ? 0.5 : 0.22,
        metalness: 0.42,
        roughness: 0.2,
        clearcoat: 0.75,
      });

      // Subtle grounding ring for every module
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.18, 0.014, 10, 48),
        new THREE.MeshStandardMaterial({
          color: meta.accent,
          emissive: meta.accent,
          emissiveIntensity: 0.45,
          transparent: true,
          opacity: 0.65,
        })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = -0.68;
      root.add(ring);

      let animateExtra: (elapsed: number) => void = () => {};

      if (variant === 'dm_setter') {
        const cardA = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.42, 0.12), glassMat);
        cardA.position.set(-0.36, 0.36, 0.12);
        const barA = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.08, 0.15), accentMat);
        barA.position.set(-0.46, 0.38, 0.14);

        const cardB = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.42, 0.12), glassMat);
        cardB.position.set(0.38, -0.2, -0.05);
        const barB = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.15), secondaryMat);
        barB.position.set(0.46, -0.18, -0.02);

        const arc = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.02, 10, 40, Math.PI * 1.25), secondaryMat);
        arc.rotation.z = -0.3;

        root.add(cardA, barA, cardB, barB, arc);
        animateExtra = (t) => {
          cardA.position.y = 0.36 + Math.sin(t * 1.6) * 0.05;
          barA.position.y = 0.38 + Math.sin(t * 1.6) * 0.05;
          cardB.position.y = -0.2 - Math.sin(t * 1.6) * 0.05;
          barB.position.y = -0.18 - Math.sin(t * 1.6) * 0.05;
          arc.rotation.y = Math.sin(t * 0.6) * 0.25;
        };
      } else if (variant === 'closer') {
        const proposal = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.24, 0.1), glassMat);
        const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 24), secondaryMat);
        seal.rotation.x = Math.PI / 2;
        seal.position.set(0, -0.15, 0.06);
        const decisionRing = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.025, 10, 48), accentMat);
        decisionRing.rotation.x = 0.35;
        root.add(proposal, seal, decisionRing);
        animateExtra = (t) => {
          decisionRing.rotation.z = t * 0.45;
          proposal.position.y = Math.sin(t * 1.4) * 0.05;
          seal.position.y = -0.15 + Math.sin(t * 1.4) * 0.05;
        };
      } else if (variant === 'cold_call') {
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.065, 14, 36, Math.PI), accentMat);
        band.position.y = 0.06;
        const cupL = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.18, 20), secondaryMat);
        cupL.rotation.z = Math.PI / 2;
        cupL.position.set(-0.62, 0.04, 0);
        const cupR = cupL.clone();
        cupR.position.x = 0.62;
        const wave1 = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.015, 8, 44), secondaryMat);
        const wave2 = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.012, 8, 44), accentMat);
        root.add(band, cupL, cupR, wave1, wave2);
        animateExtra = (t) => {
          const s1 = 0.92 + Math.sin(t * 2.2) * 0.09;
          const s2 = 0.92 + Math.cos(t * 1.8) * 0.09;
          wave1.scale.setScalar(s1);
          wave2.scale.setScalar(s2);
        };
      } else if (variant === 'discovery') {
        const funnel = new THREE.Mesh(
          new THREE.CylinderGeometry(0.88, 0.22, 1.05, 24, 1, true),
          new THREE.MeshPhysicalMaterial({
            color: meta.accent,
            metalness: 0.25,
            roughness: 0.18,
            clearcoat: 0.85,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.42,
          })
        );
        const nodes = new THREE.InstancedMesh(new THREE.SphereGeometry(0.085, 14, 12), secondaryMat, 5);
        nodes.frustumCulled = false;
        const basePos = [
          [-0.45, 0.56, 0.15],
          [0.4, 0.62, -0.1],
          [0, 0.16, 0.25],
          [-0.18, -0.18, -0.1],
          [0.02, -0.52, 0.05],
        ];
        root.add(funnel, nodes);
        animateExtra = (t) => {
          for (let i = 0; i < 5; i++) {
            const p = basePos[i];
            _dummy.position.set(p[0], p[1] + Math.sin(t * 1.8 + i) * 0.06, p[2]);
            _dummy.scale.setScalar(0.9 + Math.sin(t * 2 + i) * 0.12);
            _dummy.updateMatrix();
            nodes.setMatrixAt(i, _dummy.matrix);
          }
          nodes.instanceMatrix.needsUpdate = true;
        };
      } else if (variant === 'negotiation') {
        const fulcrum = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.52, 4), accentMat);
        fulcrum.position.y = -0.4;
        fulcrum.rotation.y = Math.PI / 4;
        const beamGroup = new THREE.Group();
        beamGroup.position.y = -0.14;
        const beam = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 0.18), glassMat);
        const offerL = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.42), accentMat);
        offerL.position.set(-0.78, 0.22, 0);
        const offerR = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.42), secondaryMat);
        offerR.position.set(0.78, 0.22, 0);
        beamGroup.add(beam, offerL, offerR);
        root.add(fulcrum, beamGroup);
        animateExtra = (t) => {
          beamGroup.rotation.z = Math.sin(t * 1.15) * 0.11;
        };
      } else {
        // CRM connected pipeline cards
        const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.2, 12), secondaryMat);
        rail.rotation.z = Math.PI / 2;
        const cards: THREE.Mesh[] = [];
        [-0.78, 0, 0.78].forEach((x, idx) => {
          const c = new THREE.Mesh(
            new THREE.BoxGeometry(0.54, 0.78, 0.09),
            idx === 2 ? secondaryMat : idx === 0 ? accentMat : glassMat
          );
          c.position.set(x, 0.06, idx === 1 ? 0.18 : 0);
          root.add(c);
          cards.push(c);
        });
        root.add(rail);
        animateExtra = (t) => {
          cards.forEach((c, i) => {
            c.position.y = 0.06 + Math.sin(t * 1.5 + i * 0.9) * 0.06;
          });
        };
      }

      let rotY = -0.15;
      return {
        update: (delta, elapsed, pointer) => {
          rotY = THREE.MathUtils.damp(rotY, -0.15 + pointer.x * 0.35 + Math.sin(elapsed * 0.35) * 0.1, 3.2, delta);
          root.rotation.y = rotY;
          animateExtra(elapsed);
        },
      };
    },
    [meta.accent, meta.secondary, variant]
  );

  const fallback = useMemo(() => <ModuleFallback variant={variant} isDark={isDark} />, [variant, isDark]);

  return (
    <div className={`w-full h-full ${className}`}>
      <ThreeCanvas
        tier={tier}
        isDark={isDark}
        continuous
        interactivePointer
        ariaLabel={meta.label}
        fallback={fallback}
        buildScene={buildScene}
      />
    </div>
  );
};
