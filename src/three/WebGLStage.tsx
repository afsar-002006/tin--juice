"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import { BEERS } from "@/data/beers";
import {
  RIG,
  VIEW,
  clamp,
  clamp01,
  damp,
  easeInOut,
  easeOut,
  lerp,
} from "@/lib/rig";
import {
  getBrushedRoughnessStrip,
  paintAllLabelsOnePerFrame,
} from "@/lib/labelPainter";
import { buildCondensationMaps, CondensationMaps } from "@/lib/condensation";
import { useStore } from "@/store/useStore";
import {
  CAN_HEIGHT,
  createLabelMaterial,
  getCanGeometries,
  LabelShaderUniforms,
} from "./canGeometry";
import { DiveTide } from "./DiveTide";
import { IngredientStorm } from "./IngredientStorm";
import { solveLipOverRim, ThePour } from "./ThePour";
import { HeroGarnishes, RangePeekCharacter } from "./GarnishKit";

function makeRadialShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  g.addColorStop(0, "rgba(22, 18, 14, 0.34)");
  g.addColorStop(0.55, "rgba(22, 18, 14, 0.12)");
  g.addColorStop(1, "rgba(22, 18, 14, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function CanSceneContent() {
  const { camera, gl, scene } = useThree();
  const active = useStore((s) => s.active);
  const hoveredCard = useStore((s) => s.hoveredCard);
  const openCard = useStore((s) => s.openCard);
  const entered = useStore((s) => s.entered);
  const setReady = useStore((s) => s.setReady);

  const geos = useMemo(() => getCanGeometries(), []);
  const shadowTex = useMemo(() => makeRadialShadowTexture(), []);
  const roughnessStrip = useMemo(() => getBrushedRoughnessStrip(), []);

  const [labelMats, setLabelMats] = useState<THREE.MeshPhysicalMaterial[] | null>(null);
  const [condensationMaps, setCondensationMaps] = useState<CondensationMaps | null>(null);

  const labelUniforms = useMemo<LabelShaderUniforms>(
    () => ({
      uSpot: { value: 0 },
      uLitRow: { value: 0.5 },
      uFrost: { value: 0 },
      uDataMap: { value: null },
      uMistMap: { value: null },
    }),
    []
  );

  // Paint one label per animation frame & build condensation maps in worker
  useEffect(() => {
    let cancelled = false;
    paintAllLabelsOnePerFrame((map) => {
      if (cancelled) return;
      const mats = BEERS.map((beer) => {
        const painted = map.get(beer.id)!;
        return createLabelMaterial(painted.texture, roughnessStrip, labelUniforms);
      });
      setLabelMats(mats);
    });
    buildCondensationMaps().then((maps) => {
      if (cancelled) return;
      labelUniforms.uDataMap.value = maps.dataMap;
      labelUniforms.uMistMap.value = maps.mistMap;
      setCondensationMaps(maps);
    });
    return () => {
      cancelled = true;
    };
  }, [labelUniforms, roughnessStrip]);

  // Warm-up shaders behind preloader + 2.5s timeout guard
  useEffect(() => {
    if (!labelMats) return;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      setReady(true);
    };
    const timeout = setTimeout(finish, 2500);
    if (condensationMaps) {
      // Async shader compile
      const p = (gl as unknown as { compileAsync?: (s: THREE.Scene, c: THREE.Camera) => Promise<void> }).compileAsync?.(scene, camera);
      if (p && typeof p.then === "function") {
        p.then(() => {
          clearTimeout(timeout);
          finish();
        }).catch(finish);
      } else {
        requestAnimationFrame(() => {
          clearTimeout(timeout);
          finish();
        });
      }
    }
    return () => clearTimeout(timeout);
  }, [labelMats, condensationMaps, gl, scene, camera, setReady]);

  const metalMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#dfe3e6",
        metalness: 1.0,
        roughness: 0.2,
      }),
    []
  );

  const goldMetalMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#e6c36c",
        metalness: 1.0,
        roughness: 0.22,
      }),
    []
  );

  const canRefs = useRef<(THREE.Group | null)[]>([]);
  const shadowRefs = useRef<(THREE.Mesh | null)[]>([]);
  const sheenMats = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const canWorldPositions = useRef<THREE.Vector3[]>(
    Array.from({ length: 6 }, () => new THREE.Vector3())
  );
  const activeCanPosRef = useRef(new THREE.Vector3());

  // Damped current pose per can
  const currentCanPoses = useRef(
    BEERS.map(() => ({
      x: 0,
      y: 0.95,
      s: 0.56,
      rx: 0.04,
      ry: -0.15,
      rz: -0.12,
      spin: 0,
      openSpin: 0,
      prevOpen: false,
    }))
  );

  // Lights
  const ambientRef = useRef<THREE.AmbientLight>(null);
  const keyLightRef = useRef<THREE.DirectionalLight>(null);
  const fillLightRef = useRef<THREE.DirectionalLight>(null);
  const rimLeftRef = useRef<THREE.SpotLight>(null);
  const rimRightRef = useRef<THREE.SpotLight>(null);

  // Visible world dimensions at z = 0
  const { worldW, worldH } = useMemo(() => {
    const persp = camera as THREE.PerspectiveCamera;
    const dist = persp.position.z;
    const vFov = (persp.fov * Math.PI) / 180;
    const h = 2 * Math.tan(vFov / 2) * dist;
    const w = h * persp.aspect;
    return { worldW: w, worldH: h };
  }, [camera]);

  // Intro rise after preloader closes
  const introProgressRef = useRef(0);
  const gateTimerRef = useRef(0);

  useFrame((state, delta) => {
    const dt = Math.min(0.05, delta);
    const t = state.clock.elapsedTime;
    const persp = camera as THREE.PerspectiveCamera;
    const dist = persp.position.z;
    const vFov = (persp.fov * Math.PI) / 180;
    const visH = 2 * Math.tan(vFov / 2) * dist;
    const visW = visH * persp.aspect;

    // Sleep when scrolled below the line-up stage
    if (VIEW.y > RIG.rangeEnd + 0.25 * VIEW.height) {
      return;
    }

    if (entered) {
      gateTimerRef.current = Math.min(2.4, gateTimerRef.current + dt);
      introProgressRef.current = clamp01(gateTimerRef.current / 1.45);
      RIG.progress.intro = introProgressRef.current;
    }

    const spot = RIG.progress.spot;
    const r = Math.min(1, RIG.progress.read / 0.9);
    const bounds = RIG.panelBounds;
    const litRow =
      r < 0.1
        ? lerp(bounds.bottom, bounds.descBottom, r / 0.1)
        : r < 0.86
        ? lerp(bounds.descBottom, bounds.descTop, (r - 0.1) / 0.76)
        : lerp(bounds.descTop, bounds.top, (r - 0.86) / 0.14);

    labelUniforms.uSpot.value = spot;
    labelUniforms.uLitRow.value = litRow;
    labelUniforms.uFrost.value = RIG.progress.frost;

    // Lights mood during Read-the-can
    if (ambientRef.current) ambientRef.current.intensity = 0.5 * (1 - 0.88 * spot);
    if (keyLightRef.current) keyLightRef.current.intensity = 1.6 * (1 - 0.9 * spot);
    if (fillLightRef.current) fillLightRef.current.intensity = 0.95 * (1 - 0.92 * spot);
    if (rimLeftRef.current) rimLeftRef.current.intensity = 85 * spot;
    if (rimRightRef.current) rimRightRef.current.intensity = 55 * spot;
    scene.environmentIntensity = 1 - 0.8 * spot;

    const story = RIG.progress.story;
    const range = RIG.progress.range;
    const lock = RIG.progress.lock;

    const heroBase = VIEW.isMobile
      ? { x: 0, y: -0.04, s: 0.44, rx: 0.04, ry: -0.14, rz: -0.1 }
      : { x: 0, y: 0.01, s: 0.56, rx: 0.04, ry: -0.15, rz: -0.12 };

    for (let i = 0; i < BEERS.length; i++) {
      const grp = canRefs.current[i];
      const shadow = shadowRefs.current[i];
      if (!grp) continue;

      const cs = RIG.heroCanStates[i];
      const off = cs.off;
      const side = cs.side;

      // Hero pose
      const heroPose = {
        x: heroBase.x + side * off * 0.25,
        y:
          heroBase.y -
          off * 1.15 +
          Math.sin(t * 0.9 + i) * 0.01 +
          (1 - easeOut(introProgressRef.current)) * 0.95,
        s: heroBase.s,
        rx: heroBase.rx + off * 0.35,
        ry: heroBase.ry + Math.sin(t * 0.6 + i) * 0.22 + side * off * 1.3 * Math.PI,
        rz: heroBase.rz + side * off * 0.85,
      };
      const heroVis = clamp01((1 - off) * 25);

      // Story pose (active can flies through sections; non-active cans blow past)
      const storyPose =
        i === active
          ? { ...RIG.pose }
          : {
              x: heroPose.x + (i % 2 === 0 ? -0.6 : 0.6),
              y: heroPose.y + 1.35,
              s: heroPose.s * 0.85,
              rx: heroPose.rx,
              ry: heroPose.ry,
              rz: heroPose.rz,
            };

      let target = {
        x: lerp(heroPose.x, storyPose.x, easeInOut(story)),
        y: lerp(heroPose.y, storyPose.y, easeInOut(story)),
        s: lerp(heroPose.s, storyPose.s, easeInOut(story)),
        rx: lerp(heroPose.rx, storyPose.rx, easeInOut(story)),
        ry: lerp(heroPose.ry, storyPose.ry, easeInOut(story)),
        rz: lerp(heroPose.rz, storyPose.rz, easeInOut(story)),
      };

      // Range pose (landing into card box)
      const box = RIG.cardBoxes[i];
      const rangeEase =
        i === active
          ? easeInOut(range)
          : easeOut(clamp01(range * 1.6 - 0.3 - 0.07 * i));

      if (box.ready && rangeEase > 0.001) {
        const scrollShiftY = (VIEW.y - RIG.rangeTop) / Math.max(1, VIEW.height);
        const isHov = hoveredCard === i;
        const isOp = openCard === i;
        const hoverLift = isHov || isOp ? 0.025 : 0;
        const hoverWobble = isHov ? Math.sin(t * 2.2) * 0.22 : 0;
        const cardPose = {
          x: box.x,
          y: box.y + scrollShiftY + hoverLift,
          s: box.s * (isOp ? 1.08 : 1),
          rx: 0.04,
          ry: Math.round(target.ry / (Math.PI * 2)) * (Math.PI * 2) + hoverWobble,
          rz: 0,
        };
        target = {
          x: lerp(target.x, cardPose.x, rangeEase),
          y: lerp(target.y, cardPose.y, rangeEase),
          s: lerp(target.s, cardPose.s, rangeEase),
          rx: lerp(target.rx, cardPose.rx, rangeEase),
          ry: lerp(target.ry, cardPose.ry, rangeEase),
          rz: lerp(target.rz, cardPose.rz, rangeEase),
        };
      }

      // Open card full spin
      const cur = currentCanPoses.current[i];
      if (openCard === i && !cur.prevOpen) {
        cur.openSpin = Math.PI * 2;
      }
      cur.prevOpen = openCard === i;
      cur.openSpin = damp(cur.openSpin, 0, 3.2, dt);
      target.ry += cur.openSpin;

      // Read-the-can row height lock
      if (i === active && spot > 0.01) {
        const readLockY = RIG.readY - (litRow - 0.5) * 0.72 * target.s;
        target.y = lerp(target.y, readLockY, spot);
      }

      // Pour lip lock
      if (i === active && lock > 0.01) {
        const solved = solveLipOverRim(
          target.rz,
          RIG.pour.gx,
          RIG.pour.gy,
          RIG.pour.gs,
          target.s
        );
        target.x = lerp(target.x, solved.x, lock);
        target.y = lerp(target.y, solved.y, lock);
      }

      // Scroll velocity lean + mouse parallax
      const lean =
        clamp(RIG.vel * 0.00032, -0.55, 0.55) * (1 - lock) * (1 - 0.8 * spot) * (1 - range);
      target.ry += lean;
      target.rx += lean * 0.22;
      target.rz -= lean * 0.14;

      const pMult = (1 - 0.7 * story) * (1 - range) * (1 - lock);
      target.x += RIG.pointerX * 0.028 * pMult;
      target.y += RIG.pointerY * 0.016 * pMult;
      target.ry += RIG.pointerX * 0.22 * pMult;
      target.rx -= RIG.pointerY * 0.08 * pMult;

      // Determine visibility
      const vis =
        i === active
          ? entered
            ? Math.max(heroVis, story)
            : 0
          : Math.max(heroVis * (1 - story), rangeEase);

      grp.visible = vis > 0.03;

      if (vis < 0.04) {
        cur.x = target.x;
        cur.y = target.y;
        cur.s = target.s;
        cur.rx = target.rx;
        cur.ry = target.ry;
        cur.rz = target.rz;
      } else {
        cur.x = damp(cur.x, target.x, 7, dt);
        cur.y = damp(cur.y, target.y, 7, dt);
        cur.s = damp(cur.s, target.s, 7, dt);
        cur.rx = damp(cur.rx, target.rx, 7, dt);
        cur.ry = damp(cur.ry, target.ry, 7, dt);
        cur.rz = damp(cur.rz, target.rz, 7, dt);
      }

      const wx = cur.x * visW;
      const wy = cur.y * visH;
      const wScale = (cur.s * visH) / CAN_HEIGHT;

      grp.position.set(wx, wy, 0);
      grp.rotation.set(cur.rx, cur.ry, cur.rz);
      grp.scale.setScalar(wScale);

      canWorldPositions.current[i].set(wx, wy, 0);
      if (i === active) {
        activeCanPosRef.current.set(wx, wy, 0);
      }

      // Shadow plane under can
      if (shadow) {
        const showShadow = grp.visible && spot < 0.4 && RIG.progress.dive < 0.2 && lock < 0.2;
        shadow.visible = showShadow;
        shadow.position.set(wx, wy - cur.s * visH * 0.56, -0.4);
        shadow.scale.set(wScale * 1.45, wScale * 0.42, 1);
      }

      // Condensation sheen shell opacity
      const sheen = sheenMats.current[i];
      if (sheen) {
        sheen.opacity = i === active ? RIG.progress.frost * 0.38 : 0;
      }
    }
  });

  const activeCanHeightWorld = (RIG.pose.s * worldH);

  return (
    <>
      <ambientLight ref={ambientRef} intensity={0.5} />
      <directionalLight ref={keyLightRef} position={[4, 6, 6]} intensity={1.6} color="#fff7eb" />
      <directionalLight ref={fillLightRef} position={[-6, 2, 3]} intensity={0.95} color="#dcebff" />
      <spotLight
        ref={rimLeftRef}
        position={[-4.5, 1.5, -2]}
        intensity={0}
        angle={0.7}
        penumbra={0.8}
        color="#ff7e29"
      />
      <spotLight
        ref={rimRightRef}
        position={[4.5, -1, -2]}
        intensity={0}
        angle={0.7}
        penumbra={0.8}
        color="#ff9944"
      />

      <Environment resolution={256}>
        <Lightformer form="rect" intensity={2.2} position={[0, 5, 2]} rotation={[Math.PI / 2, 0, 0]} scale={[8, 4, 1]} color="#ffffff" />
        <Lightformer form="rect" intensity={2.6} position={[-5, 0, 2]} rotation={[0, Math.PI / 2, 0]} scale={[2, 10, 1]} color="#e6f0ff" />
        <Lightformer form="rect" intensity={2.6} position={[5, 0, 2]} rotation={[0, -Math.PI / 2, 0]} scale={[2, 10, 1]} color="#fff1df" />
        <Lightformer form="rect" intensity={1.2} position={[0, 0, 6]} scale={[4, 4, 1]} color="#fff2e2" />
        <Lightformer form="rect" intensity={0.9} position={[0, -5, 1]} rotation={[-Math.PI / 2, 0, 0]} scale={[8, 4, 1]} color="#ffe5cc" />
        <Lightformer form="ring" intensity={1.8} position={[0, 2, -4]} scale={[3, 3, 1]} color="#ffffff" />
      </Environment>

      {/* Dive Tide sheets & bubbles */}
      <DiveTide />

      {/* Six cans */}
      {BEERS.map((beer, i) => {
        const lidMat = beer.id === "nightjar" || beer.id === "golden-hour" ? goldMetalMat : metalMat;
        return (
          <React.Fragment key={beer.id}>
            <group
              ref={(el) => {
                canRefs.current[i] = el;
              }}
              visible={false}
              renderOrder={2}
            >
              {labelMats && (
                <mesh geometry={geos.labelGeo} material={labelMats[i]} />
              )}
              <mesh geometry={geos.shoulderGeo} material={lidMat} />
              <mesh geometry={geos.metalGeo} material={lidMat} />
              <mesh geometry={geos.tabGeo} material={lidMat} />
              <mesh geometry={geos.sheenGeo}>
                <meshStandardMaterial
                  ref={(el) => {
                    sheenMats.current[i] = el;
                  }}
                  color="#e8f6ff"
                  roughness={0.05}
                  metalness={0.2}
                  transparent
                  opacity={0}
                  normalMap={condensationMaps?.normalMap ?? null}
                  alphaMap={condensationMaps?.dataMap ?? null}
                  depthWrite={false}
                />
              </mesh>
            </group>

            {/* Radial shadow under each can */}
            <mesh
              ref={(el) => {
                shadowRefs.current[i] = el;
              }}
              visible={false}
            >
              <planeGeometry args={[1.6, 1.6]} />
              <meshBasicMaterial map={shadowTex} transparent depthWrite={false} />
            </mesh>

            {/* Range card peeking character */}
            <RangePeekCharacter
              beer={beer}
              index={i}
              canMeshPos={canWorldPositions.current[i]}
              canHeightWorld={Math.max(0.4, RIG.cardBoxes[i].s * worldH)}
              isHovered={hoveredCard === i}
              isOpen={openCard === i}
            />
          </React.Fragment>
        );
      })}

      {/* Hero garnishes & character */}
      <HeroGarnishes
        canWorldPosRef={activeCanPosRef}
        canHeightWorld={activeCanHeightWorld}
      />

      {/* Section 03 Ingredient storm */}
      <IngredientStorm canWorldPosRef={activeCanPosRef} />

      {/* Section 05 The Pour */}
      <ThePour visibleWorldHeight={worldH} visibleWorldWidth={worldW} />
    </>
  );
}

