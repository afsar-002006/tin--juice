"use client";

import React, { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { BEERS } from "@/data/beers";
import { RIG, clamp01, smoothstep } from "@/lib/rig";
import { useStore } from "@/store/useStore";
import { CAN_HEIGHT } from "./canGeometry";

const GLASS_HEIGHT = 1.68;

// Computes where the can's center must sit so its pouring lip stays just above the glass rim
export function solveLipOverRim(
  rz: number,
  gx: number,
  gy: number,
  gs: number,
  canScaleVh: number
): { x: number; y: number } {
  const lipOffsetAlongCan = 0.46; // fraction of can height from center to top lip
  const canWorldS = canScaleVh;
  const sinZ = Math.sin(rz);
  const cosZ = Math.cos(rz);
  const glassTopY = gy + gs * 0.52;
  const lipTargetX = gx - gs * 0.12;
  const lipTargetY = glassTopY + gs * 0.08;
  return {
    x: lipTargetX + sinZ * lipOffsetAlongCan * canWorldS,
    y: lipTargetY - cosZ * lipOffsetAlongCan * canWorldS,
  };
}

const STREAM_VERT = /* glsl */ `
  uniform vec3 uLip;
  uniform vec3 uHit;
  uniform float uTime;
  uniform float uLock;
  uniform float uU0;
  uniform float uU1;
  varying float vU;

  void main() {
    // uv.y runs 0..1 along tube length, position.xz is unit circle
    float u = clamp(uv.y, 0.0, 1.0);
    vU = u;
    float visible = step(uU0, u) * step(u, uU1);

    float fall = max(0.0, uLip.y - mix(uLip.y, uHit.y, u));
    // Ballistic arc
    vec3 v0 = vec3((uHit.x - uLip.x) * 1.15, -0.25, (uHit.z - uLip.z));
    vec3 arcPos = vec3(
      mix(uLip.x, uHit.x, pow(u, 0.85)),
      uLip.y + v0.y * u - (uLip.y - uHit.y + v0.y) * u * u,
      mix(uLip.z, uHit.z, u)
    );

    float neck = pow(1.0 + fall / 0.14, -0.25);
    float ripple = 1.0 + 0.07 * sin(u * 26.0 - uTime * 14.0) + 0.03 * sin(u * 48.0 - uTime * 21.0);
    float baseR = 0.052 * (0.55 + 0.45 * uLock) * neck * ripple * visible;

    // Flatten slightly near the lip
    float flatFactor = mix(0.25, 1.0, smoothstep(0.0, 0.25, u));
    vec3 local = vec3(position.x * baseR, 0.0, position.z * baseR * flatFactor);
    vec3 worldP = arcPos + local;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(worldP, 1.0);
  }
`;

const STREAM_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uU0;
  uniform float uU1;
  varying float vU;

  void main() {
    if (vU < uU0 || vU > uU1) discard;
    gl_FragColor = vec4(uColor * 1.12, 0.94);
  }
`;

const GLASS_VERT = /* glsl */ `
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormalView = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const GLASS_FRAG = /* glsl */ `
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec2 vUv;

  void main() {
    float ndv = clamp(abs(dot(normalize(vNormalView), normalize(vViewDir))), 0.0, 1.0);
    float fresnel = pow(1.0 - ndv, 3.0);
    float spec = pow(max(0.0, vNormalView.x * 0.55 + vNormalView.y * 0.65), 14.0) * 0.6;
    float rim = smoothstep(0.95, 1.0, vUv.y) * 0.35;
    float alpha = clamp(0.03 + fresnel * 0.55 + spec * 0.35 + rim, 0.0, 0.88);
    vec3 col = vec3(0.96, 0.97, 1.0) * (fresnel * 0.85 + spec + rim);
    gl_FragColor = vec4(col, alpha);
  }
`;

export function ThePour({
  visibleWorldHeight,
  visibleWorldWidth,
}: {
  visibleWorldHeight: number;
  visibleWorldWidth: number;
}) {
  const active = useStore((s) => s.active);
  const beer = BEERS[active] ?? BEERS[0];

  const groupRef = useRef<THREE.Group>(null);
  const liquidRef = useRef<THREE.Mesh>(null);
  const foamRef = useRef<THREE.Mesh>(null);
  const churnRef = useRef<THREE.Mesh>(null);
  const streamMatRef = useRef<THREE.ShaderMaterial>(null);
  const carbonationRef = useRef<THREE.InstancedMesh>(null);

  const { glassGeo, liquidGeo, foamGeo, streamGeo } = useMemo(() => {
    // Pint glass lathe profile (base at y = -0.84, rim at y = +0.84)
    const gPts: THREE.Vector2[] = [
      new THREE.Vector2(0.0, -0.84),
      new THREE.Vector2(0.32, -0.84),
      new THREE.Vector2(0.34, -0.74),
      new THREE.Vector2(0.41, 0.08),
      new THREE.Vector2(0.48, 0.45),
      new THREE.Vector2(0.46, 0.82),
      new THREE.Vector2(0.475, 0.84),
    ];
    const glassGeo = new THREE.LatheGeometry(gPts, 48);

    const lPts: THREE.Vector2[] = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.31, 0.0),
      new THREE.Vector2(0.38, 0.45),
      new THREE.Vector2(0.44, 0.78),
      new THREE.Vector2(0.43, 1.0),
      new THREE.Vector2(0.0, 1.0),
    ];
    const liquidGeo = new THREE.LatheGeometry(lPts, 40);

    const foamGeo = new THREE.CylinderGeometry(0.44, 0.43, 1, 36);
    foamGeo.translate(0, 0.5, 0);

    // Unit cylinder open-ended for stream vertex shader
    const streamGeo = new THREE.CylinderGeometry(1, 1, 1, 20, 80, true);
    streamGeo.translate(0, 0.5, 0);

    return { glassGeo, liquidGeo, foamGeo, streamGeo };
  }, []);

  const streamUniforms = useMemo(
    () => ({
      uLip: { value: new THREE.Vector3(-0.3, 1.3, 0) },
      uHit: { value: new THREE.Vector3(-0.1, -0.2, 0) },
      uTime: { value: 0 },
      uLock: { value: 0 },
      uU0: { value: 0 },
      uU1: { value: 0 },
      uColor: { value: new THREE.Color(beer.colors.liquid) },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const carbonSeeds = useMemo(
    () =>
      Array.from({ length: 48 }, (_, i) => ({
        x: ((i * 37) % 100) / 100 - 0.5,
        z: ((i * 71) % 100) / 100 - 0.5,
        y: (i / 48),
        speed: 0.35 + ((i * 19) % 10) * 0.04,
      })),
    []
  );

  useFrame((state, delta) => {
    const grp = groupRef.current;
    if (!grp) return;

    const glassProg = RIG.progress.glass;
    const pour = RIG.progress.pour;
    const lock = RIG.progress.lock;
    const visible = glassProg > 0.01;
    grp.visible = visible;
    if (!visible) return;

    const gx = RIG.pour.gx * visibleWorldWidth;
    const gy = (RIG.pour.gy - (1 - glassProg) * 0.45) * visibleWorldHeight;
    const glassScale = (RIG.pour.gs * visibleWorldHeight) / GLASS_HEIGHT;
    grp.position.set(gx, gy, 0);
    grp.scale.setScalar(glassScale);

    // Tilt glass at start of pour, straighten near end
    const tilt = Math.sin(clamp01(pour * 1.15) * Math.PI) * 0.28;
    grp.rotation.z = -tilt;

    const fill = smoothstep(0.12, 0.8, pour);
    const liquidHeight = 0.08 + 1.38 * fill;
    const head = smoothstep(0.32, 0.96, pour) * 0.22;

    if (liquidRef.current) {
      liquidRef.current.visible = fill > 0.005;
      liquidRef.current.position.y = -0.78;
      liquidRef.current.scale.set(1, Math.max(0.01, liquidHeight), 1);
      (liquidRef.current.material as THREE.MeshStandardMaterial).color.set(beer.colors.liquid);
    }

    if (foamRef.current) {
      foamRef.current.visible = head > 0.005;
      foamRef.current.position.y = -0.78 + liquidHeight;
      foamRef.current.scale.set(0.95 + fill * 0.05, Math.max(0.01, head), 0.95 + fill * 0.05);
      (foamRef.current.material as THREE.MeshStandardMaterial).color.set(beer.colors.foam);
    }

    const flowActive = pour > 0.075 && pour < 0.86;
    const u0 = pour < 0.125 ? smoothstep(0.075, 0.125, pour) : 1;
    const u1 = pour > 0.8 ? 1 - smoothstep(0.8, 0.86, pour) : 1;

    if (churnRef.current) {
      churnRef.current.visible = flowActive && fill > 0.02;
      churnRef.current.position.set(-0.08, -0.78 + liquidHeight, 0);
      churnRef.current.rotation.y += delta * 6;
    }

    if (streamMatRef.current) {
      const mat = streamMatRef.current;
      mat.uniforms.uTime.value = state.clock.elapsedTime;
      mat.uniforms.uLock.value = lock;
      mat.uniforms.uColor.value.set(beer.colors.liquid);
      mat.uniforms.uU0.value = pour < 0.125 ? 1 - u0 : 0;
      mat.uniforms.uU1.value = u1;

      const lipWorld = solveLipOverRim(
        RIG.pose.rz,
        RIG.pour.gx,
        RIG.pour.gy,
        RIG.pour.gs,
        RIG.pose.s
      );
      void lipWorld;
      const canScale = (RIG.pose.s * visibleWorldHeight) / CAN_HEIGHT;
      const canWorldX = RIG.pose.x * visibleWorldWidth;
      const canWorldY = RIG.pose.y * visibleWorldHeight;
      const lipX = canWorldX - Math.sin(RIG.pose.rz) * 1.24 * canScale;
      const lipY = canWorldY + Math.cos(RIG.pose.rz) * 1.24 * canScale;

      // Convert lip to glass local space
      const localLipX = (lipX - gx) / glassScale;
      const localLipY = (lipY - gy) / glassScale;
      mat.uniforms.uLip.value.set(localLipX, localLipY, 0);
      mat.uniforms.uHit.value.set(-0.08, -0.78 + liquidHeight, 0);
    }

    // Carbonation bubbles inside glass
    const carb = carbonationRef.current;
    if (carb) {
      carb.visible = fill > 0.1;
      if (carb.visible) {
        const dt = Math.min(0.05, delta);
        for (let i = 0; i < carbonSeeds.length; i++) {
          const c = carbonSeeds[i];
          c.y += c.speed * dt;
          if (c.y > 1) c.y = 0;
          dummy.position.set(c.x * 0.56, -0.75 + c.y * liquidHeight, c.z * 0.56);
          dummy.scale.setScalar(0.012);
          dummy.updateMatrix();
          carb.setMatrixAt(i, dummy.matrix);
        }
        carb.instanceMatrix.needsUpdate = true;
      }
    }
  });

  return (
    <group ref={groupRef} visible={false}>
      {/* Beer liquid body */}
      <mesh ref={liquidRef} geometry={liquidGeo} renderOrder={3}>
        <meshStandardMaterial color={beer.colors.liquid} roughness={0.18} metalness={0.05} />
      </mesh>

      {/* Foam head */}
      <mesh ref={foamRef} geometry={foamGeo} renderOrder={4}>
        <meshStandardMaterial color={beer.colors.foam} roughness={0.85} metalness={0.0} />
      </mesh>

      {/* Impact foam churn */}
      <mesh ref={churnRef} visible={false} renderOrder={4}>
        <sphereGeometry args={[0.09, 14, 12]} />
        <meshStandardMaterial color={beer.colors.foam} roughness={0.9} />
      </mesh>

      {/* Ballistic stream */}
      <mesh geometry={streamGeo} renderOrder={4}>
        <shaderMaterial
          ref={streamMatRef}
          vertexShader={STREAM_VERT}
          fragmentShader={STREAM_FRAG}
          uniforms={streamUniforms}
          transparent
        />
      </mesh>

      {/* Carbonation strings */}
      <instancedMesh ref={carbonationRef} args={[undefined, undefined, carbonSeeds.length]} renderOrder={4}>
        <sphereGeometry args={[1, 8, 8]} />
        <meshBasicMaterial color="#fff8e8" transparent opacity={0.65} />
      </instancedMesh>

      {/* Pint glass reflection shell */}
      <mesh geometry={glassGeo} renderOrder={5}>
        <shaderMaterial
          vertexShader={GLASS_VERT}
          fragmentShader={GLASS_FRAG}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}
