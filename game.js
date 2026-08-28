/*
 * Boilermaker Kart: Campus Rush
 * Version A - a 3D driving prototype with a chase camera.
 *
 * Sets up the scene, reads the keyboard, runs the car, moves the
 * camera, and draws each frame.
 */

import * as THREE from './vendor/three.module.js';
import { buildTrack, createRoadIndex, buildRoad, ROAD, pointBesideRoad } from './track.js';
import {
  createTerrain, createSky, createLights, createScenery,
  terrainHeight, BOUNDS
} from './world.js';
import { Car, createCarMesh, CAR } from './car.js';

// ------------------------------------------------------------------
// Renderer, scene, camera
// ------------------------------------------------------------------

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xa9c8e4, 240, 980);

const camera = new THREE.PerspectiveCamera(62, 1, 0.5, 2200);

// ------------------------------------------------------------------
// Build the world
// ------------------------------------------------------------------

const track = buildTrack();
const roadIndex = createRoadIndex(track);

scene.add(createSky());
const sun = createLights(scene);
sun.position.set(-120, 180, 90);

const terrain = createTerrain(roadIndex);
scene.add(terrain);
scene.add(buildRoad(track));
scene.add(createScenery(track, roadIndex));

const carMesh = createCarMesh();
carMesh.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
scene.add(carMesh);

const car = new Car();

// Set to false whenever the camera should snap instead of easing in.
let camDone = false;

const START = pointBesideRoad(track, 0, 0);

function resetCar() {
  car.reset(START.x, START.z, START.heading);
  camDone = false;
}
resetCar();

// ------------------------------------------------------------------
// Keyboard
// ------------------------------------------------------------------

const keys = new Set();
const HELD = new Set([
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space'
]);

window.addEventListener('keydown', (e) => {
  if (HELD.has(e.code)) { e.preventDefault(); }
  keys.add(e.code);
  if (e.code === 'KeyR') { resetCar(); }
  if (e.code === 'Space' && !started) { start(); }
});

window.addEventListener('keyup', (e) => {
  if (HELD.has(e.code)) { e.preventDefault(); }
  keys.delete(e.code);
});

window.addEventListener('blur', () => keys.clear());

function readInput() {
  const up = keys.has('ArrowUp') || keys.has('KeyW');
  const down = keys.has('ArrowDown') || keys.has('KeyS');
  const left = keys.has('ArrowLeft') || keys.has('KeyA');
  const right = keys.has('ArrowRight') || keys.has('KeyD');
  return {
    throttle: up,
    brake: down,
    // Turning left means the heading angle grows.
    steer: (left ? 1 : 0) + (right ? -1 : 0),
    handbrake: started && keys.has('Space')
  };
}

// ------------------------------------------------------------------
// Ground contact
// ------------------------------------------------------------------

// Height of the road or ground under a point. The road surface is flat,
// so anything on asphalt sits at a fixed height.
function surfaceAt(x, z) {
  const near = roadIndex.nearest(x, z);
  if (near.dist <= ROAD.verge) {
    // Blend from the flat road out to the open ground.
    const t = Math.max(0, (near.dist - ROAD.halfWidth) / (ROAD.verge - ROAD.halfWidth));
    return terrainHeight(x, z, near.dist) * t;
  }
  return terrainHeight(x, z, near.dist);
}

// ------------------------------------------------------------------
// Chase camera
// ------------------------------------------------------------------

const camPos = new THREE.Vector3();
const camLook = new THREE.Vector3();
const desiredPos = new THREE.Vector3();
const desiredLook = new THREE.Vector3();
let camShake = 0;

