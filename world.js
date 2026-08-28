/*
 * World: sky, lights, terrain, and the scenery that lines the route.
 *
 * Everything here is built from plain shapes and small canvas textures,
 * so nothing has to be downloaded and the whole site stays static.
 */

import * as THREE from './vendor/three.module.js';
import { ROAD, pointBesideRoad } from './track.js';
import { buildLandmarks } from './landmarks.js';

// Half sizes of the playable area. Hedges mark the edge.
export const BOUNDS = { x: 520, z: 340 };

// ------------------------------------------------------------------
// Small helpers
// ------------------------------------------------------------------

// Repeatable random numbers, so the campus looks the same every load.
function makeRandom(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas2d(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return { c, g: c.getContext('2d') };
}

// ------------------------------------------------------------------
// Terrain
// ------------------------------------------------------------------

/*
 * Ground height at a point. The land is flat near the road so driving
 * stays predictable, then rolls gently once you are well clear of it.
 */
export function terrainHeight(x, z, distToRoad) {
  const flat = 32, hill = 140;
  let t = (distToRoad - flat) / (hill - flat);
  t = Math.max(0, Math.min(1, t));
  t = t * t * (3 - 2 * t);
  const h =
    2.9 * Math.sin(x * 0.0121) * Math.cos(z * 0.0143) +
    1.6 * Math.sin(x * 0.0271 + 1.7) * Math.cos(z * 0.0233 + 0.6) +
    0.8 * Math.sin(x * 0.0533 + 3.1) * Math.sin(z * 0.0471 + 2.2);
  return h * t;
}

export function createTerrain(roadIndex) {
  const w = BOUNDS.x * 2 + 240;
  const d = BOUNDS.z * 2 + 240;
  const segX = 150, segZ = 100;
  const geo = new THREE.PlaneGeometry(w, d, segX, segZ);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const light = new THREE.Color(0x6fa04a);
  const dark = new THREE.Color(0x477a35);
  const dry = new THREE.Color(0x86a353);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const near = roadIndex.nearest(x, z);
    pos.setY(i, terrainHeight(x, z, near.dist));

    // Patchy grass so the ground is not one flat colour.
    const n = 0.5 + 0.5 * Math.sin(x * 0.037 + z * 0.021) * Math.cos(z * 0.029 - x * 0.017);
    const n2 = 0.5 + 0.5 * Math.sin(x * 0.11 + 2.0) * Math.sin(z * 0.13 - 1.0);
    tmp.copy(dark).lerp(light, n).lerp(dry, n2 * 0.22);
    // Worn ground close to the road edge.
    if (near.dist < ROAD.verge + 8) {
      tmp.lerp(dry, 0.35);
    }
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
  mesh.receiveShadow = true;
  mesh.name = 'terrain';
  return mesh;
}

// ------------------------------------------------------------------
// Sky and lights
// ------------------------------------------------------------------

export function createSky() {
  const { c, g } = canvas2d(4, 256);
  const grad = g.createLinearGradient(0, 256, 0, 0);
  grad.addColorStop(0.00, '#dbe7f2');
  grad.addColorStop(0.35, '#a8c9e8');
  grad.addColorStop(0.70, '#6ba2d8');
  grad.addColorStop(1.00, '#3d76b8');
  g.fillStyle = grad;
  g.fillRect(0, 0, 4, 256);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;

  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(1500, 32, 20),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false })
  );
  mesh.frustumCulled = false;
  mesh.name = 'sky';
  return mesh;
}

export function createLights(scene) {
  const hemi = new THREE.HemisphereLight(0xcfe2ff, 0x4c6b34, 1.35);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff3dc, 2.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 420;
  const s = 110;
  sun.shadow.camera.left = -s;
  sun.shadow.camera.right = s;
  sun.shadow.camera.top = s;
  sun.shadow.camera.bottom = -s;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.6;
  scene.add(sun);
  scene.add(sun.target);
  return sun;
}

// ------------------------------------------------------------------
// Scenery placement
// ------------------------------------------------------------------

function instanced(geometry, material, count) {
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  return mesh;
}

