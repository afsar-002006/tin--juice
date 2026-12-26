"use client";

import React, { useEffect, useRef } from "react";
import { RIG, clamp, damp } from "@/lib/rig";

interface CanLogoSVGProps {
  accentColor?: string;
  size?: number;
  live?: boolean;
  liquidLevel?: number; // 0 (empty) to 1 (full)
  tiltRad?: number;
  kickTrigger?: number;
  tabAngle?: number;
  showLetters?: boolean;
  pourHeight?: number; // 0..1
  bandScale?: number;
  lidScale?: number;
  outlineProgress?: number;
  className?: string;
}

const BUBBLE_SEEDS = [
  { x: 26, r: 2.1, speed: 22, phase: 0.2 },
  { x: 38, r: 1.6, speed: 30, phase: 1.1 },
  { x: 48, r: 2.5, speed: 18, phase: 2.0 },
  { x: 60, r: 1.8, speed: 26, phase: 0.7 },
  { x: 72, r: 2.2, speed: 21, phase: 2.9 },
  { x: 32, r: 1.4, speed: 35, phase: 1.8 },
  { x: 54, r: 2.0, speed: 24, phase: 3.4 },
  { x: 66, r: 1.5, speed: 33, phase: 2.5 },
  { x: 43, r: 1.9, speed: 28, phase: 0.4 },
];

