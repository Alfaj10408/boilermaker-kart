/*
 * The player car: its shape and how it drives.
 *
 * The driving model is arcade, not a simulation. It uses a simple
 * bicycle steering model with a grip limit. When you ask for more
 * cornering than the grip allows, the car runs wide and slides, which
 * is what makes braking for corners matter.
 */

import * as THREE from './vendor/three.module.js';

export const CAR = {
  length: 4.3,
  width: 1.95,
  wheelBase: 2.8,
  wheelRadius: 0.36,

  maxSpeed: 42,             // metres per second on the road
  maxSpeedOffRoad: 17,
  enginePower: 12,          // acceleration at a standstill
  brakePower: 21,
  reversePower: 7,
  maxReverseSpeed: 11,

  rollingDrag: 0.9,
  airDrag: 0.0016,
  offRoadDrag: 3.0,

  maxSteer: 0.58,           // steering angle at a standstill, radians
  steerFalloff: 0.10,       // how much the steering tightens up with speed
  steerRate: 4.2,
  steerReturn: 6.0,

  maxLatAccel: 12.5,        // cornering grip on the road
  latAccelOffRoad: 5.5,
  gripK: 7.0,               // how fast sideways sliding is scrubbed off
  handbrakeGrip: 1.3
};

// ------------------------------------------------------------------
// Mesh
// ------------------------------------------------------------------

function box(w, h, d, color) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshLambertMaterial({ color })
  );
  mesh.castShadow = true;
  return mesh;
}

/*
 * A low-poly kart in Purdue gold and black. The car's local +Z axis
 * points forward.
 */
export function createCarMesh() {
  const group = new THREE.Group();
  const gold = 0xdaaa00;

  const hull = box(CAR.width, 0.55, CAR.length, gold);
  hull.position.y = 0.62;
  group.add(hull);

  // Sloped nose.
  const nose = box(CAR.width * 0.88, 0.34, 1.15, gold);
  nose.position.set(0, 0.48, CAR.length / 2 - 0.35);
  nose.rotation.x = -0.16;
  group.add(nose);

  const cabin = box(CAR.width * 0.82, 0.52, 1.85, 0x1d1a17);
  cabin.position.set(0, 1.12, -0.15);
  group.add(cabin);

  // Windscreen, tilted forward.
  const glass = box(CAR.width * 0.74, 0.5, 0.16, 0x66809b);
  glass.position.set(0, 1.14, 0.78);
  glass.rotation.x = 0.55;
  group.add(glass);

  const stripe = box(0.32, 0.03, CAR.length * 0.9, 0x17130f);
  stripe.position.set(0, 0.9, 0);
  group.add(stripe);

  // Side skirts and bumpers.
  for (const s of [-1, 1]) {
    const skirt = box(0.16, 0.28, CAR.length * 0.66, 0x17130f);
    skirt.position.set(s * (CAR.width / 2 + 0.02), 0.42, 0);
    group.add(skirt);
  }
  const rearBar = box(CAR.width * 0.96, 0.26, 0.24, 0x17130f);
  rearBar.position.set(0, 0.55, -CAR.length / 2 + 0.05);
  group.add(rearBar);

  // Rear wing.
  const wing = box(CAR.width * 0.92, 0.09, 0.55, 0x17130f);
  wing.position.set(0, 1.28, -CAR.length / 2 + 0.35);
  group.add(wing);
  for (const s of [-1, 1]) {
    const stand = box(0.11, 0.4, 0.16, 0x17130f);
    stand.position.set(s * 0.6, 1.06, -CAR.length / 2 + 0.35);
    group.add(stand);
  }

  // Head and tail lights.
  for (const s of [-1, 1]) {
    const head = box(0.42, 0.16, 0.1, 0xfff3cf);
    head.position.set(s * 0.6, 0.66, CAR.length / 2 + 0.02);
    group.add(head);
    const tail = box(0.4, 0.14, 0.1, 0xc9382b);
    tail.position.set(s * 0.6, 0.72, -CAR.length / 2 - 0.02);
    group.add(tail);
  }

  // Wheels. Front wheels sit in their own pivots so they can steer.
  const tyreGeo = new THREE.CylinderGeometry(CAR.wheelRadius, CAR.wheelRadius, 0.34, 14);
  tyreGeo.rotateZ(Math.PI / 2);
  const tyreMat = new THREE.MeshLambertMaterial({ color: 0x1a1a1a });
  const hubGeo = new THREE.CylinderGeometry(CAR.wheelRadius * 0.55, CAR.wheelRadius * 0.55, 0.36, 10);
  hubGeo.rotateZ(Math.PI / 2);
  const hubMat = new THREE.MeshLambertMaterial({ color: 0xb9b4aa });

  const wheels = { front: [], rear: [], pivots: [] };
  const halfTrack = CAR.width / 2 - 0.06;
  const layout = [
    ['front', halfTrack, CAR.wheelBase / 2],
    ['front', -halfTrack, CAR.wheelBase / 2],
    ['rear', halfTrack, -CAR.wheelBase / 2],
    ['rear', -halfTrack, -CAR.wheelBase / 2]
  ];

  for (const [which, x, z] of layout) {
    const pivot = new THREE.Group();
    pivot.position.set(x, CAR.wheelRadius, z);
    const tyre = new THREE.Mesh(tyreGeo, tyreMat);
    tyre.castShadow = true;
    const hub = new THREE.Mesh(hubGeo, hubMat);
    tyre.add(hub);
    pivot.add(tyre);
    group.add(pivot);
    wheels[which].push(tyre);
    if (which === 'front') { wheels.pivots.push(pivot); }
  }

  group.userData.wheels = wheels;
  return group;
}

