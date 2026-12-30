// Shared Ceramic PBR Materials, Procedural Glaze & Colorblind-Safe Motif Textures,
// Kiln Studio PMREM Environment, Tile Mesh Builder, and Safe GPU Resource Disposal.

import * as THREE from 'three';
import { getTileChannels } from '../puzzle/graph.js';
import { DIR_WORLD_VEC, TILE_FOOTPRINT, modelFor, rotToYawRad } from './asset-manifest.js';

export const INK_HEX = { clear: 0x1c8a90, indigo: 0x2e4ea4, vermilion: 0xcf4826, plum: 0x84366e };
export const TILE_SPACING = 1.06;
// Fallback water heights for procedural blocks before GLB models load.
export const GROUND_WATER_Y = 0.29;
export const ARCH_WATER_Y = 0.67;
const GROOVE_DROP = 0.085; // Keeps the drawn fallback groove below the water.
const TILE_ELEV = 0.38;
const EDGE_FILL = 0.54; // Low-arch edges meet the ceramic walls cleanly inside the trough.
const CROWN_FILL = 0.69; // Rounded crown rises gently above the edges (~two thirds up), still strictly below both lips.
const SLOPE_FOOT = { edge: 0.61, crown: 0.74 }, SLOPE_HEAD = { edge: 0.665, crown: 0.77 }; // On a slope the near wall hides more of the water, so it stands higher there; less at the foot, where the walls open.
const SEAM_INSET = 0.002; // Calm rounded thread across block gaps, just inside the narrower inner channel.
const MAX_SEAM_HALF_W = 0.078; // Never wider than 0.156 across an open gap, even between the widest mouths.
// Measured by raycasting down onto each normalized GLB at TILE_FOOTPRINT=0.92 and group.y=0.02 (raised non-bridge/ramp tiles add +0.38).
const CHANNEL_PROFILES = {
  ceramic_straight:       { floor: 0.254, lip: 0.359, halfW: 0.086, innerHalfW: 0.077 },
  ceramic_straight_fixed: { floor: 0.243, lip: 0.351, halfW: 0.090, innerHalfW: 0.081 },
  ceramic_curve:          { floor: 0.273, lip: 0.363, halfW: 0.094, innerHalfW: 0.077, bendHalfW: 0.100, arcR: 0.35, edgeR: 0.452 },
  ceramic_curve_fixed:    { floor: 0.268, lip: 0.372, halfW: 0.088, innerHalfW: 0.079, bendHalfW: 0.098, arcR: 0.35 },
  ceramic_bridge:         { floor: 0.256, lip: 0.363, halfW: 0.088, innerHalfW: 0.079, upper: { floor: 0.644, lip: 0.746, halfW: 0.088, innerHalfW: 0.079 } },
  ceramic_ramp:           { low: { floor: 0.238, lip: 0.352, halfW: 0.088, innerHalfW: 0.078, fill: SLOPE_FOOT }, high: { floor: 0.605, lip: 0.714, halfW: 0.086, innerHalfW: 0.078, fill: SLOPE_HEAD } },
  ceramic_source:         { floor: 0.264, lip: 0.384, halfW: 0.092, innerHalfW: 0.083 },
  ink_basin_straight:     { floor: 0.259, lip: 0.358, halfW: 0.090, innerHalfW: 0.083 },
  ink_basin_corner:       { floor: 0.249, lip: 0.350, halfW: 0.094, innerHalfW: 0.083 },
  ink_basin_tee:          { floor: 0.256, lip: 0.354, halfW: 0.092, innerHalfW: 0.081, edgeR: 0.451 },
  press_frame:            { floor: 0.264, lip: 0.375, halfW: 0.092, innerHalfW: 0.081 },
};

function channelLevel({ floor, lip, halfW, innerHalfW, bendHalfW, arcR, edgeR, fill = { edge: EDGE_FILL, crown: CROWN_FILL } }, elev = 0) {
  const fl = floor + elev;
  const lp = lip + elev;
  const depth = lp - fl;
  return {
    floor: fl,
    lip: lp,
    edgeY: fl + depth * fill.edge,
    top: fl + depth * fill.crown,
    halfW,
    innerHalfW: innerHalfW ?? halfW,
    bendHalfW: bendHalfW ?? halfW,
    arcR,
    edgeR: edgeR ?? 0.458,
  };
}

export function channelProfileFor(tile, z = 0, useGlb = true) {
  const m = useGlb ? modelFor(tile) : null;
  const spec = m && CHANNEL_PROFILES[m.asset.id];
  const elev = tile.z === 1 && tile.type !== 'bridge' && tile.type !== 'ramp' ? TILE_ELEV : 0;
  if (!spec) {
    const base = z === 1 ? ARCH_WATER_Y : GROUND_WATER_Y;
    return {
      floor: base - 0.036,
      lip: base + 0.068,
      edgeY: base + 0.012,
      top: base + 0.034,
      halfW: 0.082,
      innerHalfW: 0.080,
      bendHalfW: 0.082,
      edgeR: 0.448,
      procedural: true,
    };
  }
  if (spec.low) return channelLevel(z === 1 ? spec.high : spec.low, 0);
  if (spec.upper && z === 1) return channelLevel(spec.upper, 0);
  return channelLevel(spec, elev);
}