export function CanLogoSVG({
  accentColor = "var(--accent)",
  size = 44,
  live = true,
  liquidLevel = 0.68,
  tiltRad = 0,
  kickTrigger = 0,
  tabAngle = 0,
  showLetters = true,
  pourHeight = 1,
  bandScale = 1,
  lidScale = 1,
  outlineProgress = 1,
  className = "",
}: CanLogoSVGProps) {
  const pathARef = useRef<SVGPathElement>(null);
  const pathBRef = useRef<SVGPathElement>(null);
  const bubbleRefs = useRef<(SVGCircleElement | null)[]>([]);
  const simRef = useRef({
    slope: 0,
    slopeVel: 0,
    kick: 0,
    level: liquidLevel * 72,
    phase: 0,
    bubbleY: BUBBLE_SEEDS.map((_, i) => 112 - i * 8),
  });

  useEffect(() => {
    if (kickTrigger > 0) {
      simRef.current.kick += 5.5;
      simRef.current.slopeVel += (Math.random() > 0.5 ? 1 : -1) * 1.4;
    }
  }, [kickTrigger]);

  useEffect(() => {
    if (!live) return;
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const s = simRef.current;
      s.phase += dt;

      const targetSlope =
        Math.tan(-tiltRad) * 28 + clamp(RIG.vel * -0.00006 * 40, -9, 9);
      s.slopeVel += (targetSlope - s.slope) * 70 * dt - s.slopeVel * 6 * dt;
      s.slope += s.slopeVel * dt;
      s.kick *= Math.exp(-2.2 * dt);

      const amp = 2.6 + s.kick + Math.min(9, Math.abs(s.slopeVel) * 0.45);
      const targetLevelY = 114 - clamp(liquidLevel, 0, 1) * 68;
      s.level = damp(s.level, targetLevelY, 5, dt);

      const makeWavePath = (freq: number, phaseSign: number, ampScale: number) => {
        let d = `M 14 126 L 14 `;
        for (let x = 14; x <= 86; x += 6) {
          const nx = (x - 50) / 36;
          const y =
            s.level +
            s.slope * nx +
            amp * ampScale * Math.sin(nx * freq + phaseSign * s.phase * 2.3);
          d += `${x === 14 ? "" : "L "}${x.toFixed(1)} ${y.toFixed(1)} `;
        }
        d += `L 86 126 Z`;
        return d;
      };

      if (pathARef.current) {
        pathARef.current.setAttribute("d", makeWavePath(3.6, 1, 1));
      }
      if (pathBRef.current) {
        pathBRef.current.setAttribute("d", makeWavePath(4.8, -1, 0.6));
      }

      BUBBLE_SEEDS.forEach((b, idx) => {
        s.bubbleY[idx] -= b.speed * dt;
        if (s.bubbleY[idx] < s.level + 4) {
          s.bubbleY[idx] = 114;
        }
        const el = bubbleRefs.current[idx];
        if (el) {
          const bx = b.x + Math.sin(s.phase * 3 + b.phase) * 2.2;
          const distFromTop = Math.max(0, s.bubbleY[idx] - s.level);
          const op = clamp(distFromTop / 18, 0, 0.85) * (liquidLevel > 0.05 ? 1 : 0);
          el.setAttribute("cx", bx.toFixed(1));
          el.setAttribute("cy", s.bubbleY[idx].toFixed(1));
          el.setAttribute("opacity", op.toFixed(2));
        }
      });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [live, liquidLevel, tiltRad]);

  const clipId = React.useId();

  return (
    <svg
      width={size}
      height={Math.round(size * 1.32)}
      viewBox="0 0 100 132"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <clipPath id={clipId}>
          <path d="M22 24 L78 24 L84 36 L84 114 Q84 122 76 122 L24 122 Q16 122 16 114 L16 36 Z" />
        </clipPath>
      </defs>

      {/* Pull-tab */}
      <g
        transform={`translate(54, 18) rotate(${tabAngle})`}
        style={{ transformOrigin: "54px 18px" }}
      >
        <rect x="-8" y="-8" width="16" height="8" rx="4" fill="#d0d4d8" stroke="#16120e" strokeWidth="2.5" />
      </g>

      {/* Paper-white base inside can */}
      <g clipPath={`url(#${clipId})`}>
        <rect x="14" y="20" width="72" height="106" fill="#f2ece1" />
        {/* Brand colour pour from top */}
        <rect
          x="14"
          y="22"
          width="72"
          height={102 * clamp(pourHeight, 0, 1)}
          fill={accentColor}
          opacity="0.95"
        />
        {/* Wavy cream-gold liquid layers */}
        <path
          ref={pathBRef}
          d="M14 126 L14 64 L86 64 L86 126 Z"
          fill="#f4d27c"
          opacity="0.7"
        />
        <path
          ref={pathARef}
          d="M14 126 L14 68 L86 68 L86 126 Z"
          fill="#f7e2a8"
          opacity="0.92"
        />
        {/* Rising bubbles */}
        {BUBBLE_SEEDS.map((b, i) => (
          <circle
            key={i}
            ref={(el) => {
              bubbleRefs.current[i] = el;
            }}
            cx={b.x}
            cy={100 - i * 5}
            r={b.r}
            fill="#ffffff"
            opacity="0.75"
          />
        ))}
        {/* Shine bar */}
        <rect x="22" y="34" width="6" height="80" rx="3" fill="#ffffff" opacity="0.34" />
      </g>

      {/* Bottom band */}
      <g transform={`translate(50, 118) scale(${bandScale}) translate(-50, -118)`}>
        <rect x="18" y="114" width="64" height="8" rx="3" fill="#d0d4d8" stroke="#16120e" strokeWidth="2.5" />
      </g>

      {/* Lid strip */}
      <g transform={`translate(50, 22) scale(${lidScale}) translate(-50, -22)`}>
        <rect x="20" y="18" width="60" height="8" rx="4" fill="#e2e6ea" stroke="#16120e" strokeWidth="2.5" />
        {/* Opening slot */}
        <path d="M36 22 Q50 19 64 22" stroke="#16120e" strokeWidth="2" strokeLinecap="round" />
      </g>

      {/* Can outline */}
      <path
        d="M22 24 L78 24 L84 36 L84 114 Q84 122 76 122 L24 122 Q16 122 16 114 L16 36 Z"
        stroke="#16120e"
        strokeWidth="3.2"
        strokeLinejoin="round"
        pathLength={100}
        strokeDasharray="100"
        strokeDashoffset={100 * (1 - clamp(outlineProgress, 0, 1))}
      />

      {/* Sticker wordmark: Kiln over house */}
      {showLetters && (
        <g fontFamily="var(--font-fredoka), sans-serif" textAnchor="middle" fontWeight="700">
          <text
            x="50"
            y="66"
            fontSize="24"
            stroke="#f2ece1"
            strokeWidth="6.5"
            strokeLinejoin="round"
            paintOrder="stroke"
            fill={accentColor}
          >
            Kiln
          </text>
          <text
            x="50"
            y="88"
            fontSize="17"
            stroke="#f2ece1"
            strokeWidth="5.5"
            strokeLinejoin="round"
            paintOrder="stroke"
            fill="#e9a800"
          >
            house
          </text>
        </g>
      )}
    </svg>
  );
}
