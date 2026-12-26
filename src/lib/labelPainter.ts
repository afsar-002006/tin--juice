import * as THREE from "three";
import { BEERS, Beer, IngredientKind } from "@/data/beers";
import { RIG, VIEW } from "./rig";

export interface PaintedLabel {
  canvas: HTMLCanvasElement;
  texture: THREE.CanvasTexture;
}

const labelCache = new Map<string, PaintedLabel>();
let brushedStripTexture: THREE.CanvasTexture | null = null;

export function getBrushedRoughnessStrip(): THREE.CanvasTexture {
  if (brushedStripTexture) return brushedStripTexture;
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 64;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#c8c8c8";
  ctx.fillRect(0, 0, c.width, c.height);
  for (let y = 0; y < c.height; y++) {
    const shade = Math.floor(175 + Math.sin(y * 1.7) * 28 + ((y * 37) % 35));
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(0, y, c.width, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 6);
  tex.needsUpdate = true;
  brushedStripTexture = tex;
  return tex;
}

function drawIngredientArt(
  ctx: CanvasRenderingContext2D,
  kind: IngredientKind,
  cx: number,
  cy: number,
  radius: number,
  color?: string
) {
  ctx.save();
  ctx.translate(cx, cy);

  if (kind === "hop") {
    // Layered green hop cone
    const scales = [
      { x: 0, y: -0.45, r: 0.34, c: "#8ec949" },
      { x: -0.22, y: -0.2, r: 0.34, c: "#74b134" },
      { x: 0.22, y: -0.2, r: 0.34, c: "#7db93d" },
      { x: 0, y: -0.05, r: 0.38, c: "#96d152" },
      { x: -0.24, y: 0.16, r: 0.32, c: "#6ba52e" },
      { x: 0.24, y: 0.16, r: 0.32, c: "#74b134" },
      { x: 0, y: 0.34, r: 0.3, c: "#84c241" },
      { x: 0, y: 0.56, r: 0.18, c: "#5d9425" },
    ];
    // Leaf behind
    ctx.fillStyle = "#5c9427";
    ctx.beginPath();
    ctx.ellipse(radius * 0.48, radius * 0.1, radius * 0.28, radius * 0.12, -0.4, 0, Math.PI * 2);
    ctx.fill();
    for (const s of scales) {
      ctx.fillStyle = s.c;
      ctx.strokeStyle = "#3f6a16";
      ctx.lineWidth = Math.max(2, radius * 0.02);
      ctx.beginPath();
      ctx.ellipse(s.x * radius, s.y * radius, s.r * radius, s.r * radius * 1.15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (kind === "grapefruit" || kind === "lime" || kind === "lemon") {
    const rind =
      kind === "grapefruit" ? "#f48a42" : kind === "lime" ? "#4ea128" : "#f5cf1d";
    const flesh =
      kind === "grapefruit" ? "#f55a42" : kind === "lime" ? "#8ade45" : "#ffe853";
    ctx.fillStyle = rind;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.78, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff8ee";
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = flesh;
    for (let i = 0; i < 8; i++) {
      const a0 = (i / 8) * Math.PI * 2 + 0.06;
      const a1 = ((i + 1) / 8) * Math.PI * 2 - 0.06;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, radius * 0.64, a0, a1);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = "#fff8ee";
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.08, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === "mango") {
    const grad = ctx.createLinearGradient(-radius * 0.6, -radius * 0.6, radius * 0.6, radius * 0.6);
    grad.addColorStop(0, "#ff5e3a");
    grad.addColorStop(0.5, "#ff9e22");
    grad.addColorStop(1, "#f7d13b");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 0.56, radius * 0.74, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    ctx.beginPath();
    ctx.ellipse(-radius * 0.18, -radius * 0.25, radius * 0.12, radius * 0.26, -0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === "bean" || kind === "nib") {
    ctx.fillStyle = color || "#422514";
    ctx.beginPath();
    ctx.ellipse(-radius * 0.16, -radius * 0.08, radius * 0.34, radius * 0.46, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#1f0f06";
    ctx.lineWidth = radius * 0.07;
    ctx.beginPath();
    ctx.moveTo(-radius * 0.3, -radius * 0.42);
    ctx.quadraticCurveTo(-radius * 0.08, 0, -radius * 0.02, radius * 0.3);
    ctx.stroke();

    ctx.fillStyle = "#5c341d";
    ctx.beginPath();
    ctx.ellipse(radius * 0.28, radius * 0.22, radius * 0.26, radius * 0.36, 0.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === "kokum" || kind === "berry") {
    ctx.fillStyle = kind === "kokum" ? "#6b184a" : "#b81d55";
    ctx.beginPath();
    ctx.arc(-radius * 0.12, radius * 0.05, radius * 0.56, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.beginPath();
    ctx.arc(-radius * 0.28, -radius * 0.15, radius * 0.16, 0, Math.PI * 2);
    ctx.fill();
    // Calyx
    ctx.fillStyle = "#4d7c2b";
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.ellipse(
        -radius * 0.12 + Math.cos(i * 1.57) * radius * 0.14,
        -radius * 0.45 + Math.sin(i * 1.57) * radius * 0.08,
        radius * 0.16,
        radius * 0.08,
        i * 0.7,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  } else if (kind === "salt") {
    ctx.fillStyle = color || "#f6acc5";
    ctx.strokeStyle = "rgba(255,255,255,0.7)";
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.translate((i - 1.5) * radius * 0.26, (i % 2 === 0 ? -1 : 1) * radius * 0.14);
      ctx.rotate(i * 0.55);
      ctx.fillRect(-radius * 0.18, -radius * 0.18, radius * 0.36, radius * 0.36);
      ctx.strokeRect(-radius * 0.18, -radius * 0.18, radius * 0.36, radius * 0.36);
      ctx.restore();
    }
  } else {
    // Grain / oat stalks
    ctx.fillStyle = color || "#d6a444";
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.ellipse(i * radius * 0.16, -i * radius * 0.1, radius * 0.12, radius * 0.24, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawMotif(ctx: CanvasRenderingContext2D, beer: Beer, w: number, h: number) {
  ctx.save();
  if (beer.motif === "flames") {
    // Red with orange sunrays + licking flames + dark flame strip
    ctx.translate(w * 0.5, h * 0.62);
    ctx.fillStyle = "rgba(255, 165, 45, 0.28)";
    const rays = 24;
    for (let i = 0; i < rays; i++) {
      const a0 = (i / rays) * Math.PI * 2;
      const a1 = a0 + Math.PI / rays;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a0) * w, Math.sin(a0) * w);
      ctx.lineTo(Math.cos(a1) * w, Math.sin(a1) * w);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Repeating flames along bottom (integer count = 16 so seamless at edges)
    const count = 16;
    const step = w / count;
    ctx.fillStyle = "#f2a422";
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let i = 0; i < count; i++) {
      const x0 = i * step;
      ctx.quadraticCurveTo(x0 + step * 0.25, h * 0.78, x0 + step * 0.5, h * 0.73);
      ctx.quadraticCurveTo(x0 + step * 0.75, h * 0.85, x0 + step, h * 0.9);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#701409";
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let i = 0; i < count; i++) {
      const x0 = i * step;
      ctx.quadraticCurveTo(x0 + step * 0.3, h * 0.88, x0 + step * 0.5, h * 0.83);
      ctx.quadraticCurveTo(x0 + step * 0.7, h * 0.91, x0 + step, h * 0.94);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
    return;
  }

  if (beer.motif === "waves") {
    // Blue with halftone & crisp wave bands (integer repeats)
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    const cols = 32;
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < 14; r++) {
        const x = (c + 0.5) * (w / cols);
        const y = (r + 0.5) * (h * 0.65 / 14);
        const rad = Math.max(1.5, (1 - r / 14) * (w / cols) * 0.22);
        ctx.beginPath();
        ctx.arc(x, y, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const waveColors = ["#639bff", "#ffffff", "#12307a"];
    waveColors.forEach((col, idx) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      const baseY = h * (0.74 + idx * 0.08);
      ctx.moveTo(0, h);
      const cycles = 6;
      for (let x = 0; x <= w; x += w / 120) {
        const angle = (x / w) * Math.PI * 2 * cycles + idx * 1.1;
        ctx.lineTo(x, baseY + Math.sin(angle) * h * 0.03);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
    });
  } else if (beer.motif === "stars") {
    // Near-black with gold stars & moon
    ctx.fillStyle = "#c9962f";
    const stars = 44;
    for (let i = 0; i < stars; i++) {
      const sx = ((i * 173) % 1000) / 1000 * w;
      const sy = ((i * 317) % 1000) / 1000 * h;
      const sr = (i % 3 === 0 ? 7 : 3.5) * (w / 2048);
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
    // Nightjar bird silhouette over moon
    ctx.fillStyle = "rgba(201, 150, 47, 0.22)";
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.62, w * 0.145, 0, Math.PI * 2);
    ctx.fill();
  } else if (beer.motif === "rays") {
    ctx.translate(w * 0.5, h * 0.6);
    ctx.fillStyle = "rgba(255, 118, 0, 0.22)";
    const rays = 28;
    for (let i = 0; i < rays; i++) {
      const a0 = (i / rays) * Math.PI * 2;
      const a1 = a0 + Math.PI / rays;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a0) * w, Math.sin(a0) * w);
      ctx.lineTo(Math.cos(a1) * w, Math.sin(a1) * w);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = "rgba(214, 112, 0, 0.35)";
    ctx.fillRect(0, h * 0.8, w, h * 0.04);
    ctx.fillRect(0, h * 0.87, w, h * 0.06);
    return;
  } else if (beer.motif === "halftone") {
    ctx.fillStyle = "rgba(255, 90, 150, 0.28)";
    const cols = 36;
    const rows = 22;
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        const x = (c + (r % 2) * 0.5) * (w / cols);
        const y = r * (h / rows);
        const dist = Math.abs(r / rows - 0.55);
        const rad = Math.max(2, (1 - dist * 1.4) * (w / cols) * 0.34);
        ctx.beginPath();
        ctx.arc(x, y, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (beer.motif === "rings") {
    ctx.strokeStyle = "rgba(255, 154, 210, 0.26)";
    ctx.lineWidth = Math.max(6, w * 0.008);
    for (let r = 1; r <= 7; r++) {
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.62, r * w * 0.065, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawBackPanel(
  ctx: CanvasRenderingContext2D,
  beer: Beer,
  offsetX: number,
  w: number,
  h: number
) {
  const s = w / 2048;
  const panelW = 540 * s;
  const xStart = offsetX - panelW * 0.5;
  const pad = 42 * s;
  const innerW = panelW - pad * 2;
  const ink = beer.colors.labelInk;
  const mutedInk =
    beer.id === "golden-hour" ? "rgba(22, 18, 14, 0.72)" : "rgba(255, 255, 255, 0.75)";

  ctx.save();
  ctx.fillStyle = beer.id === "golden-hour" ? "rgba(255, 232, 160, 0.2)" : "rgba(0, 0, 0, 0.22)";
  ctx.fillRect(xStart, 80 * s, panelW, h - 160 * s);

  let y = 160 * s;
  const panelTop = y / h;

  ctx.fillStyle = ink;
  ctx.font = `800 ${46 * s}px "Big Shoulders", Impact, sans-serif`;
  ctx.textAlign = "left";
  ctx.fillText("KILNHOUSE", xStart + pad, y);

  y += 38 * s;
  ctx.fillStyle = mutedInk;
  ctx.font = `700 ${19 * s}px "Big Shoulders", sans-serif`;
  ctx.fillText("BREWED & CANNED IN BENGALURU", xStart + pad, y);

  y += 28 * s;
  ctx.strokeStyle = mutedInk;
  ctx.lineWidth = 2 * s;
  ctx.beginPath();
  ctx.moveTo(xStart + pad, y);
  ctx.lineTo(xStart + panelW - pad, y);
  ctx.stroke();

  y += 56 * s;
  const descTop = (y - 30 * s) / h;

  // Description wrapping with marked phrases highlighted
  const words = beer.description.split(" ");
  ctx.font = `italic 400 ${34 * s}px "Instrument Serif", Georgia, serif`;
  let line = "";
  const lines: string[] = [];
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > innerW && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);

  const firstMark = beer.marks[0].phrase.toLowerCase();
  const secondMark = beer.marks[1].phrase.toLowerCase();

  for (const ln of lines) {
    const lower = ln.toLowerCase();
    if (lower.includes(firstMark.split(" ")[0])) {
      ctx.fillStyle = ink;
      ctx.fillRect(xStart + pad - 4 * s, y - 30 * s, ctx.measureText(ln).width + 8 * s, 38 * s);
      ctx.fillStyle = beer.colors.can;
      ctx.fillText(ln, xStart + pad, y);
    } else {
      ctx.fillStyle = ink;
      ctx.fillText(ln, xStart + pad, y);
      if (lower.includes(secondMark.split(" ")[0])) {
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2.5 * s;
        ctx.beginPath();
        ctx.moveTo(xStart + pad, y + 6 * s);
        ctx.lineTo(xStart + pad + ctx.measureText(ln).width * 0.85, y + 6 * s);
        ctx.stroke();
      }
    }
    y += 46 * s;
  }

  const descBottom = y / h;

  y += 34 * s;
  ctx.strokeStyle = mutedInk;
  ctx.beginPath();
  ctx.moveTo(xStart + pad, y);
  ctx.lineTo(xStart + panelW - pad, y);
  ctx.stroke();

  y += 46 * s;
  const specs = [
    ["ABV", beer.abv],
    ["IBU", String(beer.ibu)],
    ["SERVE", `${beer.serveTemp}°C`],
  ];
  for (const [k, v] of specs) {
    ctx.fillStyle = mutedInk;
    ctx.font = `700 ${24 * s}px "Big Shoulders", sans-serif`;
    ctx.textAlign = "left";
    ctx.fillText(k, xStart + pad, y);
    ctx.fillStyle = ink;
    ctx.textAlign = "right";
    ctx.fillText(v, xStart + panelW - pad, y);
    y += 42 * s;
  }

  // Barcode
  y += 28 * s;
  ctx.fillStyle = ink;
  let bx = xStart + pad;
  for (let i = 0; i < 42; i++) {
    const bw = ((i * 7 + beer.index * 3) % 4 === 0 ? 6 : 2.5) * s;
    if (i % 2 === 0) {
      ctx.fillRect(bx, y, bw, 74 * s);
    }
    bx += bw + 3.5 * s;
  }

  const end = Math.min(0.95, (y + 90 * s) / h);
  if (offsetX === 0) {
    RIG.panelBounds = {
      top: 1 - end,
      bottom: 1 - panelTop,
      descTop: 1 - descBottom,
      descBottom: 1 - descTop,
      end: 1 - panelTop,
    };
  }

  ctx.restore();
}

export function paintBeerLabel(beer: Beer): PaintedLabel {
  const existing = labelCache.get(beer.id);
  if (existing) return existing;

  const scale = VIEW.isMobile ? 0.62 : 1;
  const w = Math.round(2048 * scale);
  const h = Math.round(1316 * scale);
  const s = w / 2048;

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  // 1. Flat field colour
  ctx.fillStyle = beer.colors.can;
  ctx.fillRect(0, 0, w, h);

  // 2. Motif pattern
  drawMotif(ctx, beer, w, h);

  // 3. Top KILNHOUSE wordmark with flanking rules (centered at x = w/2)
  const cx = w * 0.5;
  ctx.fillStyle = beer.colors.labelInk;
  ctx.strokeStyle = beer.colors.labelInk;
  ctx.lineWidth = 3 * s;

  ctx.font = `800 ${48 * s}px "Big Shoulders", Impact, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("KILNHOUSE", cx, 130 * s);

  ctx.beginPath();
  ctx.moveTo(cx - 250 * s, 130 * s);
  ctx.lineTo(cx - 110 * s, 130 * s);
  ctx.moveTo(cx + 110 * s, 130 * s);
  ctx.lineTo(cx + 250 * s, 130 * s);
  ctx.stroke();

  // 4. Beer name in Big Shoulders 900 fitted to ~560px with solid offset shadow
  const nameSize = beer.canWord.length > 7 ? 185 * s : 245 * s;
  ctx.font = `900 ${nameSize}px "Big Shoulders", Impact, sans-serif`;
  const measured = ctx.measureText(beer.canWord).width;
  const fitScale = Math.min(1, (560 * s) / Math.max(1, measured));

  ctx.save();
  ctx.translate(cx, 315 * s);
  ctx.scale(fitScale, 1);
  // Screen-print offset shadow
  ctx.fillStyle = beer.id === "nightjar" ? "#5a3d0a" : "rgba(18, 12, 10, 0.72)";
  ctx.fillText(beer.canWord, 12 * s, 12 * s);
  // Foreground name
  ctx.fillStyle = beer.colors.labelInk;
  ctx.fillText(beer.canWord, 0, 0);
  ctx.restore();

  // Style subtitle pill
  ctx.font = `700 ${26 * s}px "Big Shoulders", sans-serif`;
  ctx.fillStyle = beer.colors.labelInk;
  ctx.fillText(`${beer.style.toUpperCase()}  •  ${beer.abv}  •  ${beer.volume.toUpperCase()}`, cx, 468 * s);

  // 5. Big circular badge (~520px wide) with ingredient art
  const badgeR = 250 * s;
  const badgeY = 810 * s;

  ctx.save();
  ctx.fillStyle = beer.id === "nightjar" ? "#1e1916" : "#f2ece1";
  ctx.beginPath();
  ctx.arc(cx, badgeY, badgeR, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = beer.colors.accent;
  ctx.lineWidth = 10 * s;
  ctx.beginPath();
  ctx.arc(cx, badgeY, badgeR - 18 * s, 0, Math.PI * 2);
  ctx.stroke();

  // Primary ingredient inside badge
  drawIngredientArt(
    ctx,
    beer.ingredients[0].type,
    cx,
    badgeY,
    badgeR * 0.68,
    beer.ingredients[0].color
  );

  // Secondary ingredient overlapping lower-left rim of badge
  drawIngredientArt(
    ctx,
    beer.ingredients[1].type,
    cx - badgeR * 0.66,
    badgeY + badgeR * 0.52,
    badgeR * 0.34,
    beer.ingredients[1].color
  );
  ctx.restore();

  // 6. Back panel drawn at both edges (x = 0 and x = w) so it wraps across the seam
  drawBackPanel(ctx, beer, 0, w, h);
  drawBackPanel(ctx, beer, w, w, h);

  // 7. Subtle print grain
  ctx.fillStyle = "rgba(255, 255, 255, 0.03)";
  for (let i = 0; i < 1800; i++) {
    const gx = ((i * 7919) % w);
    const gy = ((i * 6271) % h);
    ctx.fillRect(gx, gy, 2 * s, 2 * s);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.anisotropy = 4;
  texture.needsUpdate = true;

  const result = { canvas, texture };
  labelCache.set(beer.id, result);
  return result;
}

export function paintAllLabelsOnePerFrame(onComplete: (labels: Map<string, PaintedLabel>) => void) {
  let index = 0;
  const step = () => {
    if (index < BEERS.length) {
      paintBeerLabel(BEERS[index]);
      index += 1;
      requestAnimationFrame(step);
    } else {
      onComplete(labelCache);
    }
  };
  requestAnimationFrame(step);
}

export function getCachedLabel(beerId: string): PaintedLabel | undefined {
  return labelCache.get(beerId);
}
