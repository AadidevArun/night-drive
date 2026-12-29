import * as THREE from 'three';
import { MATERIALS } from './materials.js';

const unit = new THREE.BoxGeometry(1, 1, 1);

// A box made of one of the named materials
export function box(w, h, d, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(unit, MATERIALS[material]);
  mesh.scale.set(w, h, d);
  mesh.position.set(x, y, z);
  return mesh;
}
