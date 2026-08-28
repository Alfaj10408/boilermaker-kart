/*
 * Landmarks: the named Purdue buildings and campus features.
 *
 * Each entry says where it sits along the road loop, how far back from
 * the kerb, and which shape to build. Labels are drawn on a canvas in
 * code, so no font or image file is needed.
 *
 * Placement rule learned from testing: a landmark right beside the kerb
 * flashes past too fast to read. Big landmarks are set well back so they
 * stay in view while you approach.
 */

import * as THREE from './vendor/three.module.js';
import { ROAD, pointBesideRoad } from './track.js';

const BRICK = '#9b5b47';
const PALE_BRICK = '#b07454';
const LIMESTONE = '#cbc3ad';
const MODERN = '#8a939b';
const GLASS = '#33414d';
const GOLD = 0xdaaa00;

// ------------------------------------------------------------------
// Labels
// ------------------------------------------------------------------

const labelCache = new Map();

/*
 * A label that always faces the camera. Gold text on a dark panel, in
 * the Purdue palette.
 */
function makeLabel(text, heightMetres = 7) {
  let texture = labelCache.get(text);

  if (!texture) {
    const fontSize = 72;
    const padX = 30;
    const padY = 18;

    // Measure first: setting canvas.width wipes the context state.
    const probe = document.createElement('canvas').getContext('2d');
    probe.font = 'bold ' + fontSize + 'px "Trebuchet MS", Verdana, sans-serif';
    const textWidth = Math.ceil(probe.measureText(text).width);

    const c = document.createElement('canvas');
    c.width = textWidth + padX * 2;
    c.height = fontSize + padY * 2;
    const g = c.getContext('2d');

    // Panel.
    g.fillStyle = 'rgba(20, 17, 15, 0.86)';
    roundRect(g, 2, 2, c.width - 4, c.height - 4, 14);
    g.fill();
    g.strokeStyle = '#daaa00';
    g.lineWidth = 5;
    roundRect(g, 2, 2, c.width - 4, c.height - 4, 14);
    g.stroke();

    // Text.
    g.font = 'bold ' + fontSize + 'px "Trebuchet MS", Verdana, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#f3ead3';
    g.fillText(text, c.width / 2, c.height / 2 + 2);

    texture = new THREE.CanvasTexture(c);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    labelCache.set(text, texture);
  }

  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthWrite: false
  }));
  const aspect = texture.image.width / texture.image.height;
  sprite.scale.set(heightMetres * aspect, heightMetres, 1);
  return sprite;
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

// ------------------------------------------------------------------
// Shared building parts
// ------------------------------------------------------------------

function facadeTexture(wall, glass, brick) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = wall;
  g.fillRect(0, 0, 128, 128);

  if (brick) {
    g.strokeStyle = 'rgba(0,0,0,0.10)';
    g.lineWidth = 1;
    for (let y = 0; y < 128; y += 6) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke();
    }
  }

  g.fillStyle = glass;
  for (let i = 0; i < 4; i++) { g.fillRect(10 + i * 30, 34, 20, 46); }
  g.fillStyle = 'rgba(255,255,255,0.22)';
  for (let i = 0; i < 4; i++) { g.fillRect(10 + i * 30, 34, 20, 10); }
  g.fillStyle = 'rgba(0,0,0,0.12)';
  g.fillRect(0, 118, 128, 10);
  return c;
}

function tex(canvas, rx, ry) {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.repeat.set(rx, ry);
  t.anisotropy = 4;
  return t;
}

