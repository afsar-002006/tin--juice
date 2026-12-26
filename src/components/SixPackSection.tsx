"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import { BEERS, Beer, formatINR, packPrice } from "@/data/beers";
import { getCachedLabel, getBrushedRoughnessStrip } from "@/lib/labelPainter";
import { flyToCart } from "@/lib/flyToCart";
import { clamp01, damp, easeOutBack, lerp } from "@/lib/rig";
import { useStore } from "@/store/useStore";
import { createLabelMaterial, getCanGeometries } from "@/three/canGeometry";

interface PackItem {
  key: number;
  beer: Beer;
  slot: number;
  addedAt: number;
  leftAt?: number;
}

function makeKraftTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#b89060";
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4500; i++) {
    ctx.fillStyle = i % 2 === 0 ? "rgba(70,42,18,0.1)" : "rgba(240,218,185,0.08)";
    const x = (i * 193) % 512;
    const y = (i * 317) % 512;
    ctx.fillRect(x, y, 2 + (i % 5), 1.5);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeCarrierFrontTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 380;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#c29b6a";
  ctx.fillRect(0, 0, 1024, 380);

  // Subtle kraft speckles
  for (let i = 0; i < 3200; i++) {
    ctx.fillStyle = i % 2 === 0 ? "rgba(70,42,18,0.1)" : "rgba(240,218,185,0.08)";
    ctx.fillRect((i * 131) % 1024, (i * 257) % 380, 3, 2);
  }

  // Headline + beer colour dots
  ctx.fillStyle = "#16120e";
  ctx.font = `900 58px "Big Shoulders", Impact, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("THE KILNHOUSE SIX", 512, 165);

  const dotColorsLeft = [BEERS[0].colors.accent, BEERS[1].colors.accent, BEERS[2].colors.accent];
  const dotColorsRight = [BEERS[3].colors.accent, BEERS[4].colors.accent, BEERS[5].colors.accent];
  dotColorsLeft.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(215 + i * 28, 165, 9, 0, Math.PI * 2);
    ctx.fill();
  });
  dotColorsRight.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(755 + i * 28, 165, 9, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = "rgba(22, 18, 14, 0.52)";
  ctx.font = `700 20px "Inter Tight", sans-serif`;
  ctx.fillText("6 × 500 ML  •  PACKED BY YOU  •  BREWED IN BENGALURU", 512, 232);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function CarrierScene({
  items,
  onRemoveSlot,
  nudgeSignal,
  hopSignal,
}: {
  items: PackItem[];
  onRemoveSlot: (item: PackItem) => void;
  nudgeSignal: number;
  hopSignal: number;
}) {
  const carrierRef = useRef<THREE.Group>(null);
  const canRefs = useRef<Map<number, THREE.Group>>(new Map());
  const geos = useMemo(() => getCanGeometries(), []);
  const kraftTex = useMemo(() => makeKraftTexture(), []);
  const frontTex = useMemo(() => makeCarrierFrontTexture(), []);
  const roughnessStrip = useMemo(() => getBrushedRoughnessStrip(), []);

  const metalMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#dfe3e6",
        metalness: 0.95,
        roughness: 0.22,
      }),
    []
  );

  const labelUniforms = useMemo(
    () => ({
      uSpot: { value: 0 },
      uLitRow: { value: 0.5 },
      uFrost: { value: 0 },
      uDataMap: { value: null },
      uMistMap: { value: null },
    }),
    []
  );

  const labelMats = useMemo(() => {
    const map = new Map<string, THREE.MeshPhysicalMaterial>();
    BEERS.forEach((b) => {
      const cached = getCachedLabel(b.id);
      if (cached) {
        map.set(b.id, createLabelMaterial(cached.texture, roughnessStrip, labelUniforms));
      }
    });
    return map;
  }, [roughnessStrip, labelUniforms]);

  const animState = useRef({
    shake: 0,
    hop: 0,
    lastNudge: nudgeSignal,
    lastHop: hopSignal,
  });

  useEffect(() => {
    if (nudgeSignal !== animState.current.lastNudge) {
      animState.current.lastNudge = nudgeSignal;
      animState.current.shake = 1;
    }
  }, [nudgeSignal]);

  useEffect(() => {
    if (hopSignal !== animState.current.lastHop) {
      animState.current.lastHop = hopSignal;
      animState.current.hop = 1;
    }
  }, [hopSignal]);

  useFrame((state, delta) => {
    const dt = Math.min(0.05, delta);
    const s = animState.current;
    s.shake = Math.max(0, s.shake - dt * 2.5);
    s.hop = Math.max(0, s.hop - dt * 1.3);

    if (carrierRef.current) {
      const shakeX = Math.sin(s.shake * Math.PI * 6) * 0.14 * s.shake;
      const hopY = Math.abs(Math.sin(s.hop * Math.PI * 2)) * 0.35 * s.hop;
      carrierRef.current.position.set(shakeX, -0.35 + hopY, 0);
      carrierRef.current.rotation.y = damp(carrierRef.current.rotation.y, 0, 8, dt);
    }

    const now = performance.now() / 1000;
    items.forEach((item) => {
      const grp = canRefs.current.get(item.key);
      if (!grp) return;
      const targetX = (item.slot - 2.5) * 1.18;

      if (item.leftAt !== undefined) {
        const q = clamp01((now - item.leftAt) / 0.45);
        grp.position.set(targetX, 0.25 + q * 1.8, 0);
        grp.rotation.y = q * Math.PI;
        grp.scale.setScalar(Math.max(0.001, 0.96 * (1 - q)));
        return;
      }

      const age = clamp01((now - item.addedAt) / 0.85);
      if (age < 0.68) {
        const u = age / 0.68;
        const x = lerp(-4.2, targetX, u);
        const y = lerp(2.2, 0.95, u) + Math.sin(Math.PI * u) * 0.9;
        grp.position.set(x, y, 0.15 * (1 - u));
        grp.rotation.y = u * Math.PI * 2;
        grp.scale.setScalar(lerp(0.65, 0.96, u));
      } else {
        const u = (age - 0.68) / 0.32;
        const dropY = lerp(0.95, 0.25, easeOutBack(u));
        grp.position.set(targetX, dropY, 0);
        grp.rotation.y = 0;
        grp.scale.setScalar(0.96);
      }
    });
  });

  // Kraft handle shape with cut-out hand hole
  const handleGeo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-3.65, -0.4);
    shape.lineTo(3.65, -0.4);
    shape.lineTo(3.5, 1.35);
    shape.quadraticCurveTo(3.2, 1.85, 2.5, 1.85);
    shape.lineTo(-2.5, 1.85);
    shape.quadraticCurveTo(-3.2, 1.85, -3.5, 1.35);
    shape.closePath();

    const hole = new THREE.Path();
    hole.moveTo(-0.85, 1.15);
    hole.lineTo(0.85, 1.15);
    hole.quadraticCurveTo(1.0, 1.15, 1.0, 1.32);
    hole.lineTo(1.0, 1.48);
    hole.quadraticCurveTo(1.0, 1.62, 0.85, 1.62);
    hole.lineTo(-0.85, 1.62);
    hole.quadraticCurveTo(-1.0, 1.62, -1.0, 1.48);
    hole.lineTo(-1.0, 1.32);
    hole.quadraticCurveTo(-1.0, 1.15, -0.85, 1.15);
    shape.holes.push(hole);

    const g = new THREE.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: false });
    g.center();
    return g;
  }, []);

  return (
    <group ref={carrierRef} position={[0, -0.35, 0]}>
      {/* Back handle board */}
      <mesh geometry={handleGeo} position={[0, 1.35, -0.62]}>
        <meshStandardMaterial map={kraftTex} roughness={0.88} />
      </mesh>

      {/* Base tray */}
      <mesh position={[0, -1.08, 0]}>
        <boxGeometry args={[7.4, 0.14, 1.4]} />
        <meshStandardMaterial map={kraftTex} roughness={0.9} />
      </mesh>

      {/* Dividers */}
      {[-2.95, -1.77, -0.59, 0.59, 1.77, 2.95].map((dx, i) => (
        <mesh key={i} position={[dx, -0.52, 0]}>
          <boxGeometry args={[0.04, 1.0, 1.26]} />
          <meshStandardMaterial color="#8c683d" roughness={0.92} />
        </mesh>
      ))}

      {/* Front kraft panel */}
      <mesh position={[0, -0.5, 0.68]}>
        <boxGeometry args={[7.4, 1.28, 0.08]} />
        <meshStandardMaterial map={frontTex} roughness={0.85} />
      </mesh>

      {/* Packed cans */}
      {items.map((item) => {
        const lMat = labelMats.get(item.beer.id);
        return (
          <group
            key={item.key}
            ref={(el) => {
              if (el) canRefs.current.set(item.key, el);
              else canRefs.current.delete(item.key);
            }}
            onClick={(e) => {
              e.stopPropagation();
              onRemoveSlot(item);
            }}
          >
            {lMat ? (
              <mesh geometry={geos.labelGeo} material={lMat} />
            ) : (
              <mesh geometry={geos.labelGeo}>
                <meshStandardMaterial color={item.beer.colors.can} roughness={0.3} />
              </mesh>
            )}
            <mesh geometry={geos.shoulderGeo} material={metalMat} />
            <mesh geometry={geos.metalGeo} material={metalMat} />
            <mesh geometry={geos.tabGeo} material={metalMat} />
          </group>
        );
      })}
    </group>
  );
}

export function SixPackSection() {
  const showToast = useStore((s) => s.showToast);

  const sectionRef = useRef<HTMLElement>(null);
  const trayRef = useRef<HTMLDivElement>(null);
  const actionBtnRef = useRef<HTMLButtonElement>(null);

  const [items, setItems] = useState<PackItem[]>([]);
  const [mountCanvas, setMountCanvas] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [nudgeSignal, setNudgeSignal] = useState(0);
  const [hopSignal, setHopSignal] = useState(0);
  const [packedDone, setPackedDone] = useState(false);
  const [dragBeer, setDragBeer] = useState<{ beer: Beer; x: number; y: number } | null>(null);

  const seqRef = useRef(1);
  const dragStartRef = useRef<{ beer: Beer; x: number; y: number; active: boolean } | null>(null);

  // Lazy mount second canvas on idle or when near viewport
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries[0]?.isIntersecting ?? false;
        setIsVisible(vis);
        if (vis) setMountCanvas(true);
      },
      { rootMargin: "200px 0px" }
    );
    io.observe(el);
    const t = setTimeout(() => setMountCanvas(true), 2800);
    return () => {
      io.disconnect();
      clearTimeout(t);
    };
  }, []);

  const activeItems = useMemo(
    () => items.filter((i) => i.leftAt === undefined),
    [items]
  );

  const countsByBeer = useMemo(() => {
    const map: Record<string, number> = {};
    for (const it of activeItems) {
      map[it.beer.id] = (map[it.beer.id] || 0) + 1;
    }
    return map;
  }, [activeItems]);

  const rawSum = useMemo(
    () => activeItems.reduce((acc, it) => acc + it.beer.price, 0),
    [activeItems]
  );
  const discounted = packPrice(rawSum);

  const nudge = () => {
    setNudgeSignal((n) => n + 1);
    if (actionBtnRef.current) {
      actionBtnRef.current.animate(
        [
          { transform: "translateX(0)" },
          { transform: "translateX(-8px)" },
          { transform: "translateX(8px)" },
          { transform: "translateX(-5px)" },
          { transform: "translateX(0)" },
        ],
        { duration: 360 }
      );
    }
  };

  const addBeer = (beer: Beer) => {
    setPackedDone(false);
    setItems((prev) => {
      const current = prev.filter((p) => p.leftAt === undefined);
      if (current.length >= 6) {
        nudge();
        return prev;
      }
      const usedSlots = new Set(current.map((p) => p.slot));
      let freeSlot = 0;
      while (usedSlots.has(freeSlot) && freeSlot < 6) freeSlot++;
      return [
        ...prev,
        {
          key: seqRef.current++,
          beer,
          slot: freeSlot,
          addedAt: performance.now() / 1000,
        },
      ];
    });
  };

  const removeItem = (target: PackItem) => {
    setPackedDone(false);
    const now = performance.now() / 1000;
    setItems((prev) =>
      prev.map((it) => (it.key === target.key ? { ...it, leftAt: now } : it))
    );
    setTimeout(() => {
      setItems((prev) => prev.filter((it) => it.key !== target.key));
    }, 480);
  };

  const fillOneOfEach = () => {
    const missing = BEERS.filter((b) => !countsByBeer[b.id]);
    const pool = [...missing, ...BEERS];
    const needed = 6 - activeItems.length;
    for (let i = 0; i < needed; i++) {
      setTimeout(() => addBeer(pool[i % pool.length]), i * 110);
    }
  };

  const fillSurpriseMe = () => {
    const needed = 6 - activeItems.length;
    for (let i = 0; i < needed; i++) {
      const pick = BEERS[Math.floor(Math.random() * BEERS.length)];
      setTimeout(() => addBeer(pick), i * 110);
    }
  };

  const emptyIt = () => {
    activeItems.forEach((it, idx) => {
      setTimeout(() => removeItem(it), idx * 60);
    });
  };

  const handleCheckout = () => {
    if (activeItems.length < 6) {
      nudge();
      return;
    }
    setHopSignal((h) => h + 1);
    const trayRect = trayRef.current?.getBoundingClientRect();
    activeItems.forEach((it, k) => {
      setTimeout(() => {
        if (trayRect) {
          const slotW = trayRect.width / 6;
          const slotRect = new DOMRect(
            trayRect.left + it.slot * slotW + slotW * 0.2,
            trayRect.top + trayRect.height * 0.25,
            slotW * 0.6,
            trayRect.height * 0.48
          );
          flyToCart(slotRect, it.beer, { quiet: true });
        } else {
          useStore.getState().addToCart(it.beer.id, 1, { quiet: true });
        }
      }, 870 + k * 70);
    });

    setTimeout(() => {
      setPackedDone(true);
      showToast(`Your six-pack is in the cart: 6 cans for ${formatINR(discounted)}`);
    }, 1350);
  };

  // Drag-and-drop (mouse/pen)
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const ds = dragStartRef.current;
      if (!ds) return;
      const dist = Math.hypot(e.clientX - ds.x, e.clientY - ds.y);
      if (!ds.active && dist > 6) {
        ds.active = true;
      }
      if (ds.active) {
        setDragBeer({ beer: ds.beer, x: e.clientX, y: e.clientY });
      }
    };
    const onUp = (e: PointerEvent) => {
      const ds = dragStartRef.current;
      dragStartRef.current = null;
      if (ds?.active && trayRef.current) {
        const r = trayRef.current.getBoundingClientRect();
        if (
          e.clientX >= r.left &&
          e.clientX <= r.right &&
          e.clientY >= r.top &&
          e.clientY <= r.bottom
        ) {
          addBeer(ds.beer);
        }
      }
      setDragBeer(null);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  });

  const btnText = packedDone
    ? "Packed! In your cart ✓"
    : activeItems.length === 0
    ? "Pick 6 cans"
    : activeItems.length < 6
    ? `Pick ${6 - activeItems.length} more`
    : "Add the six-pack →";

  return (
    <section
      id="sixpack"
      ref={sectionRef}
      style={{
        position: "relative",
        zIndex: 35,
        backgroundColor: "var(--paper)",
        padding: "clamp(16px, 3vw, 40px) clamp(10px, 2.4vw, 32px)",
      }}
    >
      <div className="sixpack-panel">
        {/* Spinning stamp top-right */}
        <div className="sixpack-stamp" aria-hidden="true">
          <svg viewBox="0 0 120 120" width="94" height="94" className="stamp-spin">
            <defs>
              <path
                id="sixpack-ring"
                d="M60,60 m-42,0 a42,42 0 1,1 84,0 a42,42 0 1,1 -84,0"
              />
            </defs>
            <circle cx="60" cy="60" r="56" fill="var(--accent)" />
            <text fill="#ffffff" fontSize="9.5" fontWeight="800" letterSpacing="2">
              <textPath href="#sixpack-ring">ANY SIX ✦ ANY MIX ✦ ANY SIX ✦</textPath>
            </text>
          </svg>
          <div className="stamp-center">
            <span>save</span>
            <strong>12%</strong>
          </div>
        </div>

        {/* Left column: headline + 6 beer tiles */}
        <div className="sixpack-left">
          <div>
            <p
              style={{
                margin: "0 0 6px",
                fontFamily: "var(--font-fraunces), serif",
                fontStyle: "italic",
                fontSize: 20,
                color: "var(--accent)",
              }}
            >
              can&apos;t pick one?
            </p>
            <h2
              style={{
                margin: 0,
                fontFamily: "var(--font-anybody), sans-serif",
                fontWeight: 900,
                fontSize: "clamp(28px, 3.6vw, 46px)",
                lineHeight: 0.96,
                textTransform: "uppercase",
              }}
            >
              BUILD YOUR{" "}
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: "0 10px",
                  borderRadius: 8,
                  border: "2px solid #f2ece1",
                }}
              >
                6
              </span>{" "}
              PACK &amp; SAVE 12%
            </h2>
          </div>

          <div className="sixpack-tiles">
            {BEERS.map((beer) => {
              const cnt = countsByBeer[beer.id] || 0;
              return (
                <div
                  key={beer.id}
                  onPointerDown={(e) => {
                    if (e.pointerType === "mouse" || e.pointerType === "pen") {
                      dragStartRef.current = {
                        beer,
                        x: e.clientX,
                        y: e.clientY,
                        active: false,
                      };
                    }
                  }}
                  onClick={() => addBeer(beer)}
                  className="sixpack-tile"
                >
                  <div className="tile-head">
                    <strong>{beer.canWord}</strong>
                    <span>{beer.style}</span>
                  </div>
                  <div
                    className="tile-card"
                    style={{
                      background: `radial-gradient(circle at 50% 45%, ${beer.colors.accent}, ${beer.colors.deep})`,
                      borderColor: cnt > 0 ? "#ffffff" : "rgba(255,255,255,0.16)",
                    }}
                  >
                    {cnt > 0 && <span className="tile-count">×{cnt}</span>}
                    <span className="tile-price">{formatINR(beer.price)}</span>
                    <div
                      className="tile-mini-can"
                      style={{ backgroundColor: beer.colors.can }}
                    >
                      <span>{beer.canWord}</span>
                    </div>
                    <span className="tile-plus">+</span>
                  </div>
                </div>
              );
            })}
          </div>

          <p className="sixpack-hint">TAP A CAN, OR DRAG IT INTO THE CARRIER</p>
        </div>

        {/* Right column: 3D Carrier + controls */}
        <div className="sixpack-right">
          <div ref={trayRef} className="sixpack-canvas-wrap">
            {mountCanvas && (
              <Canvas
                frameloop={isVisible ? "always" : "never"}
                dpr={[1, 1.8]}
                camera={{ position: [0, 1.25, 10.5], fov: 26 }}
                gl={{ alpha: true, antialias: true }}
              >
                <ambientLight intensity={0.75} />
                <directionalLight position={[4, 7, 6]} intensity={1.5} />
                <directionalLight position={[-5, 2, 4]} intensity={0.8} />
                <Environment resolution={128}>
                  <Lightformer form="rect" intensity={2} position={[0, 5, 2]} rotation={[Math.PI / 2, 0, 0]} scale={[8, 4, 1]} color="#fff8ef" />
                </Environment>
                <CarrierScene
                  items={items}
                  onRemoveSlot={removeItem}
                  nudgeSignal={nudgeSignal}
                  hopSignal={hopSignal}
                />
              </Canvas>
            )}
          </div>

          <div className="sixpack-chips">
            <button type="button" onClick={fillOneOfEach}>
              ONE OF EACH
            </button>
            <button type="button" onClick={fillSurpriseMe}>
              SURPRISE ME
            </button>
            <button type="button" onClick={emptyIt} disabled={activeItems.length === 0}>
              EMPTY IT
            </button>
          </div>

          <button
            ref={actionBtnRef}
            type="button"
            onClick={handleCheckout}
            className="sixpack-checkout-btn"
            style={{
              backgroundColor: activeItems.length === 6 ? "var(--accent)" : "rgba(255,255,255,0.12)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div className="sixpack-pips">
                {Array.from({ length: 6 }).map((_, idx) => {
                  const it = activeItems[idx];
                  return (
                    <span
                      key={idx}
                      style={{
                        backgroundColor: it ? it.beer.colors.accent : "rgba(255,255,255,0.22)",
                        border: it ? "1.5px solid #fff" : "1px solid transparent",
                      }}
                    />
                  );
                })}
              </div>
              <span>{btnText}</span>
            </div>

            {activeItems.length > 0 && (
              <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                <span style={{ textDecoration: "line-through", opacity: 0.55, fontSize: 13 }}>
                  {formatINR(rawSum)}
                </span>
                <span style={{ fontSize: 22, fontWeight: 900 }}>{formatINR(discounted)}</span>
              </div>
            )}
          </button>

          <p className="sixpack-hint">TAP A CAN IN THE CARRIER TO PUT IT BACK</p>
        </div>
      </div>

      {/* Dragging ghost token */}
      {dragBeer && (
        <div
          style={{
            position: "fixed",
            left: dragBeer.x - 24,
            top: dragBeer.y - 38,
            width: 48,
            height: 76,
            borderRadius: 8,
            backgroundColor: dragBeer.beer.colors.can,
            border: "2px solid #ffffff",
            boxShadow: "0 14px 28px rgba(0,0,0,0.45)",
            zIndex: 95,
            pointerEvents: "none",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: dragBeer.beer.colors.labelInk,
            fontFamily: "var(--font-big-shoulders), sans-serif",
            fontWeight: 900,
            fontSize: 11,
          }}
        >
          {dragBeer.beer.canWord}
        </div>
      )}

      <style jsx>{`
        .sixpack-panel {
          position: relative;
          background: #14100d;
          color: #f2ece1;
          border-radius: 28px;
          padding: clamp(22px, 3.6vw, 48px);
          max-width: 1360px;
          margin: 0 auto;
          display: grid;
          grid-template-columns: minmax(300px, 0.95fr) 1.15fr;
          gap: clamp(20px, 3vw, 42px);
          align-items: center;
          overflow: hidden;
        }
        .sixpack-stamp {
          position: absolute;
          top: 18px;
          right: 20px;
          width: 94px;
          height: 94px;
          display: flex;
          align-items: center;
          justify-content: center;
          pointer-events: none;
        }
        .stamp-spin {
          animation: spinSlow 16s linear infinite;
        }
        .stamp-center {
          position: absolute;
          text-align: center;
          line-height: 1;
          color: #ffffff;
        }
        .stamp-center span {
          display: block;
          font-family: var(--font-fraunces), serif;
          font-style: italic;
          font-size: 11px;
        }
        .stamp-center strong {
          font-family: var(--font-anybody), sans-serif;
          font-size: 18px;
          font-weight: 900;
        }
        @keyframes spinSlow {
          to {
            transform: rotate(360deg);
          }
        }
        .sixpack-left {
          display: flex;
          flex-direction: column;
          gap: 18px;
        }
        .sixpack-tiles {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 12px;
        }
        .sixpack-tile {
          cursor: pointer;
          user-select: none;
        }
        .tile-head {
          text-align: center;
          margin-bottom: 6px;
        }
        .tile-head strong {
          display: block;
          font-family: var(--font-anybody), sans-serif;
          font-size: 12px;
          font-weight: 900;
        }
        .tile-head span {
          display: block;
          font-size: 10px;
          opacity: 0.6;
        }
        .tile-card {
          position: relative;
          border-radius: 14px;
          height: 122px;
          border: 1.5px solid rgba(255, 255, 255, 0.16);
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          transition: transform 0.25s var(--ease-out-expo);
        }
        .sixpack-tile:hover .tile-card {
          transform: translateY(-4px);
        }
        .tile-count {
          position: absolute;
          top: 6px;
          right: 6px;
          padding: 2px 6px;
          border-radius: 999px;
          background: #14100d;
          color: #fff;
          font-size: 10px;
          font-weight: 800;
        }
        .tile-price {
          position: absolute;
          top: 7px;
          left: 8px;
          font-size: 10px;
          font-weight: 700;
          opacity: 0.85;
        }
        .tile-mini-can {
          width: 44px;
          height: 70px;
          border-radius: 7px;
          border-top: 4px solid #d8dcd8;
          border-bottom: 4px solid #d8dcd8;
          box-shadow: 0 8px 16px rgba(0, 0, 0, 0.4);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 2px;
          text-align: center;
        }
        .tile-mini-can span {
          font-family: var(--font-big-shoulders), sans-serif;
          font-weight: 900;
          font-size: 11px;
          color: #ffffff;
          line-height: 0.9;
        }
        .tile-plus {
          position: absolute;
          bottom: 6px;
          width: 22px;
          height: 22px;
          border-radius: 999px;
          background: rgba(20, 16, 13, 0.72);
          color: #ffffff;
          font-size: 14px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .sixpack-right {
          display: flex;
          flex-direction: column;
          gap: 14px;
          align-items: center;
        }
        .sixpack-canvas-wrap {
          width: 100%;
          height: clamp(230px, 34vh, 330px);
        }
        .sixpack-chips {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
          justify-content: center;
        }
        .sixpack-chips button {
          padding: 8px 14px;
          border-radius: 999px;
          border: 1px solid rgba(255, 255, 255, 0.18);
          background: rgba(255, 255, 255, 0.06);
          color: #f2ece1;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 0.08em;
          cursor: pointer;
        }
        .sixpack-chips button:disabled {
          opacity: 0.35;
          cursor: not-allowed;
        }
        .sixpack-checkout-btn {
          width: 100%;
          border: none;
          border-radius: 16px;
          padding: 16px 20px;
          color: #ffffff;
          font-family: var(--font-anybody), sans-serif;
          font-weight: 800;
          font-size: 16px;
          text-transform: uppercase;
          display: flex;
          align-items: center;
          justify-content: space-between;
          cursor: pointer;
          transition: background-color 0.3s ease;
        }
        .sixpack-pips {
          display: grid;
          grid-template-columns: repeat(3, 8px);
          gap: 3px;
        }
        .sixpack-pips span {
          width: 8px;
          height: 8px;
          border-radius: 999px;
        }
        .sixpack-hint {
          margin: 0;
          font-size: 10px;
          letter-spacing: 0.12em;
          opacity: 0.45;
          text-align: center;
        }
        @media (max-width: 900px) {
          .sixpack-panel {
            grid-template-columns: 1fr;
            padding: 18px 14px;
          }
          .sixpack-stamp {
            width: 62px;
            height: 62px;
            top: 12px;
            right: 12px;
          }
          .sixpack-tiles {
            grid-template-columns: repeat(6, minmax(0, 1fr));
            gap: 6px;
          }
          .tile-head strong {
            font-size: 9px;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }
          .tile-head span,
          .tile-price {
            display: none;
          }
          .tile-card {
            height: 84px;
          }
          .tile-mini-can {
            width: 30px;
            height: 48px;
          }
          .tile-mini-can span {
            font-size: 8px;
          }
          .sixpack-canvas-wrap {
            height: 200px;
          }
        }
      `}</style>
    </section>
  );
}
