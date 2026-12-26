import gsap from "gsap";
import { Beer } from "@/data/beers";
import { getCachedLabel } from "@/lib/labelPainter";
import { lerp } from "@/lib/rig";
import { useStore } from "@/store/useStore";

export function flyToCart(
  sourceElOrRect: HTMLElement | DOMRect | null,
  beer: Beer,
  options?: { quiet?: boolean }
) {
  const store = useStore.getState();
  if (typeof window === "undefined") {
    store.addToCart(beer.id, 1, options);
    return;
  }

  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const badgeEl = document.getElementById("nav-cart-badge");
  const sourceRect =
    sourceElOrRect instanceof HTMLElement
      ? sourceElOrRect.getBoundingClientRect()
      : sourceElOrRect;

  if (prefersReduced || !badgeEl || !sourceRect) {
    store.addToCart(beer.id, 1, options);
    return;
  }

  const badgeRect = badgeEl.getBoundingClientRect();
  const h = Math.min(Math.max(44, sourceRect.height), Math.max(44, sourceRect.width * 2.1), 130);
  const w = h / 1.9;

  // Create 2D cylindrical can token canvas
  const token = document.createElement("canvas");
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  token.width = Math.round(w * dpr);
  token.height = Math.round(h * dpr);
  token.style.position = "fixed";
  token.style.left = "0px";
  token.style.top = "0px";
  token.style.width = `${w}px`;
  token.style.height = `${h}px`;
  token.style.zIndex = "95";
  token.style.pointerEvents = "none";
  token.style.borderRadius = "6px";

  const ctx = token.getContext("2d");
  if (ctx) {
    ctx.scale(dpr, dpr);
    // Rims top & bottom
    ctx.fillStyle = "#d5d9dc";
    ctx.fillRect(2, 0, w - 4, 4);
    ctx.fillRect(2, h - 4, w - 4, 4);

    const painted = getCachedLabel(beer.id);
    if (painted) {
      // Sample label front with arcsine cylinder foreshortening
      const lw = painted.canvas.width;
      const lh = painted.canvas.height;
      const cols = Math.max(12, Math.round(w));
      for (let x = 0; x < cols; x++) {
        const nx = (x / cols) * 2 - 1;
        const u = 0.5 + (Math.asin(Math.max(-0.98, Math.min(0.98, nx))) / Math.PI) * 0.34;
        const sx = Math.floor(u * lw);
        ctx.drawImage(painted.canvas, sx, 0, 2, lh, x, 4, 1.5, h - 8);
      }
    } else {
      ctx.fillStyle = beer.colors.can;
      ctx.fillRect(0, 4, w, h - 8);
    }

    // Specular shading strip
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, "rgba(0,0,0,0.28)");
    grad.addColorStop(0.28, "rgba(255,255,255,0.26)");
    grad.addColorStop(0.65, "rgba(255,255,255,0.02)");
    grad.addColorStop(1, "rgba(0,0,0,0.34)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  document.body.appendChild(token);

  const p0 = {
    x: sourceRect.left + sourceRect.width * 0.5,
    y: sourceRect.top + sourceRect.height * 0.5,
  };
  const p2 = {
    x: badgeRect.left + badgeRect.width * 0.5,
    y: badgeRect.top + badgeRect.height * 0.5,
  };
  const dy = Math.abs(p2.y - p0.y);
  const p1 = {
    x: lerp(p0.x, p2.x, 0.35),
    y: Math.min(p0.y, p2.y) - Math.min(220, Math.max(70, 0.35 * dy + 60)),
  };

  const rotMax = (p2.x >= p0.x ? 1 : -1) * (14 + Math.random() * 10);
  const endScale = (badgeRect.height * 1.15) / h;

  const animObj = { t: 0, op: 0 };
  gsap.to(animObj, { op: 1, duration: 0.12 });

  gsap.to(animObj, {
    t: 1,
    duration: 0.85,
    ease: "power2.in",
    onUpdate: () => {
      const t = animObj.t;
      const omt = 1 - t;
      const x = omt * omt * p0.x + 2 * omt * t * p1.x + t * t * p2.x;
      const y = omt * omt * p0.y + 2 * omt * t * p1.y + t * t * p2.y;
      const rot = rotMax * Math.sin(Math.PI * t);
      const sc = lerp(1, endScale, t * t);
      token.style.opacity = String(animObj.op);
      token.style.transform = `translate(${x - w * 0.5}px, ${y - h * 0.5}px) rotate(${rot}deg) scale(${sc})`;
    },
    onComplete: () => {
      store.addToCart(beer.id, 1, options);
      gsap.to(token, {
        opacity: 0,
        duration: 0.14,
        onComplete: () => token.remove(),
      });
    },
  });
}
