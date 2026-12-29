import * as THREE from 'three';
import { box } from './box.js';
import { LOOP, BEHIND } from './config.js';
import { addHerd } from './herd.js';
import { MATERIALS } from './materials.js';

export function buildOcean(scene) {
  scene.add(box(400, 0.2, 800, 'water', 211, -0.8, -300));
  const glints = Array.from({ length: 160 }, (_, i) => ({   // moonlight glints
    x: 13 + ((i * 37) % 90), y: -0.66, z: BEHIND - (i * LOOP) / 160, size: [1 + (i % 3), 0.05, 0.25] }));
  addHerd(scene, new THREE.BoxGeometry(1, 1, 1), MATERIALS.glint, glints);
}