export function portPoint(dir, y, half = 0.48) {
  const vec = DIR_WORLD_VEC[dir];
  if (!vec) return new THREE.Vector3(0, y, 0);
  return new THREE.Vector3(vec[0] * half, y, vec[2] * half);
}

function makeStandard(color, roughness = 0.65, metalness = 0.06, extra = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  m.userData.shared = true;
  return m;
}

function makePorcelain(color, roughness = 0.14, clearcoat = 1.0, clearcoatRoughness = 0.04, extra = {}) {
  const m = new THREE.MeshPhysicalMaterial({
    color,
    roughness,
    metalness: 0.0,
    clearcoat,
    clearcoatRoughness,
    reflectivity: 0.9,
    ...extra,
  });
  m.userData.shared = true;
  return m;
}

function makeCrackleMap(baseHex, lineHex) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = lineHex;
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.22;
  // Deterministic fine celadon glaze crackle veins (0 randomness for repeatable visuals)
  const segs = [
    [0, 18, 44, 34, 92, 22, 128, 38],
    [12, 0, 38, 48, 28, 96, 52, 128],
    [76, 0, 66, 52, 96, 86, 82, 128],
    [0, 82, 54, 72, 102, 98, 128, 88],
  ];
  for (const pts of segs) {
    ctx.beginPath();
    ctx.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.userData = { shared: true };
  return tex;
}

function makePigmentEmblemMap(colorKey) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const hex = `#${(INK_HEX[colorKey] || INK_HEX.clear).toString(16).padStart(6, '0')}`;
  ctx.fillStyle = hex;
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#fff7df';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (colorKey === 'indigo') {
    for (const y of [48, 78]) {
      ctx.beginPath();
      ctx.moveTo(26, y);
      ctx.quadraticCurveTo(46, y - 14, 64, y);
      ctx.quadraticCurveTo(82, y + 14, 102, y);
      ctx.stroke();
    }
  } else if (colorKey === 'vermilion') {
    ctx.beginPath();
    ctx.moveTo(64, 24);
    ctx.lineTo(104, 64);
    ctx.lineTo(64, 104);
    ctx.lineTo(24, 64);
    ctx.closePath();
    ctx.stroke();
  } else if (colorKey === 'plum') {
    ctx.beginPath();
    ctx.moveTo(64, 24); ctx.lineTo(64, 104);
    ctx.moveTo(24, 64); ctx.lineTo(104, 64);
    ctx.moveTo(36, 36); ctx.lineTo(92, 92);
    ctx.moveTo(92, 36); ctx.lineTo(36, 92);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(64, 64, 24, 0, Math.PI * 2);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.userData = { shared: true };
  return tex;
}

function sharedGeo(geo) {
  geo.userData.shared = true;
  return geo;
}

// One stroke of a brush from a to b, with round ends, r and s being half its width there.
function brush(ax, ay, r, bx, by, s) {
  const way = Math.atan2(by - ay, bx - ax), end = (x, y, w, from) => Array.from({ length: 9 }, (_, i) => new THREE.Vector2(x + w * Math.cos(from + i / 8 * Math.PI), y + w * Math.sin(from + i / 8 * Math.PI)));
  return new THREE.Shape([...end(ax, ay, r, way + Math.PI / 2), ...end(bx, by, s, way - Math.PI / 2)]);
}

export const SHARED_GEO = {
  plinth: sharedGeo(new THREE.BoxGeometry(0.92, 0.28, 0.92)),
  collar: sharedGeo(new THREE.BoxGeometry(0.96, 0.07, 0.96)),
  pedestal: sharedGeo(new THREE.BoxGeometry(0.84, 0.38, 0.84)),
  pier: sharedGeo(new THREE.BoxGeometry(0.14, 0.42, 0.46)),
  bridgeDeck: sharedGeo(new THREE.BoxGeometry(0.94, 0.12, 0.44)),
  spout: sharedGeo(new THREE.CylinderGeometry(0.16, 0.24, 0.32, 16)),
  spoutDrop: sharedGeo(new THREE.SphereGeometry(0.14, 16, 12)),
  bowl: sharedGeo(new THREE.CylinderGeometry(0.32, 0.25, 0.2, 20)),
  pool: sharedGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 20)),
  stampPaper: sharedGeo(new THREE.BoxGeometry(0.68, 0.05, 0.52)),
  stampHead: sharedGeo(new THREE.BoxGeometry(0.56, 0.14, 0.56)),
  errorRing: sharedGeo(new THREE.TorusGeometry(0.34, 0.045, 8, 24)),
  leakMarker: sharedGeo(new THREE.OctahedronGeometry(0.13, 0)),
  cursorRing: sharedGeo(new THREE.RingGeometry(0.42, 0.52, 4)),
  poursHere: sharedGeo(new THREE.ExtrudeGeometry([brush(0, 0.16, 0.01, 0, -0.14, 0.026), brush(-0.12, -0.03, 0.014, 0, -0.155, 0.026), brush(0.12, -0.03, 0.014, 0, -0.155, 0.026)], { depth: 0.012, bevelEnabled: false }).rotateX(-Math.PI / 2)), // An arrow that points south until it is turned.
};