export function createScenery(track, roadIndex) {
  const group = new THREE.Group();
  group.name = 'scenery';
  const rand = makeRandom(20260828);
  const blockers = [];   // circles that trees must avoid

  const groundY = (x, z) => terrainHeight(x, z, roadIndex.nearest(x, z).dist);

  // --- Named Purdue landmarks --------------------------------------
  const named = buildLandmarks(track, groundY);
  group.add(named.group);
  for (const b of named.blockers) { blockers.push(b); }

  // --- Parking lot -------------------------------------------------
  const lotAt = pointBesideRoad(track, 0.470, -38);
  const lot = new THREE.Mesh(
    new THREE.BoxGeometry(56, 0.2, 34),
    new THREE.MeshLambertMaterial({ color: 0x54565a })
  );
  lot.position.set(lotAt.x, groundY(lotAt.x, lotAt.z) + 0.1, lotAt.z);
  lot.rotation.y = lotAt.heading;
  lot.receiveShadow = true;
  group.add(lot);
  blockers.push({ x: lotAt.x, z: lotAt.z, r: 34 });

  const stallMat = new THREE.MeshLambertMaterial({ color: 0xd8d4c6 });
  for (let i = 0; i < 20; i++) {
    const stall = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.05, 9), stallMat);
    const row = i < 10 ? -8 : 8;
    stall.position.set(-25 + (i % 10) * 5.4, 0.13, row);
    lot.add(stall);
  }

  // --- Trees -------------------------------------------------------
  const treeSpots = [];
  const spacing = track.length / track.n;
  const stepAlong = Math.round(16 / spacing);
  for (let i = 0; i < track.n; i += stepAlong) {
    for (const side of [-1, 1]) {
      if (rand() < 0.30) { continue; }
      const off = side * (ROAD.verge + 3.5 + rand() * 26);
      const x = track.px[i] + track.rx[i] * off + (rand() - 0.5) * 7;
      const z = track.pz[i] + track.rz[i] * off + (rand() - 0.5) * 7;
      treeSpots.push([x, z]);
    }
  }
  // A few loose groves out in the open ground.
  for (let i = 0; i < 260; i++) {
    const x = (rand() * 2 - 1) * (BOUNDS.x - 20);
    const z = (rand() * 2 - 1) * (BOUNDS.z - 20);
    if (roadIndex.nearest(x, z).dist < ROAD.verge + 6) { continue; }
    treeSpots.push([x, z]);
  }

  const trees = [];
  for (const [x, z] of treeSpots) {
    if (roadIndex.nearest(x, z).dist < ROAD.verge + 2.5) { continue; }
    let blocked = false;
    for (const b of blockers) {
      if ((x - b.x) ** 2 + (z - b.z) ** 2 < b.r * b.r) { blocked = true; break; }
    }
    if (blocked) { continue; }
    trees.push([x, z]);
  }

  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.36, 3.4, 6);
  trunkGeo.translate(0, 1.7, 0);
  const leafGeo = new THREE.IcosahedronGeometry(2.5, 0);
  leafGeo.translate(0, 4.6, 0);

  const trunkMesh = instanced(trunkGeo,
    new THREE.MeshLambertMaterial({ color: 0x6b4b32 }), trees.length);
  // White base colour, because the per-instance colour multiplies it.
  const leafMesh = instanced(leafGeo,
    new THREE.MeshLambertMaterial({ color: 0xffffff }), trees.length);

  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3();
  const leafA = new THREE.Color(0x497f34);
  const leafB = new THREE.Color(0x74a83f);
  const col = new THREE.Color();

  for (let i = 0; i < trees.length; i++) {
    const [x, z] = trees[i];
    const s = 0.72 + rand() * 0.75;
    pos.set(x, groundY(x, z) - 0.1, z);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rand() * Math.PI * 2);
    scl.set(s, s * (0.85 + rand() * 0.4), s);
    m.compose(pos, q, scl);
    trunkMesh.setMatrixAt(i, m);
    leafMesh.setMatrixAt(i, m);
    col.copy(leafA).lerp(leafB, rand());
    leafMesh.setColorAt(i, col);
  }
  trunkMesh.instanceMatrix.needsUpdate = true;
  leafMesh.instanceMatrix.needsUpdate = true;
  if (leafMesh.instanceColor) { leafMesh.instanceColor.needsUpdate = true; }
  group.add(trunkMesh, leafMesh);

  // --- Bushes along the verge --------------------------------------
  const bushSpots = [];
  const bushStep = Math.round(9 / spacing);
  for (let i = 0; i < track.n; i += bushStep) {
    for (const side of [-1, 1]) {
      if (rand() < 0.55) { continue; }
      const off = side * (ROAD.verge + 0.6 + rand() * 3.5);
      bushSpots.push([
        track.px[i] + track.rx[i] * off,
        track.pz[i] + track.rz[i] * off
      ]);
    }
  }
  const bushGeo = new THREE.IcosahedronGeometry(1.15, 0);
  bushGeo.translate(0, 0.75, 0);
  const bushMesh = instanced(bushGeo,
    new THREE.MeshLambertMaterial({ color: 0x3f7a34 }), bushSpots.length);
  for (let i = 0; i < bushSpots.length; i++) {
    const [x, z] = bushSpots[i];
    const s = 0.7 + rand() * 0.7;
    pos.set(x, 0, z);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rand() * 6.28);
    scl.set(s * 1.3, s, s * 1.3);
    m.compose(pos, q, scl);
    bushMesh.setMatrixAt(i, m);
  }
  bushMesh.instanceMatrix.needsUpdate = true;
  group.add(bushMesh);

  // --- Lamp posts ---------------------------------------------------
  const lampSpots = [];
  const lampStep = Math.round(38 / spacing);
  let flip = 1;
  for (let i = 0; i < track.n; i += lampStep) {
    const off = flip * (ROAD.halfWidth + 2.2);
    lampSpots.push([
      track.px[i] + track.rx[i] * off,
      track.pz[i] + track.rz[i] * off,
      Math.atan2(track.tx[i], track.tz[i]),
      flip
    ]);
    flip = -flip;
  }

  const postGeo = new THREE.CylinderGeometry(0.12, 0.16, 6.4, 6);
  postGeo.translate(0, 3.2, 0);
  const headGeo = new THREE.BoxGeometry(0.55, 0.3, 1.5);
  headGeo.translate(0, 6.4, 0.7);
  const postMesh = instanced(postGeo,
    new THREE.MeshLambertMaterial({ color: 0x2b2b2b }), lampSpots.length);
  const headMesh = instanced(headGeo,
    new THREE.MeshLambertMaterial({ color: 0xe8e2cd }), lampSpots.length);

  for (let i = 0; i < lampSpots.length; i++) {
    const [x, z, heading, side] = lampSpots[i];
    pos.set(x, ROAD.curbTop, z);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), heading + (side > 0 ? Math.PI / 2 : -Math.PI / 2));
    scl.set(1, 1, 1);
    m.compose(pos, q, scl);
    postMesh.setMatrixAt(i, m);
    headMesh.setMatrixAt(i, m);
  }
  postMesh.instanceMatrix.needsUpdate = true;
  headMesh.instanceMatrix.needsUpdate = true;
  group.add(postMesh, headMesh);

  // --- Hedge wall around the edge of the map ------------------------
  const hedgeSpots = [];
  const seg = 8;
  for (let x = -BOUNDS.x; x <= BOUNDS.x; x += seg) {
    hedgeSpots.push([x, -BOUNDS.z, 0]);
    hedgeSpots.push([x, BOUNDS.z, 0]);
  }
  for (let z = -BOUNDS.z; z <= BOUNDS.z; z += seg) {
    hedgeSpots.push([-BOUNDS.x, z, Math.PI / 2]);
    hedgeSpots.push([BOUNDS.x, z, Math.PI / 2]);
  }
  const hedgeGeo = new THREE.BoxGeometry(seg + 0.4, 2.0, 1.6);
  hedgeGeo.translate(0, 1.0, 0);
  const hedgeMesh = instanced(hedgeGeo,
    new THREE.MeshLambertMaterial({ color: 0x36662e }), hedgeSpots.length);
  for (let i = 0; i < hedgeSpots.length; i++) {
    const [x, z, rot] = hedgeSpots[i];
    pos.set(x, groundY(x, z) - 0.3, z);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rot);
    scl.set(1, 1, 1);
    m.compose(pos, q, scl);
    hedgeMesh.setMatrixAt(i, m);
  }
  hedgeMesh.instanceMatrix.needsUpdate = true;
  group.add(hedgeMesh);

  return group;
}
