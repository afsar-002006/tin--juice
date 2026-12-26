"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { RIG, VIEW } from "@/lib/rig";
import { scrollToTarget, startSmoothScroll, stopSmoothScroll } from "@/lib/scroll";
import { totalCartCount, useStore } from "@/store/useStore";
import { CanLogoSVG } from "./CanLogoSVG";

const NAV_LINKS = [
  { id: "hero", label: "Beers", num: "01", target: "#hero" },
  { id: "dive", label: "Dive in", num: "02", target: "#dive" },
  { id: "tasting", label: "Flavour", num: "03", target: "#tasting" },
  { id: "range", label: "Shop", num: "04", target: "#range" },
];

export function Navbar() {
  const active = useStore((s) => s.active);
  const entered = useStore((s) => s.entered);
  const cart = useStore((s) => s.cart);
  const showToast = useStore((s) => s.showToast);

  const count = totalCartCount(cart);

  const [currentLink, setCurrentLink] = useState("hero");
  const [darkMood, setDarkMood] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [kick, setKick] = useState(0);

  const pillRef = useRef<HTMLDivElement>(null);
  const linkRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const badgeRef = useRef<HTMLSpanElement>(null);
  const cartPillRef = useRef<HTMLButtonElement>(null);
  const wordmarkRef = useRef<HTMLSpanElement>(null);
  const prevCount = useRef(count);

  // Kick liquid when beer or cart changes
  useEffect(() => {
    setKick((k) => k + 1);
  }, [active]);

  useEffect(() => {
    if (count > prevCount.current) {
      setKick((k) => k + 1);
      if (badgeRef.current) {
        gsap.fromTo(
          badgeRef.current,
          { scale: 1.6 },
          { scale: 1, duration: 0.55, ease: "elastic.out(1, 0.4)" }
        );
      }
      if (cartPillRef.current) {
        gsap.fromTo(
          cartPillRef.current,
          { scaleX: 1.08, scaleY: 0.9 },
          { scaleX: 1, scaleY: 1, duration: 0.55, ease: "elastic.out(1, 0.5)" }
        );
      }
    }
    prevCount.current = count;
  }, [count]);

  // Reveal wordmark when preloader gate opens
  useEffect(() => {
    if (!entered || !wordmarkRef.current) return;
    gsap.fromTo(
      wordmarkRef.current,
      { opacity: 0, x: -14, clipPath: "inset(0 100% 0 0)" },
      { opacity: 1, x: 0, clipPath: "inset(0 0% 0 0)", duration: 0.9, delay: 0.25, ease: "expo.out" }
    );
  }, [entered]);

  // Check current link & dark mood every frame using cached VIEW & RIG.sectionTops
  useEffect(() => {
    let rafId = 0;
    let lastLink = "hero";
    let lastDark = false;

    const tick = () => {
      const checkY = VIEW.y + VIEW.height * 0.45;
      let matched = "hero";
      for (const sec of RIG.sectionTops) {
        if (sec.top <= checkY) {
          matched = sec.id;
        }
      }
      if (matched !== lastLink) {
        lastLink = matched;
        setCurrentLink(matched);
      }

      const isDark =
        RIG.backdrop.dark > 0.35 ||
        RIG.backdrop.taproom > 0.4 ||
        VIEW.y > RIG.rangeEnd - VIEW.height * 0.25;
      if (isDark !== lastDark) {
        lastDark = isDark;
        setDarkMood(isDark);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // Move active link pill
  useEffect(() => {
    const idx = NAV_LINKS.findIndex((l) => l.id === currentLink);
    const btn = linkRefs.current[idx];
    const pill = pillRef.current;
    if (!btn || !pill) return;
    gsap.to(pill, {
      x: btn.offsetLeft,
      width: btn.offsetWidth,
      duration: 0.7,
      ease: "expo.out",
    });
  }, [currentLink]);

  // Mobile menu scroll lock
  useEffect(() => {
    if (mobileOpen) stopSmoothScroll();
    else if (entered) startSmoothScroll();
  }, [mobileOpen, entered]);

  const handleNavClick = (target: string) => {
    setMobileOpen(false);
    scrollToTarget(target);
  };

  return (
    <>
      <header
        style={{
          position: "fixed",
          top: 10,
          left: "50%",
          transform: "translateX(-50%)",
          width: "min(980px, calc(100vw - 20px))",
          height: 60,
          zIndex: 80,
          pointerEvents: "none",
        }}
      >
        <nav
          aria-label="Primary"
          style={{
            pointerEvents: "auto",
            height: "100%",
            width: "100%",
            borderRadius: 999,
            padding: "0 10px 0 14px",
            display: "grid",
            gridTemplateColumns: "auto 1fr auto",
            alignItems: "center",
            gap: 12,
            backdropFilter: "blur(18px)",
            WebkitBackdropFilter: "blur(18px)",
            background: darkMood
              ? "linear-gradient(90deg, rgba(22,18,14,0.82) 0%, color-mix(in srgb, var(--accent) 26%, rgba(22,18,14,0.82)) 100%)"
              : "linear-gradient(90deg, rgba(242,236,225,0.88) 0%, color-mix(in srgb, var(--accent) 18%, rgba(242,236,225,0.88)) 100%)",
            border: darkMood
              ? "1px solid rgba(255,255,255,0.16)"
              : "1px solid rgba(22,18,14,0.1)",
            boxShadow: "0 10px 30px rgba(22, 18, 14, 0.12)",
            color: darkMood ? "#f2ece1" : "#16120e",
            transition: "background 0.45s ease, color 0.35s ease, border-color 0.35s ease",
          }}
        >
          {/* Logo slot + wordmark */}
          <button
            onClick={() => handleNavClick("#hero")}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: "none",
              border: "none",
              padding: 0,
              cursor: "pointer",
              color: "inherit",
            }}
            aria-label="Kilnhouse Home"
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 34, height: 44 }}>
              <CanLogoSVG size={32} kickTrigger={kick} live />
            </div>
            <span
              ref={wordmarkRef}
              style={{
                fontFamily: "var(--font-fredoka), sans-serif",
                fontWeight: 700,
                fontSize: 19,
                letterSpacing: "0.02em",
                color: darkMood ? "#f2ece1" : "var(--accent)",
              }}
            >
              KILNHOUSE
            </span>
          </button>

          {/* Center links (desktop) */}
          <div className="nav-links-desktop">
            <div ref={pillRef} className="nav-active-pill" />
            {NAV_LINKS.map((link, idx) => (
              <button
                key={link.id}
                ref={(el) => {
                  linkRefs.current[idx] = el;
                }}
                onClick={() => handleNavClick(link.target)}
                className={`nav-link-btn ${currentLink === link.id ? "is-active" : ""}`}
              >
                {link.label}
              </button>
            ))}
          </div>

          {/* Right: Cart pill + Mobile Burger */}
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <button
              ref={cartPillRef}
              id="nav-cart-pill"
              onClick={() => {
                if (count === 0) {
                  showToast("Your cart is empty — pick a beer or build a 6-pack!");
                } else {
                  showToast(`Cart has ${count} ${count === 1 ? "can" : "cans"} ready for checkout.`);
                }
              }}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 10,
                height: 42,
                padding: "0 8px 0 16px",
                borderRadius: 999,
                border: "none",
                background: "var(--accent)",
                color: "#ffffff",
                fontWeight: 700,
                fontSize: 14,
                cursor: "pointer",
              }}
            >
              <span>Cart</span>
              <span
                ref={badgeRef}
                id="nav-cart-badge"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  minWidth: 28,
                  height: 28,
                  borderRadius: 999,
                  background: "#ffffff",
                  color: "#16120e",
                  fontSize: 13,
                  fontWeight: 800,
                  padding: "0 6px",
                }}
              >
                {count}
              </span>
            </button>

            <button
              className="nav-burger-btn"
              onClick={() => setMobileOpen((o) => !o)}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
            >
              <span className={`burger-line top ${mobileOpen ? "open" : ""}`} />
              <span className={`burger-line bot ${mobileOpen ? "open" : ""}`} />
            </button>
          </div>
        </nav>
      </header>

      {/* Mobile full-screen ink menu */}
      <div
        className={`mobile-menu-overlay ${mobileOpen ? "open" : ""}`}
        aria-hidden={!mobileOpen}
      >
        <div className="mobile-menu-inner">
          {NAV_LINKS.map((link, idx) => (
            <button
              key={link.id}
              onClick={() => handleNavClick(link.target)}
              className="mobile-menu-item"
              style={{ transitionDelay: `${0.08 + idx * 0.05}s` }}
            >
              <span className="mobile-menu-num">{link.num}</span>
              <span className="mobile-menu-label">{link.label}</span>
            </button>
          ))}
        </div>
      </div>

      <style jsx>{`
        .nav-links-desktop {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 4px;
          justify-self: center;
        }
        .nav-active-pill {
          position: absolute;
          left: 0;
          top: 50%;
          transform: translateY(-50%);
          height: 36px;
          border-radius: 999px;
          background: var(--accent);
          z-index: 0;
          pointer-events: none;
        }
        .nav-link-btn {
          position: relative;
          z-index: 1;
          background: none;
          border: none;
          padding: 8px 16px;
          font-size: 14px;
          font-weight: 600;
          color: inherit;
          cursor: pointer;
          border-radius: 999px;
          transition: color 0.25s ease;
        }
        .nav-link-btn.is-active {
          color: #ffffff;
        }
        .nav-burger-btn {
          display: none;
          width: 42px;
          height: 42px;
          border-radius: 999px;
          border: 1px solid currentColor;
          background: transparent;
          color: inherit;
          position: relative;
          cursor: pointer;
          align-items: center;
          justify-content: center;
        }
        .burger-line {
          position: absolute;
          width: 16px;
          height: 2px;
          background: currentColor;
          border-radius: 2px;
          transition: transform 0.35s var(--ease-out-expo);
        }
        .burger-line.top {
          transform: translateY(-3.5px);
        }
        .burger-line.bot {
          transform: translateY(3.5px);
        }
        .burger-line.top.open {
          transform: rotate(45deg);
        }
        .burger-line.bot.open {
          transform: rotate(-45deg);
        }
        .mobile-menu-overlay {
          position: fixed;
          inset: 0;
          z-index: 75;
          background: var(--ink);
          color: var(--paper);
          display: flex;
          align-items: center;
          padding: 90px 28px 40px;
          clip-path: inset(0 0 100% 0);
          transition: clip-path 0.6s var(--ease-out-expo);
          pointer-events: none;
        }
        .mobile-menu-overlay.open {
          clip-path: inset(0 0 0% 0);
          pointer-events: auto;
        }
        .mobile-menu-inner {
          display: flex;
          flex-direction: column;
          gap: 18px;
          width: 100%;
        }
        .mobile-menu-item {
          display: flex;
          align-items: baseline;
          gap: 16px;
          background: none;
          border: none;
          color: inherit;
          text-align: left;
          cursor: pointer;
          padding: 6px 0;
          opacity: 0;
          transform: translateY(24px);
          transition: opacity 0.45s ease, transform 0.45s var(--ease-out-expo);
        }
        .mobile-menu-overlay.open .mobile-menu-item {
          opacity: 1;
          transform: translateY(0);
        }
        .mobile-menu-num {
          font-family: var(--font-fraunces), serif;
          font-style: italic;
          font-size: 18px;
          color: var(--accent);
        }
        .mobile-menu-label {
          font-family: var(--font-anybody), sans-serif;
          font-weight: 800;
          font-size: 46px;
          line-height: 1.05;
          text-transform: uppercase;
        }
        @media (max-width: 767px) {
          .nav-links-desktop {
            display: none;
          }
          .nav-burger-btn {
            display: inline-flex;
          }
        }
      `}</style>
    </>
  );
}
