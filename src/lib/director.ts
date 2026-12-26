import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CanPose, RIG, VIEW, updateViewDimensions } from "./rig";

interface PoseSet {
  heroRest: CanPose;
  dive: { from: CanPose; to: CanPose };
  read: { from: CanPose; to: CanPose };
  tasting: { from: CanPose; to: CanPose };
  chill: { to: CanPose };
  pour: { from: CanPose; to: { rz: number } };
}

const DESKTOP_POSES: PoseSet = {
  heroRest: { x: 0, y: 0.01, s: 0.56, rx: 0.04, ry: -0.15, rz: -0.12 },
  dive: {
    from: { x: 0, y: 0.01, s: 0.56, rx: 0.04, ry: -0.15, rz: -0.12 },
    to: { x: 0.21, y: -0.04, s: 0.52, rx: 0.14, ry: 0.48, rz: -0.22 },
  },
  read: {
    from: { x: 0.23, y: 0.0, s: 0.92, rx: 0.03, ry: Math.PI, rz: 0.04 },
    to: { x: 0.23, y: 0.0, s: 0.96, rx: -0.02, ry: Math.PI, rz: 0.02 },
  },
  tasting: {
    from: { x: 0, y: 0.0, s: 0.56, rx: 0.06, ry: Math.PI * 2, rz: -0.08 },
    to: { x: 0, y: 0.0, s: 0.58, rx: 0.02, ry: Math.PI * 2 + 0.18, rz: 0.05 },
  },
  chill: {
    to: { x: 0, y: 0.0, s: 0.58, rx: 0.04, ry: Math.PI * 2 - 0.12, rz: 0 },
  },
  pour: {
    from: { x: -0.04, y: 0.24, s: 0.48, rx: 0.08, ry: Math.PI * 2, rz: 0.35 },
    to: { rz: 1.98 },
  },
};

const MOBILE_POSES: PoseSet = {
  heroRest: { x: 0, y: -0.04, s: 0.44, rx: 0.04, ry: -0.14, rz: -0.1 },
  dive: {
    from: { x: 0, y: -0.04, s: 0.44, rx: 0.04, ry: -0.14, rz: -0.1 },
    to: { x: 0.16, y: -0.06, s: 0.42, rx: 0.14, ry: 0.48, rz: -0.2 },
  },
  read: {
    from: { x: 0.12, y: 0.08, s: 0.68, rx: 0.02, ry: Math.PI, rz: 0.03 },
    to: { x: 0.12, y: 0.08, s: 0.72, rx: -0.02, ry: Math.PI, rz: 0.02 },
  },
  tasting: {
    from: { x: 0, y: 0.02, s: 0.44, rx: 0.06, ry: Math.PI * 2, rz: -0.06 },
    to: { x: 0, y: 0.02, s: 0.45, rx: 0.02, ry: Math.PI * 2 + 0.16, rz: 0.04 },
  },
  chill: {
    to: { x: 0, y: 0.02, s: 0.46, rx: 0.04, ry: Math.PI * 2 - 0.1, rz: 0 },
  },
  pour: {
    from: { x: -0.04, y: 0.22, s: 0.36, rx: 0.08, ry: Math.PI * 2, rz: 0.3 },
    to: { rz: 1.92 },
  },
};

const MOBILE_SHORT_POSES: PoseSet = {
  ...MOBILE_POSES,
  heroRest: { x: 0, y: -0.05, s: 0.41, rx: 0.04, ry: -0.14, rz: -0.1 },
  pour: {
    from: { x: -0.04, y: 0.2, s: 0.33, rx: 0.08, ry: Math.PI * 2, rz: 0.3 },
    to: { rz: 1.92 },
  },
};

export function choosePoseSet(): PoseSet {
  if (VIEW.isShortPhone) return MOBILE_SHORT_POSES;
  if (VIEW.isMobile) return MOBILE_POSES;
  return DESKTOP_POSES;
}

let masterTl: gsap.core.Timeline | null = null;
let masterTrigger: ScrollTrigger | null = null;

function getSectionMetrics(id: string): { top: number; height: number; pin: number } {
  const el = document.querySelector<HTMLElement>(`[data-stage="${id}"]`);
  const vh = Math.max(1, VIEW.height);
  if (!el) return { top: 0, height: vh, pin: 0 };
  const rect = el.getBoundingClientRect();
  const top = rect.top + VIEW.y;
  const height = rect.height;
  return { top, height, pin: Math.max(1, height - vh) };
}

