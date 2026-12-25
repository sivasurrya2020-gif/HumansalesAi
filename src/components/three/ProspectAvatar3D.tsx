import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import {
  AvatarActivityState,
  StudioAvatarStyle,
  StudioEmotion,
} from '../../types/phase4Studio';
import { computeAnalyserSpeechLevel } from '../../utils/pcmAudio';
import { ThreeCanvas, SceneBuildContext, SceneController } from './ThreeCanvas';
import { PerformanceTier } from './webglUtils';

interface ProspectAvatar3DProps {
  tier: PerformanceTier;
  style: StudioAvatarStyle;
  prospectName: string;
  emotion: StudioEmotion;
  activity: AvatarActivityState;
  /** Live Web Audio AnalyserNode connected to Gemini Live's 24kHz audio output. */
  speakingAnalyserRef?: React.MutableRefObject<AnalyserNode | null>;
  /** Optional fallback speaking level ref (0..1) if no analyser is attached. */
  speakingLevelRef?: React.MutableRefObject<number>;
  className?: string;
}

interface EmotionTarget {
  browY: number;
  browTilt: number;
  headTiltZ: number;
  headPitchX: number;
  headYawOffset: number;
  mouthOpenBias: number;
  mouthCornerY: number;
  rimColor: number;
}

const EMOTION_TARGETS: Record<StudioEmotion, EmotionTarget> = {
  Interest: { browY: 0.011, browTilt: 0.05, headTiltZ: 0.035, headPitchX: -0.02, headYawOffset: 0, mouthOpenBias: 0.015, mouthCornerY: 0.012, rimColor: 0x3b82f6 },
  Curiosity: { browY: 0.016, browTilt: 0.11, headTiltZ: 0.075, headPitchX: -0.025, headYawOffset: 0.025, mouthOpenBias: 0.01, mouthCornerY: 0.008, rimColor: 0x6366f1 },
  Confusion: { browY: -0.006, browTilt: -0.14, headTiltZ: -0.085, headPitchX: 0.02, headYawOffset: -0.04, mouthOpenBias: 0.01, mouthCornerY: -0.008, rimColor: 0xf59e0b },
  Hesitation: { browY: 0.004, browTilt: 0.08, headTiltZ: -0.045, headPitchX: 0.025, headYawOffset: -0.075, mouthOpenBias: 0, mouthCornerY: -0.006, rimColor: 0x94a3b8 },
  Frustration: { browY: -0.015, browTilt: -0.22, headTiltZ: 0, headPitchX: 0.04, headYawOffset: -0.025, mouthOpenBias: 0, mouthCornerY: -0.016, rimColor: 0xef4444 },
  Excitement: { browY: 0.02, browTilt: 0.07, headTiltZ: 0.025, headPitchX: -0.045, headYawOffset: 0, mouthOpenBias: 0.045, mouthCornerY: 0.02, rimColor: 0x10b981 },
  Distrust: { browY: -0.011, browTilt: -0.18, headTiltZ: -0.03, headPitchX: 0.02, headYawOffset: -0.11, mouthOpenBias: 0, mouthCornerY: -0.014, rimColor: 0xf97316 },
  Uncertainty: { browY: 0.008, browTilt: 0.1, headTiltZ: 0.055, headPitchX: 0.02, headYawOffset: 0.055, mouthOpenBias: 0, mouthCornerY: -0.005, rimColor: 0x64748b },
  Confidence: { browY: 0.005, browTilt: -0.02, headTiltZ: 0, headPitchX: -0.035, headYawOffset: 0, mouthOpenBias: 0.01, mouthCornerY: 0.014, rimColor: 0x2563eb },
  Disengagement: { browY: -0.008, browTilt: 0.02, headTiltZ: -0.035, headPitchX: 0.055, headYawOffset: -0.14, mouthOpenBias: 0, mouthCornerY: -0.01, rimColor: 0x475569 },
};

// Pre-allocated math helpers outside the animation loop (zero GC)
const _targetRim = new THREE.Color();