// A textured block with a roof lip and an entrance facing the road.
function blockBuilding(o) {
  const group = new THREE.Group();
  const canvas = facadeTexture(o.wall || BRICK, o.glass || GLASS, o.brick !== false);
  const floors = Math.max(1, Math.round(o.h / 4.2));

  const frontMat = new THREE.MeshLambertMaterial({
    map: tex(canvas, Math.max(1, Math.round(o.w / 9)), floors)
  });
  const sideMat = new THREE.MeshLambertMaterial({
    map: tex(canvas, Math.max(1, Math.round(o.d / 9)), floors)
  });
  const roofMat = new THREE.MeshLambertMaterial({ color: 0x5c5952 });

  const box = new THREE.Mesh(
    new THREE.BoxGeometry(o.w, o.h, o.d),
    [sideMat, sideMat, roofMat, roofMat, frontMat, frontMat]
  );
  box.position.y = o.h / 2;
  box.castShadow = true;
  box.receiveShadow = true;
  group.add(box);

  const lip = new THREE.Mesh(
    new THREE.BoxGeometry(o.w + 0.9, 0.7, o.d + 0.9),
    new THREE.MeshLambertMaterial({ color: 0x4a4842 })
  );
  lip.position.y = o.h + 0.2;
  lip.castShadow = true;
  group.add(lip);

  const canopy = new THREE.Mesh(
    new THREE.BoxGeometry(Math.min(o.w * 0.38, 10), 0.5, 3.6),
    new THREE.MeshLambertMaterial({ color: 0xd9d2bd })
  );
  canopy.position.set(0, 3.7, o.d / 2 + 1.7);
  canopy.castShadow = true;
  group.add(canopy);

  const doors = new THREE.Mesh(
    new THREE.BoxGeometry(Math.min(o.w * 0.3, 7), 3.2, 0.3),
    new THREE.MeshLambertMaterial({ color: 0x2f3a44 })
  );
  doors.position.set(0, 1.6, o.d / 2 + 0.2);
  group.add(doors);

  group.userData.top = o.h + 1;
  group.userData.front = o.d / 2;
  return group;
}

// ------------------------------------------------------------------
// Special shapes
// ------------------------------------------------------------------

function bellTower() {
  const group = new THREE.Group();
  const stone = new THREE.MeshLambertMaterial({ color: 0xd8cdb4 });
  const trim = new THREE.MeshLambertMaterial({ color: 0x8d7c5e });
  const roof = new THREE.MeshLambertMaterial({ color: 0x3c4a52 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(11, 2.2, 11), trim);
  base.position.y = 1.1;
  base.castShadow = true; base.receiveShadow = true;
  group.add(base);

  const shaft = new THREE.Mesh(new THREE.BoxGeometry(7.6, 26, 7.6), stone);
  shaft.position.y = 15;
  shaft.castShadow = true; shaft.receiveShadow = true;
  group.add(shaft);

  for (let i = 0; i < 4; i++) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(2.4, 12, 0.4), trim);
    const a = (i * Math.PI) / 2;
    panel.position.set(Math.sin(a) * 3.9, 15, Math.cos(a) * 3.9);
    panel.rotation.y = a;
    group.add(panel);
  }

  // Clock faces.
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#f2ecdb'; g.beginPath(); g.arc(32, 32, 30, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#26221c'; g.lineWidth = 4;
  g.beginPath(); g.arc(32, 32, 30, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.moveTo(32, 32); g.lineTo(32, 14); g.stroke();
  g.lineWidth = 3; g.beginPath(); g.moveTo(32, 32); g.lineTo(46, 38); g.stroke();
  const clockTex = new THREE.CanvasTexture(c);
  clockTex.colorSpace = THREE.SRGBColorSpace;
  const clockMat = new THREE.MeshLambertMaterial({ map: clockTex });
  for (let i = 0; i < 4; i++) {
    const face = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), clockMat);
    const a = (i * Math.PI) / 2;
    face.position.set(Math.sin(a) * 3.85, 24.5, Math.cos(a) * 3.85);
    face.rotation.y = a;
    group.add(face);
  }

  const belfry = new THREE.Mesh(new THREE.BoxGeometry(8.8, 3.2, 8.8), trim);
  belfry.position.y = 29.6;
  belfry.castShadow = true;
  group.add(belfry);

  const spire = new THREE.Mesh(new THREE.ConeGeometry(6.6, 9, 4), roof);
  spire.position.y = 35.7;
  spire.rotation.y = Math.PI / 4;
  spire.castShadow = true;
  group.add(spire);

  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 6),
    new THREE.MeshLambertMaterial({ color: GOLD }));
  finial.position.y = 40.6;
  group.add(finial);

  group.userData.top = 42;
  return group;
}

