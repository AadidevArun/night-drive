import * as THREE from 'three';
import { model, wheelsOf, spin } from './models.js';
import { MATERIALS } from './materials.js';
import { LOOP, BEHIND, LANE_X } from './config.js';
import { box } from './box.js';
import { neonSign } from './night.js';

const HALF_GAP = 4, RAMP = 10, LIFT = 2;

// height of the raised drawbridge under a point, given where the bridge is
function deck(bridgeZ, carZ) {
  const d = Math.abs(bridgeZ - carZ);
  return d >= HALF_GAP && d <= HALF_GAP + RAMP ? (LIFT * (HALF_GAP + RAMP - d)) / RAMP : 0;
}

function buildBridge(scene) {
  const bridge = new THREE.Group();
  bridge.add(box(10.2, 0.04, HALF_GAP * 2, 'water', 0, 0.04, 0));
  for (const side of [1, -1]) {
    const leaf = box(10, 0.3, Math.hypot(RAMP, LIFT), 'pole', 0, LIFT / 2 - 0.1, side * (HALF_GAP + RAMP / 2));
    leaf.rotation.x = side * Math.atan(LIFT / RAMP);
    bridge.add(leaf, box(10, 0.15, 0.3, 'dash', 0, LIFT, side * HALF_GAP));
    for (const x of [-5.4, 5.4]) bridge.add(box(0.6, 6, 0.6, 'pole', x, 3, side * HALF_GAP), box(0.3, 0.3, 0.3, 'tail', x, 6.2, side * HALF_GAP));
  }
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(8, 2), neonSign('BRIDGE UP — GO FAST', '#ffd23c'));
  sign.position.set(0, 6.5, HALF_GAP + 0.4);
  bridge.add(sign);
  scene.add(bridge);
  return bridge;
}

export function makeGame(scene) {
  const car = model('sports_car');
  const beam = new THREE.SpotLight(0xfff0c0, 55, 45, 0.45, 0.7, 1.4);
  beam.position.set(0, 1, -2.2);
  beam.target.position.set(0, 0, -14);
  car.add(beam, beam.target);
  const police = [-1, 1].map(() => model('police_car'));
  const flashers = [0xff2030, 0x2060ff].map((color) => new THREE.PointLight(color, 0, 22, 1.5));
  const traffic = ['sedan', 'hatchback', 'sedan', 'hatchback'].map((name) => model(name));
  const bridge = buildBridge(scene);
  scene.add(car, ...police, ...flashers, ...traffic);
  const glow = {};
  police[0].traverse((p) => { if (p.material?.name.startsWith('police_')) glow[p.material.name] = p.material; });
  const wheels = [car, ...police, ...traffic].map(wheelsOf);
  const keys = {};
  addEventListener('keydown', (e) => { keys[e.code] = true; if (/Arrow|Space/.test(e.code)) e.preventDefault(); });
  addEventListener('keyup', (e) => { keys[e.code] = false; });

  const state = { speed: 22, gap: 7, distance: 0, message: '', over: false, height: 0, rise: 0 };
  function reset() {
    Object.assign(state, { speed: 22, gap: 7, distance: 0, message: 'Arrows or WASD to drive. Outrun the police!', over: false, height: 0, rise: 0 });
    car.position.set(LANE_X, 0, 0);
    traffic.forEach((t, i) => { t.position.set(-LANE_X, 0, -90 - i * 75); t.rotation.y = Math.PI; });
    bridge.position.z = -380;
  }
  reset();

  function update(dt, time) {
    if (state.over) { if (keys.Space) reset(); return 0; }
    const held = (a, b) => (keys[a] || keys[b] ? 1 : 0);
    const gas = held('ArrowUp', 'KeyW'), brake = held('ArrowDown', 'KeyS');
    state.speed = THREE.MathUtils.clamp(state.speed + (gas * 12 - brake * 25 - (gas ? 0 : 1)) * dt, 12, 55);
    const steer = held('ArrowRight', 'KeyD') - held('ArrowLeft', 'KeyA');
    car.position.x = THREE.MathUtils.clamp(car.position.x + steer * 7 * dt, -3.8, 3.8);
    car.rotation.y = -steer * 0.07;
    const moved = state.speed * dt;
    state.distance += moved;
    if (state.distance > 60 && state.message.startsWith('Arrows')) state.message = '';

    // drawbridge and jumping
    const before = bridge.position.z;
    bridge.position.z += moved;
    if (bridge.position.z > 60) bridge.position.z = -550;
    if (before <= -HALF_GAP && bridge.position.z > -HALF_GAP) state.rise = state.speed * 0.16;
    const floor = deck(bridge.position.z, 0);
    state.rise -= 22 * dt;
    state.height += state.rise * dt;
    if (state.height <= floor) { state.height = floor; state.rise = Math.max(0, state.rise); }
    if (before <= HALF_GAP && bridge.position.z > HALF_GAP && state.height < 1.5) {
      state.over = true; state.message = 'SPLASH! Too slow for the jump. Press Space';
    }
    car.position.y = state.height;
    car.rotation.x = THREE.MathUtils.clamp(state.rise * 0.04, -0.2, 0.2);

    traffic.forEach((t, i) => {
      t.position.z += (state.speed + 14) * dt;
      if (t.position.z > BEHIND) t.position.z -= LOOP;
      t.position.y = deck(bridge.position.z, t.position.z);
      t.visible = Math.abs(t.position.z - bridge.position.z) > HALF_GAP;
      if (t.visible && state.height - t.position.y < 1 && Math.abs(t.position.z) < 4 && Math.abs(t.position.x - car.position.x) < 1.9) {
        t.position.z -= LOOP * 0.7;
        state.speed = 14; state.gap -= 3.5; state.message = 'CRASH! They are gaining';
        setTimeout(() => { if (!state.over) state.message = ''; }, 1500);
      }
      spin(wheels[3 + i], 14 * dt);
    });

    // the police catch up when you are slow
    state.gap = Math.min(9, state.gap + (state.speed - 24) * 0.12 * dt);
    if (state.gap <= 0) { state.over = true; state.message = 'BUSTED! Press Space'; }
    police.forEach((p, i) => {
      const side = i ? 1 : -1;
      const x = THREE.MathUtils.clamp(car.position.x + side * 2.6, -4, 4);
      p.position.x += (x - p.position.x) * Math.min(1, dt * 2);
      p.position.z = 4.6 + state.gap * 0.4 + i * 0.9;
      p.position.y = deck(bridge.position.z, p.position.z);
      flashers[i].position.set(p.position.x, p.position.y + 2.2, p.position.z);
    });
    const red = 0.5 + 0.5 * Math.sin(time * Math.PI);   // slow fade: one swap a second
    glow.police_red.emissiveIntensity = 0.2 + 3.5 * red;
    glow.police_blue.emissiveIntensity = 0.2 + 5 * (1 - red);
    flashers.forEach((f, i) => { f.intensity = 8 + 50 * (i ? 1 - red : red); });
    for (const i of [0, 1, 2]) spin(wheels[i], moved);
    return moved;
  }
  return { car, police, state, bridge, update };
}
