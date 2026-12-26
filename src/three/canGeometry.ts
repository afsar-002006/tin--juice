import * as THREE from "three";

// 500 ml sleek beverage can proportions (total height ~2.68, radius ~0.57)
export const CAN_HEIGHT = 2.68;
export const CAN_RADIUS = 0.57;
export const LABEL_BOTTOM_Y = -1.04;
export const LABEL_TOP_Y = 0.98;
export const CAN_TOP_Y = 1.32;

export interface CanGeometryBundle {
  labelGeo: THREE.BufferGeometry;
  shoulderGeo: THREE.BufferGeometry;
  metalGeo: THREE.BufferGeometry;
  tabGeo: THREE.BufferGeometry;
  sheenGeo: THREE.BufferGeometry;
}

let sharedBundle: CanGeometryBundle | null = null;

export function getCanGeometries(): CanGeometryBundle {
  if (sharedBundle) return sharedBundle;

  // Label wall cylinder: open-ended, UV u=0.5 faces +Z when thetaStart = -Math.PI
  const labelHeight = LABEL_TOP_Y - LABEL_BOTTOM_Y;
  const labelGeo = new THREE.CylinderGeometry(
    CAN_RADIUS,
    CAN_RADIUS,
    labelHeight,
    72,
    1,
    true,
    -Math.PI,
    Math.PI * 2
  );
  labelGeo.translate(0, (LABEL_TOP_Y + LABEL_BOTTOM_Y) * 0.5, 0);

  const sheenGeo = new THREE.CylinderGeometry(
    CAN_RADIUS * 1.004,
    CAN_RADIUS * 1.004,
    labelHeight,
    64,
    1,
    true,
    -Math.PI,
    Math.PI * 2
  );
  sheenGeo.translate(0, (LABEL_TOP_Y + LABEL_BOTTOM_Y) * 0.5, 0);

  // Top shoulder curving from CAN_RADIUS (0.57) up to neck rim (0.46)
  const shoulderPoints: THREE.Vector2[] = [
    new THREE.Vector2(CAN_RADIUS, LABEL_TOP_Y),
    new THREE.Vector2(CAN_RADIUS * 0.985, LABEL_TOP_Y + 0.06),
    new THREE.Vector2(CAN_RADIUS * 0.93, LABEL_TOP_Y + 0.14),
    new THREE.Vector2(CAN_RADIUS * 0.85, LABEL_TOP_Y + 0.22),
    new THREE.Vector2(0.455, LABEL_TOP_Y + 0.27),
  ];
  const shoulderGeo = new THREE.LatheGeometry(shoulderPoints, 64);

  // Metal lid + countersink + bottom chime + dome merged via lathe profile
  const metalTopPoints: THREE.Vector2[] = [
    new THREE.Vector2(0.455, LABEL_TOP_Y + 0.27),
    new THREE.Vector2(0.485, CAN_TOP_Y),
    new THREE.Vector2(0.465, CAN_TOP_Y + 0.025),
    new THREE.Vector2(0.435, CAN_TOP_Y),
    new THREE.Vector2(0.425, CAN_TOP_Y - 0.065),
    new THREE.Vector2(0.39, CAN_TOP_Y - 0.072),
    new THREE.Vector2(0.0, CAN_TOP_Y - 0.072),
  ];
  const lidGeo = new THREE.LatheGeometry(metalTopPoints, 64);

  const bottomPoints: THREE.Vector2[] = [
    new THREE.Vector2(0.0, -1.2),
    new THREE.Vector2(0.36, -1.23),
    new THREE.Vector2(0.43, -1.34),
    new THREE.Vector2(0.465, -1.34),
    new THREE.Vector2(0.505, -1.24),
    new THREE.Vector2(0.555, -1.12),
    new THREE.Vector2(CAN_RADIUS, LABEL_BOTTOM_Y),
  ];
  const bottomGeo = new THREE.LatheGeometry(bottomPoints, 64);

  const metalGeo = mergeBufferGeometriesSimple([lidGeo, bottomGeo]);

  // Pull-tab on top lid
  const tabShape = new THREE.Shape();
  tabShape.absarc(0, 0.11, 0.085, 0, Math.PI, false);
  tabShape.lineTo(-0.085, -0.14);
  tabShape.absarc(0, -0.14, 0.075, Math.PI, Math.PI * 2, false);
  tabShape.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, 0.11, 0.045, 0, Math.PI * 2, true);
  tabShape.holes.push(hole);

  const tabGeo = new THREE.ExtrudeGeometry(tabShape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelSize: 0.004,
    bevelThickness: 0.004,
    bevelSegments: 2,
  });
  tabGeo.rotateX(-Math.PI / 2);
  tabGeo.translate(0, CAN_TOP_Y - 0.06, -0.05);

  sharedBundle = {
    labelGeo,
    shoulderGeo,
    metalGeo,
    tabGeo,
    sheenGeo,
  };
  return sharedBundle;
}