function fountain() {
  const group = new THREE.Group();
  const stone = new THREE.MeshLambertMaterial({ color: 0xcfc7b4 });
  const water = new THREE.MeshLambertMaterial({ color: 0x3f8fc4 });

  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(28, 28, 0.25, 40),
    new THREE.MeshLambertMaterial({ color: 0xbfb9a8 }));
  plaza.position.y = 0.12;
  plaza.receiveShadow = true;
  group.add(plaza);

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(11, 11.4, 1.1, 36), stone);
  rim.position.y = 0.65;
  rim.castShadow = true; rim.receiveShadow = true;
  group.add(rim);

  const pool = new THREE.Mesh(new THREE.CylinderGeometry(10.2, 10.2, 0.9, 36), water);
  pool.position.y = 0.6;
  group.add(pool);

  for (const [r, h, y] of [[6.0, 1.0, 1.3], [3.6, 1.0, 2.2], [1.8, 1.2, 3.2]]) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.15, h, 24), stone);
    t.position.y = y;
    t.castShadow = true;
    group.add(t);
  }

  const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.6, 4.5, 12), water);
  jet.position.y = 5.8;
  group.add(jet);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(1.3, 12, 10), water);
  cap.position.y = 8.2;
  group.add(cap);

  group.userData.top = 11;
  return group;
}

// Mackey Arena: a round building under a shallow dome.
function domeArena() {
  const group = new THREE.Group();
  const wall = new THREE.MeshLambertMaterial({ color: 0xb9ac96 });
  const dome = new THREE.MeshLambertMaterial({ color: 0xd8d4c8 });

  const drum = new THREE.Mesh(new THREE.CylinderGeometry(34, 34, 14, 32), wall);
  drum.position.y = 7;
  drum.castShadow = true; drum.receiveShadow = true;
  group.add(drum);

  // Vertical ribs around the drum.
  const ribMat = new THREE.MeshLambertMaterial({ color: 0x8d8272 });
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(1.1, 14, 1.6), ribMat);
    rib.position.set(Math.sin(a) * 34, 7, Math.cos(a) * 34);
    rib.rotation.y = a;
    group.add(rib);
  }

  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(34, 32, 12, 0, Math.PI * 2, 0, Math.PI * 0.34), dome);
  cap.position.y = 14;
  cap.castShadow = true;
  group.add(cap);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(34, 0.9, 8, 32), ribMat);
  ring.position.y = 14;
  ring.rotation.x = Math.PI / 2;
  group.add(ring);

  // A basketball hoop out front, so the purpose reads.
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 7, 8),
    new THREE.MeshLambertMaterial({ color: 0x2b2b2b }));
  post.position.set(0, 3.5, 40);
  group.add(post);
  const board = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.2, 0.2),
    new THREE.MeshLambertMaterial({ color: 0xf0ece0 }));
  board.position.set(0, 7.4, 40);
  group.add(board);
  const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.09, 6, 14),
    new THREE.MeshLambertMaterial({ color: 0xd9542b }));
  hoop.position.set(0, 6.6, 40.9);
  hoop.rotation.x = Math.PI / 2;
  group.add(hoop);

  group.userData.top = 26;
  group.userData.blockRadius = 46;
  return group;
}