export const ProspectAvatarFallback: React.FC<{
  style: StudioAvatarStyle;
  prospectName: string;
  emotion: StudioEmotion;
  activity: AvatarActivityState;
  reason?: string;
}> = ({ style, prospectName, emotion, activity, reason }) => {
  const isSpeaking = activity === 'speaking';
  const isListening = activity === 'listening';

  return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#E2E8F0] via-[#F1F5F9] to-[#DBEAFE] p-6 relative overflow-hidden">
      <div
        className={`relative w-36 h-36 rounded-full flex items-center justify-center shadow-[0_18px_40px_-14px_rgba(15,23,42,0.28)] border-4 transition-all duration-300 ${
          isSpeaking
            ? 'border-[#2563EB] scale-[1.03]'
            : isListening
            ? 'border-emerald-500'
            : 'border-white/90'
        }`}
        style={{ background: `linear-gradient(155deg, ${style.blazerHex}, #334155)` }}
      >
        {/* Clean SVG professional portrait silhouette */}
        <svg viewBox="0 0 120 120" className="w-full h-full rounded-full" aria-hidden="true">
          <circle cx="60" cy="60" r="60" fill={style.blazerHex} fillOpacity="0.16" />
          {/* Shoulders */}
          <path d="M18 118 C22 86, 42 78, 60 78 C78 78, 98 86, 102 118 Z" fill={style.blazerHex} />
          <path d="M47 80 L60 100 L73 80 Z" fill={style.shirtHex} />
          {/* Neck */}
          <rect x="51" y="64" width="18" height="20" rx="6" fill={style.skinHex} />
          {/* Head */}
          <ellipse cx="60" cy="48" rx="21" ry="25" fill={style.skinHex} />
          {/* Hair */}
          <path d="M39 45 C39 22, 81 22, 81 45 C77 33, 43 33, 39 45 Z" fill={style.hairHex} />
          {/* Eyes */}
          <circle cx="52" cy="47" r="2.2" fill={style.eyeHex} />
          <circle cx="68" cy="47" r="2.2" fill={style.eyeHex} />
          {/* Brows */}
          <line
            x1="46"
            y1={emotion === 'Frustration' || emotion === 'Distrust' ? '40' : '41'}
            x2="56"
            y2={emotion === 'Frustration' || emotion === 'Distrust' ? '42' : '40'}
            stroke={style.hairHex}
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <line
            x1="64"
            y1={emotion === 'Frustration' || emotion === 'Distrust' ? '42' : '40'}
            x2="74"
            y2={emotion === 'Frustration' || emotion === 'Distrust' ? '40' : '41'}
            stroke={style.hairHex}
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          {/* Mouth */}
          {isSpeaking ? (
            <ellipse cx="60" cy="60" rx="6.5" ry="4" fill="#6B2B28" />
          ) : emotion === 'Excitement' || emotion === 'Interest' || emotion === 'Confidence' ? (
            <path d="M52 59 Q60 65 68 59" fill="none" stroke="#8C4743" strokeWidth="2.2" strokeLinecap="round" />
          ) : emotion === 'Frustration' || emotion === 'Distrust' ? (
            <path d="M53 62 Q60 57 67 62" fill="none" stroke="#8C4743" strokeWidth="2.2" strokeLinecap="round" />
          ) : (
            <line x1="53" y1="60" x2="67" y2="60" stroke="#8C4743" strokeWidth="2.2" strokeLinecap="round" />
          )}
        </svg>
      </div>
      <p className="mt-4 font-display text-base font-bold text-[#0F172A]">{prospectName}</p>
      <p className="mt-0.5 text-xs text-[#475569] text-center max-w-xs">
        2D portrait fallback · <span className="capitalize">{activity}</span> · {emotion}
        {reason ? ` · ${reason}` : ''}
      </p>
    </div>
  );
};

