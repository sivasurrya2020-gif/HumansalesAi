import React, { useCallback, useRef } from 'react';
import * as THREE from 'three';
import { ThreeCanvas, SceneBuildContext } from './ThreeCanvas';
import { addStudioLighting, PerformanceTier } from './webglUtils';

interface VoiceIntelligenceVisualizerProps {
  tier: PerformanceTier;
  /** Real audio output amplitude (0-1) from AnalyserNode. */
  prospectLevel: number;
  /** Real mic RMS level (0-1). */
  micLevel: number;
  aiSpeaking: boolean;
  userSpeaking: boolean;
  connected: boolean;
  className?: string;
}

const FIN_COUNT = 32;
const _dummy = new THREE.Object3D();

const VoiceFallback: React.FC<{
  prospectLevel: number;
  aiSpeaking: boolean;
  userSpeaking: boolean;
}> = ({ prospectLevel, aiSpeaking, userSpeaking }) => (
  <div className="w-full h-full flex items-center justify-center">
    <div
      className="w-40 h-40 rounded-full border transition-transform duration-100 flex items-center justify-center shadow-[0_12px_36px_-10px_rgba(37,99,235,0.22)]"
      style={{
        borderColor: aiSpeaking
          ? `rgba(37, 99, 235, ${0.4 + prospectLevel * 0.5})`
          : userSpeaking
          ? 'rgba(16, 185, 129, 0.55)'
          : 'rgba(148, 163, 184, 0.35)',
        transform: `scale(${1 + prospectLevel * 0.14})`,
        background:
          'radial-gradient(circle, rgba(37,99,235,0.18) 0%, rgba(224,231,255,0.45) 68%, transparent 100%)',
      }}
    >
      <div className="w-24 h-24 rounded-full border border-white/90 bg-white/80 backdrop-blur-xl shadow-[inset_0_2px_6px_rgba(255,255,255,0.95),0_8px_20px_-6px_rgba(37,99,235,0.22)]" />
    </div>
  </div>
);

/**
 * Real-time audio-reactive 3D acoustic chamber core for Live Voice Calls.
 * Driven STRICTLY by live Web Audio API energy (zero simulated speaking motion).
 */