// Ross-Ade Stadium: an oval bowl of stands around a marked field.
function stadium() {
  const group = new THREE.Group();
  const concrete = new THREE.MeshLambertMaterial({ color: 0xb4b0a4 });
  const seats = new THREE.MeshLambertMaterial({ color: 0x8d7c5e });

  // Playing field with yard lines and end zones.
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#3f7d3a'; g.fillRect(0, 0, 512, 256);
  g.fillStyle = '#37703a';
  for (let i = 0; i < 10; i++) { g.fillRect(60 + i * 40, 0, 20, 256); }
  g.fillStyle = '#1d1a17'; g.fillRect(0, 0, 60, 256); g.fillRect(452, 0, 60, 256);
  g.strokeStyle = '#f1ead6'; g.lineWidth = 3;
  for (let i = 0; i <= 10; i++) {
    g.beginPath(); g.moveTo(60 + i * 39.2, 6); g.lineTo(60 + i * 39.2, 250); g.stroke();
  }
  g.strokeRect(60, 6, 392, 244);
  g.save();
  g.fillStyle = '#daaa00';
  g.font = 'bold 34px "Trebuchet MS", sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.translate(30, 128); g.rotate(-Math.PI / 2);
  g.fillText('BOILER UP', 0, 0);
  g.restore();
  const fieldTex = new THREE.CanvasTexture(c);
  fieldTex.colorSpace = THREE.SRGBColorSpace;

  const field = new THREE.Mesh(new THREE.PlaneGeometry(110, 58),
    new THREE.MeshLambertMaterial({ map: fieldTex }));
  field.rotation.x = -Math.PI / 2;
  field.position.y = 0.1;
  field.receiveShadow = true;
  group.add(field);

  // Stands: three tiers of straight segments around an oval, each tier
  // further out and higher, so it reads as a stepped bowl rather than a
  // smooth mound.
  const SEGMENTS = 44;
  for (let tier = 0; tier < 3; tier++) {
    const a = 58 + tier * 7.5;          // half length of the oval
    const b = 36 + tier * 7.5;          // half width
    const baseY = tier * 4.4;
    const height = 5.2 + tier * 0.6;
    const material = tier === 1 ? seats : concrete;

    for (let i = 0; i < SEGMENTS; i++) {
      const t1 = (i / SEGMENTS) * Math.PI * 2;
      const t2 = ((i + 1) / SEGMENTS) * Math.PI * 2;
      const x1 = Math.sin(t1) * a, z1 = Math.cos(t1) * b;
      const x2 = Math.sin(t2) * a, z2 = Math.cos(t2) * b;
      const dx = x2 - x1, dz = z2 - z1;
      const chord = Math.hypot(dx, dz);

      const seg = new THREE.Mesh(
        new THREE.BoxGeometry(chord * 1.08, height, 7.6), material);
      seg.position.set((x1 + x2) / 2, baseY + height / 2, (z1 + z2) / 2);
      // Point the segment's long axis along the chord.
      seg.rotation.y = Math.atan2(-dz, dx);
      seg.castShadow = true;
      seg.receiveShadow = true;
      group.add(seg);
    }
  }

  // Press box on the back straight.
  const press = new THREE.Mesh(new THREE.BoxGeometry(48, 8, 8), concrete);
  press.position.set(0, 17.5, -54);
  press.castShadow = true;
  group.add(press);
  const pressGlass = new THREE.Mesh(new THREE.BoxGeometry(44, 3.4, 0.4),
    new THREE.MeshLambertMaterial({ color: 0x33414d }));
  pressGlass.position.set(0, 18.5, -50);
  group.add(pressGlass);

  // Flood lights at the four corners.
  for (const [x, z] of [[-52, -46], [52, -46], [-52, 46], [52, 46]]) {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, 30, 6),
      new THREE.MeshLambertMaterial({ color: 0x50504a }));
    mast.position.set(x, 15, z);
    mast.castShadow = true;
    group.add(mast);
    const bank = new THREE.Mesh(new THREE.BoxGeometry(8, 3.2, 1),
      new THREE.MeshLambertMaterial({ color: 0xf2ecd8 }));
    bank.position.set(x, 30.5, z);
    group.add(bank);
  }

  group.userData.top = 24;
  group.userData.blockRadius = 92;
  return group;
}

// University Hall: the oldest building, with a cupola.
function cupolaHall() {
  const group = new THREE.Group();
  const body = blockBuilding({ w: 34, h: 17, d: 22, wall: PALE_BRICK, brick: true });
  group.add(body);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(35, 2.4, 23),
    new THREE.MeshLambertMaterial({ color: 0x5e4a3c }));
  roof.position.y = 18.4;
  roof.castShadow = true;
  group.add(roof);

  const drum = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.1, 4.6, 12),
    new THREE.MeshLambertMaterial({ color: 0xe6dfc8 }));
  drum.position.y = 21.9;
  drum.castShadow = true;
  group.add(drum);

  const dome = new THREE.Mesh(new THREE.SphereGeometry(3.2, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshLambertMaterial({ color: 0x4a6b52 }));
  dome.position.y = 24.2;
  dome.castShadow = true;
  group.add(dome);

  const pin = new THREE.Mesh(new THREE.ConeGeometry(0.4, 2.4, 8),
    new THREE.MeshLambertMaterial({ color: GOLD }));
  pin.position.y = 28;
  group.add(pin);

  group.userData.top = 29;
  return group;
}

