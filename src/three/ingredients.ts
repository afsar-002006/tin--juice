import * as THREE from "three";
import { IngredientKind } from "@/data/beers";

const geoCache = new Map<string, THREE.BufferGeometry>();
const matCache = new Map<string, THREE.Material>();

export function getIngredientGeometry(kind: IngredientKind | "leaf"): THREE.BufferGeometry {
  const existing = geoCache.get(kind);
  if (existing) return existing;

  let geo: THREE.BufferGeometry;

  switch (kind) {
    case "hop": {
      // Pine-cone / hop-cone tapered silhouette via LatheGeometry
      const pts: THREE.Vector2[] = [
        new THREE.Vector2(0.0, -0.42),
        new THREE.Vector2(0.18, -0.34),
        new THREE.Vector2(0.32, -0.15),
        new THREE.Vector2(0.34, 0.08),
        new THREE.Vector2(0.24, 0.28),
        new THREE.Vector2(0.09, 0.42),
        new THREE.Vector2(0.0, 0.46),
      ];
      geo = new THREE.LatheGeometry(pts, 12);
      break;
    }
    case "grapefruit":
    case "lime":
    case "lemon": {
      if (kind === "lemon") {
        const pts: THREE.Vector2[] = [
          new THREE.Vector2(0.0, -0.46),
          new THREE.Vector2(0.12, -0.38),
          new THREE.Vector2(0.31, -0.18),
          new THREE.Vector2(0.34, 0.0),
          new THREE.Vector2(0.31, 0.18),
          new THREE.Vector2(0.12, 0.38),
          new THREE.Vector2(0.0, 0.46),
        ];
        geo = new THREE.LatheGeometry(pts, 20);
      } else {
        geo = new THREE.SphereGeometry(0.38, 22, 18);
        geo.scale(1, 0.92, 0.96);
      }
      break;
    }
    case "mango": {
      const pts: THREE.Vector2[] = [
        new THREE.Vector2(0.0, -0.46),
        new THREE.Vector2(0.22, -0.38),
        new THREE.Vector2(0.36, -0.12),
        new THREE.Vector2(0.34, 0.18),
        new THREE.Vector2(0.2, 0.38),
        new THREE.Vector2(0.0, 0.45),
      ];
      geo = new THREE.LatheGeometry(pts, 20);
      geo.scale(1.05, 1.0, 0.85);
      break;
    }
    case "bean": {
      geo = new THREE.SphereGeometry(0.32, 18, 14);
      geo.scale(0.78, 1.15, 0.6);
      break;
    }
    case "nib": {
      geo = new THREE.DodecahedronGeometry(0.28, 0);
      geo.scale(1.1, 0.8, 0.75);
      break;
    }
    case "salt": {
      geo = new THREE.BoxGeometry(0.36, 0.36, 0.36);
      break;
    }
    case "grain":
    case "oat": {
      geo = new THREE.CapsuleGeometry(0.14, 0.3, 6, 12);
      geo.scale(1, 1, 0.55);
      break;
    }
    case "kokum":
    case "berry": {
      geo = new THREE.SphereGeometry(0.34, 18, 16);
      geo.scale(1.05, 0.88, 1.05);
      break;
    }
    case "leaf":
    default: {
      const shape = new THREE.Shape();
      shape.moveTo(0, -0.45);
      shape.quadraticCurveTo(0.3, -0.1, 0.22, 0.25);
      shape.quadraticCurveTo(0.08, 0.42, 0, 0.5);
      shape.quadraticCurveTo(-0.08, 0.42, -0.22, 0.25);
      shape.quadraticCurveTo(-0.3, -0.1, 0, -0.45);
      geo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.03,
        bevelEnabled: true,
        bevelSize: 0.012,
        bevelThickness: 0.012,
        bevelSegments: 2,
      });
      geo.center();
      break;
    }
  }

  geoCache.set(kind, geo);
  return geo;
}

export function getIngredientMaterial(
  kind: IngredientKind | "leaf",
  overrideColor?: string
): THREE.MeshStandardMaterial {
  const key = `${kind}:${overrideColor ?? ""}`;
  const existing = matCache.get(key);
  if (existing) return existing as THREE.MeshStandardMaterial;

  const defaultColors: Record<string, { color: string; roughness: number; metalness: number }> = {
    hop: { color: "#76b83b", roughness: 0.68, metalness: 0.02 },
    grapefruit: { color: "#eb6746", roughness: 0.52, metalness: 0.0 },
    lime: { color: "#4da828", roughness: 0.48, metalness: 0.0 },
    lemon: { color: "#f6cf24", roughness: 0.46, metalness: 0.0 },
    mango: { color: "#ff8c28", roughness: 0.42, metalness: 0.0 },
    bean: { color: "#462614", roughness: 0.45, metalness: 0.05 },
    nib: { color: "#361e12", roughness: 0.6, metalness: 0.02 },
    salt: { color: "#f7b2c9", roughness: 0.2, metalness: 0.08 },
    grain: { color: "#d6a449", roughness: 0.72, metalness: 0.0 },
    oat: { color: "#e8d2a6", roughness: 0.8, metalness: 0.0 },
    kokum: { color: "#5e1543", roughness: 0.44, metalness: 0.05 },
    berry: { color: "#c21d58", roughness: 0.4, metalness: 0.02 },
    leaf: { color: "#54a12c", roughness: 0.55, metalness: 0.0 },
  };

  const cfg = defaultColors[kind] ?? defaultColors.leaf;
  const mat = new THREE.MeshStandardMaterial({
    color: overrideColor || cfg.color,
    roughness: cfg.roughness,
    metalness: cfg.metalness,
  });

  if (kind === "salt") {
    mat.transparent = true;
    mat.opacity = 0.88;
  }

  matCache.set(key, mat);
  return mat;
}