const crackleMovable = makeCrackleMap('#f6e8c8', '#a3895d');
const crackleLocked = makeCrackleMap('#d2bc9a', '#8c7451');

export const MAT = {
  walnut: makeStandard(0x36261c, 0.76, 0.04),
  slate: makeStandard(0x142e2b, 0.68, 0.08),
  brass: makeStandard(0xdca952, 0.28, 0.84),
  stoneLocked: makePorcelain(0xffffff, 0.34, 0.55, 0.14, crackleLocked ? { map: crackleLocked } : { color: 0xd2bc9a }),
  stoneMovable: makePorcelain(0xa8d3b2, 0.14, 1.0, 0.04, crackleMovable ? { map: crackleMovable } : { color: 0xa8d3b2 }), // Green like the glazed models, so that a block that turns can be told apart before its model arrives.
  archIvory: makePorcelain(0xfdf5e2, 0.10, 1.0, 0.03),
  groove: makeStandard(0x553f29, 0.84, 0.02),
  paper: makeStandard(0xfff1cf, 0.88, 0.0),
  leak: makeStandard(0xc83721, 0.32, 0.1, { emissive: 0x621208, emissiveIntensity: 0.75 }),
  cursor: makeStandard(0xffe08a, 0.25, 0.4, { emissive: 0xf4c77b, emissiveIntensity: 0.65, side: THREE.DoubleSide }),
  droplet: makePorcelain(0xffffff, 0.06, 1.0, 0.02),
  ink: Object.fromEntries(
    Object.entries(INK_HEX).map(([k, hex]) => [
      k,
      makePorcelain(hex, 0.08, 1.0, 0.02, { emissive: hex, emissiveIntensity: 0.22 }),
    ]),
  ),
  // Deeper than the emblem inks: on jade glaze the lighter teal had the same brightness as the tile.
  water: Object.fromEntries(
    Object.entries(INK_HEX).map(([k, hex]) => [
      k,
      // A dark body and sharper window reflection keep the ripples distinct at close range.
      makePorcelain(new THREE.Color(hex).multiplyScalar(0.5), 0.05, 1.0, 0.02, { reflectivity: 1, emissive: hex, emissiveIntensity: 0 }),
    ]),
  ),
  emblem: Object.fromEntries(
    Object.entries(INK_HEX).map(([k, hex]) => {
      const map = makePigmentEmblemMap(k);
      return [
        k,
        makePorcelain(map ? 0xffffff : hex, 0.16, 1.0, 0.04, map ? { map, emissive: hex, emissiveIntensity: 0.14 } : { emissive: hex, emissiveIntensity: 0.22 }),
      ];
    }),
  ),
};

function buildStudioEnvironment(renderer, backgroundHex, panels) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(backgroundHex);

  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const tempMats = [];
  for (const p of panels) {
    const color = p.rgb ? new THREE.Color().setRGB(...p.rgb) : new THREE.Color(p.color);
    const mat = new THREE.MeshBasicMaterial({ color });
    tempMats.push(mat);
    const m = new THREE.Mesh(boxGeo, mat);
    m.position.set(...p.pos);
    m.scale.set(...p.scale);
    envScene.add(m);
  }
  const renderTarget = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  boxGeo.dispose();
  for (const m of tempMats) m.dispose();
  return { texture: renderTarget.texture, renderTarget };
}

// Procedural offline kiln-studio HDR-like environment for porcelain clearcoat reflections (0 external files).
export function createKilnEnvironment(renderer) {
  return buildStudioEnvironment(renderer, 0x132b29, [
    { pos: [0, 7, 2], scale: [8, 0.2, 5], color: 0xfff0d4 },
    { pos: [-7, 3, -3], scale: [0.2, 5, 8], color: 0x7fd2c8 },
    { pos: [7, 4, 3], scale: [0.2, 4, 6], color: 0xffd194 },
    { pos: [0, -5, 0], scale: [12, 0.2, 12], color: 0x2b1d14 },
  ]);
}

