import * as THREE from 'three';

// Draws the world again from underneath the road, for the wet reflections
export const mirror = { uMirror: { value: null }, uMirrorMatrix: { value: new THREE.Matrix4() } };

export function makeMirror(renderer, scene) {
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType,
    generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  mirror.uMirror.value = target.texture;
  const eye = new THREE.PerspectiveCamera(), ahead = new THREE.Vector3();
  const aboveRoad = [new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.06)];
  return {
    resize: (w, h) => target.setSize(w / 2, h / 2),
    render(camera) {
      camera.getWorldDirection(ahead).y *= -1;
      eye.position.copy(camera.position).y *= -1;
      eye.lookAt(ahead.add(eye.position));
      eye.projectionMatrix.copy(camera.projectionMatrix);
      eye.updateMatrixWorld();
      mirror.uMirrorMatrix.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
        .multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
      renderer.clippingPlanes = aboveRoad;
      mirror.uMirror.value = null;   // the road can't read the picture while it's being drawn
      renderer.setRenderTarget(target);
      renderer.clear();
      renderer.render(scene, eye);
      renderer.setRenderTarget(null);
      renderer.clippingPlanes = [];
      mirror.uMirror.value = target.texture;
    },
  };
}