function mergeBufferGeometriesSimple(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  let totalVerts = 0;
  let totalIndices = 0;
  const nonIndexed = geos.map((g) => (g.index ? g.toNonIndexed() : g));

  for (const g of nonIndexed) {
    totalVerts += g.attributes.position.count;
    totalIndices += g.attributes.position.count;
  }

  const pos = new Float32Array(totalVerts * 3);
  const norm = new Float32Array(totalVerts * 3);
  const uv = new Float32Array(totalVerts * 2);

  let offset = 0;
  for (const g of nonIndexed) {
    const p = g.attributes.position;
    const n = g.attributes.normal;
    const u = g.attributes.uv;
    pos.set(p.array as Float32Array, offset * 3);
    if (n) norm.set(n.array as Float32Array, offset * 3);
    if (u) uv.set(u.array as Float32Array, offset * 2);
    offset += p.count;
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  merged.setAttribute("normal", new THREE.BufferAttribute(norm, 3));
  merged.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  void totalIndices;
  return merged;
}

export interface LabelShaderUniforms {
  uSpot: { value: number };
  uLitRow: { value: number };
  uFrost: { value: number };
  uDataMap: { value: THREE.Texture | null };
  uMistMap: { value: THREE.Texture | null };
}

export function createLabelMaterial(
  labelTex: THREE.Texture,
  roughnessStrip: THREE.Texture,
  uniforms: LabelShaderUniforms
): THREE.MeshPhysicalMaterial {
  const mat = new THREE.MeshPhysicalMaterial({
    map: labelTex,
    metalness: 0.15,
    roughness: 0.24,
    roughnessMap: roughnessStrip,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
  });

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uSpot = uniforms.uSpot;
    shader.uniforms.uLitRow = uniforms.uLitRow;
    shader.uniforms.uFrost = uniforms.uFrost;
    shader.uniforms.uDataMap = uniforms.uDataMap;
    shader.uniforms.uMistMap = uniforms.uMistMap;

    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
         varying vec2 vLabelUv;`
      )
      .replace(
        "#include <uv_vertex>",
        `#include <uv_vertex>
         vLabelUv = uv;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
         uniform float uSpot;
         uniform float uLitRow;
         uniform float uFrost;
         uniform sampler2D uDataMap;
         uniform sampler2D uMistMap;
         varying vec2 vLabelUv;`
      )
      .replace(
        "#include <map_fragment>",
        `#ifdef USE_MAP
          vec2 sampleUv = vLabelUv;
          float beadCov = 0.0;
          float mistAmt = 0.0;
          if (uFrost > 0.001) {
            vec4 dSample = texture2D(uDataMap, vLabelUv);
            mistAmt = texture2D(uMistMap, vLabelUv).r * uFrost;
            beadCov = dSample.b * uFrost;
            vec2 refractOff = (dSample.rg - 0.5) * 0.032 * uFrost * dSample.b;
            sampleUv += refractOff;
          }
          vec4 sampledDiffuseColor = texture2D(map, sampleUv);
          if (uFrost > 0.001) {
            // Wet darkened print under droplets & pale frosty mist
            sampledDiffuseColor.rgb = mix(sampledDiffuseColor.rgb, sampledDiffuseColor.rgb * 0.72, beadCov * 0.65);
            sampledDiffuseColor.rgb = mix(sampledDiffuseColor.rgb, vec3(0.84, 0.91, 0.97), mistAmt * 0.38);
            // Lower caustic rim on beads
            float lowerRim = smoothstep(0.45, 0.65, texture2D(uDataMap, vLabelUv + vec2(0.0, 0.004)).g) * beadCov;
            sampledDiffuseColor.rgb += vec3(0.18, 0.22, 0.26) * lowerRim;
          }
          if (uSpot > 0.001) {
            float dist = abs(vLabelUv.y - uLitRow);
            float band = exp(-(dist * dist) / (2.0 * 0.032 * 0.032));
            float spill = exp(-(dist * dist) / (2.0 * 0.14 * 0.14)) * 0.22;
            float lightMult = mix(1.0, 0.12 + band * 1.15 + spill, uSpot);
            sampledDiffuseColor.rgb *= lightMult;
          }
          diffuseColor *= sampledDiffuseColor;
        #endif`
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
         if (uFrost > 0.001) {
           float mR = texture2D(uMistMap, vLabelUv).r * uFrost;
           float bR = texture2D(uDataMap, vLabelUv).b * uFrost;
           roughnessFactor = mix(roughnessFactor, 0.72, mR * 0.7);
           roughnessFactor = mix(roughnessFactor, 0.05, bR * 0.9);
         }`
      );
  };
  mat.customProgramCacheKey = () => "kilnhouse-label-v1";
  return mat;
}
