/*
 * Track: the road loop through campus.
 *
 * The loop is defined by control points in metres. A Catmull-Rom spline
 * smooths them, then the curve is resampled so every stored point sits
 * the same distance from the next one. Even spacing keeps the road mesh
 * and the distance lookups simple.
 */

import * as THREE from './vendor/three.module.js';

// Road cross section, in metres, measured from the centre line.
export const ROAD = {
  halfWidth: 9.0,     // edge of asphalt
  curbTop: 0.18,      // height of the curb and sidewalk
  sidewalk: 12.5,     // outer edge of the sidewalk
  verge: 14.5,        // where the grass reaches ground level again
  laneLineOffset: 8.0
};

// One closed loop with long straights, a hairpin, and a bend that dips
// back through the middle of campus. It is deliberately not an oval.
const CONTROL_POINTS = [
  [-267, 163], [-117, 214], [63, 196], [210, 133], [345, 43],
  [375, -92], [267, -184], [132, -137], [27, -31], [-93, -62],
  [-183, -167], [-303, -212], [-378, -89], [-346, 61]
];

const SAMPLE_COUNT = 1400;

function splinePoint(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t +
      (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
      (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t +
      (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
      (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)
  ];
}

export function buildTrack() {
  const raw = [];
  const n = CONTROL_POINTS.length;
  const steps = 70;
  for (let i = 0; i < n; i++) {
    const p0 = CONTROL_POINTS[(i - 1 + n) % n];
    const p1 = CONTROL_POINTS[i];
    const p2 = CONTROL_POINTS[(i + 1) % n];
    const p3 = CONTROL_POINTS[(i + 2) % n];
    for (let s = 0; s < steps; s++) {
      raw.push(splinePoint(p0, p1, p2, p3, s / steps));
    }
  }

  // Length along the raw curve, including the step that closes the loop.
  const cum = [0];
  for (let j = 1; j <= raw.length; j++) {
    const a = raw[j - 1];
    const b = raw[j % raw.length];
    cum.push(cum[j - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const total = cum[raw.length];

  const count = SAMPLE_COUNT;
  const px = new Float32Array(count);
  const pz = new Float32Array(count);
  const dist = new Float32Array(count);
  let seek = 0;
  for (let k = 0; k < count; k++) {
    const target = (k / count) * total;
    while (seek < raw.length - 1 && cum[seek + 1] < target) { seek++; }
    const segLen = cum[seek + 1] - cum[seek];
    const f = segLen > 0 ? (target - cum[seek]) / segLen : 0;
    const q0 = raw[seek];
    const q1 = raw[(seek + 1) % raw.length];
    px[k] = q0[0] + (q1[0] - q0[0]) * f;
    pz[k] = q0[1] + (q1[1] - q0[1]) * f;
    dist[k] = target;
  }

  // Forward direction and the sideways direction at every sample.
  const tx = new Float32Array(count);
  const tz = new Float32Array(count);
  const rx = new Float32Array(count);
  const rz = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const a = (i - 2 + count) % count;
    const b = (i + 2) % count;
    let dx = px[b] - px[a];
    let dz = pz[b] - pz[a];
    const len = Math.hypot(dx, dz) || 1;
    dx /= len; dz /= len;
    tx[i] = dx; tz[i] = dz;
    // "Right" is forward crossed with up.
    rx[i] = -dz; rz[i] = dx;
  }

  return { px, pz, tx, tz, rx, rz, dist, n: count, length: total };
}

/*
 * Finds the nearest point on the road quickly. The samples are sorted
 * into square cells, so a lookup only checks nearby cells instead of
 * every sample.
 */
export function createRoadIndex(track, cellSize = 24) {
  const cells = new Map();
  const key = (cx, cz) => cx * 100000 + cz;
  for (let i = 0; i < track.n; i++) {
    const k = key(Math.floor(track.px[i] / cellSize), Math.floor(track.pz[i] / cellSize));
    let list = cells.get(k);
    if (!list) { list = []; cells.set(k, list); }
    list.push(i);
  }

  return {
    nearest(x, z) {
      const cx0 = Math.floor(x / cellSize);
      const cz0 = Math.floor(z / cellSize);
      let best = 0;
      let bestSq = Infinity;
      let stopAt = Infinity;

      for (let r = 0; r <= 80; r++) {
        if (r > stopAt) { break; }
        for (let cx = cx0 - r; cx <= cx0 + r; cx++) {
          for (let cz = cz0 - r; cz <= cz0 + r; cz++) {
            // Only walk the outer ring of the square.
            if (r > 0 && Math.abs(cx - cx0) !== r && Math.abs(cz - cz0) !== r) { continue; }
            const list = cells.get(key(cx, cz));
            if (!list) { continue; }
            for (let j = 0; j < list.length; j++) {
              const i = list[j];
              const dx = track.px[i] - x;
              const dz = track.pz[i] - z;
              const d = dx * dx + dz * dz;
              if (d < bestSq) { bestSq = d; best = i; }
            }
          }
        }
        if (bestSq < Infinity && stopAt === Infinity) {
          // One extra ring guarantees nothing closer was missed.
          stopAt = r + Math.ceil(Math.sqrt(bestSq) / cellSize);
        }
      }
      return { index: best, dist: Math.sqrt(bestSq) };
    }
  };
}

// ------------------------------------------------------------------
// Road meshes
// ------------------------------------------------------------------

/*
 * Builds a strip that follows the road. The strip runs between two
 * sideways offsets, each at its own height, so the same helper makes
 * the asphalt, the sidewalks, the vertical curb faces, and the grass
 * verge. Offset A must be to the left of offset B.
 */
function buildRibbon(track, offA, yA, offB, yB, material, uvScale = 8, doubleSide = false) {
  const n = track.n;
  const positions = new Float32Array(n * 2 * 3);
  const uvs = new Float32Array(n * 2 * 2);
  const indices = [];

  for (let i = 0; i < n; i++) {
    const cx = track.px[i];
    const cz = track.pz[i];
    const rxi = track.rx[i];
    const rzi = track.rz[i];

    positions[i * 6 + 0] = cx + rxi * offA;
    positions[i * 6 + 1] = yA;
    positions[i * 6 + 2] = cz + rzi * offA;

    positions[i * 6 + 3] = cx + rxi * offB;
    positions[i * 6 + 4] = yB;
    positions[i * 6 + 5] = cz + rzi * offB;

    const v = track.dist[i] / uvScale;
    uvs[i * 4 + 0] = 0; uvs[i * 4 + 1] = v;
    uvs[i * 4 + 2] = 1; uvs[i * 4 + 3] = v;

    const next = (i + 1) % n;
    const a = i * 2, b = i * 2 + 1, c = next * 2, d = next * 2 + 1;
    indices.push(a, b, c, b, d, c);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, material);
  if (doubleSide) { material.side = THREE.DoubleSide; }
  mesh.receiveShadow = true;
  return mesh;
}

// Small canvas texture that keeps the asphalt from looking like flat paint.
function makeAsphaltTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#4a4c50';
  g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 2600; i++) {
    const shade = 62 + Math.floor(Math.random() * 26);
    g.fillStyle = `rgb(${shade},${shade + 2},${shade + 5})`;
    g.fillRect(Math.random() * 128, Math.random() * 128, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeConcreteTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#c9c5b8';
  g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 1200; i++) {
    const shade = 185 + Math.floor(Math.random() * 26);
    g.fillStyle = `rgb(${shade},${shade - 3},${shade - 12})`;
    g.fillRect(Math.random() * 128, Math.random() * 128, 2, 2);
  }
  // Paving joints across the sidewalk.
  g.strokeStyle = 'rgba(120,116,105,0.55)';
  g.lineWidth = 2;
  for (let y = 0; y < 128; y += 32) {
    g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Flat quads used for painted road markings.
function paintQuad(list, cx, cz, tx, tz, rx, rz, along, across, y) {
  const hx = tx * along * 0.5, hz = tz * along * 0.5;
  const wx = rx * across * 0.5, wz = rz * across * 0.5;
  const base = list.count;
  const corners = [
    [cx - hx - wx, y, cz - hz - wz],
    [cx - hx + wx, y, cz - hz + wz],
    [cx + hx - wx, y, cz + hz - wz],
    [cx + hx + wx, y, cz + hz + wz]
  ];
  for (const c of corners) { list.positions.push(c[0], c[1], c[2]); }
  list.indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
  list.count += 4;
}

function paintMesh(list, color) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(list.positions, 3));
  geo.setIndex(list.indices);
  geo.computeVertexNormals();
  const mat = new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}

// Fractions of the way round the loop where a crosswalk is painted.
const CROSSWALK_POSITIONS = [0.07, 0.21, 0.36, 0.52, 0.66, 0.83, 0.93];

export function buildRoad(track) {
  const group = new THREE.Group();
  group.name = 'road';

  const asphalt = new THREE.MeshLambertMaterial({ map: makeAsphaltTexture() });
  asphalt.map.repeat.set(3, 1);
  const concrete = new THREE.MeshLambertMaterial({ map: makeConcreteTexture() });
  concrete.map.repeat.set(1, 1);
  const curbMat = new THREE.MeshLambertMaterial({ color: 0xb9b2a2 });
  const vergeMat = new THREE.MeshLambertMaterial({ color: 0x5f8f45 });

  const H = ROAD.halfWidth;
  const T = ROAD.curbTop;

  group.add(buildRibbon(track, -H, 0.02, H, 0.02, asphalt, 9));
  group.add(buildRibbon(track, -ROAD.sidewalk, T, -H, T, concrete, 4));
  group.add(buildRibbon(track, H, T, ROAD.sidewalk, T, concrete.clone(), 4));
  group.add(buildRibbon(track, -H, T, -H, 0.0, curbMat, 4, true));
  group.add(buildRibbon(track, H, 0.0, H, T, curbMat.clone(), 4, true));
  group.add(buildRibbon(track, -ROAD.verge, 0.0, -ROAD.sidewalk, T, vergeMat, 6));
  group.add(buildRibbon(track, ROAD.sidewalk, T, ROAD.verge, 0.0, vergeMat.clone(), 6));

  // Painted markings, gathered into two meshes.
  const white = { positions: [], indices: [], count: 0 };
  const yellow = { positions: [], indices: [], count: 0 };
  const n = track.n;
  const spacing = track.length / n;

  // Solid white edge lines.
  const edgeStep = 1;
  for (let i = 0; i < n; i += edgeStep) {
    for (const side of [-1, 1]) {
      const off = side * ROAD.laneLineOffset;
      paintQuad(white,
        track.px[i] + track.rx[i] * off, track.pz[i] + track.rz[i] * off,
        track.tx[i], track.tz[i], track.rx[i], track.rz[i],
        spacing * 1.05, 0.22, 0.045);
    }
  }

  // Dashed yellow centre line: about 3 m of paint every 11 m.
  const dashEvery = Math.round(11 / spacing);
  const dashLength = Math.round(3 / spacing);
  for (let i = 0; i < n; i += dashEvery) {
    for (let k = 0; k < dashLength; k++) {
      const j = (i + k) % n;
      paintQuad(yellow, track.px[j], track.pz[j],
        track.tx[j], track.tz[j], track.rx[j], track.rz[j],
        spacing * 1.05, 0.24, 0.05);
    }
  }

  // Crosswalks: white bars running along the direction of travel.
  for (const u of CROSSWALK_POSITIONS) {
    const i = Math.round(u * n) % n;
    for (let s = -6; s <= 6; s++) {
      const off = s * 1.35;
      if (Math.abs(off) > H - 0.9) { continue; }
      paintQuad(white,
        track.px[i] + track.rx[i] * off, track.pz[i] + track.rz[i] * off,
        track.tx[i], track.tz[i], track.rx[i], track.rz[i],
        4.2, 0.55, 0.055);
    }
  }

  group.add(paintMesh(white, 0xe9e6dc));
  group.add(paintMesh(yellow, 0xe6c245));

  return group;
}

// World position and heading of a point beside the road.
export function pointBesideRoad(track, u, lateralOffset) {
  const i = ((Math.round(u * track.n) % track.n) + track.n) % track.n;
  return {
    x: track.px[i] + track.rx[i] * lateralOffset,
    z: track.pz[i] + track.rz[i] * lateralOffset,
    heading: Math.atan2(track.tx[i], track.tz[i]),
    index: i
  };
}