// Elliott Hall of Music: a big auditorium with a curved roof.
function auditorium() {
  const group = new THREE.Group();
  const body = blockBuilding({ w: 56, h: 20, d: 40, wall: BRICK, brick: true });
  group.add(body);

  const shell = new THREE.Mesh(
    new THREE.CylinderGeometry(21, 21, 54, 20, 1, false, 0, Math.PI),
    new THREE.MeshLambertMaterial({ color: 0xa89d88 })
  );
  shell.rotation.z = Math.PI / 2;
  shell.position.set(0, 20, -4);
  shell.scale.set(1, 1, 0.42);
  shell.castShadow = true;
  group.add(shell);

  // Column front, like a concert hall entrance.
  for (let i = -3; i <= 3; i++) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 14, 10),
      new THREE.MeshLambertMaterial({ color: 0xd6cfba }));
    col.position.set(i * 7.2, 7, 21.5);
    col.castShadow = true;
    group.add(col);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(52, 2.2, 3.2),
    new THREE.MeshLambertMaterial({ color: 0xd6cfba }));
  lintel.position.set(0, 15, 21.5);
  lintel.castShadow = true;
  group.add(lintel);

  group.userData.top = 30;
  return group;
}

// Armstrong Hall: engineering building with a moon out front.
function moonBuilding() {
  const group = new THREE.Group();
  group.add(blockBuilding({ w: 50, h: 24, d: 32, wall: MODERN, glass: '#2d3d4a', brick: false }));

  const moon = new THREE.Mesh(new THREE.SphereGeometry(5.2, 20, 14),
    new THREE.MeshLambertMaterial({ color: 0xd9d6cc }));
  moon.position.set(-19, 6.5, 21);
  moon.castShadow = true;
  group.add(moon);

  // Craters.
  const crater = new THREE.MeshLambertMaterial({ color: 0xb3b0a6 });
  for (const [a, b, r] of [[0.6, 0.4, 1.1], [-0.7, 0.9, 0.8], [1.4, -0.3, 0.6]]) {
    const dent = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), crater);
    dent.position.set(-19 + Math.sin(a) * 5, 6.5 + Math.sin(b) * 4.2, 21 + Math.cos(a) * 5);
    group.add(dent);
  }

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(3, 3.6, 2.6, 12),
    new THREE.MeshLambertMaterial({ color: 0x6f6a60 }));
  plinth.position.set(-19, 1.3, 21);
  plinth.castShadow = true;
  group.add(plinth);

  group.userData.top = 25;
  return group;
}

// Electrical Engineering: brick block with a transmission mast.
function eeBuilding() {
  const group = new THREE.Group();
  group.add(blockBuilding({ w: 46, h: 22, d: 28, wall: BRICK, brick: true }));

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.55, 16, 6),
    new THREE.MeshLambertMaterial({ color: 0x8e8b83 }));
  mast.position.set(16, 30, 0);
  mast.castShadow = true;
  group.add(mast);

  for (const y of [26, 31, 35]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.35, 0.35),
      new THREE.MeshLambertMaterial({ color: 0x8e8b83 }));
    arm.position.set(16, y, 0);
    group.add(arm);
  }

  const dish = new THREE.Mesh(
    new THREE.SphereGeometry(2.4, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2.4),
    new THREE.MeshLambertMaterial({ color: 0xe4e0d2, side: THREE.DoubleSide })
  );
  dish.position.set(-15, 24.5, 6);
  dish.rotation.set(Math.PI * 0.75, 0, 0);
  group.add(dish);

  group.userData.top = 39;
  return group;
}

// John Purdue statue and grave area: a small formal plaza.
function statuePlaza() {
  const group = new THREE.Group();

  const paving = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 0.25, 24),
    new THREE.MeshLambertMaterial({ color: 0xbfb9a8 }));
  paving.position.y = 0.12;
  paving.receiveShadow = true;
  group.add(paving);

  const base = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.2, 3.6),
    new THREE.MeshLambertMaterial({ color: 0x8d8272 }));
  base.position.y = 1.6;
  base.castShadow = true;
  group.add(base);

  // A simple standing figure.
  const bronze = new THREE.MeshLambertMaterial({ color: 0x6d5a3a });
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.85, 2.6, 10), bronze);
  torso.position.y = 4.5;
  torso.castShadow = true;
  group.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), bronze);
  head.position.y = 6.1;
  head.castShadow = true;
  group.add(head);

  // Low hedges around the edge.
  const hedge = new THREE.MeshLambertMaterial({ color: 0x36662e });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const h = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.3, 1.2), hedge);
    h.position.set(Math.sin(a) * 14.4, 0.75, Math.cos(a) * 14.4);
    h.rotation.y = a;
    h.castShadow = true;
    group.add(h);
  }

  group.userData.top = 8;
  return group;
}

