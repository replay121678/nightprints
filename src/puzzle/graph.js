// Pure deterministic 3D Overpass & Dual-Pigment Water-Flow Engine.
// Zero DOM / Three.js dependencies. Supports ground deck (z=0) and ceramic overpass arch (z=1).

export const DIRS = ['N', 'E', 'S', 'W'];

export const DIR_DELTA = {
  N: { dx: 0, dy: -1 },
  E: { dx: 1, dy: 0 },
  S: { dx: 0, dy: 1 },
  W: { dx: -1, dy: 0 },
};

export const OPPOSITE = { N: 'S', E: 'W', S: 'N', W: 'E' };

export function rotateDir(dir, steps = 0) {
  const idx = DIRS.indexOf(dir);
  if (idx < 0) throw new Error(`Invalid direction: ${dir}`);
  const norm = ((steps % 4) + 4) % 4;
  return DIRS[(idx + norm) % 4];
}

export function mixPigments(a, b) {
  if (!a || a === 'clear') return b || 'clear';
  if (!b || b === 'clear') return a;
  if (a === b) return a;
  const pair = new Set([a, b]);
  if (pair.has('plum')) return 'plum';
  if (pair.has('indigo') && pair.has('vermilion')) return 'plum';
  return 'plum';
}

// Returns array of isolated internal channels on a tile at its current 90-deg clockwise rotation:
// Each channel is { z: 0|1|'ramp', ports: string[], outPorts?: string[], dye?: 'indigo'|'vermilion' }
export function getTileChannels(tile) {
  const rot = ((tile.rot || 0) % 4 + 4) % 4;
  const r = d => rotateDir(d, rot);

  switch (tile.type) {
    case 'source':
      return [{ z: tile.z ?? 0, ports: [r(tile.outDir || 'E')], outPorts: [r(tile.outDir || 'E')] }];
    case 'straight':
      return [{ z: tile.z ?? 0, ports: [r('N'), r('S')] }];
    case 'curve':
      return [{ z: tile.z ?? 0, ports: [r('N'), r('E')] }];
    case 'double':
      return [
        { z: 0, ports: [r('N'), r('E')] },
        { z: 0, ports: [r('S'), r('W')] },
      ];
    case 'splitter':
      return [{ z: tile.z ?? 0, ports: [r('W'), r('N'), r('E')] }];
    case 'bridge':
      // True 3D ceramic overpass: z=0 ground channel (N-S) and z=1 elevated arch (E-W) NEVER mix!
      return [
        { z: 0, ports: [r('N'), r('S')] },
        { z: 1, ports: [r('E'), r('W')] },
      ];
    case 'cross2d':
      // Flat 2D crossing used by oracle.mjs: straight-through flow on shared z=0 (pigments MIX!).
      return [{ z: 0, ports: ['N', 'E', 'S', 'W'], straightThrough: true }];
    case 'ramp':
      // Transitions smoothly between ground deck (z=0) on W port and overpass deck (z=1) on E port.
      return [{ z: 'ramp', portLevels: { [r('W')]: 0, [r('E')]: 1 }, ports: [r('W'), r('E')] }];
    case 'basin':
      return [{ z: tile.z ?? 0, ports: (tile.ports || ['W', 'E']).map(r), dye: tile.dye }];
    case 'mixer':
      // Gravity-fed ceramic mixing bowl: accepts multiple ground inputs and pours blended pigment out one spout.
      return [{ z: tile.z ?? 0, ports: (tile.ports || ['N', 'W', 'E']).map(r), outPorts: [r(tile.outDir || 'E')] }];
    case 'imprint':
      return [{ z: tile.z ?? 0, ports: [r(tile.inDir || 'W')] }];
    case 'empty':
    default:
      return [];
  }
}

