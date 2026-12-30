// Tripo GLB registry, camera presets, and the 2D-grid -> 3D-world mapping.
import { getTileChannels, rotateDir } from '../puzzle/graph.js';

// One model per tile type, glaze and set of open sides. Jade tiles can be turned; ivory tiles are fixed.
// `ports` are the open sides after `quarterTurns` clockwise turns and `raised` the ones on the upper deck;
// tools/glb_check.py --set measures both in the shipped files.
export const TRIPO_ASSETS = [
  { id: 'ceramic_straight', tileTypes: ['straight'], glaze: 'jade', ports: 'NS', quarterTurns: 1, available: true },
  { id: 'ceramic_straight_fixed', tileTypes: ['straight'], glaze: 'ivory', ports: 'NS', quarterTurns: 1, available: true },
  { id: 'ceramic_curve', tileTypes: ['curve'], glaze: 'jade', ports: 'NE', quarterTurns: 0, available: true },
  { id: 'ceramic_curve_fixed', tileTypes: ['curve'], glaze: 'ivory', ports: 'NE', quarterTurns: 3, available: true },
  { id: 'ceramic_bridge', tileTypes: ['bridge'], glaze: 'jade', ports: 'NSEW', raised: 'EW', quarterTurns: 1, available: true },
  { id: 'ceramic_ramp', tileTypes: ['ramp'], glaze: 'ivory', ports: 'WE', raised: 'E', quarterTurns: 2, available: true },
  { id: 'ceramic_source', tileTypes: ['source'], glaze: 'ivory', ports: 'E', quarterTurns: 0, available: true },
  { id: 'ink_basin_straight', tileTypes: ['basin', 'mixer'], glaze: 'ivory', ports: 'NS', quarterTurns: 1, available: true },
  { id: 'ink_basin_corner', tileTypes: ['basin', 'mixer'], glaze: 'ivory', ports: 'NE', quarterTurns: 0, available: true },
  { id: 'ink_basin_tee', tileTypes: ['basin', 'mixer'], glaze: 'ivory', ports: 'WES', quarterTurns: 3, available: true },
  { id: 'press_frame', tileTypes: ['imprint'], glaze: 'ivory', ports: 'W', quarterTurns: 2, available: true },
];
export const TILE_FOOTPRINT = 0.92;

export const assetPath = asset => `./assets/glb/${asset.id}.glb`;

// The model for a tile and the clockwise turns that line its openings up with the tile at rot 0.
export function modelFor(tile) {
  const need = getTileChannels({ ...tile, rot: 0 }).flatMap(c => c.ports).sort().join('');
  for (const asset of TRIPO_ASSETS) {
    if (!asset.tileTypes.includes(tile.type) || asset.glaze !== (tile.locked ? 'ivory' : 'jade')) continue;
    for (let turns = 0; turns < 4; turns += 1) {
      if ([...asset.ports].map(d => rotateDir(d, turns)).sort().join('') === need) return { asset, turns };
    }
  }
  return null;
}

// The normal play view. Long lenses on short trays keep the ends square.
// On deep trays a closer eye opens up the front row. Fit the actual type,
// including raised floors and the smaller round knob on each source.
export function typeView(level, spacing, frame, fov) {
  const { left, top, w, h, wide, high } = frame;
  const unit = Math.min(w/1600, h/900);
  const apron = level.tiles.some(t=>t.y===level.height-1 && t.x===0);
  const [degrees,dist,bias] = level.own ? [50,30,.47]
    : level.height===1 ? [48,15,.49]
    : level.height===2 ? [45,9,.155]
    : level.height===3 ? (frame.kiln ? [51,13,.42] : [37,8.05,.05])
    : level.width===6 ? (apron ? [49,7.4,.33] : [44,6.25,.28])
    : apron ? [39,8.95,.05] : level.tiles.length < 12 ? [43,8.6,.35] : [39,6.65,.143];
  const pitch = degrees * Math.PI / 180;
  const sin = Math.sin(pitch), cos = Math.cos(pitch);
  const points = [];
  for (const tile of level.tiles) {
    const {wx, wz} = gridToWorld(tile.x, tile.y, level.width, level.height, spacing);
    const raised = tile.z || tile.type === 'bridge' || tile.type === 'ramp';
    const crown = (raised ? .38 : 0) + .38;
    const add = (x, y, z) => {
      const depth = dist - y*sin - z*cos;
      // The invisible corners of the pour button also capture clicks.
      const foot = wz+.47;
      points.push({ x:x/depth, y:(z*sin-y*cos)/depth, bottom:foot*sin/(dist-foot*cos) });
    };
    for (const dx of [-1,1]) for (const dz of [-1,1]) {
      for (const y of [.015,crown]) add(wx+dx*.47, y, wz+dz*.47);
      if (tile.type === 'source') add(wx+dx*.19, .8, wz+dz*.19);
      else if (tile.type === 'imprint') add(wx+dx*.39, crown+.17, wz+dz*.39);
    }
  }
  const lo = Math.min(...points.map(p => p.y)), hi = Math.max(...points.map(p => p.y));
  const center = left + wide/2;
  // A block higher than the proof or the tap has a little more room.
  // Intersect all intervals of possible horizontal lens shifts.
  function fit(focal) {
    const spare = high - focal*(hi-lo);
    const cy = top - focal*lo + spare*bias;
    let l = center - 112*unit, r = center + 136*unit;
    for (const p of points) {
      const y = 900-(h-cy-focal*p.bottom)/unit;
      l = Math.max(l, left - (y < 398 ? 90*unit : 0) - focal*p.x);
      // Reserve the wider mouth of the kiln on the last apprentice order.
      const extra = frame.kiln ? -23 : y < 589 ? 154 : y < 608 ? 100 : 0;
      r = Math.min(r, left + wide + unit*extra - focal*p.x);
    }
    return { l, r, cy };
  }
  let min = 0, max = high/(hi-lo);
  for (let i=0; i<16; i++) {
    const mid = (min+max)/2, {l,r} = fit(mid);
    if (l <= r) min = mid;
    else max = mid;
  }
  const {l,r,cy} = fit(min), cx = Math.max(l, Math.min(r, center));
  const full = 2*min*Math.tan(fov*Math.PI/360);
  return { pos: [0, dist*sin, dist*cos], view: [w, full, w/2-cx, full/2-cy, w, h] };
}