// Evening reflections beside the burning kiln: low HDR firelight on the right, deep blue-green dusk on the left and overhead.
export function createEveningEnvironment(renderer) {
  return buildStudioEnvironment(renderer, 0x05161f, [
    { pos: [7.2, 1.1, 0.8], scale: [0.3, 3.1, 6.4], rgb: [4.4, 1.38, 0.20] },
    { pos: [5.4, 3.0, -4.2], scale: [2.2, 1.8, 0.3], rgb: [4.4, 1.85, 0.55] },
    { pos: [5.6, 0.55, 4.3], scale: [3.2, 1.8, 0.3], rgb: [2.5, 0.78, 0.14] },
    { pos: [-7.2, 1.6, -2.2], scale: [0.3, 3.4, 6.8], rgb: [0.16, 0.50, 0.74] },
    { pos: [0, 7.6, -1.2], scale: [8.4, 0.2, 5.4], rgb: [0.15, 0.24, 0.35] },
    { pos: [-4.5, 1.5, -4.2], scale: [1.3, 1.3, 1.3], rgb: [2.0, 1.15, 0.36] },
    { pos: [0, -5, 0], scale: [12, 0.2, 12], rgb: [0.16, 0.07, 0.03] },
  ]);
}

const WATER_MATS = Object.values(MAT.water);
const EMBLEM_MAP_MATS = Object.values(MAT.emblem).filter(m => Boolean(m.map));
let lastGlazeMood = -1;

// Preserves liquid ink chroma inside shadowed ceramic channels under warm low kiln light; exact daylight at 0.
export function setGlazeKilnMood(amount) {
  const m = Math.max(0, Math.min(1, amount));
  if (m === lastGlazeMood) return;
  lastGlazeMood = m;
  const waterEmissive = 0.17 * m;
  const emblemEmissive = 0.14 + 0.14 * m;
  for (let i = 0; i < WATER_MATS.length; i += 1) WATER_MATS[i].emissiveIntensity = waterEmissive;
  for (const sign of EMBLEM_MAP_MATS) {
    sign.emissiveIntensity = emblemEmissive;
    // Seen from the side, the warm light on the shiny signs made indigo and plum alike.
    sign.clearcoat = 1 - 0.85 * m;
    sign.specularIntensity = 1 - 0.8 * m;
  }
}

// Shared geometry and materials survive disposeObject3D, so a loaded model is uploaded to the GPU once.
function markSharedTree(root) {
  root.traverse(n => {
    if (n.geometry) n.geometry.userData = { ...n.geometry.userData, shared: true };
    if (n.material) {
      const ms = Array.isArray(n.material) ? n.material : [n.material];
      for (const m of ms) m.userData = { ...m.userData, shared: true };
    }
  });
}

export function disposeObject3D(root) {
  root.traverse(obj => {
    if (obj.geometry && !obj.geometry.userData?.shared) {
      obj.geometry.dispose();
    }
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of mats) {
        if (!mat || mat.userData?.shared) continue;
        for (const v of Object.values(mat)) {
          if (v?.isTexture && !v.userData?.shared) v.dispose();
        }
        mat.dispose();
      }
    }
  });
}

// Disposes a loaded GLB asset tree whose geometries/materials were marked shared for board rebuilds.
export function disposeAssetTree(root) {
  const seenTex = new Set();
  root.traverse(obj => {
    obj.geometry?.dispose?.();
    if (!obj.material) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of mats) {
      if (!mat) continue;
      for (const v of Object.values(mat)) {
        if (v?.isTexture && !v.userData?.shared && !seenTex.has(v)) {
          seenTex.add(v);
          if (typeof v.image?.close === 'function') v.image.close();
          v.dispose();
        }
      }
      mat.dispose();
    }
  });
}

// Rounded low-arch stream filling a carved channel and narrowing smoothly to a rounded thread across block gaps.
// Ordered segment by segment so drawRange animates the pour smoothly along each block.
export const WATER = { segments: 32, sides: 14 };
export const seamHalfWidth = (wA, wB = wA) => Math.min(wA, wB, MAX_SEAM_HALF_W + SEAM_INSET) - SEAM_INSET;
const STREAM_HALF = TILE_SPACING / 2; // 0.53: meets the neighboring tile's stream cleanly at the seam.
const TAPER_SPAN = 0.025; // Soft narrowing right across the block's outer mouth before the bevel drops away.
const TOP_NORMAL_ARC = Math.PI * 0.5 * 0.72; // Sweeps arch normals ±65° across the stream for bright specular shine without dark 90° wall edges.

