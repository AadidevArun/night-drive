import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

export const SHARP = 1;   // things on this layer are never motion blurred

const MotionBlur = {
  uniforms: { tDiffuse: { value: null }, uDepth: { value: null }, uSharp: { value: null },
    uInverse: { value: new THREE.Matrix4() }, uPrevious: { value: new THREE.Matrix4() },
    uShift: { value: 0 }, uAmount: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse, uDepth, uSharp; uniform mat4 uInverse, uPrevious;
    uniform float uShift, uAmount; varying vec2 vUv;
    void main() {
      vec4 colour = texture2D(tDiffuse, vUv);
      float depth = texture2D(uDepth, vUv).x;
      if (depth < 1.0 && texture2D(uSharp, vUv).r < 0.5) {
        vec4 world = uInverse * vec4(vec3(vUv, depth) * 2.0 - 1.0, 1.0);
        world /= world.w;
        world.z -= uShift;                      // where this spot was a moment ago
        vec4 before = uPrevious * world;
        vec2 velocity = (vUv - (before.xy / before.w * 0.5 + 0.5)) * uAmount;
        velocity *= min(1.0, 0.03 / max(length(velocity), 1e-5));
        float total = 1.0;
        for (int i = 1; i < 10; i++) {
          vec2 at = vUv - velocity * float(i) / 9.0;
          float use = 1.0 - step(0.5, texture2D(uSharp, at).r);
          colour += texture2D(tDiffuse, at) * use; total += use;
        }
        colour /= total;
      }
      gl_FragColor = colour;
    }`,
};

export function makePost(renderer, scene, camera) {
  const buffer = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(1, 1) });
  const composer = new EffectComposer(renderer, buffer);
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.4, 0.35, 1.2);  // strength, radius, threshold
  const blur = new ShaderPass(MotionBlur);
  [new RenderPass(scene, camera), bloom, new OutputPass(), blur].forEach((pass) => composer.addPass(pass));
  const sharp = new THREE.WebGLRenderTarget(1, 1);
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
  const now = new THREE.Matrix4(), previous = new THREE.Matrix4();
  return {
    resize(w, h) {
      composer.setPixelRatio(1); composer.setSize(w, h); sharp.setSize(w / 2, h / 2);
    },
    render(speed, amount) {
      camera.updateMatrixWorld();
      const background = scene.background;   // draw a white-on-black stencil of the sharp things
      scene.background = null; scene.overrideMaterial = white;
      camera.layers.set(SHARP);
      renderer.setRenderTarget(sharp); renderer.setClearColor(0x000000); renderer.clear();
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      camera.layers.set(0);
      scene.background = background; scene.overrideMaterial = null;
      now.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      const u = blur.uniforms;
      u.uDepth.value = composer.renderTarget2.depthTexture;
      u.uSharp.value = sharp.texture;
      u.uInverse.value.copy(now).invert();
      u.uPrevious.value.copy(previous.elements[0] ? previous : now);
      u.uShift.value = speed / 90;
      u.uAmount.value = amount;
      composer.render();
      previous.copy(now);
    },
  };
}
