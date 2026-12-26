"use client";

import React, { useEffect, useState } from "react";
import { BEERS } from "@/data/beers";
import { scrollToTarget } from "@/lib/scroll";
import { useStore } from "@/store/useStore";

function getBengaluruStatus(): string {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Kolkata",
      weekday: "short",
      hour: "numeric",
      hour12: false,
    }).formatToParts(new Date());
    const dayStr = parts.find((p) => p.type === "weekday")?.value ?? "Wed";
    const hour = Number(parts.find((p) => p.type === "hour")?.value ?? 12);

    const openDays = ["Wed", "Thu", "Fri", "Sat", "Sun"];
    const nextDayMap: Record<string, string> = {
      Mon: "Tue",
      Tue: "Wed",
      Wed: "Thu",
      Thu: "Fri",
      Fri: "Sat",
      Sat: "Sun",
      Sun: "Mon",
    };

    if (openDays.includes(dayStr)) {
      if (hour >= 16 && hour < 23) return "Open now · till 11 pm";
      if (hour < 16) return "Opens today at 4 pm";
    }
    const tomorrow = nextDayMap[dayStr];
    if (openDays.includes(tomorrow)) return "Closed · opens tomorrow, 4 pm";
    return "Closed · back Wednesday, 4 pm";
  } catch {
    return "Wed – Sun · 4 pm – 11 pm";
  }
}