function smooth01(t) {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

export function streamSamples(tile, enterDir, exitDir, zIn, zOut, enterJoin, exitJoin, useGlb = true, { segments } = WATER) {
  const pIn = channelProfileFor(tile, zIn, useGlb);
  const pOut = channelProfileFor(tile, zOut, useGlb);
  const defaultJoin = p => ({
    top: p.top,
    edgeY: p.edgeY,
    floor: p.floor,
    halfW: seamHalfWidth(p.innerHalfW),
  });
  const jIn = enterJoin ?? defaultJoin(pIn);
  const jOut = exitJoin ?? defaultJoin(pOut);
  const isStart = enterDir === 'SRC' || enterDir === 'START';
  const isEnd = exitDir === 'END';
  const uIn = isStart ? null : DIR_WORLD_VEC[enterDir];
  const uOut = isEnd ? null : DIR_WORLD_VEC[exitDir];
  const lerpVal = (a, b, f) => a + (b - a) * f;
  const taperHalfW = (p, j, r, baseW = p.halfW) => {
    const endR = p.edgeR ?? 0.448;
    const startR = endR - TAPER_SPAN;
    if (r <= startR) return baseW;
    if (r >= endR) return j.halfW;
    return lerpVal(baseW, j.halfW, smooth01((r - startR) / (endR - startR)));
  };
  const blendJoinY = (p, j, r) => {
    const endR = p.edgeR ?? 0.448;
    const f = r > endR ? smooth01((r - endR) / (STREAM_HALF - endR)) : 0;
    return {
      top: lerpVal(p.top, j.top, f),
      edgeY: lerpVal(p.edgeY, j.edgeY, f),
      floor: lerpVal(p.floor, j.floor, f),
    };
  };

  const samples = [];
  const isOrthogonal = !isStart && !isEnd && uIn[0] * uOut[0] + uIn[2] * uOut[2] === 0;
  if (isOrthogonal && pIn.arcR) {
    const R = pIn.arcR;
    const stub = STREAM_HALF - R;
    const stubSegs = Math.max(2, Math.ceil(segments * (stub / (2 * stub + Math.PI * 0.5 * R))));
    const arcSegs = segments - 2 * stubSegs;
    for (let i = 0; i <= segments; i += 1) {
      let x, z, tx, tz, yProf, halfW;
      if (i <= stubSegs) {
        const r = STREAM_HALF - (i / stubSegs) * stub;
        x = uIn[0] * r; z = uIn[2] * r;
        tx = -uIn[0]; tz = -uIn[2];
        const endR = pIn.edgeR ?? 0.458;
        const startR = Math.max(R, endR - TAPER_SPAN);
        const bend = Math.max(0, 1 - (r - R) / Math.max(startR - R, 0.001));
        const baseW = lerpVal(pIn.halfW, pIn.bendHalfW, bend);
        yProf = blendJoinY(pIn, jIn, r);
        halfW = taperHalfW(pIn, jIn, r, baseW);
      } else if (i >= stubSegs + arcSegs) {
        const r = R + ((i - stubSegs - arcSegs) / stubSegs) * stub;
        x = uOut[0] * r; z = uOut[2] * r;
        tx = uOut[0]; tz = uOut[2];
        const endR = pOut.edgeR ?? 0.458;
        const startR = Math.max(R, endR - TAPER_SPAN);
        const bend = Math.max(0, 1 - (r - R) / Math.max(startR - R, 0.001));
        const baseW = lerpVal(pOut.halfW, pOut.bendHalfW, bend);
        yProf = blendJoinY(pOut, jOut, r);
        halfW = taperHalfW(pOut, jOut, r, baseW);
      } else {
        const th = ((i - stubSegs) / arcSegs) * (Math.PI / 2);
        const c = Math.cos(th), sn = Math.sin(th);
        x = (uIn[0] + uOut[0]) * R - uOut[0] * R * c - uIn[0] * R * sn;
        z = (uIn[2] + uOut[2]) * R - uOut[2] * R * c - uIn[2] * R * sn;
        tx = uOut[0] * sn - uIn[0] * c;
        tz = uOut[2] * sn - uIn[2] * c;
        yProf = { top: pIn.top, edgeY: pIn.edgeY, floor: pIn.floor };
        halfW = pIn.bendHalfW;
      }
      samples.push({ x, z, tx, tz, ...yProf, halfW });
    }
    return samples;
  }

  // Procedural curves without a loaded GLB follow the drawn QuadraticBezier groove through tile center (0, 0).
  if (isOrthogonal) {
    const p0x = uIn[0] * STREAM_HALF, p0z = uIn[2] * STREAM_HALF;
    const p2x = uOut[0] * STREAM_HALF, p2z = uOut[2] * STREAM_HALF;
    for (let i = 0; i <= segments; i += 1) {
      const t = i / segments;
      const omt = 1 - t;
      const x = omt * omt * p0x + t * t * p2x;
      const z = omt * omt * p0z + t * t * p2z;
      const dtx = -2 * omt * p0x + 2 * t * p2x;
      const dtz = -2 * omt * p0z + 2 * t * p2z;
      const tLen = Math.hypot(dtx, dtz) || 1;
      const rIn = x * uIn[0] + z * uIn[2];
      const rOut = x * uOut[0] + z * uOut[2];
      let yProf, halfW;
      if (t < 0.5) {
        yProf = blendJoinY(pIn, jIn, rIn);
        halfW = taperHalfW(pIn, jIn, rIn);
      } else {
        yProf = blendJoinY(pOut, jOut, rOut);
        halfW = taperHalfW(pOut, jOut, rOut);
      }
      samples.push({ x, z, tx: dtx / tLen, tz: dtz / tLen, ...yProf, halfW });
    }
    return samples;
  }

  const x0 = isStart ? 0 : uIn[0] * STREAM_HALF;
  const z0 = isStart ? 0 : uIn[2] * STREAM_HALF;
  const x1 = isEnd ? 0 : uOut[0] * STREAM_HALF;
  const z1 = isEnd ? 0 : uOut[2] * STREAM_HALF;
  const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz) || 1;
  const tx = dx / len, tz = dz / len;
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    const x = x0 + dx * t, z = z0 + dz * t;
    let yProf, halfW;
    if (!isStart && !isEnd) {
      const u = (2 * t - 1) * STREAM_HALF;
      const endIn = pIn.edgeR ?? 0.448;
      const endOut = pOut.edgeR ?? 0.448;
      const fSlope = Math.max(0, Math.min(1, (u + endIn) / (endIn + endOut)));
      const base = {
        top: lerpVal(pIn.top, pOut.top, fSlope),
        edgeY: lerpVal(pIn.edgeY, pOut.edgeY, fSlope),
        floor: lerpVal(pIn.floor, pOut.floor, fSlope),
        halfW: lerpVal(pIn.halfW, pOut.halfW, fSlope),
      };
      if (u < 0) {
        const r = -u;
        yProf = blendJoinY(base, jIn, r);
        halfW = taperHalfW(pIn, jIn, r, base.halfW);
      } else {
        const r = u;
        yProf = blendJoinY(base, jOut, r);
        halfW = taperHalfW(pOut, jOut, r, base.halfW);
      }
    } else {
      const r = Math.hypot(x, z);
      const p = isStart ? pOut : pIn;
      const j = isStart ? jOut : jIn;
      yProf = blendJoinY(p, j, r);
      halfW = taperHalfW(p, j, r);
    }
    samples.push({ x, z, tx, tz, ...yProf, halfW });
  }
  return samples;
}

