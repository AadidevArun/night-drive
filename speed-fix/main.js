import * as THREE from 'three';
import { buildRoad } from './road.js';
import { buildCity } from './city.js';
import { buildOcean } from './ocean.js';
import { loadModels } from './models.js';
import { scroll } from './herd.js';
import { addSurfaces, scrollSurfaces } from './surfaces.js';
import { addSunShadows, contactShadow } from './shadows.js';
import { addNight, addStreetGlow, helicopter } from './night.js';
import { makeMirror } from './wet.js';
import { makePost, SHARP } from './post.js';
import { makeGame } from './game.js';
import { FAST } from './config.js';

const renderer = new THREE.WebGLRenderer();
renderer.setPixelRatio(1);
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, 1, 0.3, 600);

addNight(renderer, scene);
addSurfaces(renderer);
await loadModels();
buildRoad(scene);
buildOcean(scene);
buildCity(scene);
addStreetGlow(scene);
const game = makeGame(scene);
const heli = helicopter(scene);
for (const thing of [game.car, ...game.police, heli.craft]) thing.traverse((p) => p.layers.enable(SHARP));
scene.traverse((part) => {
  if (!part.isMesh || !part.material.isMeshStandardMaterial) return;
  part.castShadow = !['water', 'glint', 'dash', 'edge_line'].includes(part.material.name);
  part.receiveShadow = true;
  if (FAST && part.isInstancedMesh) part.castShadow = false;   // only moving cars cast shadows
});
const followMoon = addSunShadows(renderer, scene, new THREE.Vector3(0.8, 0.7, -0.35).normalize());
const contact = contactShadow(scene, game.car);
const wet = makeMirror(renderer, scene);
const post = makePost(renderer, scene, camera);

function resize() {
  const scale = FAST ? 0.7 : 1;   // draw fewer pixels, then stretch to fit
  const w = Math.round(innerWidth * scale), h = Math.round(innerHeight * scale);
  renderer.setSize(w, h, false);
  Object.assign(renderer.domElement.style, { width: '100%', height: '100vh' });
  wet.resize(FAST ? w / 2 : w, FAST ? h / 2 : h);
  post.resize(w, h);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

const panel = (css) => {
  const div = document.body.appendChild(document.createElement('div'));
  div.style.cssText = `position:fixed;font:15px monospace;color:#fff;background:#0009;padding:6px 10px;${css}`;
  return div;
};
const hud = panel('top:10px;right:14px'), banner = panel('top:22%;left:50%;transform:translateX(-50%);font-size:20px');
window.game = game;
document.body.style.margin = 0;
const clock = new THREE.Clock();
let time = 0, frames = 0, last = performance.now(), fps = 0;
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  time += dt;
  const moved = game.update(dt, time);
  scroll(moved);
  scrollSurfaces(moved);
  heli.update(game.car, time, dt);
  contact.position.set(game.car.position.x, 0.08, 0);
  contact.visible = game.state.height < 0.3;
  followMoon(game.car);

  // the faster you go: wider view, more shake, more blur
  const fast = game.state.over ? 0 : THREE.MathUtils.smoothstep(game.state.speed, 20, 52);
  camera.fov = 62 + fast * 14;
  camera.updateProjectionMatrix();
  const shake = Math.max(0, fast - 0.5) * 0.06;
  camera.position.set(game.car.position.x * 0.7 + Math.sin(time * 37) * shake, 5 + game.state.height * 0.5 + Math.sin(time * 53) * shake, 13.5);
  camera.lookAt(game.car.position.x * 0.8, 1.6 + game.state.height * 0.5, -8);

  wet.render(camera);
  post.render(game.state.over ? 0 : game.state.speed, fast * 0.7);

  frames++;
  if (performance.now() - last > 500) {
    fps = Math.round((frames * 1000) / (performance.now() - last));
    frames = 0; last = performance.now();
  }
  hud.textContent = `${Math.round(game.state.speed * 3.6)} km/h · ${Math.round(game.state.distance)} m · police ${Math.max(0, Math.round(game.state.gap))} m · ${fps} FPS`;
  banner.textContent = game.state.message;
  banner.style.display = game.state.message ? '' : 'none';
});
