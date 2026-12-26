"use client";

import React, { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { BEERS, Beer } from "@/data/beers";
import { RIG, VIEW, clamp01, damp, easeOutBack } from "@/lib/rig";
import { useStore } from "@/store/useStore";
import { getIngredientGeometry, getIngredientMaterial } from "./ingredients";

interface BeerStormInstancesProps {
  beer: Beer;
  isActive: boolean;
  canWorldPosRef: React.MutableRefObject<THREE.Vector3>;
}

function BeerStormInstances({ beer, isActive, canWorldPosRef }: BeerStormInstancesProps) {
  const orbitCount = VIEW.isMobile ? 4 : 5;
  const stormCount = VIEW.isMobile ? 5 : 10;
  const total = orbitCount + stormCount;

  const mesh0Ref = useRef<THREE.InstancedMesh>(null);
  const mesh1Ref = useRef<THREE.InstancedMesh>(null);
  const mesh2Ref = useRef<THREE.InstancedMesh>(null);

  const geo0 = useMemo(() => getIngredientGeometry(beer.ingredients[0].type), [beer]);
  const geo1 = useMemo(() => getIngredientGeometry(beer.ingredients[1].type), [beer]);
  const geo2 = useMemo(() => getIngredientGeometry(beer.ingredients[2].type), [beer]);

  const mat0 = useMemo(
    () => getIngredientMaterial(beer.ingredients[0].type, beer.ingredients[0].color),
    [beer]
  );
  const mat1 = useMemo(
    () => getIngredientMaterial(beer.ingredients[1].type, beer.ingredients[1].color),
    [beer]
  );
  const mat2 = useMemo(
    () => getIngredientMaterial(beer.ingredients[2].type, beer.ingredients[2].color),
    [beer]
  );

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const windState = useRef({ wind: 1, phase: 0 });

  const seeds = useMemo(() => {
    const arr = [];
    for (let i = 0; i < 15; i++) {
      arr.push({
        angle0: (i / 5) * Math.PI * 2 + beer.index * 0.7,
        speed: 0.7 + ((i * 13) % 7) * 0.14,
        radius: 0.7 + ((i * 17) % 10) * 0.08,
        height: -0.9 + ((i * 23) % 10) * 0.2,
        delay: (i % 5) * 0.12,
        varScale: 0.75 + ((i * 11) % 6) * 0.11,
        y0: ((i * 31) % 100) / 50 - 1,
        rise: 0.22 + ((i * 19) % 8) * 0.05,
        stormR: 0.25 + ((i * 29) % 10) * 0.075,
        spinX: 0.5 + (i % 4) * 0.35,
        spinY: 0.6 + ((i + 2) % 4) * 0.3,
      });
    }
    return arr;
  }, [beer.index]);

  useFrame((state, delta) => {
    const burst = RIG.progress.burst;
    const orbitProg = RIG.progress.orbit;
    const show = isActive && burst > 0.01;

    const refs = [mesh0Ref.current, mesh1Ref.current, mesh2Ref.current];
    for (const r of refs) {
      if (r) r.visible = show;
    }
    if (!show) return;

    const dt = Math.min(0.05, delta);
    const ws = windState.current;
    const windTarget = 1 + Math.min(2.6, Math.abs(RIG.vel) / 650);
    ws.wind = damp(ws.wind, windTarget, windTarget > ws.wind ? 5 : 1.4, dt);
    ws.phase += ws.wind * dt * 0.55;

    const canPos = canWorldPosRef.current;
    const t = state.clock.elapsedTime;
    const perMeshCount = Math.ceil(total / 3);

    refs.forEach((inst, mIdx) => {
      if (!inst) return;
      for (let k = 0; k < perMeshCount; k++) {
        const idx = mIdx * perMeshCount + k;
        if (idx >= total) {
          dummy.scale.setScalar(0);
          dummy.updateMatrix();
          inst.setMatrixAt(k, dummy.matrix);
          continue;
        }
        const s = seeds[idx % seeds.length];
        if (idx < orbitCount) {
          // Orbit hugging the can
          const appear = easeOutBack(clamp01(burst * 1.5 - s.delay));
          const angle = s.angle0 + orbitProg * s.speed * 1.4 * Math.PI + ws.phase;
          const r = s.radius * (0.35 + 0.65 * appear) * 1.45;
          dummy.position.set(
            canPos.x + Math.cos(angle) * r,
            canPos.y + s.height * 1.25,
            canPos.z + Math.sin(angle) * r
          );
          dummy.scale.setScalar(0.32 * s.varScale * appear);
        } else {
          // Wide storm vortex with updraft wrapping
          const r = 1.6 + s.stormR * 4.2;
          const angle = s.angle0 * 2.1 + ws.phase * s.speed * 0.9 + orbitProg * Math.PI;
          const halfH = 3.2;
          let yRaw = s.y0 * halfH + ws.phase * s.rise * 2.2;
          yRaw = ((((yRaw + halfH) % (2 * halfH)) + 2 * halfH) % (2 * halfH)) - halfH;
          const edgeFade = 1 - Math.pow(Math.abs(yRaw) / halfH, 4);
          dummy.position.set(
            Math.cos(angle) * r,
            yRaw,
            Math.max(-3.6, Math.min(2.2, Math.sin(angle) * r * 0.65))
          );
          dummy.scale.setScalar(0.42 * s.varScale * clamp01(burst * 1.2) * edgeFade);
        }
        dummy.rotation.set(t * s.spinX, t * s.spinY, t * 0.3);
        dummy.updateMatrix();
        inst.setMatrixAt(k, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
    });
  });

  const countPerMesh = Math.ceil(total / 3);
  return (
    <group>
      <instancedMesh ref={mesh0Ref} args={[geo0, mat0, countPerMesh]} />
      <instancedMesh ref={mesh1Ref} args={[geo1, mat1, countPerMesh]} />
      <instancedMesh ref={mesh2Ref} args={[geo2, mat2, countPerMesh]} />
    </group>
  );
}

export function IngredientStorm({
  canWorldPosRef,
}: {
  canWorldPosRef: React.MutableRefObject<THREE.Vector3>;
}) {
  const active = useStore((s) => s.active);
  return (
    <group>
      {BEERS.map((beer, i) => (
        <BeerStormInstances
          key={beer.id}
          beer={beer}
          isActive={i === active}
          canWorldPosRef={canWorldPosRef}
        />
      ))}
    </group>
  );
}
