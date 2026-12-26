"use client";

import React, { useEffect, useRef } from "react";
import { RIG } from "@/lib/rig";

export function FixedBackdrops() {
  const darkRef = useRef<HTMLDivElement>(null);
  const chillRef = useRef<HTMLDivElement>(null);
  const taproomRef = useRef<HTMLDivElement>(null);
  const counterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let rafId = 0;
    const tick = () => {
      if (darkRef.current) {
        const op = RIG.backdrop.dark;
        darkRef.current.style.opacity = op.toFixed(3);
        darkRef.current.style.visibility = op > 0.005 ? "visible" : "hidden";
      }
      if (chillRef.current) {
        const clip = RIG.backdrop.chillClip;
        chillRef.current.style.clipPath = `circle(${clip.toFixed(2)}% at 50% 50%)`;
        chillRef.current.style.visibility = clip > 0.2 ? "visible" : "hidden";
      }
      if (taproomRef.current) {
        const op = RIG.backdrop.taproom;
        taproomRef.current.style.opacity = op.toFixed(3);
        taproomRef.current.style.visibility = op > 0.005 ? "visible" : "hidden";
      }
      if (counterRef.current) {
        counterRef.current.style.transform = `translateY(${(RIG.backdrop.counterY * 100).toFixed(2)}%)`;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 5,
        pointerEvents: "none",
        overflow: "hidden",
      }}
    >
      {/* 02 Dark Spotlight Room */}
      <div
        ref={darkRef}
        style={{
          position: "absolute",
          inset: 0,
          opacity: 0,
          visibility: "hidden",
          background:
            "radial-gradient(circle at 73% 50%, rgba(255, 118, 28, 0.34) 0%, rgba(72, 26, 6, 0.48) 28%, #0c0907 62%)",
        }}
      >
        {/* Horizontal beam */}
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: "50%",
            height: 160,
            transform: "translateY(-50%)",
            background:
              "linear-gradient(90deg, transparent 0%, rgba(255,140,40,0.06) 45%, rgba(255,140,40,0.16) 72%, transparent 96%)",
            filter: "blur(24px)",
          }}
        />
      </div>

      {/* 04 Ice Cold Room */}
      <div
        ref={chillRef}
        style={{
          position: "absolute",
          inset: 0,
          clipPath: "circle(0% at 50% 50%)",
          visibility: "hidden",
          background:
            "radial-gradient(circle at 50% 45%, #84add3 0%, #5b89b8 55%, #3d6896 100%)",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            backgroundImage:
              "radial-gradient(rgba(255,255,255,0.28) 1px, transparent 1px), radial-gradient(rgba(255,255,255,0.18) 1.5px, transparent 1.5px)",
            backgroundSize: "46px 46px, 78px 78px",
            backgroundPosition: "0 0, 22px 35px",
            opacity: 0.65,
          }}
        />
      </div>

      {/* 05 Warm Taproom */}
      <div
        ref={taproomRef}
        style={{
          position: "absolute",
          inset: 0,
          opacity: 0,
          visibility: "hidden",
          background:
            "radial-gradient(circle at 65% 48%, color-mix(in srgb, var(--accent) 48%, #4d220a) 0%, #3a1707 48%, #1a0b04 100%)",
        }}
      >
        {/* Slanted window-light stripes */}
        <div
          style={{
            position: "absolute",
            inset: "-20%",
            background:
              "repeating-linear-gradient(122deg, transparent 0px, transparent 90px, rgba(255, 220, 175, 0.055) 90px, rgba(255, 220, 175, 0.055) 145px)",
          }}
        />
        {/* Bar light bokeh */}
        <div
          style={{
            position: "absolute",
            top: "14%",
            left: "36%",
            width: 90,
            height: 90,
            borderRadius: 999,
            background: "rgba(255, 210, 150, 0.16)",
            filter: "blur(8px)",
          }}
        />
        <div
          style={{
            position: "absolute",
            top: "24%",
            left: "78%",
            width: 120,
            height: 120,
            borderRadius: 999,
            background: "rgba(255, 190, 130, 0.14)",
            filter: "blur(10px)",
          }}
        />

        {/* Polished wood counter */}
        <div
          ref={counterRef}
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            height: "15vh",
            background:
              "linear-gradient(180deg, #874720 0%, #5c2d12 14%, #3c1b09 100%)",
            borderTop: "2px solid rgba(255, 212, 165, 0.3)",
            boxShadow: "0 -14px 40px rgba(0, 0, 0, 0.45)",
            transform: "translateY(100%)",
          }}
        />
      </div>
    </div>
  );
}