// ------------------------------------------------------------------
// Physics
// ------------------------------------------------------------------

export class Car {
  constructor() {
    this.position = new THREE.Vector3();
    this.heading = 0;          // radians; 0 means facing +Z
    this.velocity = new THREE.Vector2();   // world x and z
    this.speed = 0;            // signed speed along the heading
    this.steer = 0;            // current steering angle
    this.wheelSpin = 0;
    this.slip = 0;             // how far past the grip limit we are
    this.onRoad = true;
    this.pitch = 0;
    this.roll = 0;
  }

  reset(x, z, heading) {
    this.position.set(x, 0, z);
    this.heading = heading;
    this.velocity.set(0, 0);
    this.speed = 0;
    this.steer = 0;
    this.slip = 0;
    this.pitch = 0;
    this.roll = 0;
  }

  get forwardX() { return Math.sin(this.heading); }
  get forwardZ() { return Math.cos(this.heading); }

  /*
   * input: { throttle, brake, steer, handbrake }
   * onRoad: whether the car is on asphalt
   */
  update(dt, input, onRoad) {
    this.onRoad = onRoad;

    const fx = this.forwardX;
    const fz = this.forwardZ;

    // Split velocity into forward and sideways parts.
    let along = this.velocity.x * fx + this.velocity.y * fz;
    const rx = -fz, rz = fx;                       // right of the car
    let across = this.velocity.x * rx + this.velocity.y * rz;

    const maxSpeed = onRoad ? CAR.maxSpeed : CAR.maxSpeedOffRoad;

    // --- Engine, brakes, drag ---
    if (input.throttle) {
      const headroom = Math.max(0, 1 - Math.max(0, along) / maxSpeed);
      along += CAR.enginePower * headroom * dt;
    }
    if (input.brake) {
      if (along > 0.6) {
        along -= CAR.brakePower * dt;
      } else {
        along -= CAR.reversePower * dt;
        if (along < -CAR.maxReverseSpeed) { along = -CAR.maxReverseSpeed; }
      }
    }
    if (input.handbrake && Math.abs(along) > 0.2) {
      along -= CAR.brakePower * 0.55 * dt * Math.sign(along);
    }

    const dragForce = CAR.rollingDrag + CAR.airDrag * along * along +
      (onRoad ? 0 : CAR.offRoadDrag);
    if (Math.abs(along) <= dragForce * dt) {
      along = 0;
    } else {
      along -= Math.sign(along) * dragForce * dt;
    }
    if (along > maxSpeed) { along = maxSpeed; }

    // --- Steering ---
    const speedAbs = Math.abs(along);
    const steerLimit = CAR.maxSteer / (1 + speedAbs * CAR.steerFalloff);
    const target = input.steer * steerLimit;
    const rate = (Math.abs(target) > Math.abs(this.steer)) ? CAR.steerRate : CAR.steerReturn;
    this.steer += (target - this.steer) * Math.min(1, rate * dt);

    // Bicycle model asks for a yaw rate; grip decides what we actually get.
    const wanted = (along / CAR.wheelBase) * Math.tan(this.steer);
    const gripLimit = (onRoad ? CAR.maxLatAccel : CAR.latAccelOffRoad) /
      Math.max(speedAbs, 3);
    const yaw = Math.max(-gripLimit, Math.min(gripLimit, wanted));

    this.slip = Math.max(0, Math.abs(wanted) - gripLimit) / Math.max(gripLimit, 0.001);
    this.heading += yaw * dt;

    // --- Sideways grip ---
    // Sliding wide adds sideways speed, which then scrubs off.
    across += yaw * along * dt * 0.35 + Math.sign(this.steer || 1) *
      Math.min(this.slip, 1.5) * speedAbs * 0.55 * dt;

    let grip = onRoad ? CAR.gripK : CAR.gripK * 0.55;
    if (input.handbrake) { grip = CAR.handbrakeGrip; }
    grip /= (1 + Math.min(this.slip, 2) * 1.2);
    across *= Math.exp(-grip * dt);

    // --- Put it back together ---
    const nfx = Math.sin(this.heading);
    const nfz = Math.cos(this.heading);
    this.velocity.x = nfx * along + (-nfz) * across;
    this.velocity.y = nfz * along + (nfx) * across;

    this.speed = along;
    this.position.x += this.velocity.x * dt;
    this.position.z += this.velocity.y * dt;

    this.wheelSpin += (along / CAR.wheelRadius) * dt;
  }

