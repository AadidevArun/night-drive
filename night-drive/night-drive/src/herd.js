import * as THREE from 'three';
import { LOOP, BEHIND } from './config.js';

// A herd is many copies of one shape, drawn in one go. Each frame they slide
// towards the camera, and any that pass behind it jump back to the far end.
const herds = [];
let travelled = 0;
const dummy = new THREE.Object3D();
dummy.rotation.order = 'YXZ';

// spots: { x, y, z, turn, tiltX, tiltZ, size: [x, y, z], color }
export function addHerd(scene, geometry, material, spots) {
  const mesh = new THREE.InstancedMesh(geometry, material, spots.length);
  spots.forEach((s, i) => {
    dummy.position.set(s.x, s.y ?? 0, s.z);
    dummy.rotation.set(s.tiltX ?? 0, s.turn ?? 0, s.tiltZ ?? 0);
    dummy.scale.set(...(s.size ?? [1, 1, 1]));
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    if (s.color !== undefined) mesh.setColorAt(i, new THREE.Color(s.color));
  });
  mesh.frustumCulled = false;   // the copies move, so never skip the whole herd
  scene.add(mesh);
  herds.push({ mesh, start: spots.map((s) => s.z) });
  scroll(0);
  return mesh;
}

export function scroll(distance) {
  travelled = (travelled + distance) % LOOP;
  for (const { mesh, start } of herds) {
    const data = mesh.instanceMatrix.array;
    for (let i = 0; i < start.length; i++) {
      const gap = (BEHIND - start[i] - travelled) % LOOP;
      data[i * 16 + 14] = BEHIND - (gap < 0 ? gap + LOOP : gap);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }
}
