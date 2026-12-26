import * as THREE from "three";
import { VIEW } from "./rig";

export interface CondensationMaps {
  normalMap: THREE.DataTexture;
  dataMap: THREE.DataTexture;
  mistMap: THREE.DataTexture;
}

let cachedMaps: CondensationMaps | null = null;

function generateCondensationSync(w: number, h: number): {
  normal: Uint8Array;
  data: Uint8Array;
  mist: Uint8Array;
} {
  // Deterministic PRNG (Mulberry32)
  let seed = 133742;
  const rand = () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const size = w * h;
  const height = new Float32Array(size);
  const coverage = new Float32Array(size);
  const mistBuf = new Float32Array(size);

  // Wrapping coarse value noise for mist
  const gw = 14;
  const gh = 9;
  const grid = new Float32Array(gw * gh);
  for (let i = 0; i < grid.length; i++) grid[i] = rand();

  for (let y = 0; y < h; y++) {
    const gy = (y / h) * (gh - 1);
    const y0 = Math.floor(gy);
    const ty = gy - y0;
    const y1 = Math.min(gh - 1, y0 + 1);
    for (let x = 0; x < w; x++) {
      const gx = (x / w) * gw;
      const x0 = Math.floor(gx) % gw;
      const tx = gx - Math.floor(gx);
      const x1 = (x0 + 1) % gw;
      const v00 = grid[y0 * gw + x0];
      const v10 = grid[y0 * gw + x1];
      const v01 = grid[y1 * gw + x0];
      const v11 = grid[y1 * gw + x1];
      const top = v00 + (v10 - v00) * tx;
      const bot = v01 + (v11 - v01) * tx;
      const base = top + (bot - top) * ty;
      const speckle = 0.5 + 0.5 * rand();
      mistBuf[y * w + x] = Math.min(1, (0.35 + base * 0.65) * speckle);
    }
  }

  const stampBead = (cx: number, cy: number, r: number, sag: number, haloFactor: number) => {
    const rCeil = Math.ceil(r * haloFactor) + 2;
    const r2 = r * r;
    const haloR2 = (r * haloFactor) * (r * haloFactor);
    for (let dy = -rCeil; dy <= rCeil; dy++) {
      const py = Math.round(cy + dy);
      if (py < 0 || py >= h) continue;
      for (let dx = -rCeil; dx <= rCeil; dx++) {
        const px = ((Math.round(cx + dx) % w) + w) % w;
        const idx = py * w + px;
        // Sag downward slightly
        const sy = dy > 0 ? dy / (1 + sag) : dy;
        const d2 = dx * dx + sy * sy;
        if (d2 < haloR2) {
          mistBuf[idx] *= 0.15;
        }
        if (d2 < r2) {
          const cap = Math.sqrt(Math.max(0, 1 - d2 / r2));
          if (cap > height[idx]) {
            height[idx] = cap;
          }
          coverage[idx] = 1;
        }
      }
    }
  };

  const passes: [number, number, number, number, number][] = [
    [90, 9, 17, 0.4, 1.55],
    [700, 4, 9, 0.15, 1.45],
    [2800, 1.4, 4, 0, 1.3],
    [4500, 0.7, 1.6, 0, 1.15],
  ];

  for (const [tries, minR, maxR, sag, halo] of passes) {
    for (let i = 0; i < tries; i++) {
      const cx = rand() * w;
      const cy = rand() * h;
      const cIdx = Math.floor(cy) * w + (Math.floor(cx) % w);
      if (coverage[cIdx] > 0.5) continue;
      const r = minR + rand() * (maxR - minR);
      stampBead(cx, cy, r, sag, halo);
    }
  }

  // 9 vertical runners
  for (let i = 0; i < 9; i++) {
    let rx = rand() * w;
    let ry = rand() * h * 0.45;
    const len = 90 + rand() * 200;
    let nextDrop = 10;
    for (let step = 0; step < len; step += 2) {
      ry += 2;
      rx += (rand() - 0.5) * 1.4;
      if (ry >= h - 4) break;
      const px = ((Math.round(rx) % w) + w) % w;
      const py = Math.round(ry);
      for (let ox = -4; ox <= 4; ox++) {
        const cx = ((px + ox) % w + w) % w;
        mistBuf[py * w + cx] = 0;
        coverage[py * w + cx] = 0;
        height[py * w + cx] = 0;
      }
      nextDrop -= 2;
      if (nextDrop <= 0) {
        stampBead(rx, ry, 2.2 + rand() * 1.6, 0.1, 1.2);
        nextDrop = 7 + rand() * 16;
      }
    }
    stampBead(rx, ry, 10 + rand() * 4, 0.45, 1.4);
  }

  const normal = new Uint8Array(size * 4);
  const data = new Uint8Array(size * 4);
  const mist = new Uint8Array(size * 4);

  for (let y = 0; y < h; y++) {
    const ym = Math.max(0, y - 1);
    const yp = Math.min(h - 1, y + 1);
    for (let x = 0; x < w; x++) {
      const xm = (x - 1 + w) % w;
      const xp = (x + 1) % w;
      const idx = y * w + x;
      const dx = (height[y * w + xp] - height[y * w + xm]) * 2.2;
      const dy = (height[yp * w + x] - height[ym * w + x]) * 2.2;
      const nx = -dx;
      const ny = -dy;
      const nz = 1;
      const inv = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);

      const p = idx * 4;
      normal[p] = Math.round((nx * inv * 0.5 + 0.5) * 255);
      normal[p + 1] = Math.round((ny * inv * 0.5 + 0.5) * 255);
      normal[p + 2] = Math.round((nz * inv * 0.5 + 0.5) * 255);
      normal[p + 3] = 255;

      const hVal = height[idx];
      data[p] = Math.round(Math.min(1, Math.max(0, 0.5 + dx * hVal * 0.38)) * 255);
      data[p + 1] = Math.round(Math.min(1, Math.max(0, 0.5 + dy * hVal * 0.38)) * 255);
      data[p + 2] = Math.round(coverage[idx] * 255);
      data[p + 3] = 255;

      const m = Math.round(mistBuf[idx] * 255);
      mist[p] = m;
      mist[p + 1] = m;
      mist[p + 2] = m;
      mist[p + 3] = 255;
    }
  }

  return { normal, data, mist };
}

