import { MATERIALS } from './materials.js';
import { makeTextures } from './textures.js';
import { mirror } from './wet.js';

const travel = { value: 0 };
export let textures;

// "Scatter" shifts the texture by a random amount in every tile and blends the
// joins, so the same crack never turns up at a regular spacing.
export const SHADER_TOOLS = `
vec4 scatter(sampler2D map, vec2 uv) {
  vec2 cell = floor(uv), f = smoothstep(0.3, 0.7, fract(uv)), dx = dFdx(uv), dy = dFdy(uv);
  vec4 sum = vec4(0.0);
  for (int j = 0; j < 2; j++) for (int i = 0; i < 2; i++) {
    vec2 c = cell + vec2(i, j);
    vec2 shift = fract(sin(vec2(dot(c, vec2(127.1, 311.7)), dot(c, vec2(269.5, 183.3)))) * 43758.5453);
    float w = (i == 0 ? 1.0 - f.x : f.x) * (j == 0 ? 1.0 - f.y : f.y);
    sum += textureGrad(map, uv + shift, dx, dy) * w;
  }
  return sum;
}
vec3 bumped(vec3 N, vec3 eye, vec2 uv, vec3 mapN) {
  vec3 q0 = dFdx(eye), q1 = dFdy(eye), a = cross(q1, N), b = cross(N, q0);
  vec2 s0 = dFdx(uv), s1 = dFdy(uv);
  vec3 T = a * s0.x + b * s1.x, B = a * s0.y + b * s1.y;
  float det = max(dot(T, T), dot(B, B)), k = det == 0.0 ? 0.0 : inversesqrt(det);
  return normalize(T * (mapN.x * k) + B * (mapN.y * k) + N * mapN.z);
}
`;

function ground(material, fine, fineMetres, big, bigMetres) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uTravel: travel, uFine: { value: fine }, uBig: { value: big } });
    shader.vertexShader = 'varying vec3 vGround;\n' + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvGround = (modelMatrix * vec4(position, 1.0)).xyz;');
    shader.fragmentShader = 'uniform float uTravel; uniform sampler2D uFine, uBig; varying vec3 vGround;\n'
      + SHADER_TOOLS + shader.fragmentShader.replace('#include <normal_fragment_maps>', `
      vec2 metres = vec2(vGround.x, vGround.z - uTravel);
      vec2 fine = metres / ${fineMetres.toFixed(1)};
      vec4 a = mix(texture2D(uFine, fine), texture2D(uFine, fine * 0.618 + 0.21), 0.5);
      vec4 b = scatter(uBig, metres / ${bigMetres.toFixed(1)} + 0.37);
      vec3 mapN = normalize(vec3((a.xy * 2.0 - 1.0) + (b.xy * 2.0 - 1.0), 1.0));
      normal = bumped(normal, -vViewPosition, metres, mapN);
      diffuseColor.rgb *= a.a * b.a;`);
  };
}

// rain: puddles are smooth mirrors, the rest is damp asphalt with a faint, blurry reflection
function soak(material) {
  const dry = material.onBeforeCompile;
  material.onBeforeCompile = (shader) => {
    dry(shader);
    Object.assign(shader.uniforms, mirror, { uPuddles: { value: textures.puddles } });
    shader.fragmentShader = 'uniform sampler2D uPuddles, uMirror; uniform mat4 uMirrorMatrix;\n' + shader.fragmentShader
      .replace('normal = bumped(', `float level = (scatter(uPuddles, metres / 19.0).a - 0.82) / 0.18;
      float puddle = smoothstep(0.50, 0.58, level);
      mapN = normalize(mix(mapN, vec3(0.0, 0.0, 1.0), puddle));
      roughnessFactor = mix(0.42, 0.04, puddle);
      diffuseColor.rgb *= mix(0.65, 0.3, puddle);
      normal = bumped(`)
      .replace('#include <opaque_fragment>', `
      vec4 seen = uMirrorMatrix * vec4(vGround, 1.0);
      vec2 at = seen.xy / seen.w + mapN.xy * 0.025;
      float spread = mix(roughnessFactor * 0.035, 0.0, puddle), lod = mix(2.5, 0.0, puddle);
      vec3 shine = vec3(0.0);
      for (int i = 0; i < 8; i++) {    // smeared mostly up and down, like a real wet road
        float t = (float(i) - 3.5) / 3.5;
        shine += textureLod(uMirror, at + vec2(sin(float(i) * 2.4) * 0.25, t) * spread, lod).rgb;
      }
      outgoingLight += shine / 8.0 * mix(0.22, 0.85, puddle);
      #include <opaque_fragment>`);
  };
}

export function addSurfaces(renderer) {
  textures = makeTextures(renderer.capabilities.getMaxAnisotropy());
  ground(MATERIALS.tarmac, textures.asphalt, 3, textures.damage, 17);
  soak(MATERIALS.tarmac);
  ground(MATERIALS.pavement, textures.concrete, 4, textures.concrete, 23);
  ground(MATERIALS.seafront, textures.concrete, 5, textures.concrete, 19);
}

export function scrollSurfaces(distance) {
  travel.value = (travel.value + distance) % 65536;
}