function findMatchingChannelIndex(channels, enterDir, incomingZ) {
  for (let i = 0; i < channels.length; i += 1) {
    const ch = channels[i];
    if (!ch.ports.includes(enterDir)) continue;
    // Reject reverse inflow into unidirectional output spouts (source / mixer outPorts).
    if (ch.outPorts && ch.outPorts.includes(enterDir)) continue;
    if (ch.z === 'ramp') {
      if (ch.portLevels[enterDir] === incomingZ) return i;
    } else if (ch.z === incomingZ) {
      return i;
    }
  }
  return -1;
}

function classifyDisconnectReason(nextTile, channels, enterDir, incomingZ) {
  if (nextTile.type === 'source' && channels.some(ch => ch.ports.includes(enterDir))) {
    return 'reverse_source_inflow';
  }
  if (nextTile.type === 'mixer' && channels.some(ch => ch.outPorts?.includes(enterDir))) {
    return 'reverse_mixer_output';
  }
  const hasPortWrongZ = channels.some(ch => {
    if (!ch.ports.includes(enterDir)) return false;
    if (ch.z === 'ramp') return ch.portLevels[enterDir] !== incomingZ;
    return ch.z !== incomingZ;
  });
  if (hasPortWrongZ || nextTile.type === 'bridge' || nextTile.type === 'ramp') {
    return 'wrong_elevation_or_alignment';
  }
  return 'disconnected_port';
}

function channelExitZ(ch, exitDir) {
  return ch.z === 'ramp' ? ch.portLevels[exitDir] : ch.z;
}

export function rotateTile(level, x, y, delta = 1) {
  return {
    ...level,
    tiles: level.tiles.map(t => {
      if (t.x !== x || t.y !== y || t.locked) return t;
      const period = t.type === 'double' ? 2 : 4;
      return { ...t, rot: (((t.rot || 0) + delta) % period + period) % period };
    }),
  };
}

