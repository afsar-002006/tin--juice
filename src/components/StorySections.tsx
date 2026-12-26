"use client";

import React, { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { BEERS, Beer } from "@/data/beers";
import { RIG, clamp01, lerp } from "@/lib/rig";
import { useStore } from "@/store/useStore";
import { Stage } from "./Stage";

/* -------------------------------------------------------------------------- */
/*                               01 DIVE IN                                   */
/* -------------------------------------------------------------------------- */
export function DiveSection() {
  const active = useStore((s) => s.active);
  const deferredActive = useDeferredValue(active);
  const beer = BEERS[deferredActive] ?? BEERS[0];

  const copyRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let rafId = 0;
    const tick = () => {
      const dive = RIG.progress.dive;
      if (copyRef.current) {
        const op = clamp01((dive - 0.35) / 0.35);
        copyRef.current.style.opacity = op.toFixed(3);
        copyRef.current.style.transform = `translateY(${((1 - op) * 28).toFixed(1)}px)`;
      }
      if (hintRef.current) {
        const hOp = clamp01(1 - dive * 3.5);
        hintRef.current.style.opacity = hOp.toFixed(3);
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <Stage
      id="dive"
      heightVh={300}
      back={
        <div
          style={{
            height: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            padding: "0 20px",
          }}
        >
          <span
            data-vstretch="true"
            className="ink-textured"
            style={{
              fontWeight: 900,
              fontSize: "clamp(110px, 24vw, 310px)",
              lineHeight: 0.84,
              color: beer.colors.accent,
              letterSpacing: "-0.03em",
            }}
          >
            DIVE
          </span>
          <span
            style={{
              fontFamily: "var(--font-fraunces), serif",
              fontStyle: "italic",
              fontWeight: 500,
              fontSize: "clamp(64px, 12vw, 175px)",
              lineHeight: 0.88,
              color: beer.colors.accent,
              marginTop: "-0.05em",
            }}
          >
            in.
          </span>
        </div>
      }
      front={
        <div
          style={{
            position: "relative",
            height: "100%",
            padding: "clamp(84px, 11vh, 110px) clamp(18px, 4vw, 54px) 36px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          <div>
            <span className="section-pill-tag">(01) DIVE IN</span>
          </div>

          <div
            ref={copyRef}
            style={{
              maxWidth: 440,
              color: "#ffffff",
              opacity: 0,
              textShadow: "0 2px 16px rgba(0, 0, 0, 0.25)",
            }}
          >
            <p
              style={{
                fontFamily: "var(--font-fraunces), serif",
                fontStyle: "italic",
                fontSize: "clamp(18px, 2vw, 24px)",
                margin: "0 0 10px",
                color: "rgba(255, 245, 232, 0.92)",
              }}
            >
              unfiltered · unpasteurised · alive —
            </p>
            <h2
              style={{
                margin: "0 0 6px",
                fontFamily: "var(--font-anybody), sans-serif",
                fontWeight: 900,
                fontSize: "clamp(34px, 4.4vw, 56px)",
                lineHeight: 0.95,
                textTransform: "uppercase",
              }}
            >
              TANK TO FRIDGE
            </h2>
            <p
              style={{
                fontFamily: "var(--font-fraunces), serif",
                fontStyle: "italic",
                fontSize: "clamp(32px, 4vw, 52px)",
                lineHeight: 1.0,
                margin: "0 0 18px",
              }}
            >
              in days, not months
            </p>
            <p style={{ margin: 0, fontSize: 15, lineHeight: 1.55, color: "rgba(255,255,255,0.88)" }}>
              We brew small, can it the day it’s ready and send it out within the week. Nothing
              filtered out, nothing cooked off. Open a can of {beer.name} and it tastes the way it
              did in our tanks.
            </p>
          </div>

          <div
            ref={hintRef}
            style={{
              alignSelf: "center",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 8,
              color: "var(--ink)",
              fontSize: 12,
              fontWeight: 600,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
            }}
          >
            <span>keep going, it&apos;s rising</span>
            <span
              style={{
                width: 2,
                height: 28,
                background: "linear-gradient(to bottom, var(--accent), transparent)",
                borderRadius: 2,
              }}
            />
          </div>
        </div>
      }
    />
  );
}

/* -------------------------------------------------------------------------- */
/*                             02 READ THE CAN                                */
/* -------------------------------------------------------------------------- */
interface ParsedWord {
  word: string;
  markIdx: number;
  isMarkEnd: boolean;
}

function tokenizeDescription(beer: Beer): ParsedWord[] {
  const tokens = beer.description.split(" ");
  const result: ParsedWord[] = tokens.map((word) => ({
    word,
    markIdx: -1,
    isMarkEnd: false,
  }));

  beer.marks.forEach((mark, mIdx) => {
    const phraseWords = mark.phrase.toLowerCase().split(" ");
    for (let i = 0; i <= result.length - phraseWords.length; i++) {
      let match = true;
      for (let j = 0; j < phraseWords.length; j++) {
        const clean = result[i + j].word.toLowerCase().replace(/[.,—]/g, "");
        if (clean !== phraseWords[j].replace(/[.,—]/g, "")) {
          match = false;
          break;
        }
      }
      if (match) {
        for (let j = 0; j < phraseWords.length; j++) {
          result[i + j].markIdx = mIdx;
          result[i + j].isMarkEnd = j === phraseWords.length - 1;
        }
        break;
      }
    }
  });
  return result;
}

export function ReadSection() {
  const active = useStore((s) => s.active);
  const deferredActive = useDeferredValue(active);
  const beer = BEERS[deferredActive] ?? BEERS[0];

  const words = useMemo(() => tokenizeDescription(beer), [beer]);
  const wordRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const scanRef = useRef<HTMLDivElement>(null);
  const fuseRef = useRef<HTMLDivElement>(null);
  const odoRef = useRef<HTMLSpanElement>(null);
  const [activeNoteIdx, setActiveNoteIdx] = useState(0);

  const wordBoxesRef = useRef<{ x: number; y: number; w: number; h: number }[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  // Measure word positions only on resize / beer change
  useEffect(() => {
    const measure = () => {
      const parent = containerRef.current;
      if (!parent) return;
      const pr = parent.getBoundingClientRect();
      wordBoxesRef.current = wordRefs.current.map((el) => {
        if (!el) return { x: 0, y: 0, w: 0, h: 0 };
        const r = el.getBoundingClientRect();
        return {
          x: r.left - pr.left,
          y: r.top - pr.top,
          w: r.width,
          h: r.height,
        };
      });
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (containerRef.current) ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, [words]);

  useEffect(() => {
    let rafId = 0;
    let lastNote = -1;

    const tick = () => {
      const r = Math.min(1, RIG.progress.read / 0.9);
      const d = clamp01((r - 0.1) / 0.76) * words.length;

      let curNote = 0;
      words.forEach((w, idx) => {
        const el = wordRefs.current[idx];
        if (!el) return;
        const lit = clamp01(d - idx);
        const cur = Math.max(0, 1 - Math.abs(d - idx - 0.5) * 0.9);
        el.style.setProperty("--lit", lit.toFixed(3));
        el.style.setProperty("--cur", cur.toFixed(3));
        if (w.markIdx >= 0 && d - idx > 0.35) {
          curNote = w.markIdx;
        }
      });

      if (curNote !== lastNote) {
        lastNote = curNote;
        setActiveNoteIdx(curNote);
      }

      // Scan line position
      const curIdx = Math.min(words.length - 1, Math.max(0, Math.floor(d)));
      const box = wordBoxesRef.current[curIdx];
      if (scanRef.current && box) {
        const frac = d - Math.floor(d);
        scanRef.current.style.transform = `translate3d(${(box.x + box.w * frac).toFixed(1)}px, ${(box.y + box.h * 0.55).toFixed(1)}px, 0)`;
        scanRef.current.style.opacity = r > 0.08 && r < 0.92 ? "1" : "0";
      }

      if (fuseRef.current) {
        fuseRef.current.style.transform = `scaleX(${clamp01((r - 0.1) / 0.76).toFixed(3)})`;
      }

      if (odoRef.current) {
        odoRef.current.textContent = String(Math.min(words.length, Math.floor(d)));
      }

      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [words]);

  const activeMark = beer.marks[activeNoteIdx] ?? beer.marks[0];

  return (
    <Stage
      id="read"
      heightVh={320}
      front={
        <div
          style={{
            position: "relative",
            height: "100%",
            padding: "clamp(84px, 10vh, 106px) clamp(18px, 4vw, 54px) 32px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            color: "#f2ece1",
          }}
        >
          <div>
            <span className="section-pill-tag section-pill-tag--dark">(02) READ THE CAN</span>
          </div>

          <div className="read-left-col">
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
              <span style={{ color: "#ff7e29", fontSize: 18 }}>↺</span>
              <span
                style={{
                  fontFamily: "var(--font-fraunces), serif",
                  fontStyle: "italic",
                  fontSize: "clamp(20px, 2.2vw, 26px)",
                  color: "#f2ece1",
                }}
              >
                turn it around —
              </span>
            </div>

            <p
              style={{
                margin: "0 0 18px",
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: "0.14em",
                textTransform: "uppercase",
                color: "rgba(242, 236, 225, 0.56)",
              }}
            >
              BACK OF THE {beer.canWord} CAN — {beer.style.toUpperCase()} — {beer.abv} ABV
            </p>

            {/* Word-by-word read description */}
            <div
              ref={containerRef}
              style={{
                position: "relative",
                fontFamily: "var(--font-fraunces), serif",
                fontSize: "clamp(20px, 2.75vw, 37px)",
                lineHeight: 1.28,
                fontWeight: 500,
              }}
            >
              <div
                ref={scanRef}
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  width: 14,
                  height: 14,
                  marginLeft: -7,
                  marginTop: -7,
                  borderRadius: 999,
                  background: "#ff9944",
                  boxShadow: "0 0 18px 6px rgba(255, 126, 41, 0.85)",
                  pointerEvents: "none",
                  opacity: 0,
                }}
              />
              {words.map((item, idx) => {
                const isMarked = item.markIdx >= 0;
                const markStyle = isMarked ? beer.marks[item.markIdx].style : null;
                return (
                  <React.Fragment key={idx}>
                    <span
                      ref={(el) => {
                        wordRefs.current[idx] = el;
                      }}
                      className={`read-word ${markStyle ? `mark-${markStyle}` : ""}`}
                    >
                      {item.word}
                      {item.isMarkEnd && (
                        <sup className="read-sup">0{item.markIdx + 1}</sup>
                      )}
                    </span>{" "}
                  </React.Fragment>
                );
              })}
            </div>

            {/* Fuse progress bar */}
            <div
              style={{
                marginTop: 22,
                height: 2,
                width: "100%",
                background: "rgba(255,255,255,0.14)",
                position: "relative",
              }}
            >
              <div
                ref={fuseRef}
                style={{
                  height: "100%",
                  width: "100%",
                  transformOrigin: "left center",
                  transform: "scaleX(0)",
                  background: "linear-gradient(90deg, #ff7e29, #ffd166)",
                }}
              />
            </div>

            {/* Odometer + Brewer's note */}
            <div
              style={{
                marginTop: 18,
                display: "flex",
                alignItems: "center",
                gap: 28,
                flexWrap: "wrap",
              }}
            >
              <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                <span
                  ref={odoRef}
                  style={{
                    fontFamily: "var(--font-anybody), sans-serif",
                    fontWeight: 900,
                    fontSize: 40,
                    lineHeight: 1,
                    color: "#f2ece1",
                  }}
                >
                  0
                </span>
                <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.1em", opacity: 0.65 }}>
                  <div>/ {words.length}</div>
                  <div>WORDS READ</div>
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 10,
                  maxWidth: 340,
                }}
              >
                <span
                  style={{
                    padding: "3px 8px",
                    borderRadius: 999,
                    background: "rgba(255, 126, 41, 0.22)",
                    color: "#ff9944",
                    fontSize: 11,
                    fontWeight: 800,
                  }}
                >
                  0{activeNoteIdx + 1}
                </span>
                <div>
                  <div
                    style={{
                      fontFamily: "var(--font-fraunces), serif",
                      fontStyle: "italic",
                      fontSize: 16,
                      color: "#f2ece1",
                    }}
                  >
                    {activeMark.phrase}
                  </div>
                  <div style={{ fontSize: 13, color: "rgba(242,236,225,0.7)" }}>
                    {activeMark.note}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div />

          <style jsx>{`
            .read-left-col {
              max-width: 540px;
            }
            .read-word {
              --lit: 0;
              --cur: 0;
              display: inline-block;
              color: rgba(242, 236, 225, calc(0.2 + var(--lit) * 0.8));
              text-shadow: 0 0 calc(var(--cur) * 18px) rgba(255, 126, 41, var(--cur));
              transition: background-color 0.2s ease;
            }
            .read-word.mark-band {
              background: linear-gradient(
                90deg,
                rgba(210, 58, 34, calc(var(--lit) * 0.9)) calc(var(--lit) * 100%),
                transparent 0
              );
              padding: 0 4px;
              border-radius: 4px;
            }
            .read-word.mark-underline {
              text-decoration: underline;
              text-decoration-style: double;
              text-decoration-color: rgba(255, 153, 68, var(--lit));
            }
            .read-word.mark-ring {
              border-bottom: 2px dashed rgba(255, 209, 102, var(--lit));
            }
            .read-sup {
              font-size: 0.44em;
              color: #ff9944;
              margin-left: 3px;
              vertical-align: super;
            }
            @media (max-width: 767px) {
              .read-left-col {
                margin-top: auto;
                background: linear-gradient(to top, rgba(12, 9, 7, 0.92) 70%, transparent);
                padding-top: 24px;
              }
            }
          `}</style>
        </div>
      }
    />
  );
}

/* -------------------------------------------------------------------------- */
/*                             03 FLAVOUR                                     */
/* -------------------------------------------------------------------------- */
function InkSplat({
  title,
  text,
  color,
  seed,
  style,
}: {
  title: string;
  text: string;
  color: string;
  seed: number;
  style?: React.CSSProperties;
}) {
  // Deterministic 220-point splat outline with 9 spikes
  const path = useMemo(() => {
    const pts: string[] = [];
    const n = 96;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      let r = 82;
      for (let s = 0; s < 9; s++) {
        const sa = ((s * 0.72 + seed * 1.1) % (Math.PI * 2));
        const d = Math.atan2(Math.sin(a - sa), Math.cos(a - sa));
        r += Math.exp(-(d * d) / 0.04) * (14 + ((s * 13 + seed) % 14));
      }
      const x = 115 + Math.cos(a) * r;
      const y = 115 + Math.sin(a) * r;
      pts.push(`${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`);
    }
    return pts.join(" ") + " Z";
  }, [seed]);

  const isDark = color === "#16120e" || color === "#4a2c1c";
  const textColor = isDark ? "#f2ece1" : "#16120e";

  return (
    <div className="splat-card" style={{ ...style, color: textColor }}>
      <svg viewBox="0 0 230 230" style={{ width: "100%", height: "100%", overflow: "visible" }}>
        <path d={path} fill={color} />
        <circle cx="24" cy="36" r="6" fill={color} />
        <circle cx="204" cy="186" r="7" fill={color} />
        <circle cx="192" cy="32" r="4" fill={color} />
        <circle cx="38" cy="196" r="5" fill={color} />
      </svg>
      <div
        style={{
          position: "absolute",
          inset: "22%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          gap: 4,
        }}
      >
        <strong
          style={{
            fontFamily: "var(--font-anybody), sans-serif",
            fontWeight: 900,
            fontSize: 13,
            letterSpacing: "0.04em",
            textTransform: "uppercase",
          }}
        >
          {title}
        </strong>
        <span style={{ fontSize: 11, lineHeight: 1.3, opacity: 0.9 }}>{text}</span>
      </div>
    </div>
  );
}

export function FlavourSection() {
  const active = useStore((s) => s.active);
  const deferredActive = useDeferredValue(active);
  const beer = BEERS[deferredActive] ?? BEERS[0];

  const backWordRef = useRef<HTMLSpanElement>(null);
  const gaugeValRef = useRef<HTMLSpanElement>(null);
  const splatRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    let rafId = 0;
    let lastGaugeTime = 0;

    const tick = (now: number) => {
      const orbit = RIG.progress.orbit;
      const burst = RIG.progress.burst;
      if (backWordRef.current) {
        const driftX = (orbit - 0.5) * -90;
        const widthAxis = 100 + orbit * 22;
        backWordRef.current.style.transform = `translateX(${driftX.toFixed(1)}px)`;
        backWordRef.current.style.setProperty("--vbase", widthAxis.toFixed(1));
      }
      splatRefs.current.forEach((el, idx) => {
        if (!el) return;
        const p = clamp01((burst - idx * 0.14) / 0.45);
        el.style.opacity = p.toFixed(3);
        el.style.transform = `scale(${(0.4 + p * 0.6).toFixed(3)})`;
      });

      if (now - lastGaugeTime > 66 && gaugeValRef.current) {
        lastGaugeTime = now;
        const wind = 1 + Math.min(2.6, Math.abs(RIG.vel) / 650);
        const val = wind * 24.4 + (Math.random() - 0.5) * 0.6;
        gaugeValRef.current.textContent = val.toFixed(1);
      }

      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <Stage
      id="tasting"
      heightVh={240}
      back={
        <div
          style={{
            height: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <span
            ref={backWordRef}
            data-vstretch="true"
            className="ink-textured"
            style={{
              fontWeight: 900,
              fontSize: "clamp(78px, 19vw, 240px)",
              lineHeight: 0.9,
              color: beer.colors.accent,
              letterSpacing: "-0.03em",
              whiteSpace: "nowrap",
            }}
          >
            FLAVOUR
          </span>
        </div>
      }
      front={
        <div
          style={{
            position: "relative",
            height: "100%",
            padding: "clamp(84px, 11vh, 110px) clamp(18px, 4vw, 54px) 28px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <span className="section-pill-tag">(03) ON THE PALATE</span>

            <div className="flavour-aside">
              <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
                <span
                  style={{
                    fontFamily: "var(--font-anybody), sans-serif",
                    fontWeight: 900,
                    fontSize: 28,
                    textTransform: "uppercase",
                  }}
                >
                  TASTES
                </span>
                <span
                  style={{
                    fontFamily: "var(--font-fraunces), serif",
                    fontStyle: "italic",
                    fontSize: 26,
                  }}
                >
                  like
                </span>
              </div>
              <p style={{ margin: "6px 0 8px", fontSize: 13, lineHeight: 1.45, opacity: 0.78 }}>
                {beer.tastingNotes.map((n) => n.title.toLowerCase()).join(", ")}. Built to be crushed
                cold, but it rewards a slow sip too.
              </p>
              <span
                style={{
                  fontFamily: "var(--font-fraunces), serif",
                  fontStyle: "italic",
                  fontSize: 17,
                  color: beer.colors.accent,
                  fontWeight: 600,
                }}
              >
                pour at {beer.serveTemp}°C →
              </span>
            </div>
          </div>

          {/* Three tasting note ink splats */}
          <div className="splats-layer">
            {beer.tastingNotes.map((note, idx) => (
              <div
                key={note.title}
                ref={(el) => {
                  splatRefs.current[idx] = el;
                }}
                className={`splat-pos-${idx}`}
                style={{ position: "relative", opacity: 0 }}
              >
                <InkSplat title={note.title} text={note.text} color={note.color} seed={idx + 1} />
              </div>
            ))}
          </div>

          {/* Wind speed gauge */}
          <div className="wind-gauge">
            <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.14em" }}>
              WIND SPEED
            </span>
            <span
              ref={gaugeValRef}
              style={{
                fontFamily: "var(--font-anybody), sans-serif",
                fontWeight: 900,
                fontSize: 38,
                color: beer.colors.accent,
                lineHeight: 1,
              }}
            >
              24.4
            </span>
            <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.14em" }}>
              {beer.windUnit}
            </span>
          </div>

          <style jsx>{`
            .flavour-aside {
              max-width: 260px;
              text-align: left;
            }
            .splats-layer {
              position: relative;
              flex: 1;
              pointer-events: none;
            }
            .splat-card {
              position: relative;
              width: 190px;
              height: 190px;
            }
            .splat-pos-0 {
              position: absolute !important;
              top: 4%;
              left: 2%;
            }
            .splat-pos-1 {
              position: absolute !important;
              bottom: 6%;
              left: 5%;
            }
            .splat-pos-2 {
              position: absolute !important;
              bottom: 8%;
              right: 2%;
            }
            .wind-gauge {
              align-self: center;
              display: flex;
              align-items: baseline;
              gap: 14px;
              padding-bottom: 6px;
              border-bottom: 2px solid var(--accent);
            }
            @media (max-width: 767px) {
              .flavour-aside,
              .wind-gauge {
                display: none;
              }
              .splats-layer {
                display: grid;
                grid-template-columns: repeat(3, 1fr);
                align-items: end;
                gap: 6px;
                padding-bottom: 12px;
              }
              .splat-pos-0,
              .splat-pos-1,
              .splat-pos-2 {
                position: relative !important;
                top: auto;
                left: auto;
                right: auto;
                bottom: auto;
              }
              .splat-card {
                width: 100%;
                height: 120px;
              }
            }
          `}</style>
        </div>
      }
    />
  );
}

/* -------------------------------------------------------------------------- */
/*                           04 SERVED ICE COLD                               */
/* -------------------------------------------------------------------------- */
export function ChillSection() {
  const active = useStore((s) => s.active);
  const deferredActive = useDeferredValue(active);
  const beer = BEERS[deferredActive] ?? BEERS[0];

  const row1Ref = useRef<HTMLDivElement>(null);
  const row2Ref = useRef<HTMLDivElement>(null);
  const tempRef = useRef<HTMLSpanElement>(null);
  const copyWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let rafId = 0;
    const tick = () => {
      const b = RIG.progress.bubbles;
      const copyOp = RIG.backdrop.chillCopy;

      if (row1Ref.current) {
        row1Ref.current.style.transform = `translateX(${(-b * 260).toFixed(1)}px)`;
      }
      if (row2Ref.current) {
        row2Ref.current.style.transform = `translateX(${(b * 260 - 180).toFixed(1)}px)`;
      }
      if (tempRef.current) {
        const temp = Math.round(lerp(24, beer.serveTemp, clamp01(RIG.progress.frost * 1.15)));
        tempRef.current.textContent = String(temp);
      }
      if (copyWrapRef.current) {
        copyWrapRef.current.style.opacity = copyOp.toFixed(3);
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [beer.serveTemp]);

  return (
    <Stage
      id="chill"
      heightVh={230}
      back={
        <div
          style={{
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            gap: 18,
            overflow: "hidden",
          }}
        >
          <div
            ref={row1Ref}
            style={{
              display: "flex",
              gap: 36,
              whiteSpace: "nowrap",
              fontSize: "clamp(64px, 11vw, 150px)",
              lineHeight: 0.9,
              color: beer.colors.accent,
            }}
          >
            {Array.from({ length: 4 }).map((_, i) => (
              <span key={i} style={{ display: "inline-flex", alignItems: "center", gap: 28 }}>
                <strong style={{ fontFamily: "var(--font-anybody)", fontWeight: 900 }}>CRACK</strong>
                <span>✦</span>
                <em style={{ fontFamily: "var(--font-fraunces)", fontStyle: "italic" }}>POUR</em>
                <span>✦</span>
                <em style={{ fontFamily: "var(--font-fraunces)", fontStyle: "italic" }}>repeat</em>
                <span>✦</span>
              </span>
            ))}
          </div>

          <div
            ref={row2Ref}
            style={{
              display: "flex",
              gap: 36,
              whiteSpace: "nowrap",
              fontSize: "clamp(64px, 11vw, 150px)",
              lineHeight: 0.9,
              color: "#ffffff",
            }}
          >
            {Array.from({ length: 4 }).map((_, i) => (
              <span key={i} style={{ display: "inline-flex", alignItems: "center", gap: 28 }}>
                <strong style={{ fontFamily: "var(--font-anybody)", fontWeight: 900 }}>ICE</strong>
                <em style={{ fontFamily: "var(--font-fraunces)", fontStyle: "italic" }}>cold</em>
                <span>✦</span>
                <strong
                  style={{
                    fontFamily: "var(--font-anybody)",
                    fontWeight: 900,
                    WebkitTextStroke: "2px #ffffff",
                    color: "transparent",
                  }}
                >
                  {beer.canWord}
                </strong>
                <span>✦</span>
              </span>
            ))}
          </div>
        </div>
      }
      front={
        <div
          ref={copyWrapRef}
          style={{
            position: "relative",
            height: "100%",
            padding: "clamp(84px, 11vh, 110px) clamp(18px, 4vw, 54px) 32px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            opacity: 0,
            color: "#ffffff",
          }}
        >
          <div>
            <span className="section-pill-tag section-pill-tag--dark">
              (04) SERVED ICE COLD
            </span>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-end",
              flexWrap: "wrap",
              gap: 20,
            }}
          >
            <div style={{ display: "flex", alignItems: "flex-start" }}>
              <span
                ref={tempRef}
                style={{
                  fontFamily: "var(--font-anybody), sans-serif",
                  fontWeight: 900,
                  fontSize: "clamp(78px, 11vw, 136px)",
                  lineHeight: 0.85,
                }}
              >
                24
              </span>
              <span
                style={{
                  fontFamily: "var(--font-anybody), sans-serif",
                  fontWeight: 800,
                  fontSize: 28,
                  color: beer.colors.accent,
                  marginLeft: 4,
                }}
              >
                °C
              </span>
            </div>

            <div style={{ maxWidth: 320 }}>
              <h3
                style={{
                  margin: 0,
                  fontFamily: "var(--font-anybody), sans-serif",
                  fontWeight: 900,
                  fontSize: "clamp(24px, 3vw, 34px)",
                  textTransform: "uppercase",
                  lineHeight: 1.0,
                }}
              >
                COLD-CONDITIONED.
              </h3>
              <p
                style={{
                  margin: "2px 0 12px",
                  fontFamily: "var(--font-fraunces), serif",
                  fontStyle: "italic",
                  fontSize: "clamp(24px, 2.8vw, 32px)",
                  lineHeight: 1.05,
                }}
              >
                Never rushed.
              </p>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5, opacity: 0.88 }}>
                Every batch rests at near-freezing for three weeks before it is canned, so it stays
                bright, crisp and fizzy from the first sip to the last.
              </p>
            </div>
          </div>
        </div>
      }
    />
  );
}

/* -------------------------------------------------------------------------- */
/*                           05 THE PERFECT POUR                              */
/* -------------------------------------------------------------------------- */
const POUR_STEPS = [
  "Tilt the glass to 45°",
  "Pour hard down the side",
  "Straighten up for the head",
];

export function PourSection() {
  const active = useStore((s) => s.active);
  const deferredActive = useDeferredValue(active);
  const beer = BEERS[deferredActive] ?? BEERS[0];

  const copyRef = useRef<HTMLDivElement>(null);
  const pourWordRef = useRef<HTMLSpanElement>(null);
  const fillBarRef = useRef<HTMLDivElement>(null);
  const fillPctRef = useRef<HTMLSpanElement>(null);
  const headCmRef = useRef<HTMLSpanElement>(null);
  const stepRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    let rafId = 0;
    const tick = () => {
      const pour = RIG.progress.pour;
      const copyOp = RIG.backdrop.pourCopy;

      if (copyRef.current) {
        copyRef.current.style.opacity = copyOp.toFixed(3);
      }

      const fillPct = Math.round(
        Math.min(100, Math.max(0, ((pour - 0.12) / 0.68) * 100))
      );
      const headCm = (Math.min(1, Math.max(0, (pour - 0.32) / 0.64)) * 1.5).toFixed(1);

      if (pourWordRef.current) {
        pourWordRef.current.style.setProperty("--vbase", String(100 + fillPct * 0.45));
      }
      if (fillBarRef.current) {
        fillBarRef.current.style.height = `${fillPct}%`;
      }
      if (fillPctRef.current) {
        fillPctRef.current.textContent = String(fillPct);
      }
      if (headCmRef.current) {
        headCmRef.current.textContent = headCm;
      }

      const activeStep = pour < 0.35 ? 0 : pour < 0.7 ? 1 : 2;
      stepRefs.current.forEach((el, idx) => {
        if (!el) return;
        el.style.opacity = idx === activeStep ? "1" : "0.45";
      });

      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <Stage
      id="pour"
      heightVh={320}
      back={
        <div
          style={{
            height: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <span
            ref={pourWordRef}
            data-vstretch="true"
            style={{
              fontWeight: 900,
              fontSize: "clamp(110px, 28vw, 380px)",
              lineHeight: 0.9,
              color: "transparent",
              WebkitTextStroke: "1.5px rgba(242, 236, 225, 0.22)",
              letterSpacing: "-0.02em",
            }}
          >
            POUR
          </span>
        </div>
      }
      front={
        <div
          ref={copyRef}
          style={{
            position: "relative",
            height: "100%",
            padding: "clamp(84px, 11vh, 110px) clamp(18px, 4vw, 54px) 44px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            color: "#f2ece1",
            opacity: 0,
          }}
        >
          <div>
            <span className="section-pill-tag section-pill-tag--dark">
              (05) THE PERFECT POUR
            </span>
          </div>

          <div className="pour-bottom-row">
            {/* Left steps */}
            <div className="pour-steps-col">
              <h2
                style={{
                  margin: 0,
                  fontFamily: "var(--font-anybody), sans-serif",
                  fontWeight: 900,
                  fontSize: "clamp(34px, 4.4vw, 56px)",
                  lineHeight: 0.95,
                  textTransform: "uppercase",
                }}
              >
                POUR IT LIKE
              </h2>
              <p
                style={{
                  margin: "0 0 26px",
                  fontFamily: "var(--font-fraunces), serif",
                  fontStyle: "italic",
                  fontSize: "clamp(34px, 4.4vw, 54px)",
                  lineHeight: 1.0,
                }}
              >
                you mean it
              </p>

              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                {POUR_STEPS.map((step, idx) => (
                  <div
                    key={step}
                    ref={(el) => {
                      stepRefs.current[idx] = el;
                    }}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 16,
                      paddingBottom: 10,
                      borderBottom: "1px solid rgba(255,255,255,0.16)",
                      transition: "opacity 0.25s ease",
                    }}
                  >
                    <span
                      style={{
                        fontSize: 12,
                        fontWeight: 700,
                        color: beer.colors.accent,
                      }}
                    >
                      0{idx + 1}
                    </span>
                    <span style={{ fontSize: 15, fontWeight: 500 }}>{step}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Right vertical fill meter */}
            <div className="pour-meter-col">
              <div
                style={{
                  width: 10,
                  height: 150,
                  borderRadius: 999,
                  background: "rgba(255,255,255,0.16)",
                  overflow: "hidden",
                  display: "flex",
                  alignItems: "flex-end",
                }}
              >
                <div
                  ref={fillBarRef}
                  style={{
                    width: "100%",
                    height: "0%",
                    background: beer.colors.accent,
                    borderRadius: 999,
                  }}
                />
              </div>

              <div>
                <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.14em", opacity: 0.7 }}>
                  FILL
                </div>
                <div style={{ display: "flex", alignItems: "baseline", gap: 4 }}>
                  <span
                    ref={fillPctRef}
                    style={{
                      fontFamily: "var(--font-anybody), sans-serif",
                      fontWeight: 900,
                      fontSize: 44,
                      lineHeight: 1,
                    }}
                  >
                    0
                  </span>
                  <span style={{ fontSize: 14, opacity: 0.75 }}>%</span>
                </div>

                <div
                  style={{
                    marginTop: 12,
                    fontSize: 10,
                    fontWeight: 700,
                    letterSpacing: "0.14em",
                    opacity: 0.7,
                  }}
                >
                  HEAD
                </div>
                <div style={{ display: "flex", alignItems: "baseline", gap: 4 }}>
                  <span
                    ref={headCmRef}
                    style={{
                      fontFamily: "var(--font-anybody), sans-serif",
                      fontWeight: 900,
                      fontSize: 44,
                      lineHeight: 1,
                    }}
                  >
                    0.0
                  </span>
                  <span style={{ fontSize: 14, opacity: 0.75 }}>cm</span>
                </div>

                <p
                  className="pour-hand-note"
                  style={{
                    margin: "12px 0 0",
                    fontFamily: "var(--font-fraunces), serif",
                    fontStyle: "italic",
                    fontSize: 18,
                    color: "rgba(255, 240, 220, 0.92)",
                  }}
                >
                  {beer.pourNote}
                </p>
              </div>
            </div>
          </div>

          <style jsx>{`
            .pour-bottom-row {
              display: flex;
              justify-content: space-between;
              align-items: flex-end;
              flex-wrap: wrap;
              gap: 24px;
            }
            .pour-steps-col {
              max-width: 420px;
            }
            .pour-meter-col {
              display: flex;
              align-items: flex-end;
              gap: 22px;
            }
            @media (max-width: 767px) {
              .pour-bottom-row {
                flex-wrap: nowrap;
                align-items: flex-end;
                gap: 14px;
              }
              .pour-steps-col {
                flex: 1;
                min-width: 0;
              }
              .pour-meter-col {
                gap: 10px;
                flex-shrink: 0;
              }
              .pour-hand-note {
                display: none;
              }
            }
          `}</style>
        </div>
      }
    />
  );
}
