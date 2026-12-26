"use client";

import React, { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { BEERS } from "@/data/beers";
import { RIG, VIEW, clamp01 } from "@/lib/rig";
import { useStore } from "@/store/useStore";

const TIDE_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const TIDE_FRAG = /* glsl */ `
  uniform float uDive;
  uniform float uDeep;
  uniform float uTime;
  uniform float uIsFront;
  uniform vec3 uBeerColor;
  uniform vec3 uDarkColor;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    if (uDive <= 0.002) discard;

    vec2 p = vUv * 2.0 - 1.0;
    float level = -1.16 + 2.46 * uDive;
    float wave = 0.022 * sin(6.0 * p.x + uTime * 1.4)
               + 0.012 * sin(15.0 * p.x - uTime * 1.9)
               + 0.006 * sin(33.0 * p.x + uTime * 2.6);
    float surface = level + wave;

    float foamBand = 0.075 + 0.025 * noise(vec2(p.x * 12.0 + uTime * 0.6, uTime * 0.2));
    if (p.y > surface + foamBand) discard;

    float distToSurf = surface - p.y;
    if (p.y > surface - foamBand * 0.55) {
      float cell = noise(vec2(p.x * 38.0, (p.y - surface) * 48.0 + uTime * 0.5));
      vec3 foamCol = mix(vec3(0.95, 0.91, 0.84), vec3(1.0, 0.99, 0.96), cell);
      float foamAlpha = smoothstep(surface + foamBand, surface + foamBand * 0.15, p.y);
      gl_FragColor = vec4(foamCol, foamAlpha * (uIsFront > 0.5 ? 0.95 : 0.98));
      return;
    }

    float depth = clamp(distToSurf * 0.52, 0.0, 1.0);
    vec3 glowCol = mix(uBeerColor * 1.35, uBeerColor, 0.35);
    vec3 bodyCol = mix(glowCol, uBeerColor * 0.78, smoothstep(0.0, 0.45, depth));
    bodyCol = mix(bodyCol, uBeerColor * 0.4, smoothstep(0.45, 1.0, depth));

    // Slanted light shafts
    float shaft = sin(p.x * 9.0 + p.y * 4.5 + uTime * 0.55) * 0.5 + 0.5;
    shaft = pow(shaft, 3.0) * (1.0 - depth) * 0.22;

    // Caustics near surface
    float caustic = noise(vec2(p.x * 14.0 + uTime * 0.8, p.y * 10.0 - uTime * 0.4));
    caustic = smoothstep(0.65, 0.95, caustic) * (1.0 - smoothstep(0.0, 0.35, depth)) * 0.24;

    // Haze specks
    float speck = smoothstep(0.94, 0.99, noise(vec2(p.x * 45.0, p.y * 45.0 - uTime * 1.5))) * 0.15;

    vec3 finalCol = bodyCol + vec3(1.0, 0.93, 0.78) * (shaft + caustic + speck);
    finalCol = mix(finalCol, uDarkColor * 0.32, uDeep);

    float alpha = uIsFront > 0.5 ? (0.28 + shaft * 0.45) : 0.95;
    gl_FragColor = vec4(finalCol, alpha);
  }
`;

export function DiveTide() {
  const active = useStore((s) => s.active);
  const beer = BEERS[active] ?? BEERS[0];

  const backMatRef = useRef<THREE.ShaderMaterial>(null);
  const frontMatRef = useRef<THREE.ShaderMaterial>(null);
  const bubblesRef = useRef<THREE.InstancedMesh>(null);

  const bubbleCount = VIEW.isMobile ? 170 : 320;
  const bubbleSeeds = useMemo(() => {
    const arr = [];
    for (let i = 0; i < 320; i++) {
      arr.push({
        x: (Math.sin(i * 78.233) * 0.5),
        y: (i / 320) * 2 - 1,
        z: -4 + (i % 10) * 0.55,
        speed: 0.18 + ((i * 19) % 100) / 320,
        size: 0.025 + ((i * 7) % 10) * 0.008,
        wobble: (i % 7) * 0.9,
      });
    }
    return arr;
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  const backUniforms = useMemo(
    () => ({
      uDive: { value: 0 },
      uDeep: { value: 0 },
      uTime: { value: 0 },
      uIsFront: { value: 0 },
      uBeerColor: { value: new THREE.Color(beer.colors.liquid) },
      uDarkColor: { value: new THREE.Color(beer.colors.deep) },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const frontUniforms = useMemo(
    () => ({
      uDive: { value: 0 },
      uDeep: { value: 0 },
      uTime: { value: 0 },
      uIsFront: { value: 1 },
      uBeerColor: { value: new THREE.Color(beer.colors.liquid) },
      uDarkColor: { value: new THREE.Color(beer.colors.deep) },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useFrame((state, delta) => {
    const dive = RIG.progress.dive;
    const deep = RIG.progress.deep;
    const chillBubbles = RIG.progress.bubbles;
    const t = state.clock.elapsedTime;
    const dt = Math.min(0.05, delta);

    const beerCol = new THREE.Color(beer.colors.liquid);
    const darkCol = new THREE.Color(beer.colors.deep);

    if (backMatRef.current) {
      backMatRef.current.uniforms.uDive.value = dive;
      backMatRef.current.uniforms.uDeep.value = deep;
      backMatRef.current.uniforms.uTime.value = t;
      backMatRef.current.uniforms.uBeerColor.value.copy(beerCol);
      backMatRef.current.uniforms.uDarkColor.value.copy(darkCol);
    }
    if (frontMatRef.current) {
      frontMatRef.current.uniforms.uDive.value = dive;
      frontMatRef.current.uniforms.uDeep.value = deep;
      frontMatRef.current.uniforms.uTime.value = t;
      frontMatRef.current.uniforms.uBeerColor.value.copy(beerCol);
      frontMatRef.current.uniforms.uDarkColor.value.copy(darkCol);
    }

    const inst = bubblesRef.current;
    if (inst) {
      const activeVis = dive > 0.04 || chillBubbles > 0.04;
      inst.visible = activeVis;
      if (activeVis) {
        const surfY = dive > 0.04 ? (-1.16 + 2.46 * dive) * 2.8 : 4;
        const speedMult = 0.9 + Math.min(4, Math.abs(RIG.vel) / 500);
        for (let i = 0; i < bubbleCount; i++) {
          const b = bubbleSeeds[i];
          b.y += b.speed * speedMult * dt * 0.65;
          if (b.y > 1) b.y = -1;
          const wy = b.y * 2.85;
          const wx = b.x * 9.5 + Math.sin(t * 2 + b.wobble) * 0.12;
          if (dive > 0.04 && wy > surfY) {
            dummy.scale.setScalar(0);
          } else {
            const fade = clamp01(Math.max(dive, chillBubbles) * 1.6);
            dummy.position.set(wx, wy, b.z);
            dummy.scale.setScalar(b.size * fade);
          }
          dummy.updateMatrix();
          inst.setMatrixAt(i, dummy.matrix);
        }
        inst.instanceMatrix.needsUpdate = true;
      }
    }
  });

  return (
    <group>
      {/* Far sheet behind can */}
      <mesh position={[0, 0, -5]} renderOrder={1}>
        <planeGeometry args={[28, 16]} />
        <shaderMaterial
          ref={backMatRef}
          vertexShader={TIDE_VERT}
          fragmentShader={TIDE_FRAG}
          uniforms={backUniforms}
          transparent
          depthWrite={false}
        />
      </mesh>

      {/* Near sheet in front of can */}
      <mesh position={[0, 0, 1.8]} renderOrder={6}>
        <planeGeometry args={[18, 11]} />
        <shaderMaterial
          ref={frontMatRef}
          vertexShader={TIDE_VERT}
          fragmentShader={TIDE_FRAG}
          uniforms={frontUniforms}
          transparent
          depthWrite={false}
        />
      </mesh>

      {/* Rising bubbles */}
      <instancedMesh ref={bubblesRef} args={[undefined, undefined, bubbleCount]} renderOrder={7}>
        <circleGeometry args={[1, 12]} />
        <meshBasicMaterial color="#fff8e8" transparent opacity={0.42} depthWrite={false} />
      </instancedMesh>
    </group>
  );
}