export function WebGLStage() {
  const entered = useStore((s) => s.entered);
  const [dpr, setDpr] = useState(1.5);
  const [bounds, setBounds] = useState({ maxDpr: 1.5, floorDpr: 1 });
  const flipFlops = useRef(0);
  const lastDir = useRef<"up" | "down" | null>(null);

  useEffect(() => {
    const maxDpr = Math.min(2, window.devicePixelRatio || 1);
    const startDpr = VIEW.isMobile ? Math.min(1.6, maxDpr) : maxDpr;
    const floorDpr = VIEW.isMobile ? 1.25 : 1;
    setBounds({ maxDpr, floorDpr });
    setDpr(startDpr);
  }, []);

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 20,
        pointerEvents: "none",
      }}
    >
      <Canvas
        dpr={dpr}
        camera={{ position: [0, 0.35, 10], fov: 30, near: 0.1, far: 100 }}
        gl={{
          alpha: true,
          antialias: true,
          powerPreference: "high-performance",
          toneMapping: THREE.NeutralToneMapping,
          toneMappingExposure: 1.05,
        }}
        style={{ width: "100%", height: "100%", pointerEvents: "none" }}
      >
        {entered && (
          <PerformanceMonitor
            onChange={({ factor }) => {
              if (flipFlops.current >= 3) return;
              const next = Math.round(lerp(bounds.floorDpr, bounds.maxDpr, factor) * 4) / 4;
              const dir = next > dpr ? "up" : next < dpr ? "down" : null;
              if (dir && lastDir.current && dir !== lastDir.current) {
                flipFlops.current += 1;
                if (flipFlops.current >= 3) {
                  setDpr(bounds.floorDpr);
                  return;
                }
              }
              if (dir) lastDir.current = dir;
              setDpr(next);
            }}
          />
        )}
        <CanSceneContent />
      </Canvas>
    </div>
  );
}