// Deterministic fixed-point water & pigment propagation.
// Handles multi-source streams, splitters, 3D overpass crossings, pigment mixing, and cycles safely.
export function evaluateLevel(level) {
  const byCoord = new Map();
  for (const tile of level.tiles) {
    byCoord.set(`${tile.x},${tile.y}`, tile);
  }

  // Track cumulative pigment color per channel AND per directed output edge so equal-color secondary
  // inflows on multi-port basins still propagate cleanly out newly reached exit directions.
  const channelColors = new Map(); // key: "x,y,chIdx" -> color
  const edgeColors = new Map(); // key: "x,y,chIdx,exitDir" -> color
  const segmentMap = new Map(); // key: "x,y,z,enterDir,exitDir" -> segment
  const leakMap = new Map(); // key: "x,y,z,dir" -> leak

  const queue = [];

  // Seed all water sources
  for (const tile of level.tiles) {
    if (tile.type !== 'source') continue;
    const chs = getTileChannels(tile);
    const ch = chs[0];
    const outDir = ch.ports[0];
    const color = tile.initialColor || 'clear';
    const outZ = channelExitZ(ch, outDir);
    segmentMap.set(`${tile.x},${tile.y},${outZ},SRC,${outDir}`, {
      x: tile.x,
      y: tile.y,
      z: outZ,
      enterDir: 'SRC',
      exitDir: outDir,
      enterColor: color,
      color,
    });
    queue.push({ fromX: tile.x, fromY: tile.y, outDir, z: outZ, color });
  }

  let guard = 0;
  const MAX_STEPS = 512;

  while (queue.length > 0 && guard < MAX_STEPS) {
    guard += 1;
    const { fromX, fromY, outDir, z, color } = queue.shift();
    const { dx, dy } = DIR_DELTA[outDir];
    const nx = fromX + dx;
    const ny = fromY + dy;
    const enterDir = OPPOSITE[outDir];

    if (nx < 0 || ny < 0 || nx >= level.width || ny >= level.height) {
      leakMap.set(`${fromX},${fromY},${z},${outDir}`, {
        x: fromX,
        y: fromY,
        z,
        dir: outDir,
        reason: 'out_of_bounds',
      });
      continue;
    }

    const nextTile = byCoord.get(`${nx},${ny}`);
    if (!nextTile || nextTile.type === 'empty') {
      leakMap.set(`${fromX},${fromY},${z},${outDir}`, {
        x: fromX,
        y: fromY,
        z,
        dir: outDir,
        reason: 'open_edge',
      });
      continue;
    }

    const chs = getTileChannels(nextTile);
    const chIdx = findMatchingChannelIndex(chs, enterDir, z);
    if (chIdx < 0) {
      leakMap.set(`${fromX},${fromY},${z},${outDir}`, {
        x: fromX,
        y: fromY,
        z,
        dir: outDir,
        reason: classifyDisconnectReason(nextTile, chs, enterDir, z),
      });
      continue;
    }
    const ch = chs[chIdx];
    const key = `${nx},${ny},${chIdx}`;
    const dyedIncoming = ch.dye ? mixPigments(color, ch.dye) : color;
    const prevColor = channelColors.get(key);
    const nextColor = prevColor ? mixPigments(prevColor, dyedIncoming) : dyedIncoming;
    if (prevColor !== nextColor) {
      channelColors.set(key, nextColor);
    }

    if (nextTile.type === 'imprint') {
      segmentMap.set(`${nx},${ny},${z},${enterDir},END`, {
        x: nx,
        y: ny,
        z,
        enterDir,
        exitDir: 'END',
        enterColor: color,
        color: nextColor,
      });
      continue;
    }

    const exitDirs = ch.straightThrough
      ? [...new Set([OPPOSITE[enterDir], ...ch.ports.filter(d => edgeColors.has(`${nx},${ny},${chIdx},${d}`))])].filter(d => d !== enterDir)
      : (ch.outPorts ? ch.outPorts : ch.ports).filter(d => d !== enterDir);
    for (const exitDir of exitDirs) {
      const outZ = channelExitZ(ch, exitDir);
      const eKey = `${nx},${ny},${chIdx},${exitDir}`;
      const prevEdge = edgeColors.get(eKey);
      const nextEdge = prevEdge ? mixPigments(prevEdge, nextColor) : nextColor;
      segmentMap.set(`${nx},${ny},${outZ},${enterDir},${exitDir}`, {
        x: nx,
        y: ny,
        z: outZ,
        enterDir,
        exitDir,
        enterColor: color,
        color: nextEdge,
        edge: eKey,
      });
      if (prevEdge !== nextEdge) {
        edgeColors.set(eKey, nextEdge);
        queue.push({ fromX: nx, fromY: ny, outDir: exitDir, z: outZ, color: nextEdge });
      }
    }
  }

  const free = Boolean(level.own);
  const imprints = level.tiles
    .filter(t => t.type === 'imprint')
    .map(t => {
      const receivedColor = channelColors.get(`${t.x},${t.y},0`) || null;
      const expectedColor = free ? null : (t.expectedColor || 'clear');
      return {
        id: t.id || `${t.x},${t.y}`,
        x: t.x,
        y: t.y,
        expectedColor,
        receivedColor,
        matched: free ? Boolean(receivedColor) : receivedColor === expectedColor,
      };
    });

  const truncated = queue.length > 0;
  const leaks = [...leakMap.values()];
  const allImprintsMatched = free
    ? imprints.some(i => i.matched)
    : (imprints.length > 0 && imprints.every(i => i.matched));
  const solved = !truncated && allImprintsMatched && leaks.length === 0;

  return {
    solved,
    truncated,
    imprints,
    leaks,
    // A stream that arrived before the mix still leaves in the final color of its exit.
    streams: [...segmentMap.values()].map(({ edge, ...s }) => ({ ...s, color: edgeColors.get(edge) ?? s.color })),
    steps: guard,
  };
}