// Viewing directions; fitCamera picks the distance.
export const CAMERA_PRESETS = {
  workshop: { pos: [0.2, 5.2, 4.9], target: [0, 0.2, -0.15] },
  top: { pos: [0, 6.8, 0.45], target: [0, 0, -0.25] },
  front: { pos: [0, 1.85, 6.2], target: [0, 0.35, 0] },
  side: { pos: [6.2, 1.95, 0.2], target: [0, 0.35, 0] },
  rear: { pos: [0, 2.35, -6.0], target: [0, 0.35, 0] },
};

export const DIR_WORLD_VEC = {
  N: [0, 0, -1],
  E: [1, 0, 0],
  S: [0, 0, 1],
  W: [-1, 0, 0],
};

// Maps 2D puzzle grid (x right, y down, rot clockwise 0..3) to right-handed Three.js Y-up coordinates.
export function gridToWorld(x, y, width, height, spacing = 1.06) {
  return {
    wx: (x - (width - 1) / 2) * spacing,
    wz: (y - (height - 1) / 2) * spacing,
  };
}

export function rotToYawRad(rot = 0) {
  const norm = ((rot % 4) + 4) % 4;
  return norm === 0 ? 0 : -norm * (Math.PI / 2);
}

export function rotateWorldXZ(vec, rot = 0) {
  const yaw = rotToYawRad(rot);
  const c = Math.round(Math.cos(yaw));
  const s = Math.round(Math.sin(yaw));
  const [vx, vy, vz] = vec;
  return [vx * c + vz * s, vy, -vx * s + vz * c];
}

// Closest camera that keeps the whole tray in frame while looking along a preset's direction.
// The points in `around` are kept in frame across; up and down they only get the height the tray leaves over.
export function fitCamera({ pos, target }, halfX, halfZ, fovDeg, aspect, fill, around = []) {
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const unit = v => v.map(c => c / Math.hypot(...v));
  const back = unit(pos.map((v, i) => v - target[i]));
  const right = unit([back[2], 0, -back[0]]);
  const up = [back[1] * right[2] - back[2] * right[1], back[2] * right[0] - back[0] * right[2], back[0] * right[1] - back[1] * right[0]];
  const board = [-halfX, halfX].flatMap(x => [-halfZ, halfZ].flatMap(z => [-0.1, 0.75].map(y => [x, y, z])));
  // Each point needs |offset - shift| <= k * (distance - depth); the two extremes give both unknowns.
  const solve = (points, axis, k) => {
    const high = Math.max(...points.map(c => dot(c, axis) / k + dot(c, back)));
    const low = Math.max(...points.map(c => -dot(c, axis) / k + dot(c, back)));
    return { high, low, distance: (high + low) / 2, shift: (k * (high - low)) / 2 };
  };
  const k = Math.tan((fovDeg * Math.PI) / 360) * fill;
  const all = [...board, ...around];
  const h = solve(all, right, k * aspect);
  const v = solve(board, up, k);
  const distance = Math.max(h.distance, v.distance);
  // As close to the wanted shift as the points that must stay in frame allow.
  const aim = (wanted, must, k) => Math.min(Math.max(wanted, k * (must.high - distance)), k * (distance - must.low));
  const across = aim(solve(board, right, k * aspect).shift, h, k * aspect);
  const lift = aim(solve(all, up, k).shift, v, k);
  const center = [0, 1, 2].map(i => right[i] * across + up[i] * lift);
  return { target: center, pos: center.map((c, i) => c + back[i] * distance) };
}

// True when something standing at (px, pz) is between a low camera and the board. Things to the
// left or right of the board, as the camera sees it, cover nothing and stay in view.
export function blocksBoard(px, pz, [x, y, z], halfX, halfZ) {
  const flat = Math.hypot(x, z);
  const between = (px * x + pz * z) / flat > 0.2;
  const aside = Math.abs(px * z - pz * x) > halfX * Math.abs(z) + halfZ * Math.abs(x);
  return y < flat * 0.75 && between && !aside;
}
