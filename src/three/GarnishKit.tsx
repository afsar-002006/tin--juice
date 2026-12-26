"use client";

import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { BEERS, Beer } from "@/data/beers";
import { RIG, VIEW, clamp01, damp, easeOut, easeOutBack, lerp } from "@/lib/rig";
import { useStore } from "@/store/useStore";
import { getIngredientGeometry, getIngredientMaterial } from "./ingredients";
import { CartoonFace } from "./CartoonFace";

interface SlotConfig {
  id: number;
  kindIndex: 0 | 1 | 2 | "leaf";
  x: number;
  y: number;
  z: number;
  size: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  delay: number;
  depthWeight: number;
  hasFace?: boolean;
}

const SLOTS_DESKTOP: SlotConfig[] = [
  // 2 large fruit slots (left-high, right-low character)
  { id: 0, kindIndex: 1, x: -0.92, y: 0.42, z: -0.25, size: 0.85, rotX: 0.3, rotY: 0.5, rotZ: -0.2, delay: 0.0, depthWeight: 0.14 },
  { id: 1, kindIndex: 1, x: 1.05, y: -0.42, z: 0.35, size: 0.88, rotX: 0.1, rotY: -0.2, rotZ: 0.1, delay: 0.08, depthWeight: 0.18, hasFace: true },
  // 3 small slots (second ingredient / hop)
  { id: 2, kindIndex: 0, x: -1.65, y: -0.38, z: -0.35, size: 0.38, rotX: 0.5, rotY: 0.8, rotZ: 0.4, delay: 0.14, depthWeight: 0.1 },
  { id: 3, kindIndex: 0, x: 1.48, y: 0.48, z: -0.4, size: 0.42, rotX: -0.4, rotY: 0.3, rotZ: -0.5, delay: 0.2, depthWeight: 0.08 },
  { id: 4, kindIndex: 2, x: -0.55, y: -0.78, z: 0.25, size: 0.4, rotX: 0.6, rotY: -0.3, rotZ: 0.7, delay: 0.25, depthWeight: 0.16 },
  // 4 scanned leaves
  { id: 5, kindIndex: "leaf", x: -1.25, y: -0.92, z: 0.18, size: 0.48, rotX: 0.4, rotY: 0.2, rotZ: -0.8, delay: 0.1, depthWeight: 0.15 },
  { id: 6, kindIndex: "leaf", x: 1.38, y: -0.88, z: 0.45, size: 0.66, rotX: -0.3, rotY: -0.4, rotZ: 0.45, delay: 0.18, depthWeight: 0.22 },
  { id: 7, kindIndex: "leaf", x: 0.42, y: -0.95, z: -0.2, size: 0.4, rotX: 0.2, rotY: 0.5, rotZ: 1.1, delay: 0.22, depthWeight: 0.1 },
  { id: 8, kindIndex: "leaf", x: -1.9, y: 0.72, z: -0.5, size: 0.46, rotX: 0.3, rotY: -0.6, rotZ: -0.4, delay: 0.28, depthWeight: 0.07 },
];

const SLOTS_MOBILE: SlotConfig[] = [
  { id: 0, kindIndex: 1, x: -0.78, y: 0.35, z: -0.2, size: 0.65, rotX: 0.3, rotY: 0.5, rotZ: -0.2, delay: 0.0, depthWeight: 0.1 },
  { id: 1, kindIndex: 1, x: 0.85, y: -0.32, z: 0.3, size: 0.68, rotX: 0.1, rotY: -0.2, rotZ: 0.1, delay: 0.08, depthWeight: 0.14, hasFace: true },
  { id: 2, kindIndex: 0, x: -1.05, y: -0.48, z: -0.25, size: 0.32, rotX: 0.5, rotY: 0.8, rotZ: 0.4, delay: 0.14, depthWeight: 0.08 },
  { id: 5, kindIndex: "leaf", x: 0.95, y: -0.68, z: 0.3, size: 0.48, rotX: -0.3, rotY: -0.4, rotZ: 0.45, delay: 0.16, depthWeight: 0.15 },
];

