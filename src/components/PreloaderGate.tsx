"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useStore } from "@/store/useStore";
import { startSmoothScroll } from "@/lib/scroll";
import { CanLogoSVG } from "./CanLogoSVG";

export function PreloaderGate() {
  const ready = useStore((s) => s.ready);
  const entered = useStore((s) => s.entered);
  const setEntered = useStore((s) => s.setEntered);
  const setLogoDone = useStore((s) => s.setLogoDone);

  const gateRef = useRef<HTMLDivElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);
  const statusRef = useRef<HTMLParagraphElement>(null);
  const logoWrapRef = useRef<HTMLDivElement>(null);

  const [buildState, setBuildState] = useState({
    outline: 0,
    band: 0,
    lid: 0,
    pour: 0,
    liquid: 0.15,
    tabAngle: 0,
    tilt: 0,
    twinOffset: 0,
    twinTilt: 0,
    twinVisible: false,
    clinkBurst: false,
    showLetters: false,
    kick: 0,
  });

  const counterVal = useRef({ pct: 0 });
  const loadFraction = useRef(0.15);
  const fullRef = useRef(false);
  const buildDoneRef = useRef(false);
  const finaleStartedRef = useRef(false);

  // Reduced motion: jump straight in once ready
  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced && ready && !entered) {
      setLogoDone(true);
      setEntered(true);
      startSmoothScroll();
    }
  }, [ready, entered, setEntered, setLogoDone]);

  // Counter tween to 86% over 2.2s, then 100% in 0.35s when ready
  useEffect(() => {
    const writePct = () => {
      const p = Math.round(counterVal.current.pct);
      loadFraction.current = p / 100;
      if (counterRef.current) {
        counterRef.current.textContent = `${p}%`;
      }
    };

    const tween = gsap.to(counterVal.current, {
      pct: 86,
      duration: 2.2,
      ease: "power2.out",
      onUpdate: writePct,
    });

    return () => {
      tween.kill();
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    gsap.killTweensOf(counterVal.current);
    if (statusRef.current) statusRef.current.textContent = "Cracking one open";
    gsap.to(counterVal.current, {
      pct: 100,
      duration: 0.35,
      ease: "power2.out",
      onUpdate: () => {
        const p = Math.round(counterVal.current.pct);
        loadFraction.current = p / 100;
        if (counterRef.current) counterRef.current.textContent = `${p}%`;
      },
      onComplete: () => {
        fullRef.current = true;
        if (counterRef.current) {
          gsap.fromTo(
            counterRef.current,
            { scale: 1 },
            { scale: 1.22, duration: 0.2, yoyo: true, repeat: 1, ease: "back.out(2)" }
          );
        }
      },
    });
  }, [ready]);

  // Wall-clock stepped build & finale timeline
  useEffect(() => {
    let rafId = 0;
    let buildTime = 0;
    let finaleTime = 0;
    let lastNow = performance.now();
    let seenIntro = false;
    try {
      seenIntro = sessionStorage.getItem("kh_seen_intro") === "1";
    } catch {
      seenIntro = false;
    }

    const step = (now: number) => {
      const rawDt = (now - lastNow) / 1000;
      lastNow = now;
      const dt = Math.min(0.25, Math.max(0.001, rawDt));

      if (!buildDoneRef.current) {
        buildTime += dt * (fullRef.current ? 2.5 : 1);
        const outline = Math.min(1, Math.max(0, (buildTime - 0.15) / 0.85));
        const band = Math.min(1, Math.max(0, (buildTime - 0.35) / 0.35));
        const lid = Math.min(1, Math.max(0, (buildTime - 0.5) / 0.35));
        const pour = Math.min(1, Math.max(0, (buildTime - 0.7) / 0.65));
        const liquid = 0.15 + 0.7 * loadFraction.current;

        setBuildState((prev) => ({
          ...prev,
          outline,
          band,
          lid,
          pour,
          liquid,
        }));

        if (buildTime >= 1.45) {
          buildDoneRef.current = true;
        }
      } else if (fullRef.current && !finaleStartedRef.current) {
        finaleStartedRef.current = true;
        if (statusRef.current) statusRef.current.textContent = "Cheers!";
      }

      if (finaleStartedRef.current) {
        const speed = seenIntro ? 2.2 : 1.5;
        finaleTime += dt * speed;

        if (finaleTime < 0.7) {
          const t = Math.min(1, finaleTime / 0.35);
          setBuildState((prev) => ({
            ...prev,
            outline: 1,
            band: 1,
            lid: 1,
            pour: 1,
            liquid: 0.82,
            tabAngle: t * 24,
            twinVisible: true,
            twinOffset: 58 * Math.min(1, finaleTime / 0.55),
            twinTilt: -0.22 * Math.min(1, finaleTime / 0.55),
            tilt: 0.22 * Math.min(1, finaleTime / 0.55),
          }));
        } else if (finaleTime < 1.25) {
          // Swing in & clink
          const p = (finaleTime - 0.7) / 0.55;
          const clinked = p > 0.45;
          setBuildState((prev) => ({
            ...prev,
            twinOffset: p < 0.45 ? 58 * (1 - p / 0.45) + 18 : 18 + (p - 0.45) * 12,
            tilt: clinked ? -0.05 : 0.18,
            twinTilt: clinked ? 0.05 : -0.18,
            clinkBurst: clinked && p < 0.85,
            kick: clinked && prev.kick === 0 ? 1 : prev.kick,
          }));
        } else if (finaleTime < 1.85) {
          // Merge & reveal letters
          const p = Math.min(1, (finaleTime - 1.25) / 0.55);
          setBuildState((prev) => ({
            ...prev,
            twinVisible: p < 0.85,
            twinOffset: (1 - p) * 24,
            tilt: 0,
            twinTilt: 0,
            clinkBurst: false,
            showLetters: p > 0.35,
          }));
        } else {
          setLogoDone(true);
          try {
            sessionStorage.setItem("kh_seen_intro", "1");
          } catch {
            // ignore
          }
          // Open gate
          setEntered(true);
          startSmoothScroll();

          if (gateRef.current) {
            gsap.to(gateRef.current, {
              clipPath: "inset(0% 0% 100% 0%)",
              duration: 0.95,
              ease: "expo.inOut",
              onComplete: () => {
                if (gateRef.current) gateRef.current.style.display = "none";
              },
            });
          }
          return;
        }
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [setEntered, setLogoDone]);

  return (
    <div
      ref={gateRef}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 100,
        backgroundColor: "var(--paper)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        clipPath: "inset(0% 0% 0% 0%)",
        pointerEvents: entered ? "none" : "auto",
      }}
    >
      <div
        ref={logoWrapRef}
        style={{
          position: "relative",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          height: 170,
          width: 240,
        }}
      >
        {buildState.twinVisible && (
          <div
            style={{
              position: "absolute",
              transform: `translateX(${buildState.twinOffset}px) rotate(${buildState.twinTilt}rad)`,
              opacity: 0.92,
            }}
          >
            <CanLogoSVG
              accentColor="#2457d6"
              size={102}
              liquidLevel={buildState.liquid}
              tiltRad={buildState.twinTilt}
              showLetters={false}
              live
            />
          </div>
        )}

        <div
          style={{
            position: "relative",
            transform: `translateX(${buildState.twinVisible ? -buildState.twinOffset * 0.6 : 0}px) rotate(${buildState.tilt}rad)`,
          }}
        >
          <CanLogoSVG
            accentColor="var(--accent)"
            size={112}
            liquidLevel={buildState.liquid}
            tiltRad={buildState.tilt}
            kickTrigger={buildState.kick}
            tabAngle={buildState.tabAngle}
            outlineProgress={buildState.outline}
            bandScale={buildState.band}
            lidScale={buildState.lid}
            pourHeight={buildState.pour}
            showLetters={buildState.showLetters}
            live
          />
        </div>

        {/* Starburst clink */}
        {buildState.clinkBurst && (
          <svg
            width="80"
            height="80"
            viewBox="0 0 80 80"
            style={{ position: "absolute", top: 6, pointerEvents: "none" }}
          >
            {Array.from({ length: 10 }).map((_, idx) => {
              const a = (idx / 10) * Math.PI * 2;
              return (
                <line
                  key={idx}
                  x1={40 + Math.cos(a) * 14}
                  y1={40 + Math.sin(a) * 14}
                  x2={40 + Math.cos(a) * 32}
                  y2={40 + Math.sin(a) * 32}
                  stroke="#e9a800"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              );
            })}
          </svg>
        )}
      </div>

      <span
        ref={counterRef}
        style={{
          marginTop: 18,
          fontFamily: "var(--font-fredoka), sans-serif",
          fontSize: 44,
          fontWeight: 700,
          color: "var(--ink)",
          lineHeight: 1,
        }}
      >
        0%
      </span>
      <p
        ref={statusRef}
        style={{
          marginTop: 10,
          fontSize: 13,
          fontWeight: 600,
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          color: "rgba(22, 18, 14, 0.58)",
        }}
      >
        Chilling the cans
      </p>
    </div>
  );
}