export function Footer() {
  const showToast = useStore((s) => s.showToast);

  const [email, setEmail] = useState("");
  const [joined, setJoined] = useState(false);
  const [creditsOpen, setCreditsOpen] = useState(false);
  const [statusText, setStatusText] = useState("Wed – Sun · 4 pm – 11 pm");
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  useEffect(() => {
    setStatusText(getBengaluruStatus());
    const timer = setInterval(() => setStatusText(getBengaluruStatus()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes("@")) {
      showToast("Enter a valid email to join the can list.");
      return;
    }
    setJoined(true);
    setEmail("");
    showToast("You're on the Kilnhouse can list!");
  };

  const letters = "KILNHOUSE".split("");

  return (
    <footer
      style={{
        position: "relative",
        zIndex: 35,
        backgroundColor: "#14100d",
        color: "#f2ece1",
        overflow: "hidden",
      }}
    >
      {/* 3px rainbow stripe of the six beer colours */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", height: 3 }}>
        {BEERS.map((b) => (
          <div key={b.id} style={{ backgroundColor: b.colors.accent }} />
        ))}
      </div>

      {/* Subtle accent glow */}
      <div
        style={{
          position: "absolute",
          top: -120,
          left: "50%",
          transform: "translateX(-50%)",
          width: "70%",
          height: 240,
          background: "radial-gradient(ellipse at center, color-mix(in srgb, var(--accent) 26%, transparent), transparent 70%)",
          pointerEvents: "none",
        }}
      />

      <div
        style={{
          maxWidth: 1360,
          margin: "0 auto",
          padding: "clamp(40px, 6vw, 72px) clamp(18px, 4vw, 48px) 28px",
        }}
      >
        {/* Top columns */}
        <div className="footer-top-grid">
          <div>
            <p
              style={{
                margin: "0 0 8px",
                fontFamily: "var(--font-fraunces), serif",
                fontStyle: "italic",
                fontSize: 20,
                color: "var(--accent)",
              }}
            >
              fresh drops, first
            </p>
            <h2
              style={{
                margin: "0 0 22px",
                fontFamily: "var(--font-anybody), sans-serif",
                fontWeight: 900,
                fontSize: "clamp(28px, 3.6vw, 46px)",
                lineHeight: 0.96,
                textTransform: "uppercase",
              }}
            >
              GET ON THE{" "}
              <span
                style={{
                  display: "inline-block",
                  padding: "2px 10px",
                  border: "1.5px solid #f2ece1",
                  borderRadius: 6,
                }}
              >
                CAN LIST
              </span>
            </h2>

            {joined ? (
              <p style={{ fontSize: 15, color: "var(--accent)", fontWeight: 600 }}>
                ✓ You&apos;re in. Fresh drops hit your inbox first.
              </p>
            ) : (
              <form onSubmit={handleJoin} className="footer-form">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@email.com"
                  aria-label="Email address"
                  style={{
                    flex: 1,
                    background: "none",
                    border: "none",
                    color: "#f2ece1",
                    fontSize: 15,
                    outline: "none",
                    minWidth: 0,
                  }}
                />
                <button
                  type="submit"
                  style={{
                    padding: "10px 20px",
                    borderRadius: 999,
                    border: "none",
                    background: "var(--accent)",
                    color: "#ffffff",
                    fontSize: 12,
                    fontWeight: 800,
                    letterSpacing: "0.06em",
                    cursor: "pointer",
                    whiteSpace: "nowrap",
                  }}
                >
                  JOIN →
                </button>
              </form>
            )}
          </div>

          <div className="footer-meta-cols">
            <div>
              <h4>TAPROOM</h4>
              <p>Old Airport Road</p>
              <p>Bengaluru</p>
              <a
                href="#hero"
                onClick={(e) => {
                  e.preventDefault();
                  showToast("Taproom: Old Airport Road, Bengaluru (fictional brand)");
                }}
              >
                Get directions ↗
              </a>
            </div>
            <div>
              <h4>HOURS</h4>
              <p>Wed – Sun</p>
              <p>4 pm – 11 pm</p>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, opacity: 0.78, marginTop: 6 }}>
                <span style={{ width: 6, height: 6, borderRadius: 999, background: "var(--accent)" }} />
                {statusText}
              </span>
            </div>
            <div>
              <h4>FOLLOW</h4>
              <a href="#hero" onClick={(e) => e.preventDefault()}>Instagram ↗</a>
              <a href="#hero" onClick={(e) => e.preventDefault()}>YouTube ↗</a>
              <a href="#hero" onClick={(e) => e.preventDefault()}>X / Twitter ↗</a>
            </div>
          </div>
        </div>

        {/* Giant interactive wordmark + Back to top sticker */}
        <div
          style={{
            position: "relative",
            marginTop: "clamp(36px, 6vw, 64px)",
            marginBottom: 28,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div
            className="footer-wordmark"
            onMouseLeave={() => setHoverIdx(null)}
            aria-label="KILNHOUSE"
          >
            {letters.map((ch, idx) => {
              const dist = hoverIdx === null ? 99 : Math.abs(hoverIdx - idx);
              const lift = dist === 0 ? -12 : dist === 1 ? -6 : 0;
              const widthAxis = dist === 0 ? 140 : dist === 1 ? 118 : 100;
              const col =
                hoverIdx !== null && dist <= 1
                  ? BEERS[idx % BEERS.length].colors.accent
                  : "var(--accent)";
              return (
                <span
                  key={idx}
                  onMouseEnter={() => setHoverIdx(idx)}
                  className="ink-textured"
                  style={{
                    display: "inline-block",
                    fontFamily: "var(--font-anybody), sans-serif",
                    fontWeight: 900,
                    fontVariationSettings: `"wdth" ${widthAxis}`,
                    color: col,
                    transform: `translateY(${lift}px)`,
                    transition: "transform 0.35s var(--ease-out-expo), color 0.25s ease",
                  }}
                >
                  {ch}
                </span>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => scrollToTarget(0)}
            aria-label="Back to the top"
            className="back-to-top-sticker"
          >
            <svg viewBox="0 0 100 100" width="88" height="88" className="sticker-spin">
              <defs>
                <path
                  id="top-circle"
                  d="M50,50 m-35,0 a35,35 0 1,1 70,0 a35,35 0 1,1 -70,0"
                />
              </defs>
              <circle cx="50" cy="50" r="46" fill="#231e19" stroke="rgba(255,255,255,0.2)" />
              <text fill="#f2ece1" fontSize="8.5" fontWeight="700" letterSpacing="2">
                <textPath href="#top-circle">BACK TO THE TOP ✦ BACK TO THE TOP ✦</textPath>
              </text>
            </svg>
            <span className="sticker-arrow">↖</span>
          </button>
        </div>

        {/* Legal + collapsible Credits */}
        <div
          style={{
            borderTop: "1px solid rgba(255,255,255,0.1)",
            paddingTop: 18,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
            fontSize: 12,
            color: "rgba(242, 236, 225, 0.55)",
          }}
        >
          <span>
            © 2026 Kilnhouse · Brewed loud in Bengaluru.{" "}
            <em style={{ fontFamily: "var(--font-fraunces), serif" }}>
              Drink it cold, drink it fresh.
            </em>
          </span>

          <button
            type="button"
            onClick={() => setCreditsOpen((o) => !o)}
            style={{
              background: "none",
              border: "none",
              color: "rgba(242, 236, 225, 0.72)",
              textDecoration: "underline",
              cursor: "pointer",
              fontSize: 12,
            }}
          >
            {creditsOpen ? "Hide Credits" : "Credits"}
          </button>

          <span>Please drink responsibly. For adults of legal drinking age only.</span>
        </div>

        {creditsOpen && (
          <div
            style={{
              marginTop: 14,
              padding: 16,
              borderRadius: 12,
              background: "rgba(255,255,255,0.04)",
              fontSize: 12,
              lineHeight: 1.6,
              color: "rgba(242, 236, 225, 0.7)",
            }}
          >
            <strong>Credits &amp; Attribution:</strong> Kilnhouse is a fictional Bengaluru craft
            brewery built from the Kilnhouse Tin Can Playbook. Original 3D can concept inspired by
            &ldquo;HexaBerry Soda Cans&rdquo; by hexabear2020 (CC BY 4.0); procedural 3D cans,
            painted canvas labels, condensation shader maps, and ingredient meshes generated at
            runtime with Three.js.
          </div>
        )}
      </div>

      <style jsx>{`
        .footer-top-grid {
          display: grid;
          grid-template-columns: 1fr 1.2fr;
          gap: 36px;
          align-items: start;
        }
        .footer-form {
          display: flex;
          align-items: center;
          gap: 12px;
          padding-bottom: 10px;
          border-bottom: 1px solid rgba(255, 255, 255, 0.22);
          max-width: 460px;
        }
        .footer-meta-cols {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 20px;
        }
        .footer-meta-cols h4 {
          margin: 0 0 10px;
          font-size: 11px;
          letter-spacing: 0.12em;
          color: rgba(242, 236, 225, 0.5);
        }
        .footer-meta-cols p {
          margin: 0 0 4px;
          font-size: 14px;
        }
        .footer-meta-cols a {
          display: block;
          color: var(--accent);
          text-decoration: none;
          font-size: 14px;
          margin-top: 4px;
        }
        .footer-wordmark {
          font-size: clamp(44px, 12vw, 172px);
          line-height: 0.85;
          letter-spacing: -0.02em;
          user-select: none;
          cursor: default;
        }
        .back-to-top-sticker {
          position: relative;
          background: none;
          border: none;
          padding: 0;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .sticker-spin {
          animation: spinTop 18s linear infinite;
        }
        .sticker-arrow {
          position: absolute;
          font-size: 20px;
          color: #f2ece1;
          font-weight: 800;
        }
        @keyframes spinTop {
          to {
            transform: rotate(360deg);
          }
        }
        @media (max-width: 767px) {
          .footer-top-grid {
            grid-template-columns: 1fr;
          }
          .footer-meta-cols {
            grid-template-columns: 1fr 1fr;
          }
          .back-to-top-sticker {
            display: none;
          }
        }
      `}</style>
    </footer>
  );
}
