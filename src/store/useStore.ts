import { create } from "zustand";
import { BEERS } from "@/data/beers";

export interface StoreState {
  active: number;
  dir: 1 | -1;
  hoveredCard: number | null;
  openCard: number | null;
  ready: boolean;
  entered: boolean;
  logoDone: boolean;
  cart: Record<string, number>;
  toast: { id: number; message: string } | null;

  setActive: (index: number, direction?: 1 | -1) => void;
  next: (delta?: 1 | -1) => void;
  setHoveredCard: (index: number | null) => void;
  tapCard: (index: number) => void;
  closeCard: () => void;
  setReady: (ready: boolean) => void;
  setEntered: (entered: boolean) => void;
  setLogoDone: (done: boolean) => void;
  addToCart: (beerId: string, count?: number, options?: { quiet?: boolean; toastMessage?: string }) => void;
  showToast: (message: string) => void;
  clearToast: (id: number) => void;
}

const TOTAL = BEERS.length;

function wrapIndex(n: number): number {
  return ((n % TOTAL) + TOTAL) % TOTAL;
}

function shorterDirection(from: number, to: number): 1 | -1 {
  const forward = (to - from + TOTAL) % TOTAL;
  const backward = (from - to + TOTAL) % TOTAL;
  return forward <= backward ? 1 : -1;
}

let toastSeq = 0;

export const useStore = create<StoreState>((set, get) => ({
  active: 0,
  dir: 1,
  hoveredCard: null,
  openCard: null,
  ready: false,
  entered: false,
  logoDone: false,
  cart: {},
  toast: null,

  setActive: (index, direction) => {
    const prev = get().active;
    const nextIdx = wrapIndex(index);
    if (nextIdx === prev) return;
    const dir = direction ?? shorterDirection(prev, nextIdx);
    set({ active: nextIdx, dir });
  },

  next: (delta = 1) => {
    const prev = get().active;
    set({ active: wrapIndex(prev + delta), dir: delta });
  },

  setHoveredCard: (index) => set({ hoveredCard: index }),

  tapCard: (index) => {
    const curr = get().openCard;
    set({ openCard: curr === index ? null : index });
  },

  closeCard: () => {
    if (get().openCard !== null) set({ openCard: null });
  },

  setReady: (ready) => set({ ready }),
  setEntered: (entered) => set({ entered }),
  setLogoDone: (logoDone) => set({ logoDone }),

  addToCart: (beerId, count = 1, options) => {
    const beer = BEERS.find((b) => b.id === beerId);
    set((state) => ({
      cart: {
        ...state.cart,
        [beerId]: (state.cart[beerId] || 0) + count,
      },
    }));
    if (!options?.quiet) {
      const msg =
        options?.toastMessage ??
        (beer ? `Added ${beer.name} to your cart` : "Added to your cart");
      get().showToast(msg);
    }
  },

  showToast: (message) => {
    toastSeq += 1;
    const id = toastSeq;
    set({ toast: { id, message } });
  },

  clearToast: (id) => {
    if (get().toast?.id === id) {
      set({ toast: null });
    }
  },
}));

export function syncRootThemeColors() {
  if (typeof document === "undefined") return () => {};
  const apply = (activeIndex: number) => {
    const beer = BEERS[activeIndex] ?? BEERS[0];
    const root = document.documentElement;
    root.style.setProperty("--accent", beer.colors.accent);
    root.style.setProperty("--deep", beer.colors.deep);
  };
  apply(useStore.getState().active);
  return useStore.subscribe((state, prev) => {
    if (state.active !== prev.active) {
      apply(state.active);
    }
  });
}

export function totalCartCount(cart: Record<string, number>): number {
  let sum = 0;
  for (const k in cart) sum += cart[k] || 0;
  return sum;
}