export function measureCardBoxes() {
  const vh = Math.max(1, VIEW.height);
  const vw = Math.max(1, VIEW.width);
  const rangeEl = document.querySelector<HTMLElement>('[data-stage="range"]');
  const rangeTop = rangeEl ? rangeEl.getBoundingClientRect().top + VIEW.y : RIG.rangeTop;
  RIG.rangeTop = rangeTop;

  for (let i = 0; i < 6; i++) {
    const slot = document.querySelector<HTMLElement>(`[data-can-slot="${i}"]`);
    if (!slot) continue;
    const rect = slot.getBoundingClientRect();
    // Convert screen rect at current scroll to relative to rangeTop
    const docCenterY = rect.top + VIEW.y + rect.height * 0.5;
    const relY = docCenterY - rangeTop;
    const centerX = rect.left + rect.width * 0.5;
    RIG.cardBoxes[i] = {
      x: centerX / vw - 0.5,
      y: 0.5 - relY / vh,
      s: rect.height / vh,
      ready: rect.height > 10,
    };
  }
}

export function buildDirector() {
  if (typeof window === "undefined") return;
  gsap.registerPlugin(ScrollTrigger);
  updateViewDimensions();

  masterTrigger?.kill();
  masterTl?.kill();

  const P = choosePoseSet();
  const vh = Math.max(1, VIEW.height);

  // Measure section positions
  const hero = getSectionMetrics("hero");
  const dive = getSectionMetrics("dive");
  const read = getSectionMetrics("read");
  const tasting = getSectionMetrics("tasting");
  const chill = getSectionMetrics("chill");
  const pour = getSectionMetrics("pour");
  const range = getSectionMetrics("range");

  const K = dive.top;
  const Rd = read.top;
  const T = tasting.top;
  const C = chill.top;
  const Po = pour.top;
  const R = range.top;

  RIG.rangeTop = R;
  RIG.rangeEnd = R + range.height;
  RIG.pour = {
    gx: VIEW.isMobile ? 0.08 : 0.14,
    gy: VIEW.isMobile ? -0.1 : -0.07,
    gs: VIEW.isMobile ? 0.38 : 0.52,
  };

  // Measure nav section tops
  const navIds = [
    { id: "hero", selector: '[data-stage="hero"]' },
    { id: "dive", selector: '[data-stage="dive"]' },
    { id: "tasting", selector: '[data-stage="tasting"]' },
    { id: "range", selector: '[data-stage="range"]' },
  ];
  RIG.sectionTops = navIds.map((item) => {
    const el = document.querySelector<HTMLElement>(item.selector);
    return {
      id: item.id,
      top: el ? el.getBoundingClientRect().top + VIEW.y : 0,
    };
  });

  measureCardBoxes();

  const maxScroll = Math.max(
    1,
    document.documentElement.scrollHeight - window.innerHeight
  );

  // Initialize starting rig state
  RIG.pose = { ...P.dive.from };
  Object.assign(RIG.progress, {
    story: 0,
    range: 0,
    bubbles: 0,
    dive: 0,
    deep: 0,
    spot: 0,
    read: 0,
    burst: 0,
    pop: 0,
    orbit: 0,
    frost: 0,
    fizz: 0,
    glass: 0,
    lock: 0,
    pour: 0,
  });
  Object.assign(RIG.backdrop, {
    dark: 0,
    chillClip: 0,
    chillCopy: 0,
    taproom: 0,
    counterY: 1,
    pourCopy: 0,
  });

  const tl = gsap.timeline({ paused: true });

  // Hero -> solo flight
  tl.to(RIG.progress, { story: 1, duration: Math.max(1, K), ease: "none" }, 0);

  // 01 Dive
  tl.to(
    RIG.progress,
    { dive: 1, duration: 0.3 * vh + 0.4 * dive.pin, ease: "none" },
    Math.max(0, K - 0.3 * vh)
  );
  tl.to(
    RIG.pose,
    {
      ...P.dive.to,
      duration: 0.85 * dive.pin,
      ease: "power2.inOut",
    },
    K + 0.12 * dive.pin
  );
  tl.to(
    RIG.progress,
    { deep: 1, duration: 0.38 * dive.pin + 0.1 * vh, ease: "power2.in" },
    K + 0.62 * dive.pin
  );

  // 02 Read the can
  tl.to(
    RIG.pose,
    { ...P.read.from, duration: vh, ease: "power2.inOut" },
    Math.max(0, Rd - vh)
  );
  tl.to(
    RIG.progress,
    { spot: 1, duration: 0.9 * vh, ease: "power2.out" },
    Math.max(0, Rd - vh)
  );
  tl.to(
    RIG.backdrop,
    { dark: 1, duration: 0.9 * vh, ease: "power2.out" },
    Math.max(0, Rd - vh)
  );
  tl.to(
    RIG.progress,
    { read: 1, duration: 0.9 * read.pin, ease: "none" },
    Rd
  );
  tl.to(
    RIG.pose,
    { ...P.read.to, duration: read.pin, ease: "none" },
    Rd
  );
  tl.to(
    RIG.progress,
    { spot: 0, duration: 0.85 * vh, ease: "power2.in" },
    Math.max(0, T - vh)
  );
  tl.to(
    RIG.backdrop,
    { dark: 0, duration: 0.85 * vh, ease: "power2.in" },
    Math.max(0, T - vh)
  );

  // 03 Tasting / Flavour
  tl.to(
    RIG.pose,
    { ...P.tasting.from, duration: vh, ease: "power2.inOut" },
    Math.max(0, T - vh)
  );
  tl.to(
    RIG.progress,
    { burst: 1, duration: 0.8 * vh, ease: "power2.out" },
    Math.max(0, T - 0.55 * vh)
  );
  tl.to(
    RIG.pose,
    { ...P.tasting.to, duration: tasting.pin, ease: "none" },
    T
  );
  tl.to(
    RIG.progress,
    { orbit: 1, duration: tasting.pin, ease: "none" },
    T
  );
  tl.to(
    RIG.progress,
    { burst: 0, duration: 0.6 * vh, ease: "power2.in" },
    Math.max(0, C - vh)
  );

  // 04 Served Ice Cold
  tl.to(
    RIG.backdrop,
    { chillClip: 75, duration: 0.85 * vh, ease: "power2.out" },
    Math.max(0, C - 0.9 * vh)
  );
  tl.to(
    RIG.backdrop,
    { chillCopy: 1, duration: 0.6 * vh, ease: "power2.out" },
    Math.max(0, C - 0.8 * vh)
  );
  tl.to(
    RIG.progress,
    { frost: 1, duration: 0.9 * vh, ease: "power2.out" },
    Math.max(0, C - 0.5 * vh)
  );
  tl.to(
    RIG.progress,
    { fizz: 1, duration: 0.55 * chill.pin, ease: "none" },
    C
  );
  tl.to(
    RIG.pose,
    { ...P.chill.to, duration: chill.pin, ease: "none" },
    C
  );
  tl.to(
    RIG.progress,
    { bubbles: 1, duration: chill.pin, ease: "none" },
    C
  );

  // 05 The Perfect Pour
  tl.to(
    RIG.pose,
    { ...P.pour.from, duration: vh, ease: "power2.inOut" },
    Math.max(0, Po - vh)
  );
  tl.to(
    RIG.backdrop,
    { taproom: 1, counterY: 0, pourCopy: 1, duration: 0.9 * vh, ease: "power2.out" },
    Math.max(0, Po - 0.95 * vh)
  );
  tl.to(
    RIG.progress,
    { glass: 1, duration: 0.8 * vh, ease: "power2.out" },
    Po
  );
  tl.to(
    RIG.progress,
    { lock: 1, duration: 0.9 * vh, ease: "power2.inOut" },
    Po
  );
  tl.to(
    RIG.progress,
    { pour: 1, duration: 0.92 * pour.pin, ease: "none" },
    Po
  );
  tl.to(
    RIG.pose,
    { rz: P.pour.to.rz, duration: 0.92 * pour.pin, ease: "none" },
    Po
  );

  // 06 Range Line-up
  tl.to(
    RIG.progress,
    {
      range: 1,
      lock: 0,
      glass: 0,
      frost: 0,
      bubbles: 0,
      dive: 0,
      deep: 0,
      duration: vh,
      ease: "power2.inOut",
    },
    Math.max(0, R - vh)
  );
  tl.to(
    RIG.backdrop,
    {
      chillClip: 0,
      chillCopy: 0,
      taproom: 0,
      counterY: 1,
      pourCopy: 0,
      duration: vh,
      ease: "power2.inOut",
    },
    Math.max(0, R - vh)
  );

  // Pad timeline to full maxScroll so 1s = 1px
  tl.to({}, { duration: 0.01 }, maxScroll);

  masterTl = tl;
  masterTrigger = ScrollTrigger.create({
    start: 0,
    end: maxScroll,
    scrub: true,
    animation: tl,
  });

  // Ensure hero.top doesn't cause unused warning
  void hero;
}

export function setupDirectorLifecycle() {
  if (typeof window === "undefined") return () => {};

  let resizeTimer: ReturnType<typeof setTimeout> | null = null;
  let lastWidth = window.innerWidth;

  const rebuild = () => {
    buildDirector();
    ScrollTrigger.refresh();
  };

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(rebuild);
  } else {
    rebuild();
  }

  const onResize = () => {
    const newWidth = window.innerWidth;
    if (VIEW.isTouch && Math.abs(newWidth - lastWidth) < 2) {
      return; // ignore URL bar height-only resizes on touch devices
    }
    lastWidth = newWidth;
    if (resizeTimer) clearTimeout(resizeTimer);
    resizeTimer = setTimeout(rebuild, 180);
  };

  window.addEventListener("resize", onResize, { passive: true });
  return () => {
    window.removeEventListener("resize", onResize);
    if (resizeTimer) clearTimeout(resizeTimer);
    masterTrigger?.kill();
    masterTl?.kill();
  };
}