function BeerGarnishSet({
  beer,
  isActive,
  dir,
  canPosRef,
  canHeightWorld,
}: {
  beer: Beer;
  isActive: boolean;
  dir: 1 | -1;
  canPosRef: React.MutableRefObject<THREE.Vector3>;
  canHeightWorld: number;
}) {
  const slots = VIEW.isMobile ? SLOTS_MOBILE : SLOTS_DESKTOP;
  const pieceRefs = useRef<(THREE.Group | null)[]>([]);
  const statusRef = useRef({
    wasActive: isActive,
    arriving: isActive,
    leaving: false,
    startTime: 0,
    leaveStart: 0,
    side: dir,
    leaveDir: -dir,
    age: 0,
  });

  useEffect(() => {
    const s = statusRef.current;
    if (isActive && !s.wasActive) {
      s.arriving = true;
      s.leaving = false;
      s.age = 0;
      s.side = dir;
    } else if (!isActive && s.wasActive) {
      s.leaving = true;
      s.arriving = false;
      s.leaveStart = performance.now() / 1000;
      s.leaveDir = -dir;
    }
    s.wasActive = isActive;
  }, [isActive, dir]);

  const geos = useMemo(() => {
    return slots.map((slot) => {
      if (slot.kindIndex === "leaf") return getIngredientGeometry("leaf");
      return getIngredientGeometry(beer.ingredients[slot.kindIndex].type);
    });
  }, [beer, slots]);

  const mats = useMemo(() => {
    return slots.map((slot) => {
      if (slot.kindIndex === "leaf") return getIngredientMaterial("leaf");
      const ing = beer.ingredients[slot.kindIndex];
      return getIngredientMaterial(ing.type, ing.color);
    });
  }, [beer, slots]);

  useFrame((state, delta) => {
    const s = statusRef.current;
    const dt = Math.min(0.05, delta);
    const now = performance.now() / 1000;
    const t = state.clock.elapsedTime;
    const entered = useStore.getState().entered;
    const heroPresence = clamp01(1 - RIG.progress.story * 1.45) * (entered ? 1 : 0);

    if (s.arriving) s.age += dt;
    const leaveAge = now - s.leaveStart;

    if (!isActive && (!s.leaving || leaveAge > 1.45)) {
      pieceRefs.current.forEach((g) => {
        if (g) g.visible = false;
      });
      return;
    }

    const spread = 1 + 1.4 * RIG.progress.story;
    const canPos = canPosRef.current;

    slots.forEach((slot, idx) => {
      const grp = pieceRefs.current[idx];
      if (!grp) return;

      if (heroPresence < 0.02 && !s.leaving) {
        grp.visible = false;
        return;
      }

      grp.visible = true;
      let ox = slot.x * spread * canHeightWorld;
      let oy = slot.y * spread * canHeightWorld;
      const oz = slot.z * canHeightWorld;
      let scale = slot.size * (canHeightWorld / 2.68) * heroPresence;
      let spin = 0;

      if (s.arriving) {
        const p = clamp01((s.age - 0.18 - slot.delay * 0.8) / 0.95);
        if (p >= 1) {
          if (idx === slots.length - 1) s.arriving = false;
        }
        const startOff = s.side * (1.8 + (idx % 3) * 0.25) * canHeightWorld;
        ox += lerp(startOff, 0, easeOut(p));
        scale *= easeOutBack(p);
        spin = 4 * (1 - p);
      } else if (s.leaving) {
        const q = clamp01(leaveAge / 0.75);
        const q2 = q * q;
        ox += s.leaveDir * 2.5 * canHeightWorld * q2;
        oy += 1.2 * canHeightWorld * q2;
        spin = q * 6;
        scale *= Math.max(0, 1 - 0.65 * q);
      } else {
        // Resting bob & parallax
        oy += Math.sin(t * 1.4 + idx * 1.3) * 0.035;
        ox += RIG.pointerX * slot.depthWeight * 0.75;
        oy += RIG.pointerY * slot.depthWeight * 0.5;
      }

      grp.position.set(canPos.x + ox, canPos.y + oy, canPos.z + oz);
      grp.rotation.set(
        slot.rotX + Math.sin(t * 0.6 + idx) * 0.12,
        slot.rotY + t * 0.22 + spin,
        slot.rotZ + spin * 0.4
      );
      grp.scale.setScalar(Math.max(0.0001, scale));
    });
  });

  return (
    <group>
      {slots.map((slot, idx) => (
        <group
          key={slot.id}
          ref={(el) => {
            pieceRefs.current[idx] = el;
          }}
          visible={false}
        >
          <mesh geometry={geos[idx]} material={mats[idx]} />
          {slot.hasFace && (
            <CartoonFace breath={beer.breath} scale={1.15} visible={isActive} />
          )}
        </group>
      ))}
    </group>
  );
}