export const ProspectAvatar3D: React.FC<ProspectAvatar3DProps> = ({
  tier,
  style,
  prospectName,
  emotion,
  activity,
  speakingAnalyserRef,
  speakingLevelRef,
  className = '',
}) => {
  const stateRef = useRef({ emotion, activity, style });
  useEffect(() => {
    stateRef.current = { emotion, activity, style };
  }, [emotion, activity, style]);

  const analyserRefHolder = useRef(speakingAnalyserRef);
  analyserRefHolder.current = speakingAnalyserRef;
  const levelRefHolder = useRef(speakingLevelRef);
  levelRefHolder.current = speakingLevelRef;

  const styleKey = useMemo(
    () =>
      [
        style.skinHex,
        style.hairHex,
        style.blazerHex,
        style.shirtHex,
        style.accentHex,
        style.hairStyle,
        style.eyeHex,
      ].join('|'),
    [style.skinHex, style.hairHex, style.blazerHex, style.shirtHex, style.accentHex, style.hairStyle, style.eyeHex]
  );

  const buildScene = useCallback(
    (ctx: SceneBuildContext): SceneController => {
      const { scene, camera } = ctx;
      const s = stateRef.current.style;

      scene.background = new THREE.Color(0xe6ecf5);
      scene.fog = new THREE.Fog(0xe6ecf5, 4.2, 8.5);
      camera.fov = 29;
      camera.position.set(0, 0.27, 1.98);
      camera.lookAt(0, 0.16, 0);
      camera.updateProjectionMatrix();

      // Balanced studio 3-point warm/cool rig
      const hemi = new THREE.HemisphereLight(0xf8fafc, 0x94a3b8, 0.95);
      scene.add(hemi);

      const keyLight = new THREE.DirectionalLight(0xfff3e4, 2.15);
      keyLight.position.set(1.7, 2.1, 2.3);
      scene.add(keyLight);

      const fillLight = new THREE.DirectionalLight(0xdbeafe, 0.85);
      fillLight.position.set(-2.1, 0.9, 1.6);
      scene.add(fillLight);

      const rimLight = new THREE.DirectionalLight(EMOTION_TARGETS[stateRef.current.emotion].rimColor, 1.15);
      rimLight.position.set(-0.6, 1.35, -2.0);
      scene.add(rimLight);

      // Subtle architectural video-call office background
      const backdropGroup = new THREE.Group();
      const wallMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.95, metalness: 0.0 });
      const wall = new THREE.Mesh(new THREE.PlaneGeometry(6.0, 3.8), wallMat);
      wall.position.set(0, 0.4, -1.75);
      backdropGroup.add(wall);

      const windowMat = new THREE.MeshStandardMaterial({
        color: 0xf1f5f9,
        emissive: 0xdbeafe,
        emissiveIntensity: 0.35,
        roughness: 0.28,
      });
      const winPanel = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.85), windowMat);
      winPanel.position.set(-1.18, 0.52, -1.7);
      backdropGroup.add(winPanel);

      const mullionMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.45, metalness: 0.25 });
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.035, 1.87, 0.02), mullionMat);
      mullion.position.set(-1.18, 0.52, -1.68);
      backdropGroup.add(mullion);

      const shelfMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.72, metalness: 0.06 });
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.04, 0.2), shelfMat);
      shelf.position.set(1.08, 0.48, -1.58);
      backdropGroup.add(shelf);
      scene.add(backdropGroup);

      // PBR materials with deliberate roughness contrast
      const skinMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(s.skinHex),
        roughness: 0.58,
        metalness: 0.02,
      });
      const hairMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(s.hairHex),
        roughness: 0.78,
        metalness: 0.04,
      });
      const blazerMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(s.blazerHex),
        roughness: 0.88,
        metalness: 0.02,
      });
      const lapelMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(s.blazerHex).multiplyScalar(0.84),
        roughness: 0.38,
        metalness: 0.08,
      });
      const shirtMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(s.shirtHex),
        roughness: 0.76,
        metalness: 0.0,
      });
      const accentMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(s.accentHex),
        roughness: 0.35,
        metalness: 0.18,
      });
      const lipMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(s.skinHex).lerp(new THREE.Color(0x9a4b47), 0.45),
        roughness: 0.42,
        metalness: 0.02,
      });
      const mouthInteriorMat = new THREE.MeshStandardMaterial({
        color: 0x3a1c1b,
        roughness: 0.92,
      });
      const teethMat = new THREE.MeshStandardMaterial({
        color: 0xebeae4,
        roughness: 0.35,
        metalness: 0.0,
      });
      const scleraMat = new THREE.MeshPhysicalMaterial({
        color: 0xf4f4f2,
        roughness: 0.1,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
      });
      const irisMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(s.eyeHex),
        roughness: 0.08,
        clearcoat: 1.0,
        clearcoatRoughness: 0.02,
      });
      const pupilMat = new THREE.MeshStandardMaterial({ color: 0x0b0c10, roughness: 0.12 });

      const root = new THREE.Group();
      root.position.set(0, -0.36, 0);
      scene.add(root);

      // Shoulders & tailored blazer torso
      const torsoProfile = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.36, 0.0),
        new THREE.Vector2(0.37, 0.18),
        new THREE.Vector2(0.34, 0.36),
        new THREE.Vector2(0.24, 0.45),
        new THREE.Vector2(0.11, 0.49),
        new THREE.Vector2(0.0, 0.5),
      ];
      const torsoGeo = new THREE.LatheGeometry(torsoProfile, 28);
      torsoGeo.scale(1.18, 1.0, 0.62);
      root.add(new THREE.Mesh(torsoGeo, blazerMat));

      const shoulderGeo = new THREE.CapsuleGeometry(0.12, 0.62, 10, 20);
      shoulderGeo.rotateZ(Math.PI / 2);
      const shoulders = new THREE.Mesh(shoulderGeo, blazerMat);
      shoulders.position.set(0, 0.35, 0);
      shoulders.scale.set(1.0, 0.92, 0.98);
      root.add(shoulders);

      // Shirt V-front, collar & lapels
      const shirtFront = new THREE.Mesh(new THREE.ConeGeometry(0.125, 0.34, 18), shirtMat);
      shirtFront.rotation.z = Math.PI;
      shirtFront.scale.set(1.0, 1.0, 0.38);
      shirtFront.position.set(0, 0.31, 0.175);
      root.add(shirtFront);

      const lapelGeo = new THREE.BoxGeometry(0.068, 0.32, 0.025);
      const leftLapel = new THREE.Mesh(lapelGeo, lapelMat);
      leftLapel.position.set(-0.088, 0.31, 0.182);
      leftLapel.rotation.set(-0.1, 0.16, -0.27);
      root.add(leftLapel);

      const rightLapel = new THREE.Mesh(lapelGeo, lapelMat);
      rightLapel.position.set(0.088, 0.31, 0.182);
      rightLapel.rotation.set(-0.1, -0.16, 0.27);
      root.add(rightLapel);

      const accentBar = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.18, 0.018), accentMat);
      accentBar.position.set(0, 0.27, 0.204);
      root.add(accentBar);

      // Neck
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.084, 0.098, 0.19, 24), skinMat);
      neck.position.set(0, 0.54, 0.01);
      root.add(neck);

      // Head pivot
      const headPivot = new THREE.Group();
      headPivot.position.set(0, 0.63, 0.01);
      root.add(headPivot);

      const headProfile = [
        new THREE.Vector2(0.0, -0.02),
        new THREE.Vector2(0.068, 0.0),
        new THREE.Vector2(0.118, 0.055),
        new THREE.Vector2(0.136, 0.135),
        new THREE.Vector2(0.141, 0.215),
        new THREE.Vector2(0.131, 0.295),
        new THREE.Vector2(0.092, 0.35),
        new THREE.Vector2(0.0, 0.37),
      ];
      const headGeo = new THREE.LatheGeometry(headProfile, 32);
      headGeo.scale(0.95, 1.0, 1.05);
      headPivot.add(new THREE.Mesh(headGeo, skinMat));

      // Nose bridge + tip
      const noseBridge = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.021, 0.086, 12), skinMat);
      noseBridge.position.set(0, 0.165, 0.145);
      noseBridge.rotation.x = -0.18;
      headPivot.add(noseBridge);

      const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.021, 14, 12), skinMat);
      noseTip.position.set(0, 0.125, 0.161);
      noseTip.scale.set(1.15, 0.85, 0.9);
      headPivot.add(noseTip);

      // Ears
      const earGeo = new THREE.SphereGeometry(0.032, 12, 10);
      earGeo.scale(0.38, 1.1, 0.72);
      const leftEar = new THREE.Mesh(earGeo, skinMat);
      leftEar.position.set(-0.134, 0.175, -0.005);
      headPivot.add(leftEar);
      const rightEar = new THREE.Mesh(earGeo, skinMat);
      rightEar.position.set(0.134, 0.175, -0.005);
      headPivot.add(rightEar);

      // Hair
      const hairCap = new THREE.Mesh(
        new THREE.SphereGeometry(0.143, 28, 22, 0, Math.PI * 2, 0, Math.PI * 0.57),
        hairMat
      );
      hairCap.position.set(0, 0.215, -0.012);
      hairCap.scale.set(0.99, 1.04, 1.06);
      headPivot.add(hairCap);

      if (s.hairStyle === 'bob') {
        const sideLockGeo = new THREE.CapsuleGeometry(0.04, 0.14, 8, 14);
        const lLock = new THREE.Mesh(sideLockGeo, hairMat);
        lLock.position.set(-0.125, 0.16, -0.035);
        lLock.rotation.z = -0.1;
        headPivot.add(lLock);
        const rLock = new THREE.Mesh(sideLockGeo, hairMat);
        rLock.position.set(0.125, 0.16, -0.035);
        rLock.rotation.z = 0.1;
        headPivot.add(rLock);
        const backHair = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.08), hairMat);
        backHair.position.set(0, 0.14, -0.12);
        headPivot.add(backHair);
      } else if (s.hairStyle === 'swept_back') {
        const crest = new THREE.Mesh(new THREE.SphereGeometry(0.115, 20, 14), hairMat);
        crest.scale.set(1.12, 0.48, 0.96);
        crest.position.set(0, 0.315, 0.025);
        crest.rotation.x = -0.25;
        headPivot.add(crest);
      } else if (s.hairStyle === 'short_parted') {
        const fringe = new THREE.Mesh(new THREE.SphereGeometry(0.105, 18, 14), hairMat);
        fringe.scale.set(1.15, 0.38, 0.82);
        fringe.position.set(0.015, 0.31, 0.048);
        fringe.rotation.z = -0.12;
        headPivot.add(fringe);
      }

      // Eyes + blinking eyelids
      const buildEye = (x: number) => {
        const socket = new THREE.Group();
        socket.position.set(x, 0.195, 0.124);
        headPivot.add(socket);

        const eyeball = new THREE.Group();
        socket.add(eyeball);

        const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.023, 16, 14), scleraMat);
        sclera.scale.set(1.05, 0.82, 0.72);
        eyeball.add(sclera);

        const iris = new THREE.Mesh(new THREE.SphereGeometry(0.012, 14, 12), irisMat);
        iris.position.set(0, 0, 0.012);
        iris.scale.set(1.0, 1.0, 0.4);
        eyeball.add(iris);

        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.0065, 10, 10), pupilMat);
        pupil.position.set(0, 0, 0.015);
        pupil.scale.set(1.0, 1.0, 0.4);
        eyeball.add(pupil);

        const eyelid = new THREE.Mesh(
          new THREE.SphereGeometry(0.0255, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
          skinMat
        );
        eyelid.position.set(0, 0.002, 0.002);
        eyelid.scale.set(1.12, 0.92, 0.85);
        eyelid.rotation.x = -0.95;
        socket.add(eyelid);

        return { eyeball, eyelid };
      };

      const leftEye = buildEye(-0.048);
      const rightEye = buildEye(0.048);

      // Eyebrows
      const browGeo = new THREE.BoxGeometry(0.048, 0.009, 0.016);
      const leftBrow = new THREE.Mesh(browGeo, hairMat);
      leftBrow.position.set(-0.048, 0.236, 0.132);
      headPivot.add(leftBrow);
      const rightBrow = new THREE.Mesh(browGeo, hairMat);
      rightBrow.position.set(0.048, 0.236, 0.132);
      headPivot.add(rightBrow);

      // Mouth & audio-driven jaw lip-sync assembly
      const mouthGroup = new THREE.Group();
      mouthGroup.position.set(0, 0.072, 0.134);
      headPivot.add(mouthGroup);

      const mouthGap = new THREE.Mesh(new THREE.PlaneGeometry(0.056, 0.024), mouthInteriorMat);
      mouthGap.position.set(0, 0, -0.0025);
      mouthGap.scale.y = 0.06;
      mouthGroup.add(mouthGap);

      const upperTeeth = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.0055, 0.004), teethMat);
      upperTeeth.position.set(0, 0.0045, -0.001);
      upperTeeth.visible = false;
      mouthGroup.add(upperTeeth);

      const upperLip = new THREE.Mesh(new THREE.CapsuleGeometry(0.0068, 0.046, 6, 12), lipMat);
      upperLip.rotation.z = Math.PI / 2;
      upperLip.position.set(0, 0.005, 0.002);
      mouthGroup.add(upperLip);

      const lowerLipPivot = new THREE.Group();
      lowerLipPivot.position.set(0, 0.01, -0.03);
      mouthGroup.add(lowerLipPivot);

      const lowerLip = new THREE.Mesh(new THREE.CapsuleGeometry(0.0074, 0.042, 6, 12), lipMat);
      lowerLip.rotation.z = Math.PI / 2;
      lowerLip.position.set(0, -0.015, 0.032);
      lowerLipPivot.add(lowerLip);

      // Pre-allocated audio sampling buffer (zero GC per frame)
      const timeDomainBuf = new Uint8Array(128) as Uint8Array<ArrayBuffer>;

      let blinkTimer = 2.6;
      let blinkProgress = 0;
      let smoothedBrowY = 0;
      let smoothedBrowTilt = 0;
      let smoothedHeadPitch = 0;
      let smoothedHeadTilt = 0;
      let smoothedHeadYaw = 0;
      let smoothedMouthOpen = 0;
      let smoothedMouthCorner = 0;
      let smoothedSpeechLevel = 0;

      const controller: SceneController = {
        update: (delta, elapsed, pointer) => {
          const dt = Math.min(delta, 0.05);
          const { emotion: emo, activity: act } = stateRef.current;
          const target = EMOTION_TARGETS[emo] || EMOTION_TARGETS.Curiosity;

          // Read real-time speech amplitude directly from Gemini Live's AnalyserNode
          const analyser = analyserRefHolder.current?.current ?? null;
          let rawSpeech = 0;
          if (analyser) {
            rawSpeech = computeAnalyserSpeechLevel(analyser, timeDomainBuf);
          } else if (levelRefHolder.current) {
            rawSpeech = levelRefHolder.current.current;
          }
          smoothedSpeechLevel = THREE.MathUtils.damp(
            smoothedSpeechLevel,
            rawSpeech,
            rawSpeech > smoothedSpeechLevel ? 22 : 12,
            dt
          );

          // Mood rim light shift
          _targetRim.setHex(target.rimColor);
          rimLight.color.lerp(_targetRim, 1 - Math.exp(-3.0 * dt));

          // Subtle natural chest breathing
          root.position.y = -0.36 + Math.sin(elapsed * 1.4) * 0.0055;

          // Natural blinking rhythm
          blinkTimer -= dt;
          if (blinkTimer <= 0) {
            blinkProgress = 1;
            blinkTimer = 2.9 + ((Math.sin(elapsed * 12.7) + 1) * 1.45);
          }
          if (blinkProgress > 0) {
            blinkProgress = Math.max(0, blinkProgress - dt * 6.5);
          }
          const lidCurve = Math.sin(blinkProgress * Math.PI);
          const lidRot = THREE.MathUtils.lerp(-0.98, 0.14, lidCurve);
          leftEye.eyelid.rotation.x = lidRot;
          rightEye.eyelid.rotation.x = lidRot;

          // Expressive head movement driven by state + live audio energy
          let statePitch = 0;
          let stateYaw = 0;
          let stateTilt = 0;
          if (act === 'listening') {
            statePitch = Math.sin(elapsed * 2.1) * 0.028;
          } else if (act === 'thinking') {
            stateTilt = 0.05;
            stateYaw = 0.055;
            statePitch = -0.02;
          } else if (act === 'speaking' || smoothedSpeechLevel > 0.06) {
            statePitch = Math.sin(elapsed * 5.0) * (0.012 + smoothedSpeechLevel * 0.022);
            stateYaw = Math.sin(elapsed * 1.8) * 0.028;
          }

          smoothedHeadPitch = THREE.MathUtils.damp(
            smoothedHeadPitch,
            target.headPitchX + statePitch + pointer.y * -0.045,
            5.0,
            dt
          );
          smoothedHeadTilt = THREE.MathUtils.damp(
            smoothedHeadTilt,
            target.headTiltZ + stateTilt,
            4.5,
            dt
          );
          smoothedHeadYaw = THREE.MathUtils.damp(
            smoothedHeadYaw,
            target.headYawOffset + stateYaw + pointer.x * 0.1,
            5.0,
            dt
          );
          headPivot.rotation.set(smoothedHeadPitch, smoothedHeadYaw, smoothedHeadTilt);

          // Eye gaze saccades
          const saccadeX = act === 'thinking' ? 0.13 : Math.sin(elapsed * 0.65) * 0.028;
          const saccadeY = act === 'thinking' ? 0.08 : Math.cos(elapsed * 0.85) * 0.018;
          const eyeYaw = THREE.MathUtils.clamp(pointer.x * 0.2 + saccadeX, -0.22, 0.22);
          const eyePitch = THREE.MathUtils.clamp(-pointer.y * 0.12 + saccadeY, -0.12, 0.12);
          leftEye.eyeball.rotation.set(eyePitch, eyeYaw, 0);
          rightEye.eyeball.rotation.set(eyePitch, eyeYaw, 0);

          // Eyebrows shift subtly with emotion & speech emphasis
          const browEmphasis = smoothedSpeechLevel * 0.008;
          smoothedBrowY = THREE.MathUtils.damp(smoothedBrowY, target.browY + browEmphasis, 6.0, dt);
          smoothedBrowTilt = THREE.MathUtils.damp(smoothedBrowTilt, target.browTilt, 5.5, dt);
          leftBrow.position.y = 0.236 + smoothedBrowY;
          rightBrow.position.y = 0.236 + smoothedBrowY;
          leftBrow.rotation.z = -smoothedBrowTilt;
          rightBrow.rotation.z = smoothedBrowTilt;

          // Real audio-driven mouth & jaw articulation
          const targetOpen = target.mouthOpenBias + smoothedSpeechLevel * 0.92;
          smoothedMouthOpen = THREE.MathUtils.damp(smoothedMouthOpen, targetOpen, 20.0, dt);
          smoothedMouthCorner = THREE.MathUtils.damp(smoothedMouthCorner, target.mouthCornerY, 6.0, dt);

          mouthGap.scale.y = Math.max(0.04, Math.min(1.3, smoothedMouthOpen * 1.1));
          upperTeeth.visible = smoothedMouthOpen > 0.16;
          lowerLipPivot.rotation.x = Math.min(0.42, smoothedMouthOpen * 0.4);
          upperLip.position.y = 0.005 + smoothedMouthOpen * 0.003 + smoothedMouthCorner * 0.16;
          upperLip.rotation.z = Math.PI / 2 - smoothedMouthCorner * 0.42;
          lowerLip.rotation.z = Math.PI / 2 + smoothedMouthCorner * 0.28;
        },
      };

      return controller;
    },
    [styleKey]
  );

  return (
    <div className={`relative w-full h-full overflow-hidden ${className}`}>
      <ThreeCanvas
        key={styleKey}
        tier={tier}
        continuous
        interactivePointer
        ariaLabel={`3D prospect avatar: ${prospectName}, feeling ${emotion}, currently ${activity}`}
        fallback={
          <ProspectAvatarFallback
            style={style}
            prospectName={prospectName}
            emotion={emotion}
            activity={activity}
            reason="WebGL unavailable"
          />
        }
        buildScene={buildScene}
      />
    </div>
  );
};
