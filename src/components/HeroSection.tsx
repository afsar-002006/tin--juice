"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { BEERS, formatINR } from "@/data/beers";
import { RIG, VIEW, clamp, clamp01, lerp, smoothstep } from "@/lib/rig";
import { flyToCart } from "@/lib/flyToCart";
import { useStore } from "@/store/useStore";

const DROPLET_SEEDS = Array.from({ length: 64 }, (_, i) => ({
  x: ((i * 97) % 100),
  y: ((i * 53) % 100),
  r: 2 + ((i * 17) % 9),
  delay: ((i * 29) % 240),
}));

export function HeroSection() {
  const active = useStore((s) => s.active);
  const dir = useStore((s) => s.dir);
  const entered = useStore((s) => s.entered);
  const next = useStore((s) => s.next);
  const setActive = useStore((s) => s.setActive);

  const beer = BEERS[active] ?? BEERS[0];

  const [bgPair, setBgPair] = useState({ a: 0, b: 0, bOp: 0 });
  const slideRef = useRef({ pos: 0, prevIdx: 0 });
  const trackRefs = useRef<(HTMLDivElement | null)[]>([]);
  const splashRef = useRef<HTMLDivElement>(null);
  const dropletRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const copyRef = useRef<HTMLDivElement>(null);
  const controlsWrapRef = useRef<HTMLDivElement>(null);
  const addBtnRef = useRef<HTMLButtonElement>(null);

  const dragStartRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });
  const wheelLockRef = useRef(0);

  // Sync GSAP hero slide tween when `active` changes
  useEffect(() => {
    const s = slideRef.current;
    const prevIdx = s.prevIdx;
    if (prevIdx === active) return;

    const total = BEERS.length;
    let steps = ((active - prevIdx + total) % total);
    if (dir === -1 && steps > 0) steps -= total;
    if (dir === 1 && steps < 0) steps += total;
    if (steps === 0) steps = dir;

    s.prevIdx = active;

    // Outgoing & incoming 3D can offsets
    RIG.heroCanStates[prevIdx].side = -dir;
    gsap.killTweensOf(RIG.heroCanStates[prevIdx]);
    gsap.to(RIG.heroCanStates[prevIdx], {
      off: 1,
      duration: 0.7,
      ease: "power3.in",
    });

    RIG.heroCanStates[active].side = dir;
    RIG.heroCanStates[active].off = 1;
    gsap.killTweensOf(RIG.heroCanStates[active]);
    gsap.to(RIG.heroCanStates[active], {
      off: 0,
      duration: 1.15,
      delay: 0.3,
      ease: "power4.out",
    });

    // Slide name track
    const dur = 0.95 + Math.max(0, Math.abs(steps) - 1) * 0.15;
    gsap.killTweensOf(s);
    gsap.to(s, {
      pos: s.pos + steps,
      duration: dur,
      ease: "power3.inOut",
      onUpdate: () => {
        RIG.heroSlidePos = s.pos;
        const idxA = ((Math.floor(s.pos) % total) + total) % total;
        const idxB = (idxA + 1) % total;
        const frac = smoothstep(0, 1, s.pos - Math.floor(s.pos));
        setBgPair({ a: idxA, b: idxB, bOp: frac });
      },
    });

    // Paint swipes & droplets
    if (splashRef.current) {
      gsap.fromTo(
        splashRef.current,
        { clipPath: "inset(0 100% 0 0)" },
        { clipPath: "inset(0 0% 0 0)", duration: 0.7, delay: 0.32, ease: "power3.out" }
      );
    }

    dropletRefs.current.forEach((dot, i) => {
      if (!dot) return;
      dot.animate(
        [
          { transform: "scale(0)" },
          { transform: "scale(1.28)", offset: 0.65 },
          { transform: "scale(1)" },
        ],
        {
          duration: 450,
          delay: 250 + DROPLET_SEEDS[i].delay,
          fill: "both",
          easing: "cubic-bezier(0.16, 1, 0.3, 1)",
        }
      );
    });

    if (copyRef.current) {
      gsap.fromTo(
        copyRef.current.children,
        { x: 28 * dir, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          duration: 0.55,
          stagger: 0.05,
          delay: 0.25,
          ease: "power3.out",
        }
      );
    }
  }, [active, dir]);

  // Initial entry animation after preloader
  useEffect(() => {
    if (!entered) return;
    if (splashRef.current) {
      gsap.fromTo(
        splashRef.current,
        { clipPath: "inset(0 100% 0 0)" },
        { clipPath: "inset(0 0% 0 0)", duration: 0.85, delay: 0.2, ease: "power3.out" }
      );
    }
    if (controlsWrapRef.current) {
      gsap.fromTo(
        controlsWrapRef.current,
        { opacity: 0, y: 18 },
        { opacity: 1, y: 0, duration: 0.8, delay: 0.4, ease: "power3.out" }
      );
    }
  }, [entered]);

  // Position name track items + scroll-away sink/fade every frame
  useEffect(() => {
    let rafId = 0;
    let lastPos = slideRef.current.pos;
    let lastStory = -1;

    const tick = () => {
      const pos = slideRef.current.pos;
      const speed = Math.abs(pos - lastPos) * 60;
      lastPos = pos;
      const story = RIG.progress.story;

      const vw = Math.max(320, VIEW.width);
      const total = BEERS.length;
      const stretchX = 1 + Math.min(48, speed * 14) * 0.012;
      const blurPx =
        !VIEW.isTouch && !VIEW.isMobile ? Math.min(28, speed * 9) : 0;

      BEERS.forEach((_, idx) => {
        const el = trackRefs.current[idx];
        if (!el) return;
        // Shortest wrapped delta
        let delta = idx - (pos % total);
        if (delta > total / 2) delta -= total;
        if (delta < -total / 2) delta += total;

        const visible = Math.abs(delta) < 1.25 && story < 0.92;
        el.style.visibility = visible ? "visible" : "hidden";
        if (visible) {
          const xPx = delta * vw;
          const sinkY = story * 120;
          const grow = 1 + story * 0.22;
          const op = clamp01(1 - story * 1.45);
          el.style.opacity = op.toFixed(3);
          el.style.transform = `translate3d(${xPx.toFixed(1)}px, ${sinkY.toFixed(1)}px, 0) scale(${(stretchX * grow).toFixed(3)}, ${grow.toFixed(3)})`;
          el.style.filter = blurPx > 0.5 ? `blur(${blurPx.toFixed(1)}px)` : "none";
        }
      });

      if (controlsWrapRef.current && Math.abs(story - lastStory) > 0.002) {
        lastStory = story;
        const op = clamp01(1 - story * 3.2);
        controlsWrapRef.current.style.opacity = op.toFixed(3);
        controlsWrapRef.current.style.transform = `translateY(${(-story * 80).toFixed(1)}px)`;
        controlsWrapRef.current.style.pointerEvents = op > 0.2 ? "auto" : "none";
      }

      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // Keyboard arrows when hero is visible
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!entered || RIG.progress.story > 0.08) return;
      if (e.key === "ArrowRight") next(1);
      if (e.key === "ArrowLeft") next(-1);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [entered, next]);

  const canSwitch = () => entered && RIG.progress.story < 0.05;

  const handlePointerDown = (e: React.PointerEvent) => {
    if (!canSwitch()) return;
    if ((e.target as HTMLElement).closest("button")) return;
    dragStartRef.current = { x: e.clientX, y: e.clientY, active: true };
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!dragStartRef.current.active) return;
    dragStartRef.current.active = false;
    const dx = e.clientX - dragStartRef.current.x;
    if (Math.abs(dx) > 50) {
      next(dx < 0 ? 1 : -1);
    }
  };

  const handleWheel = (e: React.WheelEvent) => {
    if (!canSwitch()) return;
    const now = performance.now();
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 24) {
      if (now - wheelLockRef.current > 650) {
        wheelLockRef.current = now;
        next(e.deltaX > 0 ? 1 : -1);
      }
    }
  };

  const beerA = BEERS[bgPair.a] ?? BEERS[0];
  const beerB = BEERS[bgPair.b] ?? BEERS[0];

  const backdropStyle = (col: string): React.CSSProperties => ({
    position: "absolute",
    inset: 0,
    background: `
      radial-gradient(circle at 50% 48%, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0.22) 34%, transparent 64%),
      radial-gradient(circle at 0% 0%, color-mix(in srgb, ${col} 42%, var(--paper)) 0%, transparent 55%),
      radial-gradient(circle at 100% 100%, color-mix(in srgb, ${col} 36%, var(--paper)) 0%, transparent 55%),
      color-mix(in srgb, ${col} 18%, var(--paper))
    `,
  });

  const numStr = String(active + 1).padStart(2, "0");

  // SVG filter ID for dry-brush look on desktop (enabled after mount to avoid hydration mismatch)
  const [useSvgFilter, setUseSvgFilter] = useState(false);
  useEffect(() => {
    const ua = navigator.userAgent;
    const isRealSafari = /Safari/.test(ua) && !/Chrome|Chromium|Edg/.test(ua);
    if (!isRealSafari && !VIEW.isTouch) {
      setUseSvgFilter(true);
    }
  }, []);

  return (
    <section
      id="hero"
      data-stage="hero"
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onWheel={handleWheel}
      style={{
        position: "relative",
        height: "100svh",
        width: "100%",
        overflow: "hidden",
        userSelect: "none",
        touchAction: "pan-y",
      }}
    >
      {/* Hidden SVG turbulence filter for desktop dry-brush names */}
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
        <defs>
          <filter id="kh-brush-filter">
            <feTurbulence type="fractalNoise" baseFrequency="0.025" numOctaves="3" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="5" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      </svg>

      {/* Cross-fading backdrop sheets (opacity only) */}
      <div style={{ ...backdropStyle(beerA.colors.accent), zIndex: 1 }} />
      <div
        style={{
          ...backdropStyle(beerB.colors.accent),
          opacity: bgPair.bOp,
          zIndex: 2,
        }}
      />

      {/* Paint splash + spatter + brushed names (z: 10, behind the 3D can!) */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 10,
          pointerEvents: "none",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {/* Four rough brush swipes + 64 droplets */}
        <div
          ref={splashRef}
          className="hero-splash-wrap"
          style={{
            position: "absolute",
            width: "min(92vw, 1240px)",
            height: "52vh",
            transform: "rotate(-7deg)",
          }}
        >
          <svg
            viewBox="0 0 1000 420"
            preserveAspectRatio="none"
            style={{ width: "100%", height: "100%", overflow: "visible" }}
          >
            <path
              d="M40 245 Q280 205 560 220 T960 155 L975 198 Q720 265 440 250 T35 288 Z"
              fill={beer.colors.splash[0]}
              opacity="0.92"
            />
            <path
              d="M65 200 Q340 165 620 185 T940 120 L950 150 Q650 212 340 198 T55 232 Z"
              fill={beer.colors.splash[1]}
              opacity="0.88"
            />
            <path
              d="M90 290 Q390 250 680 265 T980 210 L988 235 Q670 292 380 282 T85 316 Z"
              fill={beer.colors.splash[2]}
              opacity="0.85"
            />
            <path
              d="M140 165 Q410 140 710 155 T910 95 L916 116 Q660 176 380 162 T135 186 Z"
              fill={beer.colors.splash[3]}
              opacity="0.72"
            />
          </svg>

          {DROPLET_SEEDS.map((d, i) => (
            <span
              key={i}
              ref={(el) => {
                dropletRefs.current[i] = el;
              }}
              style={{
                position: "absolute",
                left: `${d.x}%`,
                top: `${d.y}%`,
                width: d.r,
                height: d.r,
                borderRadius: 999,
                backgroundColor: beer.colors.splash[i % 4],
                opacity: 0.9,
              }}
            />
          ))}
        </div>

        {/* Endless horizontal track of brushed beer names */}
        {BEERS.map((b, idx) => (
          <div
            key={b.id}
            ref={(el) => {
              trackRefs.current[idx] = el;
            }}
            className="hero-name-slide"
            style={{
              position: "absolute",
              width: "100%",
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              willChange: "transform, opacity",
            }}
          >
            <span
              className="hero-name-text"
              style={{
                fontFamily: "var(--font-sedgwick), cursive",
                color: "#16120e",
                transform: "rotate(-7deg)",
                lineHeight: 0.9,
                letterSpacing: "0.02em",
                textTransform: "uppercase",
                whiteSpace: "nowrap",
                filter: useSvgFilter ? "url(#kh-brush-filter)" : undefined,
              }}
            >
              {b.canWord}
            </span>
          </div>
        ))}
      </div>

      {/* Front controls (z: 30, in front of the 3D can) */}
      <div
        ref={controlsWrapRef}
        className="hero-front-controls"
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 30,
          pointerEvents: "none",
        }}
      >
        {/* Left & Right round arrow buttons */}
        <button
          onClick={() => canSwitch() && next(-1)}
          aria-label="Previous beer"
          className="hero-arrow hero-arrow-left"
          style={{ color: beer.colors.accent }}
        >
          ←
        </button>
        <button
          onClick={() => canSwitch() && next(1)}
          aria-label="Next beer"
          className="hero-arrow hero-arrow-right"
          style={{ color: beer.colors.accent }}
        >
          →
        </button>

        {/* Bottom bar */}
        <div className="hero-bottom-grid">
          {/* Bottom-left info */}
          <div ref={copyRef} className="hero-info-col">
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: "3px 10px",
                  borderRadius: 999,
                  backgroundColor: beer.colors.accent,
                  color: "#ffffff",
                  fontSize: 12,
                  fontWeight: 800,
                }}
              >
                {numStr}
              </span>
              <span
                style={{
                  fontFamily: "var(--font-fraunces), serif",
                  fontStyle: "italic",
                  fontSize: 22,
                  fontWeight: 600,
                  color: beer.colors.accent,
                }}
              >
                {beer.style}
              </span>
            </div>

            <p className="hero-blurb">{beer.blurb}</p>

            <p
              style={{
                margin: 0,
                fontSize: 12,
                fontWeight: 700,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                color: beer.colors.accent,
              }}
            >
              {beer.abv} ABV · {beer.ibu} IBU · {beer.volume.toUpperCase()}
            </p>
          </div>

          {/* Bottom-center pager dots */}
          <div className="hero-pager-col">
            <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
              {BEERS.map((b, i) => {
                const isAct = i === active;
                return (
                  <button
                    key={b.id}
                    onClick={() => canSwitch() && setActive(i)}
                    aria-label={`Select ${b.name}`}
                    style={{
                      width: isAct ? 26 : 8,
                      height: 8,
                      borderRadius: 999,
                      border: "none",
                      padding: 0,
                      cursor: "pointer",
                      backgroundColor: beer.colors.accent,
                      opacity: isAct ? 1 : 0.32,
                      transition: "width 0.4s var(--ease-out-expo), opacity 0.25s ease",
                    }}
                  />
                );
              })}
            </div>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: "0.14em",
                color: beer.colors.accent,
                opacity: 0.78,
              }}
            >
              {numStr} / 06
            </span>
          </div>

          {/* Bottom-right price + add to cart */}
          <div className="hero-buy-col">
            <span
              style={{
                fontFamily: "var(--font-anybody), sans-serif",
                fontWeight: 800,
                fontSize: 32,
                color: beer.colors.accent,
                lineHeight: 1,
              }}
            >
              {formatINR(beer.price)}
            </span>
            <button
              ref={addBtnRef}
              onClick={() => flyToCart(addBtnRef.current, beer)}
              style={{
                pointerEvents: "auto",
                display: "inline-flex",
                alignItems: "center",
                gap: 10,
                padding: "14px 24px",
                borderRadius: 999,
                border: "none",
                backgroundColor: beer.colors.accent,
                color: "#ffffff",
                fontSize: 13,
                fontWeight: 800,
                letterSpacing: "0.06em",
                textTransform: "uppercase",
                cursor: "pointer",
                boxShadow: "0 12px 26px rgba(22, 18, 14, 0.16)",
              }}
            >
              <span>ADD TO CART</span>
              <span style={{ fontSize: 17, lineHeight: 1 }}>+</span>
            </button>
          </div>
        </div>
      </div>

      <style jsx>{`
        .hero-name-text {
          font-size: clamp(92px, 19vw, 250px);
        }
        .hero-arrow {
          pointer-events: auto;
          position: absolute;
          top: 50%;
          transform: translateY(-50%);
          width: 52px;
          height: 52px;
          border-radius: 999px;
          border: 1px solid rgba(22, 18, 14, 0.14);
          background: rgba(242, 236, 225, 0.55);
          backdrop-filter: blur(10px);
          font-size: 20px;
          font-weight: 700;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: transform 0.25s ease, background 0.25s ease;
        }
        .hero-arrow:hover {
          background: rgba(242, 236, 225, 0.9);
          transform: translateY(-50%) scale(1.06);
        }
        .hero-arrow-left {
          left: clamp(12px, 2.8vw, 36px);
        }
        .hero-arrow-right {
          right: clamp(12px, 2.8vw, 36px);
        }
        .hero-bottom-grid {
          position: absolute;
          left: clamp(16px, 3vw, 44px);
          right: clamp(16px, 3vw, 44px);
          bottom: clamp(18px, 3.2vh, 36px);
          display: grid;
          grid-template-columns: 1fr auto 1fr;
          align-items: end;
          gap: 16px;
        }
        .hero-info-col {
          display: flex;
          flex-direction: column;
          gap: 8px;
          max-width: 360px;
        }
        .hero-blurb {
          margin: 0;
          font-size: 14px;
          line-height: 1.45;
          color: rgba(22, 18, 14, 0.78);
        }
        .hero-pager-col {
          pointer-events: auto;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 6px;
        }
        .hero-buy-col {
          display: flex;
          align-items: center;
          justify-content: flex-end;
          gap: 14px;
        }
        @media (max-width: 767px) {
          .hero-name-slide {
            top: 23vh;
          }
          .hero-name-text {
            font-size: clamp(44px, 14.5vw, 92px);
            max-width: 88vw;
          }
          .hero-splash-wrap {
            top: 17vh;
            height: 26vh !important;
          }
          .hero-arrow {
            width: 42px;
            height: 42px;
          }
          .hero-bottom-grid {
            grid-template-columns: 1fr;
            gap: 10px;
            padding-bottom: env(safe-area-inset-bottom, 0px);
          }
          .hero-blurb {
            display: none;
          }
          .hero-pager-col {
            position: absolute;
            top: 84px;
            left: 50%;
            transform: translateX(-50%);
          }
          .hero-buy-col {
            justify-content: space-between;
          }
        }
      `}</style>
    </section>
  );
}