export function waterGeometry(samplesOrCurve, { segments, sides } = WATER) {
  if (!Array.isArray(samplesOrCurve)) {
    const geometry = new THREE.TubeGeometry(samplesOrCurve, segments, 0.082, sides, false);
    const pos = geometry.attributes.position;
    const center = new THREE.Vector3();
    for (let i = 0; i < pos.count; i += 1) {
      samplesOrCurve.getPointAt(Math.floor(i / (sides + 1)) / segments, center);
      pos.setY(i, center.y + (pos.getY(i) - center.y) * 0.4);
    }
    geometry.computeVertexNormals();
    return geometry;
  }
  const samples = samplesOrCurve;
  const n = samples.length - 1;
  const ringStride = sides + 1;
  const positions = new Float32Array((n + 1) * ringStride * 3);
  const normals = new Float32Array((n + 1) * ringStride * 3);
  const indices = [];

  for (let i = 0; i <= n; i += 1) {
    const s = samples[i];
    const prev = samples[Math.max(0, i - 1)];
    const next = samples[Math.min(n, i + 1)];
    const dtx = next.x - prev.x;
    const dty = next.top - prev.top;
    const dtz = next.z - prev.z;
    const tLen = Math.hypot(dtx, dty, dtz) || 1;
    const tx3 = dtx / tLen, ty3 = dty / tLen, tz3 = dtz / tLen;
    const rx = -s.tz, rz = s.tx;
    // Surface-normal up vector perpendicular to stream tangent (tilts naturally on slopes).
    const ux = -rz * ty3;
    const uy = rz * tx3 - rx * tz3;
    const uz = rx * ty3;
    const uLen = Math.hypot(ux, uy, uz) || 1;
    const nux = ux / uLen, nuy = uy / uLen, nuz = uz / uLen;

    const archRise = Math.max(0.008, s.top - s.edgeY);
    const bottomDrop = Math.min(Math.max(0.012, s.edgeY - (s.floor + 0.005)), s.halfW * 0.40);
    const base = i * ringStride * 3;
    for (let k = 0; k <= sides; k += 1) {
      const th = (k / sides) * Math.PI * 2;
      const c = Math.cos(th), sn = Math.sin(th);
      const off = base + k * 3;
      const xOff = s.halfW * c;
      const yOff = sn >= 0 ? archRise * sn : bottomDrop * sn;
      positions[off] = s.x + rx * xOff;
      positions[off + 1] = s.edgeY + yOff;
      positions[off + 2] = s.z + rz * xOff;

      let phi;
      if (th <= Math.PI) {
        phi = (Math.PI * 0.5 - th) * (TOP_NORMAL_ARC / (Math.PI * 0.5));
      } else {
        const u = (th - Math.PI) / Math.PI;
        phi = u <= 0.5
          ? -TOP_NORMAL_ARC - (Math.PI - TOP_NORMAL_ARC) * (u * 2)
          : Math.PI - (Math.PI - TOP_NORMAL_ARC) * ((u - 0.5) * 2);
      }
      const sp = Math.sin(phi), cp = Math.cos(phi);
      normals[off] = rx * sp + nux * cp;
      normals[off + 1] = nuy * cp;
      normals[off + 2] = rz * sp + nuz * cp;
    }
  }
  for (let i = 0; i < n; i += 1) {
    const r0 = i * ringStride, r1 = (i + 1) * ringStride;
    for (let k = 0; k < sides; k += 1) {
      indices.push(r0 + k, r1 + k, r1 + k + 1, r0 + k, r1 + k + 1, r0 + k + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geometry.setIndex(indices);
  return geometry;
}

export function dropletPath(samples, dropOffset = 0.031) {
  const n = samples.length - 1;
  return {
    getPoint(t, target = new THREE.Vector3()) {
      const u = Math.max(0, Math.min(1, t)) * n;
      const i = Math.min(Math.floor(u), n - 1);
      const f = u - i;
      const a = samples[i], b = samples[i + 1];
      return target.set(
        a.x + (b.x - a.x) * f,
        a.top + (b.top - a.top) * f - dropOffset,
        a.z + (b.z - a.z) * f,
      );
    },
    getTangent(t, target = new THREE.Vector3()) {
      const u = Math.max(0, Math.min(1, t)) * n;
      const i = Math.min(Math.floor(u), n - 1);
      const a = samples[i], b = samples[i + 1];
      return target.set(b.x - a.x, b.top - a.top, b.z - a.z).normalize();
    },
  };
}

function addGroove(group, p0, p1, y0, y1, radius = 0.088, mat = MAT.groove) {
  // Orthogonal 90-degree bends route through tile center (0, midY, 0) so the ceramic groove
  // aligns identically with the animated water stream curve instead of cutting a diagonal chord.
  const dotXZ = p0.x * p1.x + p0.z * p1.z;
  const orthogonalBend = Math.abs(dotXZ) < 0.001 && (Math.abs(p0.x) > 0.01 || Math.abs(p0.z) > 0.01) && (Math.abs(p1.x) > 0.01 || Math.abs(p1.z) > 0.01);
  const mid = orthogonalBend
    ? new THREE.Vector3(0, (y0 + y1) * 0.5, 0)
    : new THREE.Vector3((p0.x + p1.x) * 0.5, (y0 + y1) * 0.5, (p0.z + p1.z) * 0.5);
  const curve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(p0.x, y0 - GROOVE_DROP, p0.z),
    mid.setY(mid.y - GROOVE_DROP),
    new THREE.Vector3(p1.x, y1 - GROOVE_DROP, p1.z),
  );
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, radius, 8, false), mat);
  tube.castShadow = true;
  tube.receiveShadow = true;
  group.add(tube);
  return curve;
}