export function HeroGarnishes({
  canWorldPosRef,
  canHeightWorld,
}: {
  canWorldPosRef: React.MutableRefObject<THREE.Vector3>;
  canHeightWorld: number;
}) {
  const active = useStore((s) => s.active);
  const dir = useStore((s) => s.dir);

  return (
    <group>
      {BEERS.map((beer, i) => (
        <BeerGarnishSet
          key={beer.id}
          beer={beer}
          isActive={i === active}
          dir={dir}
          canPosRef={canWorldPosRef}
          canHeightWorld={canHeightWorld}
        />
      ))}
    </group>
  );
}

// Peeking ingredient character behind each card in Section 06 (The Line-up)
export function RangePeekCharacter({
  beer,
  index,
  canMeshPos,
  canHeightWorld,
  isHovered,
  isOpen,
}: {
  beer: Beer;
  index: number;
  canMeshPos: THREE.Vector3;
  canHeightWorld: number;
  isHovered: boolean;
  isOpen: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const ing = beer.ingredients[0];
  const geo = useMemo(() => getIngredientGeometry(ing.type), [ing.type]);
  const mat = useMemo(() => getIngredientMaterial(ing.type, ing.color), [ing.type, ing.color]);

  const smoothState = useRef({ out: 0, hover: 0 });

  useFrame((state, delta) => {
    const grp = groupRef.current;
    if (!grp) return;
    const rangeProg = RIG.progress.range;
    if (rangeProg < 0.15) {
      grp.visible = false;
      return;
    }

    const dt = Math.min(0.05, delta);
    const outRaw = clamp01(rangeProg * 1.6 - 0.5 - 0.07 * index);
    const out = easeOutBack(outRaw);
    smoothState.current.out = damp(smoothState.current.out, out, 9, dt);
    smoothState.current.hover = damp(smoothState.current.hover, isHovered || isOpen ? 1 : 0, 10, dt);

    const hBoost = smoothState.current.hover;
    const peekSide = VIEW.isMobile ? -1 : 1;
    const xOff = peekSide * (0.28 + hBoost * 0.1) * canHeightWorld * smoothState.current.out;
    const yOff = (0.04 + hBoost * 0.06 + Math.sin(state.clock.elapsedTime * 2 + index) * 0.015) * canHeightWorld;

    grp.visible = outRaw > 0.01;
    grp.position.set(canMeshPos.x + xOff, canMeshPos.y + yOff, canMeshPos.z - 0.25);
    const baseScale = (canHeightWorld / 2.68) * (VIEW.isMobile ? 0.52 : 0.62) * (1 + hBoost * 0.14) * clamp01(outRaw * 2);
    grp.scale.setScalar(Math.max(0.0001, baseScale));
  });

  return (
    <group ref={groupRef} visible={false}>
      <mesh geometry={geo} material={mat} />
      <CartoonFace
        breath={beer.breath}
        scale={1.15}
        breathInterval={5}
        isBreathingOverride={isOpen}
        visible={true}
      />
    </group>
  );
}