export function buildCondensationMaps(): Promise<CondensationMaps> {
  if (cachedMaps) return Promise.resolve(cachedMaps);

  const scale = VIEW.isMobile ? 0.5 : 0.75;
  const w = Math.round(1024 * scale);
  const h = Math.round(658 * scale);

  return new Promise((resolve) => {
    const finalize = (normal: Uint8Array, data: Uint8Array, mist: Uint8Array) => {
      const makeTex = (buf: Uint8Array) => {
        const tex = new THREE.DataTexture(buf, w, h, THREE.RGBAFormat);
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.magFilter = THREE.LinearFilter;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.generateMipmaps = true;
        tex.needsUpdate = true;
        return tex;
      };
      cachedMaps = {
        normalMap: makeTex(normal),
        dataMap: makeTex(data),
        mistMap: makeTex(mist),
      };
      resolve(cachedMaps);
    };

    if (typeof Worker === "undefined" || typeof Blob === "undefined") {
      const res = generateCondensationSync(w, h);
      finalize(res.normal, res.data, res.mist);
      return;
    }

    try {
      const workerCode = `self.onmessage = function(e) {
        const { w, h } = e.data;
        const fn = ${generateCondensationSync.toString()};
        const res = fn(w, h);
        self.postMessage(res, [res.normal.buffer, res.data.buffer, res.mist.buffer]);
      };`;
      const blob = new Blob([workerCode], { type: "application/javascript" });
      const url = URL.createObjectURL(blob);
      const worker = new Worker(url);
      worker.onmessage = (e) => {
        URL.revokeObjectURL(url);
        worker.terminate();
        finalize(e.data.normal, e.data.data, e.data.mist);
      };
      worker.onerror = () => {
        URL.revokeObjectURL(url);
        worker.terminate();
        const res = generateCondensationSync(w, h);
        finalize(res.normal, res.data, res.mist);
      };
      worker.postMessage({ w, h });
    } catch {
      const res = generateCondensationSync(w, h);
      finalize(res.normal, res.data, res.mist);
    }
  });
}
