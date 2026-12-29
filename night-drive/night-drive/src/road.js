import * as THREE from 'three';
import { box } from './box.js';
import { LOOP, BEHIND } from './config.js';
import { addHerd } from './herd.js';
import { MATERIALS } from './materials.js';

export function buildRoad(scene) {
  const length = LOOP + 100;
  const mid = BEHIND - length / 2;
  scene.add(box(10, 0.2, length, 'tarmac', 0, -0.1, mid));
  scene.add(box(50, 0.3, length, 'pavement', -30, -0.1, mid));   // city side
  scene.add(box(6, 0.3, length, 'seafront', 8, -0.1, mid));      // seafront walk
  for (const x of [-4.7, 4.7]) scene.add(box(0.18, 0.02, length, 'edge_line', x, 0.01, mid));
  const dashes = Array.from({ length: LOOP / 8 }, (_, i) => ({ x: 0, y: 0.02, z: BEHIND - i * 8, size: [0.2, 0.02, 3.5] }));
  addHerd(scene, new THREE.BoxGeometry(1, 1, 1), MATERIALS.dash, dashes);
}