// Slayter Hill: a grassy rise with the bandshell at its foot.
function slayterHill() {
  const group = new THREE.Group();

  const mound = new THREE.Mesh(
    new THREE.SphereGeometry(38, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshLambertMaterial({ color: 0x5f9440 })
  );
  mound.scale.set(1, 0.28, 0.8);
  mound.position.y = -0.4;
  mound.receiveShadow = true;
  mound.castShadow = true;
  group.add(mound);

  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(9, 20, 10, 0, Math.PI, 0, Math.PI / 2),
    new THREE.MeshLambertMaterial({ color: 0xd9d2bd, side: THREE.DoubleSide })
  );
  shell.position.set(0, 0, 26);
  shell.rotation.y = Math.PI;
  shell.castShadow = true;
  group.add(shell);

  const stage = new THREE.Mesh(new THREE.CylinderGeometry(9.4, 9.8, 1.1, 20, 1, false, 0, Math.PI),
    new THREE.MeshLambertMaterial({ color: 0xa89d88 }));
  stage.position.set(0, 0.55, 26);
  stage.rotation.y = Math.PI;
  stage.receiveShadow = true;
  group.add(stage);

  group.userData.top = 13;
  return group;
}

// Memorial Mall and Purdue Mall: open lawn with crossing paths and benches.
function mallLawn(width, depth) {
  const group = new THREE.Group();

  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(width, depth),
    new THREE.MeshLambertMaterial({ color: 0x69a044 }));
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.y = 0.06;
  lawn.receiveShadow = true;
  group.add(lawn);

  const pathMat = new THREE.MeshLambertMaterial({ color: 0xc9c3b2 });
  const along = new THREE.Mesh(new THREE.PlaneGeometry(width, 5), pathMat);
  along.rotation.x = -Math.PI / 2;
  along.position.y = 0.1;
  along.receiveShadow = true;
  group.add(along);

  for (const off of [-depth * 0.28, depth * 0.28]) {
    const cross = new THREE.Mesh(new THREE.PlaneGeometry(4, depth), pathMat);
    cross.rotation.x = -Math.PI / 2;
    cross.position.set(off, 0.1, 0);
    cross.receiveShadow = true;
    group.add(cross);
  }

  // Benches along the main path.
  const wood = new THREE.MeshLambertMaterial({ color: 0x7a5a3a });
  const iron = new THREE.MeshLambertMaterial({ color: 0x2f2f2c });
  for (let i = -2; i <= 2; i++) {
    const bench = new THREE.Group();
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 0.6), wood);
    seat.position.y = 0.5;
    seat.castShadow = true;
    bench.add(seat);
    const backRest = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.5, 0.12), wood);
    backRest.position.set(0, 0.8, -0.24);
    bench.add(backRest);
    for (const s of [-0.9, 0.9]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.5, 0.55), iron);
      leg.position.set(s, 0.25, 0);
      bench.add(leg);
    }
    bench.position.set(i * (width / 6), 0, 4.2);
    bench.rotation.y = Math.PI;
    group.add(bench);
  }

  group.userData.top = 3;
  return group;
}

// ------------------------------------------------------------------
// The plan
// ------------------------------------------------------------------

/*
 * u        where along the loop, 0 to 1
 * side     -1 left of the road, +1 right
 * back     extra setback beyond the verge, in metres
 * label    short sign text, or null for no sign
 */
