import * as THREE from 'three';
import { FAST } from './config.js';

export function addSunShadows(renderer, scene, towardsSun) {
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = FAST ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;   // soft edges

  const sun = new THREE.DirectionalLight(0x8fa4e0, 0.8);
  sun.castShadow = true;
  const size = Math.min(FAST ? 1024 : 4096, renderer.capabilities.maxTextureSize);
  sun.shadow.mapSize.set(size, size);
  const view = sun.shadow.camera;
  view.left = view.bottom = -32;
  view.right = view.top = 32;
  view.near = 1;
  view.far = 250;
  sun.shadow.bias = -0.0003;       // these two stop the flickering stripes
  sun.shadow.normalBias = 0.05;
  scene.add(sun, sun.target);

  // the sharp shadow area stays just ahead of the car
  return (car) => {
    sun.target.position.set(car.position.x, 0, car.position.z - 18);
    sun.position.copy(sun.target.position).addScaledVector(towardsSun, 120);
  };
}

export function contactShadow(scene, car) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const paint = canvas.getContext('2d');
  const fade = paint.createRadialGradient(64, 64, 10, 64, 64, 64);
  fade.addColorStop(0, 'rgba(0,0,0,0.65)');
  fade.addColorStop(1, 'rgba(0,0,0,0)');
  paint.fillStyle = fade;
  paint.fillRect(0, 0, 128, 128);
  const patch = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 5.6),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false }));
  patch.rotation.x = -Math.PI / 2;
  patch.position.set(car.position.x, 0.015, car.position.z);
  scene.add(patch);
  return patch;
}
