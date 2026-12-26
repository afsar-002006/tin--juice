import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { RIG, VIEW, clamp, damp, updateViewDimensions } from "./rig";

let lenisInstance: Lenis | null = null;
let initialized = false;

export function getLenis(): Lenis | null {
  return lenisInstance;
}

export function startSmoothScroll() {
  lenisInstance?.start();
}

export function stopSmoothScroll() {
  lenisInstance?.stop();
}

export function scrollToTarget(target: number | string | HTMLElement) {
  if (lenisInstance) {
    lenisInstance.scrollTo(target, { duration: 1.25 });
  } else if (typeof target === "number") {
    window.scrollTo({ top: target, behavior: "smooth" });
  } else if (typeof target === "string") {
    const el = document.querySelector(target);
    el?.scrollIntoView({ behavior: "smooth" });
  } else {
    target.scrollIntoView({ behavior: "smooth" });
  }
}

export function initScrollSystem() {
  if (typeof window === "undefined" || initialized) return () => {};
  initialized = true;

  gsap.registerPlugin(ScrollTrigger);
  gsap.ticker.lagSmoothing(0);
  updateViewDimensions();

  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lenis = new Lenis({
    lerp: prefersReduced ? 1 : 0.085,
    wheelMultiplier: 0.95,
    smoothWheel: !prefersReduced,
    syncTouch: false,
  });
  lenisInstance = lenis;

  // Lock smooth scroll until the preloader gate opens
  lenis.stop();

  lenis.on("scroll", ({ scroll }: { scroll: number }) => {
    VIEW.y = scroll;
    ScrollTrigger.update();
  });

  // Fallback for native touch scroll / reduced motion
  const onNativeScroll = () => {
    VIEW.y = window.scrollY;
    ScrollTrigger.update();
  };
  window.addEventListener("scroll", onNativeScroll, { passive: true });

  // Velocity skew + stretch state
  let lastY = VIEW.y;
  let skew = 0;
  let lastWrittenSkew = 0;
  let tickCount = 0;

  const visibleStretchEls = new Set<HTMLElement>();
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const el = entry.target as HTMLElement;
        if (entry.isIntersecting) {
          visibleStretchEls.add(el);
        } else {
          visibleStretchEls.delete(el);
        }
      }
    },
    { rootMargin: "25% 0px" }
  );

  const observeStretchElements = () => {
    document.querySelectorAll<HTMLElement>("[data-vstretch]").forEach((el) => {
      observer.observe(el);
    });
  };
  observeStretchElements();

  const onPointerMove = (e: PointerEvent) => {
    if (VIEW.width <= 0 || VIEW.height <= 0) return;
    RIG.pointerX = (e.clientX / VIEW.width) * 2 - 1;
    RIG.pointerY = -((e.clientY / VIEW.height) * 2 - 1);
  };
  window.addEventListener("pointermove", onPointerMove, { passive: true });

  // Add Lenis RAF as the very first GSAP ticker callback
  const tickerCallback = (time: number, deltaTime: number) => {
    lenis.raf(time * 1000);

    const dt = Math.min(0.05, Math.max(0.001, deltaTime / 1000));
    const instVel = (VIEW.y - lastY) / dt;
    lastY = VIEW.y;
    RIG.vel = damp(RIG.vel, instVel, 10, dt);
    if (Math.abs(RIG.vel) < 0.5) RIG.vel = 0;

    if (!prefersReduced) {
      const targetSkew = clamp(RIG.vel * -0.0016, -2.5, 2.5);
      skew = damp(skew, targetSkew, 8, dt);
      if (Math.abs(skew - lastWrittenSkew) > 0.015 || (skew === 0 && lastWrittenSkew !== 0)) {
        lastWrittenSkew = skew;
        const stretch = Math.min(46, Math.abs(skew) * 18);
        const skewStr = `${skew.toFixed(3)}deg`;
        const stretchStr = `${stretch.toFixed(2)}`;
        visibleStretchEls.forEach((el) => {
          el.style.setProperty("--vskew", skewStr);
          el.style.setProperty("--vst", stretchStr);
        });
      }
    }

    tickCount += 1;
    if (tickCount % 120 === 0) {
      observeStretchElements();
    }
  };

  gsap.ticker.add(tickerCallback, false, true);

  return () => {
    gsap.ticker.remove(tickerCallback);
    window.removeEventListener("scroll", onNativeScroll);
    window.removeEventListener("pointermove", onPointerMove);
    observer.disconnect();
    lenis.destroy();
    lenisInstance = null;
    initialized = false;
  };
}