export const LANDMARKS = [
  { u: 0.020, side: 1,  back: 12, label: 'PMU', labelSize: 8,
    build: () => blockBuilding({ w: 62, h: 20, d: 34, wall: BRICK, brick: true }) },

  { u: 0.062, side: -1, back: 26, label: 'MEMORIAL MALL', labelSize: 6,
    build: () => mallLawn(120, 46) },

  { u: 0.062, side: -1, back: 74, label: 'UNIVERSITY HALL', labelSize: 6,
    build: () => cupolaHall() },

  { u: 0.108, side: 1,  back: 14, label: 'STEWART CENTER', labelSize: 6,
    build: () => blockBuilding({ w: 50, h: 16, d: 30, wall: PALE_BRICK, brick: true }) },

  { u: 0.150, side: -1, back: 18, label: 'WALC', labelSize: 8,
    build: () => blockBuilding({ w: 46, h: 26, d: 30, wall: MODERN, glass: '#2b4d63', brick: false }) },

  { u: 0.200, side: 1,  back: 34, label: 'BELL TOWER', labelSize: 7,
    build: () => bellTower() },

  { u: 0.248, side: -1, back: 20, label: 'ENGINEERING FOUNTAIN', labelSize: 6,
    build: () => fountain() },

  { u: 0.248, side: -1, back: 78, label: 'PURDUE MALL', labelSize: 6,
    build: () => mallLawn(110, 40) },

  { u: 0.292, side: 1,  back: 16, label: 'EE', labelSize: 8,
    build: () => eeBuilding() },

  { u: 0.334, side: -1, back: 16, label: 'MSEE', labelSize: 8,
    build: () => blockBuilding({ w: 38, h: 28, d: 26, wall: BRICK, brick: true }) },

  { u: 0.386, side: 1,  back: 24, label: 'ARMSTRONG HALL', labelSize: 7,
    build: () => moonBuilding() },

  { u: 0.448, side: -1, back: 26, label: 'ELLIOTT HALL OF MUSIC', labelSize: 6,
    build: () => auditorium() },

  { u: 0.512, side: 1,  back: 44, label: 'SLAYTER HILL', labelSize: 6,
    build: () => slayterHill() },

  { u: 0.582, side: -1, back: 72, label: 'MACKEY ARENA', labelSize: 9,
    build: () => domeArena() },

  { u: 0.672, side: 1,  back: 84, label: 'ROSS-ADE STADIUM', labelSize: 11,
    build: () => stadium() },

  { u: 0.762, side: -1, back: 20, label: 'COREC', labelSize: 8,
    build: () => blockBuilding({ w: 60, h: 21, d: 36, wall: MODERN, glass: '#2f4f5e', brick: false }) },

  { u: 0.838, side: 1,  back: 22, label: 'JOHN PURDUE', labelSize: 6,
    build: () => statuePlaza() },

  { u: 0.888, side: -1, back: 16, label: 'KRANNERT', labelSize: 7,
    build: () => blockBuilding({ w: 44, h: 19, d: 28, wall: PALE_BRICK, brick: true }) },

  { u: 0.936, side: 1,  back: 16, label: 'LAWSON', labelSize: 7,
    build: () => blockBuilding({ w: 40, h: 22, d: 26, wall: MODERN, glass: '#31424f', brick: false }) },

  { u: 0.972, side: -1, back: 18, label: 'HICKS LIBRARY', labelSize: 6,
    build: () => blockBuilding({ w: 42, h: 14, d: 30, wall: LIMESTONE, glass: '#3a4a55', brick: false }) }
];

/*
 * Builds every landmark and places it beside the road.
 * Returns the group plus circles that tree planting must avoid.
 */
export function buildLandmarks(track, groundY) {
  const group = new THREE.Group();
  group.name = 'landmarks';
  const blockers = [];

  for (const item of LANDMARKS) {
    let mesh;
    try {
      mesh = item.build();
    } catch (err) {
      // One bad landmark must not stop the game loading.
      console.error('Landmark "' + item.label + '" failed to build:', err);
      continue;
    }

    const offset = item.side * (ROAD.verge + item.back);
    const p = pointBesideRoad(track, item.u, offset);
    mesh.position.set(p.x, groundY(p.x, p.z) - 0.15, p.z);
    // Turn the front toward the road.
    mesh.rotation.y = p.heading + (item.side > 0 ? Math.PI : 0);
    group.add(mesh);

    if (item.label) {
      const size = item.labelSize || 7;
      const label = makeLabel(item.label, size);
      // Above the roof, but capped so labels on tall landmarks stay in
      // the driver's view instead of flying off the top of the screen.
      const above = (mesh.userData.top || 20) + size * 0.6 + 2;
      label.position.set(p.x, groundY(p.x, p.z) + Math.min(above, 30), p.z);
      group.add(label);
    }

    blockers.push({ x: p.x, z: p.z, r: (mesh.userData.blockRadius || 40) });
  }

  return { group, blockers };
}
