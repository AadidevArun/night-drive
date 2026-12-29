import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { textures, SHADER_TOOLS } from './surfaces.js';

// Squashes a whole model into one shape. Each corner remembers its own colour,
// roughness, metalness, glow, and whether it is car paint or wall.
export function bake(root) {
  const parts = [];
  root.updateMatrixWorld(true);
  root.traverse((mesh) => {
    if (!mesh.isMesh) return;
    const m = mesh.material, g = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
    for (const key of Object.keys(g.attributes)) if (key !== 'position' && key !== 'normal') g.deleteAttribute(key);
    const fill = (name, values) => {
      const data = new Float32Array(g.attributes.position.count * values.length);
      for (let i = 0; i < data.length; i++) data[i] = values[i % values.length];
      g.setAttribute(name, new THREE.BufferAttribute(data, values.length));
    };
    fill('color', m.color.toArray());
    fill('aGlow', m.emissive.clone().multiplyScalar(m.emissiveIntensity).toArray());
    fill('aSurf', [m.roughness, m.metalness, m.isMeshPhysicalMaterial ? 1 : 0, m.name.endsWith('_wall') ? 1 : 0]);
    parts.push(g);
  });
  return mergeGeometries(parts);
}

export function bakedMaterial({ car = false, ...options } = {}) {
  const material = car
    ? new THREE.MeshPhysicalMaterial({ vertexColors: true, clearcoat: 1, clearcoatRoughness: 0.05, ...options })
    : new THREE.MeshStandardMaterial({ vertexColors: true, ...options });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWall = { value: textures.stucco };
    shader.vertexShader = `attribute vec3 aGlow; attribute vec4 aSurf;
      varying vec3 vGlow, vObj, vObjN; varying vec4 vSurf; varying float vSeed;\n` + shader.vertexShader
      .replace('#include <color_vertex>', `#include <color_vertex>
        #ifdef USE_INSTANCING_COLOR
          vColor.xyz = mix(color.xyz, instanceColor.xyz, aSurf.z);
        #endif
        vGlow = aGlow; vSurf = aSurf; vObj = position; vObjN = normal; vSeed = float(gl_InstanceID);`);
    shader.fragmentShader = `uniform sampler2D uWall;
      varying vec3 vGlow, vObj, vObjN; varying vec4 vSurf; varying float vSeed;\n` + SHADER_TOOLS + shader.fragmentShader
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vSurf.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vSurf.y;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vGlow;')
      .replace('#include <normal_fragment_maps>', `
        vec2 wallUv = (abs(vObjN.y) > 0.5 ? vObj.xz : abs(vObjN.x) > 0.5 ? vObj.zy : vObj.xy) / 2.5 + vSeed * 0.317;
        vec4 wall = mix(texture2D(uWall, wallUv), texture2D(uWall, wallUv * 0.618 + 0.21), 0.5);
        if (vSurf.w > 0.5) {
          normal = bumped(normal, -vViewPosition, wallUv, normalize(wall.xyz * 2.0 - 1.0));
          diffuseColor.rgb *= wall.a;
        }`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        #ifdef USE_CLEARCOAT
          material.clearcoat *= vSurf.z;
        #endif`);
  };
  return material;
}