export const VoiceIntelligenceVisualizer: React.FC<VoiceIntelligenceVisualizerProps> = ({
  tier,
  prospectLevel,
  micLevel,
  aiSpeaking,
  userSpeaking,
  connected,
  className = '',
}) => {
  const liveRef = useRef({ prospectLevel, micLevel, aiSpeaking, userSpeaking, connected });
  liveRef.current = { prospectLevel, micLevel, aiSpeaking, userSpeaking, connected };

  const buildScene = useCallback(({ scene, camera }: SceneBuildContext) => {
    camera.position.set(0, 0.15, 5.4);
    camera.lookAt(0, 0, 0);

    const { rim } = addStudioLighting(scene, {
      keyIntensity: 2.3,
      rimColor: 0x3b82f6,
      fillSky: 0x93c5fd,
    });

    const root = new THREE.Group();
    scene.add(root);

    // 1. Acoustic luminous sapphire-pearl crystal core
    const coreMat = new THREE.MeshPhysicalMaterial({
      color: 0xe0ecff,
      metalness: 0.35,
      roughness: 0.14,
      emissive: 0x3b82f6,
      emissiveIntensity: 0.22,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
    });
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.92, 2), coreMat);
    root.add(core);

    // 2. Satin silver-pearl inner ring
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.72,
      roughness: 0.2,
    });
    const ringA = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.025, 14, 72), ringMat);
    ringA.rotation.set(Math.PI * 0.42, 0.1, 0);
    root.add(ringA);

    const energyRingMat = new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      metalness: 0.45,
      roughness: 0.22,
      emissive: 0x3b82f6,
      emissiveIntensity: 0.22,
    });
    const ringB = new THREE.Mesh(new THREE.TorusGeometry(1.88, 0.018, 12, 80), energyRingMat);
    ringB.rotation.set(-Math.PI * 0.34, 0.2, 0.15);
    root.add(ringB);

    // 3. 32 instanced radial acoustic resonator fins driven strictly by live audio RMS
    const finGeo = new THREE.BoxGeometry(0.05, 0.42, 0.09);
    const finMat = new THREE.MeshStandardMaterial({
      color: 0x60a5fa,
      metalness: 0.5,
      roughness: 0.22,
      emissive: 0x2563eb,
      emissiveIntensity: 0.2,
    });
    const fins = new THREE.InstancedMesh(finGeo, finMat, FIN_COUNT);
    fins.frustumCulled = false;
    root.add(fins);

    let smoothLevel = 0;

    return {
      update(delta: number, elapsed: number) {
        const s = liveRef.current;
        const activeLevel = s.aiSpeaking
          ? Math.min(1, s.prospectLevel * 1.4)
          : s.userSpeaking
          ? Math.min(1, s.micLevel * 4.5)
          : 0;
        smoothLevel = THREE.MathUtils.damp(smoothLevel, activeLevel, 12, delta);

        // Color reflects actual speaking / listening state
        if (s.aiSpeaking) {
          coreMat.emissive.setHex(0x2563eb);
          energyRingMat.color.setHex(0x3b82f6);
          energyRingMat.emissive.setHex(0x2563eb);
          finMat.emissive.setHex(0x3b82f6);
          rim.color.setHex(0x3b82f6);
        } else if (s.userSpeaking) {
          coreMat.emissive.setHex(0x10b981);
          energyRingMat.color.setHex(0x10b981);
          energyRingMat.emissive.setHex(0x059669);
          finMat.emissive.setHex(0x10b981);
          rim.color.setHex(0x10b981);
        } else {
          coreMat.emissive.setHex(s.connected ? 0x60a5fa : 0x94a3b8);
          energyRingMat.color.setHex(s.connected ? 0x60a5fa : 0x94a3b8);
          energyRingMat.emissive.setHex(s.connected ? 0x93c5fd : 0xcbd5e1);
          finMat.emissive.setHex(s.connected ? 0x60a5fa : 0x94a3b8);
          rim.color.setHex(0x93c5fd);
        }

        coreMat.emissiveIntensity = 0.22 + smoothLevel * 0.9;
        energyRingMat.emissiveIntensity = 0.18 + smoothLevel * 0.85;
        finMat.emissiveIntensity = 0.15 + smoothLevel * 0.95;

        const coreScale = 1 + smoothLevel * 0.12;
        core.scale.setScalar(coreScale);
        core.rotation.y = elapsed * (s.aiSpeaking ? 0.45 : 0.14);
        core.rotation.x = Math.sin(elapsed * 0.35) * 0.12;

        ringA.rotation.z = elapsed * 0.2;
        ringB.rotation.z = -elapsed * (0.16 + smoothLevel * 0.55);

        // Update radial resonator fins directly from real audio energy
        for (let i = 0; i < FIN_COUNT; i++) {
          const angle = (i / FIN_COUNT) * Math.PI * 2 + elapsed * 0.08;
          // Spatial harmonic modulation ONLY when actual audio energy > 0
          const ripple = smoothLevel > 0.01 ? 0.55 + 0.45 * Math.abs(Math.sin(angle * 3 + elapsed * 4.5)) : 0;
          const length = 0.38 + smoothLevel * 1.45 * ripple;
          const dist = 1.56 + length * 0.12;
          _dummy.position.set(Math.cos(angle) * dist, Math.sin(angle) * dist, 0);
          _dummy.rotation.set(0, 0, angle - Math.PI / 2);
          _dummy.scale.set(1, length, 1);
          _dummy.updateMatrix();
          fins.setMatrixAt(i, _dummy.matrix);
        }
        fins.instanceMatrix.needsUpdate = true;
      },
    };
  }, []);

  return (
    <ThreeCanvas
      tier={tier}
      isDark={false}
      interactivePointer={false}
      ariaLabel={aiSpeaking ? 'Audio visualizer reacting to prospect voice' : userSpeaking ? 'Audio visualizer reacting to your microphone' : 'Audio visualizer idle'}
      className={className}
      fallback={<VoiceFallback prospectLevel={prospectLevel} aiSpeaking={aiSpeaking} userSpeaking={userSpeaking} />}
      buildScene={buildScene}
    />
  );
};