  // Pushes the car back inside the map and kills the speed into the wall.
  clampToBounds(halfX, halfZ) {
    let hit = false;
    const margin = 2.4;
    if (this.position.x < -halfX + margin) {
      this.position.x = -halfX + margin;
      if (this.velocity.x < 0) { this.velocity.x *= -0.25; hit = true; }
    }
    if (this.position.x > halfX - margin) {
      this.position.x = halfX - margin;
      if (this.velocity.x > 0) { this.velocity.x *= -0.25; hit = true; }
    }
    if (this.position.z < -halfZ + margin) {
      this.position.z = -halfZ + margin;
      if (this.velocity.y < 0) { this.velocity.y *= -0.25; hit = true; }
    }
    if (this.position.z > halfZ - margin) {
      this.position.z = halfZ - margin;
      if (this.velocity.y > 0) { this.velocity.y *= -0.25; hit = true; }
    }
    if (hit) {
      const fx = this.forwardX, fz = this.forwardZ;
      this.speed = this.velocity.x * fx + this.velocity.y * fz;
      this.speed *= 0.5;
    }
    return hit;
  }

  // Copies the physics state onto the visible mesh.
  applyTo(mesh, groundY) {
    mesh.position.set(this.position.x, groundY, this.position.z);
    mesh.rotation.set(0, 0, 0);
    mesh.rotateY(this.heading);
    mesh.rotateX(this.pitch);
    mesh.rotateZ(this.roll);

    const wheels = mesh.userData.wheels;
    if (!wheels) { return; }
    for (const pivot of wheels.pivots) {
      pivot.rotation.y = this.steer * 2.0;
    }
    for (const tyre of wheels.front.concat(wheels.rear)) {
      tyre.rotation.x = this.wheelSpin;
    }
  }
}
