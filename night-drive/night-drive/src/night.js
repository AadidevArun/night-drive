import * as THREE from 'three';
import { LOOP, BEHIND } from './config.js';
import { addHerd } from './herd.js';
import { MATERIALS } from './materials.js';
import { rand } from './textures.js';

export function addNight(renderer, scene) {
  // turn the glowing things up past the bloom threshold; road paint stops glowing
  const power = { lit: 1.15, head: 3, tail: 2.5, lamp: 4, plate: 0.6, hotel_coral_neon: 2.5,
    hotel_mint_neon: 3, hotel_lilac_neon: 2.5, dash: 0.12, edge_line: 0.12, glint: 0.2 };
  for (const [name, value] of Object.entries(power)) MATERIALS[name].emissiveIntensity = value;

  const w = 256, h = 128, data = new Float32Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const up = Math.max(0, 1 - (y / h) * 2), star = up > 0.1 && rand() < 0.004 ? 0.5 : 0;
    data.set([0.05 - up * 0.045 + star, 0.035 - up * 0.028 + star, 0.09 - up * 0.065 + star, 1], (y * w + x) * 4);
  }
  const sky = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.FloatType);
  sky.mapping = THREE.EquirectangularReflectionMapping;
  sky.flipY = true;
  sky.magFilter = sky.minFilter = THREE.LinearFilter;
  sky.needsUpdate = true;
  scene.background = scene.environment = sky;
  scene.environmentIntensity = 1.2;
  scene.fog = new THREE.FogExp2(0x0c0a1c, 0.009);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  scene.add(new THREE.HemisphereLight(0x6070c0, 0x302038, 0.35));
}

// A visible light beam: brightest at the tip, fading along it and at the sides
export const beamMaterial = (color, strength) => new THREE.ShaderMaterial({
  uniforms: { color: { value: new THREE.Color(color) }, strength: { value: strength } },
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  vertexShader: `varying vec3 vN, vToEye; varying float vAlong;
    void main() {
      mat4 m = modelMatrix;
      #ifdef USE_INSTANCING
        m = modelMatrix * instanceMatrix;
      #endif
      vec4 world = m * vec4(position, 1.0);
      vN = normalize(mat3(m) * normal); vToEye = cameraPosition - world.xyz; vAlong = uv.y;
      gl_Position = projectionMatrix * viewMatrix * world;
    }`,
  fragmentShader: `uniform vec3 color; uniform float strength; varying vec3 vN, vToEye; varying float vAlong;
    void main() {
      float soft = pow(abs(dot(normalize(vN), normalize(vToEye))), 2.5);
      float fade = pow(vAlong, 1.3) * smoothstep(0.0, 0.25, vAlong) * smoothstep(1.0, 0.95, vAlong);
      gl_FragColor = vec4(color, soft * fade * strength);
    }`,
});

export const cone = (radius) => new THREE.ConeGeometry(radius, 1, 32, 8, true).translate(0, -0.5, 0);

export function addStreetGlow(scene) {
  const shafts = [], pools = [];
  for (const x of [-5.9, 5.9]) for (let i = 0; i < LOOP / 6; i++) {
    const z = BEHIND - i * 6 - 1.5;
    shafts.push({ x, y: 6.4, z, size: [1, 6.4, 1] });
    pools.push({ x, y: 0.07, z });
  }
  addHerd(scene, cone(2.2), beamMaterial(0xffc47a, 0.11), shafts);
  const spot = beamMaterial(0xffb060, 0);
  spot.fragmentShader = `uniform vec3 color; varying float vAlong; varying vec2 vUv2;
    void main() { gl_FragColor = vec4(color, 0.07 * pow(max(0.0, 1.0 - length(vUv2 - 0.5) * 2.0), 2.0)); }`;
  spot.vertexShader = spot.vertexShader.replace('varying float vAlong;', 'varying float vAlong; varying vec2 vUv2;')
    .replace('vAlong = uv.y;', 'vAlong = uv.y; vUv2 = uv;');
  addHerd(scene, new THREE.PlaneGeometry(5, 5).rotateX(-Math.PI / 2), spot, pools);
}

export function neonSign(text, color) {
  const canvas = Object.assign(document.createElement('canvas'), { width: 512, height: 128 });
  const c = canvas.getContext('2d');
  c.fillStyle = '#0a0612'; c.fillRect(0, 0, 512, 128);
  c.strokeStyle = c.fillStyle = color; c.lineWidth = 6; c.strokeRect(8, 8, 496, 112);
  c.font = 'bold 60px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(text, 256, 68, 470);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map, color: new THREE.Color(2.4, 2.4, 2.4) });
}

export function helicopter(scene) {
  const body = new THREE.MeshStandardMaterial({ color: 0x1c2740, roughness: 0.35, metalness: 0.6 });
  const craft = new THREE.Group();
  const part = (geometry, x, y, z, material = body) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z); craft.add(mesh); return mesh;
  };
  part(new THREE.SphereGeometry(1.3, 20, 14).scale(1, 0.85, 1.5), 0, 0, 0);
  part(new THREE.BoxGeometry(0.35, 0.35, 3.8), 0, 0.2, 3);
  part(new THREE.BoxGeometry(0.12, 1.3, 0.6), 0, 0.7, 4.8);
  for (const x of [-0.9, 0.9]) part(new THREE.BoxGeometry(0.14, 0.14, 2.8), x, -1.35, 0);
  const rotor = part(new THREE.BoxGeometry(8, 0.06, 0.25), 0, 1.35, 0);
  rotor.add(new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.06, 8), body));
  part(new THREE.SphereGeometry(0.28), 0, -1.05, -1.2, new THREE.MeshBasicMaterial({ color: new THREE.Color(8, 8, 7) }));
  const beam = new THREE.Mesh(cone(2.6), beamMaterial(0xcfe0ff, 0.4));
  const light = new THREE.SpotLight(0xdde8ff, 5, 90, 0.11, 0.6, 0);
  scene.add(craft, beam, light, light.target);
  const down = new THREE.Vector3(0, -1, 0), aim = new THREE.Vector3();
  return { craft, update(car, time, dt) {
    craft.position.set(8 + Math.sin(time * 0.6) * 3, 15 + Math.sin(time * 1.3) * 0.4, -26);
    craft.rotation.y = -0.3;
    rotor.rotation.y += dt * 22;
    light.position.copy(craft.position).y -= 1.1;
    light.target.position.set(car.position.x + Math.sin(time * 1.7) * 0.6, 0.5, car.position.z - 0.5);
    aim.subVectors(light.target.position, light.position);
    beam.position.copy(light.position);
    beam.scale.y = aim.length();
    beam.quaternion.setFromUnitVectors(down, aim.normalize());
  } };
}