function updateCamera(dt) {
  const fx = car.forwardX;
  const fz = car.forwardZ;
  const speed = Math.abs(car.speed);

  // Sit further back and lower as speed builds.
  const back = 9.2 + speed * 0.10;
  const high = 4.1 + speed * 0.015;

  desiredPos.set(
    car.position.x - fx * back,
    surfaceAt(car.position.x - fx * back, car.position.z - fz * back) + high,
    car.position.z - fz * back
  );
  desiredLook.set(
    car.position.x + fx * 9,
    car.position.y + 1.5,
    car.position.z + fz * 9
  );

  if (!camDone) {
    camPos.copy(desiredPos);
    camLook.copy(desiredLook);
    camDone = true;
  } else {
    // Frame-rate independent smoothing. The camera trails the car.
    const posK = 1 - Math.exp(-6.5 * dt);
    const lookK = 1 - Math.exp(-9.0 * dt);
    camPos.lerp(desiredPos, posK);
    camLook.lerp(desiredLook, lookK);
  }

  camera.position.copy(camPos);

  // A small shake when sliding or driving over grass.
  const rough = (car.onRoad ? 0 : 0.35) + Math.min(car.slip, 1) * 0.3;
  camShake += dt * 34;
  if (rough > 0.01) {
    const amp = rough * Math.min(speed / CAR.maxSpeed, 1) * 0.22;
    camera.position.x += Math.sin(camShake * 1.7) * amp;
    camera.position.y += Math.sin(camShake * 2.3) * amp;
  }

  camera.lookAt(camLook);

  // Widen the view at speed so the car feels faster.
  const targetFov = 62 + (speed / CAR.maxSpeed) * 13;
  camera.fov += (targetFov - camera.fov) * Math.min(1, 3 * dt);
  camera.updateProjectionMatrix();
}

// ------------------------------------------------------------------
// HUD and screens
// ------------------------------------------------------------------

const ui = {
  speed: document.getElementById('speed-value'),
  surface: document.getElementById('surface'),
  intro: document.getElementById('intro'),
  loading: document.getElementById('loading')
};

let started = false;

function start() {
  started = true;
  ui.intro.classList.add('hidden');
}

document.getElementById('start-button').addEventListener('click', start);

// ------------------------------------------------------------------
// Resize
// ------------------------------------------------------------------

function resize() {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (w === 0 || h === 0) { return; }
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);

// ------------------------------------------------------------------
// Main loop
// ------------------------------------------------------------------

let last = 0;
let hudTimer = 0;

function frame(now) {
  requestAnimationFrame(frame);

  let dt = last ? (now - last) / 1000 : 0;
  last = now;
  if (dt > 0.05) { dt = 0.05; }
  if (dt <= 0) { return; }

  resize();

  const near = roadIndex.nearest(car.position.x, car.position.z);
  const onRoad = near.dist <= ROAD.halfWidth + 0.6;

  const input = started ? readInput() : { throttle: false, brake: false, steer: 0, handbrake: false };
  car.update(dt, input, onRoad);
  car.clampToBounds(BOUNDS.x, BOUNDS.z);

  // Sit the car on the surface and tilt it to match the slope.
  const fx = car.forwardX, fz = car.forwardZ;
  const rx = -fz, rz = fx;
  const hb = CAR.wheelBase / 2;
  const ht = CAR.width / 2;
  const front = surfaceAt(car.position.x + fx * hb, car.position.z + fz * hb);
  const rear = surfaceAt(car.position.x - fx * hb, car.position.z - fz * hb);
  const leftS = surfaceAt(car.position.x - rx * ht, car.position.z - rz * ht);
  const rightS = surfaceAt(car.position.x + rx * ht, car.position.z + rz * ht);

  const groundY = (front + rear + leftS + rightS) / 4;
  car.position.y = groundY;

  const targetPitch = Math.atan2(rear - front, CAR.wheelBase);
  const targetRoll = Math.atan2(rightS - leftS, CAR.width);
  const tilt = Math.min(1, 8 * dt);
  car.pitch += (targetPitch - car.pitch) * tilt;
  car.roll += (targetRoll - car.roll) * tilt;

  car.applyTo(carMesh, groundY);
  updateCamera(dt);

  // Keep the shadow camera around the car so shadows stay sharp.
  sun.position.set(car.position.x - 120, 180, car.position.z + 90);
  sun.target.position.set(car.position.x, 0, car.position.z);
  sun.target.updateMatrixWorld();

  // The HUD does not need to change every frame.
  hudTimer += dt;
  if (hudTimer > 0.08) {
    hudTimer = 0;
    ui.speed.textContent = String(Math.round(Math.abs(car.speed) * 3.6));
    ui.surface.textContent = onRoad ? '' : 'OFF ROAD';
  }

  renderer.render(scene, camera);
}

// A hook for the automated test page. Harmless during play.
window.boilermakerKart = {
  car, track, roadIndex, camera, scene, renderer,
  surfaceAt, BOUNDS, CAR,
  isStarted: () => started,
  start, resetCar
};

resize();
ui.loading.classList.add('hidden');
requestAnimationFrame(frame);
