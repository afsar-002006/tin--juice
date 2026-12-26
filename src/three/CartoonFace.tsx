"use client";

import React, { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { BreathKind } from "@/data/beers";
import { RIG, damp } from "@/lib/rig";

interface CartoonFaceProps {
  breath: BreathKind;
  scale?: number;
  breathInterval?: number;
  visible?: boolean;
  isBreathingOverride?: boolean;
}

const PARTICLE_COUNT = 16;

export function CartoonFace({
  breath,
  scale = 1,
  breathInterval = 9,
  visible = true,
  isBreathingOverride = false,
}: CartoonFaceProps) {
  const groupRef = useRef<THREE.Group>(null);
  const leftPupilRef = useRef<THREE.Mesh>(null);
  const rightPupilRef = useRef<THREE.Mesh>(null);
  const leftEyeGroupRef = useRef<THREE.Group>(null);
  const rightEyeGroupRef = useRef<THREE.Group>(null);
  const smileRef = useRef<THREE.Group>(null);
  const gaspRef = useRef<THREE.Mesh>(null);
  const leftCheekRef = useRef<THREE.Mesh>(null);
  const rightCheekRef = useRef<THREE.Mesh>(null);
  const particlesRef = useRef<THREE.InstancedMesh>(null);

  const stateRef = useRef({
    px: 0,
    py: 0,
    nextBlink: 2.5,
    blinkEnd: 0,
    nextGasp: 6.8,
    gaspEnd: 0,
    nextBreath: 1.6,
    breathEnd: 0,
    elapsed: 0,
  });

  const dummy = useMemo(() => new THREE.Object3D(), []);

  const breathColor = useMemo(() => {
    switch (breath) {
      case "fire":
        return "#ff7b24";
      case "frost":
        return "#a8e6ff";
      case "steam":
        return "#f4d482";
      case "sparkle":
        return "#ffe652";
      case "juice":
        return "#ff9848";
      case "sour":
        return "#ff64b8";
    }
  }, [breath]);

  useFrame((state, delta) => {
    const grp = groupRef.current;
    if (!grp || !visible) return;
    const dt = Math.min(0.05, delta);
    const s = stateRef.current;
    s.elapsed += dt;

    // Face camera upright
    grp.quaternion.copy(state.camera.quaternion);

    // Pupils chase pointer
    s.px = damp(s.px, RIG.pointerX * 0.032, 10, dt);
    s.py = damp(s.py, RIG.pointerY * 0.028, 10, dt);
    if (leftPupilRef.current) leftPupilRef.current.position.set(s.px, s.py, 0.008);
    if (rightPupilRef.current) rightPupilRef.current.position.set(s.px, s.py, 0.008);

    // Blink
    if (s.elapsed > s.nextBlink) {
      s.blinkEnd = s.elapsed + 0.16;
      s.nextBlink = s.elapsed + 2.2 + Math.random() * 2.6;
    }
    const blinking = s.elapsed < s.blinkEnd;

    // Gasp
    if (s.elapsed > s.nextGasp) {
      s.gaspEnd = s.elapsed + 0.65;
      s.nextGasp = s.elapsed + 7.2;
    }
    const gasping = s.elapsed < s.gaspEnd;

    // Breath
    if (isBreathingOverride && s.elapsed > s.nextBreath) {
      s.breathEnd = s.elapsed + 1.25;
      s.nextBreath = s.elapsed + breathInterval;
    } else if (!isBreathingOverride && s.elapsed > s.nextBreath) {
      s.breathEnd = s.elapsed + 1.1;
      s.nextBreath = s.elapsed + breathInterval;
    }
    const breathing = s.elapsed < s.breathEnd;

    const eyeScaleY = blinking ? 0.12 : breathing ? 0.65 : 1;
    if (leftEyeGroupRef.current) leftEyeGroupRef.current.scale.y = eyeScaleY;
    if (rightEyeGroupRef.current) rightEyeGroupRef.current.scale.y = eyeScaleY;

    if (smileRef.current) smileRef.current.visible = !gasping && !breathing;
    if (gaspRef.current) gaspRef.current.visible = gasping || breathing;

    const cheekScale = breathing ? 1.55 : 1;
    if (leftCheekRef.current) {
      leftCheekRef.current.scale.setScalar(damp(leftCheekRef.current.scale.x, cheekScale, 10, dt));
    }
    if (rightCheekRef.current) {
      rightCheekRef.current.scale.setScalar(damp(rightCheekRef.current.scale.x, cheekScale, 10, dt));
    }

    // Breath particles blowing left toward can
    const inst = particlesRef.current;
    if (inst) {
      const bProgress = breathing ? 1 - (s.breathEnd - s.elapsed) / 1.1 : -1;
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        if (!breathing || bProgress < 0) {
          dummy.scale.setScalar(0);
          dummy.updateMatrix();
          inst.setMatrixAt(i, dummy.matrix);
          continue;
        }
        const phase = (bProgress * 1.4 - i * 0.045);
        if (phase <= 0 || phase >= 1) {
          dummy.scale.setScalar(0);
          dummy.updateMatrix();
          inst.setMatrixAt(i, dummy.matrix);
          continue;
        }
        const spreadY = Math.sin(i * 2.3 + s.elapsed * 8) * 0.22 * phase;
        const spreadZ = Math.cos(i * 1.7) * 0.12 * phase;
        dummy.position.set(-0.15 - phase * 1.45, -0.08 + spreadY, 0.1 + spreadZ);
        const sc = Math.sin(phase * Math.PI) * (0.065 + (i % 3) * 0.025);
        dummy.scale.setScalar(sc);
        dummy.rotation.z = phase * 4 + i;
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group ref={groupRef} scale={scale} position={[0, 0, 0.36]}>
      {/* Left Eye */}
      <group ref={leftEyeGroupRef} position={[-0.085, 0.06, 0]}>
        <mesh>
          <circleGeometry args={[0.072, 20]} />
          <meshBasicMaterial color="#16120e" />
        </mesh>
        <mesh position={[0, 0, 0.003]}>
          <circleGeometry args={[0.062, 20]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
        <mesh ref={leftPupilRef} position={[0, 0, 0.008]}>
          <circleGeometry args={[0.028, 16]} />
          <meshBasicMaterial color="#16120e" />
        </mesh>
      </group>

      {/* Right Eye */}
      <group ref={rightEyeGroupRef} position={[0.085, 0.06, 0]}>
        <mesh>
          <circleGeometry args={[0.072, 20]} />
          <meshBasicMaterial color="#16120e" />
        </mesh>
        <mesh position={[0, 0, 0.003]}>
          <circleGeometry args={[0.062, 20]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
        <mesh ref={rightPupilRef} position={[0, 0, 0.008]}>
          <circleGeometry args={[0.028, 16]} />
          <meshBasicMaterial color="#16120e" />
        </mesh>
      </group>

      {/* Brows */}
      <mesh position={[-0.085, 0.155, 0.004]} rotation={[0, 0, 0.2]}>
        <planeGeometry args={[0.085, 0.018]} />
        <meshBasicMaterial color="#16120e" />
      </mesh>
      <mesh position={[0.085, 0.155, 0.004]} rotation={[0, 0, -0.2]}>
        <planeGeometry args={[0.085, 0.018]} />
        <meshBasicMaterial color="#16120e" />
      </mesh>

      {/* Cheeks */}
      <mesh ref={leftCheekRef} position={[-0.145, -0.02, 0.002]}>
        <circleGeometry args={[0.038, 16]} />
        <meshBasicMaterial color="#ff7389" transparent opacity={0.75} />
      </mesh>
      <mesh ref={rightCheekRef} position={[0.145, -0.02, 0.002]}>
        <circleGeometry args={[0.038, 16]} />
        <meshBasicMaterial color="#ff7389" transparent opacity={0.75} />
      </mesh>

      {/* Smile + tongue */}
      <group ref={smileRef} position={[0, -0.045, 0.004]}>
        <mesh>
          <circleGeometry args={[0.072, 20, Math.PI, Math.PI]} />
          <meshBasicMaterial color="#16120e" />
        </mesh>
        <mesh position={[0, -0.032, 0.002]}>
          <circleGeometry args={[0.036, 16, 0, Math.PI]} />
          <meshBasicMaterial color="#ff6f91" />
        </mesh>
      </group>

      {/* O-Gasp / Breath mouth */}
      <mesh ref={gaspRef} position={[0, -0.055, 0.006]} visible={false}>
        <circleGeometry args={[0.048, 16]} />
        <meshBasicMaterial color="#16120e" />
      </mesh>

      {/* Breath particles */}
      <instancedMesh ref={particlesRef} args={[undefined, undefined, PARTICLE_COUNT]}>
        <circleGeometry args={[1, 10]} />
        <meshBasicMaterial color={breathColor} transparent opacity={0.92} depthWrite={false} />
      </instancedMesh>
    </group>
  );
}
