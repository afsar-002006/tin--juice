export const VIEW = {
  y: 0,
  height: 900,
  width: 1440,
  isTouch: false,
  isMobile: false,
  isShortPhone: false,
};

export interface CanPose {
  x: number;
  y: number;
  s: number;
  rx: number;
  ry: number;
  rz: number;
}

export interface HeroCanState {
  off: number;
  side: number;
}

export interface CardBoxPose {
  x: number;
  y: number;
  s: number;
  ready: boolean;
}

export const RIG = {
  pose: {
    x: 0,
    y: 0.01,
    s: 0.56,
    rx: 0.04,
    ry: -0.15,
    rz: -0.12,
  } as CanPose,
  progress: {
    intro: 0,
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
  },
  pour: {
    gx: 0.12,
    gy: -0.09,
    gs: 0.52,
  },
  backdrop: {
    dark: 0,
    chillClip: 0,
    chillCopy: 0,
    taproom: 0,
    counterY: 1,
    pourCopy: 0,
  },
  readY: 0.02,
  vel: 0,
  rangeTop: 0,
  rangeEnd: 10000,
  pointerX: 0,
  pointerY: 0,
  heroSlidePos: 0,
  heroSlideSpeed: 0,
  heroCanStates: Array.from({ length: 6 }, () => ({ off: 0, side: 1 })) as HeroCanState[],
  cardBoxes: Array.from({ length: 6 }, () => ({
    x: 0,
    y: 0,
    s: 0.25,
    ready: false,
  })) as CardBoxPose[],
  panelBounds: {
    top: 0.12,
    bottom: 0.72,
    descTop: 0.25,
    descBottom: 0.62,
    end: 0.85,
  },
  sectionTops: [] as { id: string; top: number }[],
};

export function clamp(x: number, min: number, max: number): number {
  return x < min ? min : x > max ? max : x;
}

export function clamp01(x: number): number {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0 || 1));
  return t * t * (3 - 2 * t);
}

export function damp(current: number, target: number, rate: number, dt: number): number {
  return lerp(current, target, 1 - Math.exp(-rate * dt));
}

export function easeOut(t: number): number {
  return 1 - Math.pow(1 - clamp01(t), 3);
}

export function easeInOut(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function easeOutBack(t: number): number {
  const x = clamp01(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

export function updateViewDimensions() {
  if (typeof window === "undefined") return;
  const probe = document.getElementById("vh-probe");
  const vh = probe ? probe.getBoundingClientRect().height : window.innerHeight;
  const vw = document.documentElement.clientWidth || window.innerWidth;
  VIEW.width = vw;
  VIEW.height = vh || window.innerHeight;
  VIEW.isTouch = "ontouchstart" in window || navigator.maxTouchPoints > 0;
  VIEW.isMobile = vw < 768 || vw / Math.max(1, VIEW.height) < 0.8;
  VIEW.isShortPhone = VIEW.isMobile && VIEW.height / Math.max(1, vw) < 1.95;
  VIEW.y = window.scrollY;
}
