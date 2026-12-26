"use client";

import React, { useEffect, useRef } from "react";
import { BEERS, formatINR } from "@/data/beers";
import { measureCardBoxes } from "@/lib/director";
import { flyToCart } from "@/lib/flyToCart";
import { useStore } from "@/store/useStore";

export function RangeSection() {
  const hoveredCard = useStore((s) => s.hoveredCard);
  const openCard = useStore((s) => s.openCard);
  const setHoveredCard = useStore((s) => s.setHoveredCard);
  const tapCard = useStore((s) => s.tapCard);
  const closeCard = useStore((s) => s.closeCard);

  const gridRef = useRef<HTMLDivElement>(null);
  const plusRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const slotRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Re-measure card slots on resize or layout shifts
  useEffect(() => {
    const el = gridRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => measureCardBoxes());
    ro.observe(el);
    measureCardBoxes();
    return () => ro.disconnect();
  }, []);

  // Close open card on Escape or scrolling away
  useEffect(() => {
    if (openCard === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeCard();
    };
    const onScroll = () => {
      if (!gridRef.current) return;
      const r = gridRef.current.getBoundingClientRect();
      if (r.bottom < 80 || r.top > window.innerHeight - 80) {
        closeCard();
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll);
    };
  }, [openCard, closeCard]);

  return (
    <section
      id="range"
      data-stage="range"
      style={{
        position: "relative",
        minHeight: "100svh",
        zIndex: 15,
        padding: "clamp(88px, 11vh, 116px) clamp(14px, 3.2vw, 40px) 48px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        backgroundColor: "var(--paper)",
      }}
    >
      {/* Heading */}
      <div style={{ textAlign: "center", marginBottom: "clamp(16px, 2.5vh, 28px)" }}>
        <span className="section-pill-tag">(06) THE RANGE</span>
        <h2
          style={{
            margin: "12px 0 4px",
            display: "flex",
            alignItems: "baseline",
            justifyContent: "center",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <span
            data-vstretch="true"
            style={{
              fontWeight: 900,
              fontSize: "clamp(38px, 6vw, 72px)",
              lineHeight: 0.95,
              color: "var(--ink)",
              textTransform: "uppercase",
            }}
          >
            THE
          </span>
          <span
            style={{
              fontFamily: "var(--font-fraunces), serif",
              fontStyle: "italic",
              fontSize: "clamp(38px, 6vw, 72px)",
              lineHeight: 0.95,
              color: "var(--ink)",
            }}
          >
            line-up
          </span>
        </h2>
        <p
          style={{
            margin: 0,
            fontFamily: "var(--font-fraunces), serif",
            fontStyle: "italic",
            fontSize: "clamp(14px, 1.5vw, 18px)",
            color: "rgba(22, 18, 14, 0.72)",
          }}
        >
          Six cans. One brewery. Zero filler.
        </p>
      </div>

      {/* Six cards */}
      <div ref={gridRef} className="range-grid">
        {BEERS.map((beer, i) => {
          const isHov = hoveredCard === i;
          const isOpen = openCard === i;
          const isDimmed = openCard !== null && !isOpen;
          const isGold = beer.id === "golden-hour";

          return (
            <div
              key={beer.id}
              role="button"
              tabIndex={0}
              aria-expanded={isOpen}
              aria-label={`${beer.name} — ${beer.style}`}
              onMouseEnter={() => setHoveredCard(i)}
              onMouseLeave={() => setHoveredCard(null)}
              onClick={() => tapCard(i)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  tapCard(i);
                }
              }}
              className={`range-card ${isHov ? "is-hovered" : ""} ${isOpen ? "is-open" : ""} ${
                isDimmed ? "is-dimmed" : ""
              }`}
              style={{
                background: `radial-gradient(circle at 50% 48%, color-mix(in srgb, ${beer.colors.accent} 40%, #ffffff) 0%, ${beer.colors.deep} 115%)`,
                color: isGold ? "#16120e" : "#ffffff",
              }}
            >
              {/* Dashed inner frame */}
              <div className="range-card-frame" />

              {/* Top name / Open stats */}
              {!isOpen ? (
                <div className="range-card-top">
                  <span className="range-card-name">{beer.canWord}</span>
                </div>
              ) : (
                <div className="range-card-stats">
                  <div>
                    <small>ABV</small>
                    <strong>{beer.abv}</strong>
                  </div>
                  <div>
                    <small>IBU</small>
                    <strong>{beer.ibu}</strong>
                  </div>
                  <div>
                    <small>SERVE</small>
                    <strong>{beer.serveTemp}°C</strong>
                  </div>
                </div>
              )}

              {/* Middle reserved slot where 3D can lands */}
              <div
                ref={(el) => {
                  slotRefs.current[i] = el;
                }}
                data-can-slot={i}
                className="range-can-slot"
              />

              {/* Bottom price & action */}
              {!isOpen ? (
                <div className="range-card-bottom">
                  <span className="range-card-price">{formatINR(beer.price)}</span>
                  <button
                    ref={(el) => {
                      plusRefs.current[i] = el;
                    }}
                    type="button"
                    aria-label={`Add ${beer.name} to cart`}
                    className="range-plus-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      flyToCart(slotRefs.current[i] || plusRefs.current[i], beer);
                    }}
                  >
                    +
                  </button>
                </div>
              ) : (
                <div className="range-card-open-footer">
                  <button
                    type="button"
                    className="range-open-add"
                    onClick={(e) => {
                      e.stopPropagation();
                      flyToCart(slotRefs.current[i], beer);
                    }}
                  >
                    Add · {formatINR(beer.price)}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <style jsx>{`
        .range-grid {
          display: grid;
          grid-template-columns: repeat(6, minmax(0, 1fr));
          gap: clamp(10px, 1.4vw, 18px);
          max-width: 1360px;
          width: 100%;
          margin: 0 auto;
        }
        .range-card {
          position: relative;
          aspect-ratio: 2 / 3;
          border-radius: 18px;
          padding: 16px 14px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          cursor: pointer;
          user-select: none;
          box-shadow: 0 14px 30px rgba(22, 18, 14, 0.14);
          transition: transform 0.45s var(--ease-out-expo), opacity 0.35s ease,
            box-shadow 0.45s var(--ease-out-expo);
          overflow: visible;
        }
        .range-card.is-hovered {
          transform: translateY(-10px);
          box-shadow: 0 24px 44px rgba(22, 18, 14, 0.24);
        }
        .range-card.is-open {
          transform: translateY(-12px) scale(1.03);
          box-shadow: 0 28px 52px rgba(22, 18, 14, 0.32);
          z-index: 4;
        }
        .range-card.is-dimmed {
          opacity: 0.45;
        }
        .range-card-frame {
          position: absolute;
          inset: 7px;
          border-radius: 12px;
          border: 1px dashed rgba(255, 255, 255, 0.36);
          pointer-events: none;
        }
        .range-card-top {
          text-align: center;
          position: relative;
          z-index: 1;
        }
        .range-card-name {
          font-family: var(--font-anybody), sans-serif;
          font-weight: 900;
          font-size: clamp(16px, 1.8vw, 24px);
          letter-spacing: -0.01em;
          opacity: 0.9;
        }
        .range-card-stats {
          display: flex;
          justify-content: space-between;
          text-align: center;
          font-size: 11px;
        }
        .range-card-stats small {
          display: block;
          font-size: 9px;
          opacity: 0.72;
          letter-spacing: 0.08em;
        }
        .range-card-stats strong {
          font-family: var(--font-anybody), sans-serif;
          font-size: 15px;
          font-weight: 900;
        }
        .range-can-slot {
          flex: 1;
          width: 100%;
          min-height: 110px;
          margin: 6px 0;
        }
        .range-card-bottom {
          display: flex;
          align-items: center;
          justify-content: space-between;
          position: relative;
          z-index: 2;
        }
        .range-card-price {
          font-weight: 700;
          font-size: 15px;
          opacity: 0.9;
        }
        .range-plus-btn {
          width: 34px;
          height: 34px;
          border-radius: 999px;
          border: 1px solid rgba(255, 255, 255, 0.45);
          background: rgba(22, 18, 14, 0.25);
          color: inherit;
          font-size: 18px;
          line-height: 1;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: transform 0.2s ease, background 0.2s ease;
        }
        .range-plus-btn:hover {
          transform: scale(1.1);
          background: rgba(22, 18, 14, 0.55);
        }
        .range-card-open-footer {
          display: flex;
          justify-content: center;
          position: relative;
          z-index: 2;
        }
        .range-open-add {
          border: none;
          border-radius: 999px;
          padding: 9px 18px;
          background: #16120e;
          color: #ffffff;
          font-size: 12px;
          font-weight: 800;
          cursor: pointer;
        }
        @media (max-width: 1024px) {
          .range-grid {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }
        }
        @media (max-width: 767px) {
          .range-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 10px;
          }
          .range-card {
            aspect-ratio: auto;
            height: 142px;
            display: grid;
            grid-template-columns: 74px 1fr;
            grid-template-rows: auto 1fr;
            padding: 10px;
            align-items: center;
          }
          .range-can-slot {
            grid-row: 1 / 3;
            grid-column: 1;
            min-height: 112px;
            height: 112px;
            margin: 0;
          }
          .range-card-top,
          .range-card-stats {
            grid-column: 2;
            text-align: left;
            padding-left: 8px;
          }
          .range-card-bottom,
          .range-card-open-footer {
            grid-column: 2;
            padding-left: 8px;
            align-self: end;
          }
          .range-card-name {
            font-size: 15px;
          }
        }
      `}</style>
    </section>
  );
}