// Returns a holder whose origin is the bottom center, `size` wide, turned so a tile's ports match rot 0.
export function normalizeModel(model, { quarterTurns = 0, size: width = TILE_FOOTPRINT }) {
  model.rotation.y += rotToYawRad(quarterTurns);
  const size = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
  model.scale.multiplyScalar(width / Math.max(size.x, size.z, 0.001));
  const box = new THREE.Box3().setFromObject(model);
  const center = box.getCenter(new THREE.Vector3());
  model.position.add(new THREE.Vector3(-center.x, -box.min.y, -center.z));
  model.traverse(node => {
    if (node.isMesh) node.castShadow = node.receiveShadow = true;
  });
  const holder = new THREE.Group();
  holder.add(model);
  markSharedTree(holder);
  return holder;
}

export function buildProceduralTile(tile, glbTemplate, turns = 0, plate = null) {
  const root = new THREE.Group();
  const baseMat = tile.locked ? MAT.stoneLocked : MAT.stoneMovable;
  // A Tripo model is the whole block, so it replaces the plinth instead of standing on it.
  if (!glbTemplate) {
    const plinth = new THREE.Mesh(SHARED_GEO.plinth, baseMat);
    plinth.position.y = 0.14;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    root.add(plinth);
  }

  if (!tile.locked) {
    const collar = new THREE.Mesh(SHARED_GEO.collar, MAT.brass);
    collar.position.y = 0.04;
    collar.receiveShadow = true;
    root.add(collar);
  }

  const elevatedTile = tile.z === 1 && tile.type !== 'bridge' && tile.type !== 'ramp';
  const elev = elevatedTile ? 0.38 : 0;
  if (elevatedTile) {
    const pedestal = new THREE.Mesh(SHARED_GEO.pedestal, MAT.archIvory);
    pedestal.position.y = glbTemplate ? 0.19 : 0.47;
    pedestal.castShadow = true;
    pedestal.receiveShadow = true;
    root.add(pedestal);
  }

  if (glbTemplate) {
    const model = glbTemplate.clone(true);
    model.position.y = elev;
    model.rotation.y = rotToYawRad(turns);
    root.add(model);
  } else {
    const baseChannels = getTileChannels({ ...tile, rot: 0 });
    for (const ch of baseChannels) {
      if (tile.type === 'bridge' && ch.z === 1) {
        for (const sx of [-0.39, 0.39]) {
          const pier = new THREE.Mesh(SHARED_GEO.pier, MAT.archIvory);
          pier.position.set(sx, 0.46, 0);
          pier.castShadow = true;
          root.add(pier);
        }
        const deck = new THREE.Mesh(SHARED_GEO.bridgeDeck, MAT.archIvory);
        deck.position.set(0, 0.62, 0);
        deck.castShadow = true;
        deck.receiveShadow = true;
        root.add(deck);
        addGroove(root, portPoint('W', ARCH_WATER_Y), portPoint('E', ARCH_WATER_Y), ARCH_WATER_Y, ARCH_WATER_Y, 0.082);
      } else if (tile.type === 'ramp') {
        for (let step = 0; step < 5; step += 1) {
          const t = (step + 0.5) / 5;
          const h = 0.08 + t * 0.34;
          const riser = new THREE.Mesh(new THREE.BoxGeometry(0.18, h, 0.44), MAT.archIvory);
          riser.position.set(-0.46 + t * 0.92, 0.28 + h * 0.5, 0);
          riser.castShadow = true;
          root.add(riser);
        }
        addGroove(root, portPoint('W', GROUND_WATER_Y), portPoint('E', ARCH_WATER_Y), GROUND_WATER_Y, ARCH_WATER_Y, 0.082);
      } else {
        const y = ch.z === 1 ? ARCH_WATER_Y : GROUND_WATER_Y;
        if (ch.ports.length === 2) {
          addGroove(root, portPoint(ch.ports[0], y), portPoint(ch.ports[1], y), y, y, 0.085);
        } else {
          for (const p of ch.ports) {
            addGroove(root, new THREE.Vector3(0, y, 0), portPoint(p, y), y, y, 0.082);
          }
        }
      }
    }
  }

  // Always mount dynamic gameplay & colorblind-safe emblem nodes even when a Tripo GLB base mesh is present.
  if (tile.type === 'source') {
    const col = tile.initialColor || 'clear';
    if (!glbTemplate) {
      const spout = new THREE.Mesh(SHARED_GEO.spout, MAT.brass);
      spout.position.y = 0.42 + elev;
      spout.castShadow = true;
      root.add(spout);
    }
    const drop = new THREE.Mesh(SHARED_GEO.spoutDrop, MAT.emblem[col] || MAT.ink[col]);
    drop.position.y = 0.59 + elev;
    root.add(drop);
  } else if (tile.type === 'basin' || tile.type === 'mixer') {
    if (!glbTemplate) {
      const bowl = new THREE.Mesh(SHARED_GEO.bowl, MAT.archIvory);
      bowl.position.y = 0.36 + elev;
      bowl.castShadow = true;
      root.add(bowl);
    }
    const poolMat = tile.dye ? (MAT.emblem[tile.dye] || MAT.ink[tile.dye]) : MAT.groove;
    const pool = new THREE.Mesh(SHARED_GEO.pool, poolMat);
    pool.position.y = (glbTemplate ? 0.4 : 0.46) + elev;
    pool.rotation.y = Math.PI / 2; // The round lid of a cylinder carries its picture on its side: the waves lie here as they do on the press.
    pool.name = 'bowl-pool';
    if (tile.type === 'mixer') {
      // It takes water in on two sides and pours it out on one, and the three channels look alike. The empty bowl shows the way out, where the other bowls show their ink.
      const out = tile.outDir || 'E', mark = new THREE.Mesh(SHARED_GEO.poursHere, MAT.paper);
      mark.position.y = pool.position.y + 0.02;
      mark.rotation.y = { S: 0, E: 0.5, N: 1, W: 1.5 }[out] * Math.PI;
      mark.name = 'pours-here';
      root.add(mark);
    }
    root.add(pool);
  } else if (tile.type === 'imprint') {
    const exp = tile.expectedColor;
    if (!glbTemplate) {
      const card = new THREE.Mesh(SHARED_GEO.stampPaper, MAT.paper);
      card.position.y = 0.31 + elev;
      root.add(card);
    }
    const mat = exp ? (MAT.emblem[exp] || MAT.ink[exp]) : MAT.paper;
    const frame = new THREE.Mesh(SHARED_GEO.stampHead, plate ?? mat);
    frame.position.y = 0.43 + elev;
    frame.name = 'stamp-head';
    frame.castShadow = true;
    const errRing = new THREE.Mesh(SHARED_GEO.errorRing, MAT.leak);
    errRing.rotation.x = Math.PI / 2;
    errRing.position.y = 0.52 + elev;
    errRing.visible = false;
    errRing.name = 'stamp-error-ring';
    root.add(frame, errRing);
  }

  return root;
}
