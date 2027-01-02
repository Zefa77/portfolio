import * as THREE from 'three';
import { PORTFOLIO_STAGES } from './data/portfolio';

export interface VortexController {
  setProgress: (progress: number) => void;
  setReducedMotion: (reduced: boolean) => void;
  triggerDive: (stageIndex: number) => void;
  dispose: () => void;
}

const OCEAN_TUNNEL_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying float vDepth;
  varying vec3 vPos;

  void main() {
    vUv = uv;
    vDepth = 1.0 - uv.y;
    vPos = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const OCEAN_TUNNEL_FRAGMENT = /* glsl */ `
  precision highp float;

  varying vec2 vUv;
  varying float vDepth;
  varying vec3 vPos;

  uniform float uTime;
  uniform float uScroll;
  uniform vec2 uPointer;
  uniform vec3 uDeep;
  uniform vec3 uMid;
  uniform vec3 uBright;
  uniform vec3 uGold;
  uniform vec3 uAccent;

  float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.53);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.52;
    mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = rot * p * 2.04 + vec2(11.3, 7.1);
      a *= 0.5;
    }
    return v;
  }

  float causticLayer(vec2 p, float t) {
    vec2 i = p;
    float c = 0.0;
    float inten = 0.055;
    for (int n = 0; n < 3; n++) {
      float time = t * (1.0 - (2.6 / float(n + 1)));
      i = p + vec2(
        cos(time - i.x) + sin(time + i.y),
        sin(time - i.y) + cos(time + i.x)
      );
      c += 1.0 / length(vec2(
        p.x / (sin(i.x + time) / inten),
        p.y / (cos(i.y + time) / inten)
      ));
    }
    c /= 3.0;
    c = 1.15 - pow(c, 1.35);
    return clamp(pow(abs(c), 7.0), 0.0, 1.0);
  }

  void main() {
    float angle = vUv.x * 6.28318530718;
    float radial = max(0.18, 1.0 - vDepth * 0.82);

    float swirl = angle + pow(vDepth, 1.15) * 4.4 - uTime * 0.19 - uScroll * 2.1;
    float zFlow = vDepth * 3.8 - uScroll * 3.2 - uTime * 0.07;

    vec2 ring = vec2(cos(swirl), sin(swirl)) * (1.35 + radial * 1.15);
    vec2 p = ring + vec2(zFlow * 0.92, zFlow * 0.58) + uPointer * 0.08;

    vec2 warp1 = vec2(
      fbm(p + vec2(0.0, uTime * 0.045)),
      fbm(p + vec2(5.2, -uTime * 0.04))
    );
    vec2 warp2 = vec2(
      fbm(p + 2.1 * warp1 + vec2(1.7, 9.2) + uTime * 0.03),
      fbm(p + 2.1 * warp1 + vec2(8.3, 2.8) - uTime * 0.035)
    );
    float marble = fbm(p + 1.85 * warp2);

    vec3 deepAbyss = uDeep * 0.92;
    vec3 richIndigo = uMid * 1.18;
    vec3 pelagicCobalt = uBright * 1.24;

    vec3 col = mix(deepAbyss, richIndigo, smoothstep(0.16, 0.62, marble));
    col = mix(col, pelagicCobalt, smoothstep(0.52, 0.88, marble) * 0.92);

    float silkWave = sin(marble * 9.0 + zFlow * 2.2 + warp1.x * 3.8) * 0.5 + 0.5;
    float crest = smoothstep(0.62, 0.94, silkWave);
    float trough = smoothstep(0.38, 0.04, silkWave);
    col = mix(col, pelagicCobalt * 1.32, crest * 0.34);
    col = mix(col, deepAbyss * 0.68, trough * 0.42);

    // Sunlit water caustics (brighter near lake surface, deeper & calmer down below)
    float surfaceBoost = mix(1.25, 0.72, clamp(uScroll, 0.0, 1.0));
    float caust = causticLayer(ring * 1.65 + vec2(zFlow * 1.1, warp1.y * 1.4), uTime * 0.55);
    float caustZone = smoothstep(0.02, 0.38, vDepth) * smoothstep(0.99, 0.32, vDepth);
    vec3 causticTint = mix(vec3(0.42, 0.72, 1.0), vec3(0.86, 0.94, 1.0), 0.4);
    col += causticTint * caust * 0.36 * surfaceBoost * caustZone;

    // Volumetric underwater light rays
    float ray1 = sin(angle * 7.0 + vDepth * 2.4 - uTime * 0.32) * 0.5 + 0.5;
    float ray2 = sin(angle * 11.0 - vDepth * 1.8 + uTime * 0.24) * 0.5 + 0.5;
    float godRays = pow(ray1 * 0.6 + ray2 * 0.4, 3.0) * smoothstep(0.18, 0.96, vDepth);
    col += mix(pelagicCobalt * 1.35, uGold * 0.75, 0.28) * godRays * 0.28;

    // 24k metallic gold-leaf veins along fluid contours
    float veinWave = abs(fract(marble * 3.4 + warp2.x * 0.85) - 0.5);
    float goldLine = smoothstep(0.026, 0.0025, veinWave);
    float goldDustNoise = fbm(p * 4.4 + vec2(3.7, uTime * 0.07));
    float goldMask = smoothstep(0.42, 0.78, goldDustNoise);
    float goldShimmer = 0.72 + 0.28 * sin(uTime * 2.8 + marble * 26.0 + angle * 5.0);
    col += uGold * goldLine * goldMask * goldShimmer * 0.62 * smoothstep(0.98, 0.14, vDepth);

    // Micro gold-leaf speckles
    float grain = hash21(floor((p + warp2 * 0.5) * 48.0));
    float glitter = smoothstep(0.992, 0.999, grain) * crest * (0.5 + 0.5 * sin(uTime * 4.0 + grain * 80.0));
    col += vec3(1.0, 0.89, 0.62) * glitter * 0.85;

    float coralVein = smoothstep(0.014, 0.002, abs(fract(warp2.y * 2.2 + marble * 1.2) - 0.5));
    col += uAccent * coralVein * goldMask * 0.14 * smoothstep(0.88, 0.18, vDepth);

    // Luminous closed vortex core (zero black hole!)
    float coreBloom = smoothstep(0.62, 1.0, vDepth);
    float innerCore = smoothstep(0.86, 1.0, vDepth);
    vec3 coreColor = mix(pelagicCobalt * 1.45, vec3(0.55, 0.78, 1.0), 0.35);
    coreColor = mix(coreColor, uGold * 1.08, innerCore * 0.72);
    col = mix(col, coreColor, pow(coreBloom, 2.0) * 0.86);

    float screenReadability = smoothstep(0.0, 0.18, vDepth);
    col *= mix(0.68, 1.0, screenReadability);

    gl_FragColor = vec4(col, 1.0);
  }
`;

const CREATURE_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying float vWave;

  uniform float uTime;
  uniform float uMode; // 0=koi, 1=jelly, 2=seahorse, 3=whale, 4=goldfish, 5=predator(fox/lynx/owl)
  uniform float uIntensity;

  void main() {
    vUv = uv;
    vec3 pos = position;
    vec2 centered = uv - 0.5;
    float r = length(centered);
    float w = 0.0;

    if (uMode < 0.5) {
      float body = sin(uv.y * 5.0 - uTime * 2.15 + uv.x * 2.6) * 0.14;
      float fin = sin(r * 13.0 - uTime * 3.5) * smoothstep(0.16, 0.5, r) * 0.095;
      pos.z += (body + fin) * uIntensity;
      pos.x += cos(uv.y * 4.2 - uTime * 1.8) * 0.055 * uIntensity;
      w = body + fin;
    } else if (uMode < 1.5) {
      float bell = smoothstep(0.36, 0.84, uv.y);
      float trail = smoothstep(0.66, 0.04, uv.y);
      float pulse = sin(uTime * 1.9);
      pos.x *= 1.0 + bell * pulse * 0.08 * uIntensity;
      pos.y += bell * (-pulse) * 0.055 * uIntensity;
      float ribbon = sin(uv.y * 7.8 + uTime * 2.5 + uv.x * 3.2) * trail * 0.17;
      pos.x += ribbon * uIntensity;
      pos.z += cos(uv.y * 6.2 + uTime * 2.2) * trail * 0.15 * uIntensity;
      w = pulse * bell * 0.5 + ribbon;
    } else if (uMode < 2.5) {
      float dorsal = smoothstep(0.50, 0.78, uv.x) * smoothstep(0.28, 0.66, uv.y) * smoothstep(0.82, 0.52, uv.y);
      float flutter = sin(uTime * 13.5 + uv.y * 20.0) * dorsal * 0.075;
      float tail = smoothstep(0.42, 0.06, uv.y);
      float curl = sin(uTime * 1.7 + uv.y * 5.2) * tail * 0.08;
      pos.z += (flutter + curl) * uIntensity;
      pos.x += curl * 0.6 * uIntensity;
      w = flutter + curl;
    } else if (uMode < 3.5) {
      float tailWeight = smoothstep(0.16, 0.94, uv.x);
      float propulsion = sin(uv.x * 4.0 - uTime * 1.4) * tailWeight * 0.21;
      float flipper = smoothstep(0.46, 0.06, uv.y) * smoothstep(0.18, 0.74, uv.x);
      float glide = sin(uTime * 1.4 - 1.0) * flipper * 0.15;
      pos.y += (propulsion * 0.45 + glide * 0.4) * uIntensity;
      pos.z += (propulsion + glide) * uIntensity;
      w = propulsion;
    } else if (uMode < 4.5) {
      float tailWeight = smoothstep(0.24, 0.96, uv.x);
      float swim = sin(uv.x * 6.2 - uTime * 2.75) * tailWeight * 0.19;
      float veil = sin(uv.y * 8.8 + uv.x * 4.8 - uTime * 3.7) * smoothstep(0.2, 0.5, r) * 0.105;
      pos.z += (swim + veil) * uIntensity;
      pos.y += cos(uv.x * 5.0 - uTime * 2.4) * tailWeight * 0.055 * uIntensity;
      w = swim + veil;
    } else {
      // 5: Diving Predator (Fox / Lynx / Owl) — subtle hydrodynamic stretch + tail/wing flex
      float flex = sin(uTime * 6.5 + uv.y * 4.2) * 0.06 * uIntensity;
      pos.z += flex;
      pos.x += sin(uv.y * 3.5 - uTime * 5.0) * 0.03 * uIntensity;
      w = flex;
    }

    vWave = w;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const CREATURE_FRAGMENT = /* glsl */ `
  precision highp float;

  varying vec2 vUv;
  varying float vWave;

  uniform sampler2D uTex;
  uniform float uOpacity;
  uniform float uTime;
  uniform vec2 uPointer;
  uniform float uWaterTint; // 0 = natural marine art, 0.28 = submerged mascot water-caustic blend

  void main() {
    vec4 tex = texture2D(uTex, vUv);
    if (tex.a < 0.018) discard;

    float c1 = sin(vUv.x * 15.0 + uTime * 1.35 + sin(vUv.y * 11.0 - uTime * 0.95));
    float c2 = cos(vUv.y * 13.0 - uTime * 1.15 + cos(vUv.x * 10.0 + uTime * 0.85));
    float caustic = pow(clamp(1.0 - abs(c1 + c2) * 0.5, 0.0, 1.0), 4.2);

    float goldMask = clamp((tex.r - tex.b) * 1.9 * smoothstep(0.3, 0.72, tex.g), 0.0, 1.0);
    float pointerLight = 0.5 + 0.5 * sin(uTime * 3.0 + vUv.x * 20.0 + vUv.y * 18.0 + uPointer.x * 3.0 + vWave * 14.0);

    vec3 col = tex.rgb;
    // Slight underwater sapphire harmony when a mascot plunges beneath the surface
    col = mix(col, col * vec3(0.84, 0.93, 1.12), uWaterTint);
    col += vec3(0.46, 0.76, 1.0) * caustic * (0.16 + uWaterTint * 0.45) * tex.a;
    col += vec3(1.0, 0.88, 0.54) * goldMask * pointerLight * 0.28;
    col += vec3(0.32, 0.55, 0.92) * max(vWave, 0.0) * 0.22;

    float edgeDist = max(abs(vUv.x - 0.5), abs(vUv.y - 0.5));
    float edgeFade = smoothstep(0.5, 0.465, edgeDist);

    gl_FragColor = vec4(col, tex.a * uOpacity * edgeFade);
  }
`;

// Expanding luminous water-splash ripple ring shader (fires when Fox or Lynx plunges into the water!)
const RIPPLE_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const RIPPLE_FRAGMENT = /* glsl */ `
  precision mediump float;
  varying vec2 vUv;
  uniform float uAge;     // 0..1 normalized ripple lifetime
  uniform float uOpacity;

  void main() {
    vec2 p = vUv - 0.5;
    float r = length(p) * 2.0;
    if (r > 1.0) discard;

    float ring1 = smoothstep(0.06, 0.0, abs(r - uAge * 0.92));
    float ring2 = smoothstep(0.045, 0.0, abs(r - max(0.0, uAge - 0.16) * 0.88)) * 0.65;
    float ring3 = smoothstep(0.035, 0.0, abs(r - max(0.0, uAge - 0.32) * 0.82)) * 0.4;
    float rings = clamp(ring1 + ring2 + ring3, 0.0, 1.0);

    float fade = (1.0 - uAge) * smoothstep(0.0, 0.08, uAge);
    vec3 col = mix(vec3(0.58, 0.84, 1.0), vec3(1.0, 0.88, 0.58), ring1 * 0.55);
    gl_FragColor = vec4(col, rings * fade * uOpacity);
  }
`;

const PARTICLE_VERTEX = /* glsl */ `
  attribute float aScale;
  attribute float aPhase;
  attribute float aGold;

  varying float vGold;
  varying float vAlpha;

  uniform float uTime;
  uniform float uScroll;
  uniform float uPixelRatio;

  void main() {
    vec3 p = position;
    float angle = uTime * (0.12 + aScale * 0.045) + aPhase + uScroll * 2.0;
    float cs = cos(angle);
    float sn = sin(angle);
    p.xy = mat2(cs, -sn, sn, cs) * p.xy;

    float zLoop = mod(p.z + uScroll * 26.0 + uTime * 0.55 + 42.0, 44.0) - 40.0;
    p.z = zLoop;

    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float twinkle = 0.45 + 0.55 * sin(uTime * 2.6 + aPhase * 8.0);
    float depthFade = smoothstep(-40.0, -22.0, p.z) * smoothstep(2.4, -3.5, p.z);
    vAlpha = twinkle * depthFade;
    vGold = aGold;

    gl_PointSize = clamp((aScale * 30.0 * uPixelRatio) / max(-mvPos.z, 1.6), 1.5, 14.0);
  }
`;

const PARTICLE_FRAGMENT = /* glsl */ `
  precision mediump float;

  varying float vGold;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    if (d > 0.5) discard;

    float core = smoothstep(0.5, 0.04, d);
    float crossSpark = exp(-abs(uv.x) * 14.0) * exp(-abs(uv.y) * 5.0) +
                       exp(-abs(uv.y) * 14.0) * exp(-abs(uv.x) * 5.0);
    float shape = mix(pow(core, 2.2), clamp(pow(core, 2.4) + crossSpark * 0.55, 0.0, 1.0), vGold);

    vec3 goldCol = vec3(1.0, 0.86, 0.52);
    vec3 aquaCol = vec3(0.56, 0.82, 1.0);
    vec3 col = mix(aquaCol, goldCol, vGold);

    gl_FragColor = vec4(col, shape * vAlpha * 0.92);
  }
`;

const BUBBLE_VERTEX = /* glsl */ `
  attribute float aSize;
  attribute float aLife;
  varying float vLife;
  uniform float uPixelRatio;

  void main() {
    vLife = aLife;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPos;
    gl_PointSize = clamp((aSize * 28.0 * uPixelRatio) / max(-mvPos.z, 1.2), 2.0, 18.0);
  }
`;

const BUBBLE_FRAGMENT = /* glsl */ `
  precision mediump float;
  varying float vLife;

  void main() {
    if (vLife <= 0.01) discard;
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    if (d > 0.5) discard;

    // Translucent water bubble with specular rim + warm gold-mist core
    float rim = smoothstep(0.5, 0.34, d) * smoothstep(0.14, 0.42, d);
    float spec = smoothstep(0.16, 0.0, length(uv - vec2(-0.14, 0.14)));
    vec3 col = mix(vec3(0.65, 0.88, 1.0), vec3(1.0, 0.92, 0.72), spec * 0.75);
    float alpha = (rim * 0.78 + spec * 0.9) * vLife;
    gl_FragColor = vec4(col, alpha);
  }
`;

interface ShoalFish {
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  stageIndex: number;
  baseX: number;
  baseY: number;
  baseZ: number;
  swimAmpX: number;
  swimAmpY: number;
  speed: number;
  phase: number;
  baseScale: number;
  isPrey: boolean;
  flipX: number;
}

interface DeepCreature {
  key: 'koi' | 'jellyfish' | 'jellyfish_sub1' | 'jellyfish_sub2' | 'seahorse' | 'whale' | 'goldfish_deep';
  stageIndex: number;
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  home: THREE.Vector3;
  orbit: THREE.Vector2;
  speed: number;
  phase: number;
  maxTilt: number;
  baseOpacity: number;
}

interface DiveState {
  timer: number; // 0 .. cycleDuration
  cycleDuration: number;
  entrySplashed: boolean;
  grabSplashed: boolean;
  exitSplashed: boolean;
}

interface BubbleParticle {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  size: number;
}

function quadBezier(
  p0: THREE.Vector3,
  p1: THREE.Vector3,
  p2: THREE.Vector3,
  t: number,
  out: THREE.Vector3
): THREE.Vector3 {
  const mt = 1 - t;
  out.set(
    mt * mt * p0.x + 2 * mt * t * p1.x + t * t * p2.x,
    mt * mt * p0.y + 2 * mt * t * p1.y + t * t * p2.y,
    mt * mt * p0.z + 2 * mt * t * p1.z + t * t * p2.z
  );
  return out;
}

export function initVortex(canvas: HTMLCanvasElement): VortexController {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#050b21');

  const camera = new THREE.PerspectiveCamera(
    52,
    window.innerWidth / window.innerHeight,
    0.1,
    120
  );
  camera.position.set(0, 0, 6.2);

  // 1. Seamless Closed-Tip Midnight Lake -> Deep Ocean Whirlpool Tunnel
  const tunnelGeo = new THREE.CylinderGeometry(9.4, 0.001, 56, 96, 72, true);
  tunnelGeo.rotateX(Math.PI / 2);
  const posAttr = tunnelGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const z = posAttr.getZ(i);
    const t = (z + 28) / 56;
    const radiusScale = Math.pow(t, 0.72) * (0.68 + 0.62 * Math.pow(t, 1.8));
    const currentR = Math.hypot(x, y);
    const targetR = 11.4 * radiusScale;
    const factor = currentR > 0.0001 ? targetR / currentR : 0;
    posAttr.setXYZ(i, x * factor, y * factor, z - 18.5);
  }
  tunnelGeo.computeVertexNormals();

  const firstTheme = PORTFOLIO_STAGES[0].oceanTheme;
  const tunnelMat = new THREE.ShaderMaterial({
    vertexShader: OCEAN_TUNNEL_VERTEX,
    fragmentShader: OCEAN_TUNNEL_FRAGMENT,
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uScroll: { value: 0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
      uDeep: { value: new THREE.Vector3(...firstTheme.deep) },
      uMid: { value: new THREE.Vector3(...firstTheme.mid) },
      uBright: { value: new THREE.Vector3(...firstTheme.bright) },
      uGold: { value: new THREE.Vector3(...firstTheme.gold) },
      uAccent: { value: new THREE.Vector3(...firstTheme.accent) },
    },
  });
  scene.add(new THREE.Mesh(tunnelGeo, tunnelMat));

  // Load all ultra-detailed textures once
  const texLoader = new THREE.TextureLoader();
  const loadTex = (path: string) => {
    const tex = texLoader.load(path);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
    return tex;
  };

  const textures = {
    koi: loadTex('/creatures/koi.png'),
    jellyfish: loadTex('/creatures/jellyfish.png'),
    seahorse: loadTex('/creatures/seahorse.png'),
    whale: loadTex('/creatures/whale.png'),
    goldfish: loadTex('/creatures/goldfish.png'),
    fox: loadTex('/creatures/fox.png'),
    lynx: loadTex('/creatures/lynx.png'),
    owl: loadTex('/creatures/owl.png'),
  };

  function makeCreatureMesh(
    tex: THREE.Texture,
    size: number,
    mode: number,
    waterTint = 0,
    order = 4
  ) {
    const geo = new THREE.PlaneGeometry(size, size, 32, 32);
    const mat = new THREE.ShaderMaterial({
      vertexShader: CREATURE_VERTEX,
      fragmentShader: CREATURE_FRAGMENT,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uTex: { value: tex },
        uTime: { value: 0 },
        uMode: { value: mode },
        uIntensity: { value: 1.0 },
        uOpacity: { value: 0.0 },
        uPointer: { value: new THREE.Vector2(0, 0) },
        uWaterTint: { value: waterTint },
      },
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = order;
    scene.add(mesh);
    return mesh;
  }

  // 2. Depth-Stratified Marine Ecosystem:
  //    Stage 0 (Lake Surface): Twin Gilded Koi + upper fish
  //    Stage 1 (Foxback · Upper Lake): School of gilded fish + Fox diving in to snatch a fish & leaving!
  //    Stage 2 (Lynxpace · Mid-Water): Bioluminescent Jellyfish swarm + darting fish + Lynx diving in to snatch a fish & leaving!
  //    Stage 3 (Ghostcheck · Twilight Trench): Ornate Gilded Seahorse + Ghost Owl swoop!
  //    Stage 4 (Vocab AI · Pelagic Abyss): Caustic Humpback Whale + Velvet Indigo Goldfish!
  const deepCreatures: DeepCreature[] = [
    {
      key: 'koi',
      stageIndex: 0,
      mesh: makeCreatureMesh(textures.koi, 6.2, 0, 0, 5),
      home: new THREE.Vector3(2.05, 0.12, -0.4),
      orbit: new THREE.Vector2(0.65, 0.42),
      speed: 0.44,
      phase: 0.2,
      maxTilt: 0.14,
      baseOpacity: 1.0,
    },
    {
      key: 'jellyfish',
      stageIndex: 2,
      mesh: makeCreatureMesh(textures.jellyfish, 5.2, 1, 0, 4),
      home: new THREE.Vector3(2.15, 0.88, -1.55),
      orbit: new THREE.Vector2(0.62, 0.48),
      speed: 0.34,
      phase: 1.2,
      maxTilt: 0.12,
      baseOpacity: 0.96,
    },
    {
      key: 'jellyfish_sub1',
      stageIndex: 2,
      mesh: makeCreatureMesh(textures.jellyfish, 2.75, 1, 0.12, 3),
      home: new THREE.Vector3(-1.85, 1.35, -3.4),
      orbit: new THREE.Vector2(0.55, 0.42),
      speed: 0.28,
      phase: 3.1,
      maxTilt: 0.14,
      baseOpacity: 0.68,
    },
    {
      key: 'jellyfish_sub2',
      stageIndex: 2,
      mesh: makeCreatureMesh(textures.jellyfish, 2.1, 1, 0.18, 3),
      home: new THREE.Vector3(0.45, -1.25, -4.1),
      orbit: new THREE.Vector2(0.48, 0.36),
      speed: 0.24,
      phase: 5.0,
      maxTilt: 0.1,
      baseOpacity: 0.52,
    },
    {
      key: 'seahorse',
      stageIndex: 3,
      mesh: makeCreatureMesh(textures.seahorse, 5.2, 2, 0, 5),
      home: new THREE.Vector3(0.7, 0.65, -0.75),
      orbit: new THREE.Vector2(0.58, 0.45),
      speed: 0.38,
      phase: 2.3,
      maxTilt: 0.11,
      baseOpacity: 1.0,
    },
    {
      key: 'whale',
      stageIndex: 4,
      mesh: makeCreatureMesh(textures.whale, 6.9, 3, 0, 5),
      home: new THREE.Vector3(0.95, 1.02, -0.9),
      orbit: new THREE.Vector2(1.05, 0.44),
      speed: 0.28,
      phase: 3.7,
      maxTilt: 0.12,
      baseOpacity: 1.0,
    },
    {
      key: 'goldfish_deep',
      stageIndex: 4,
      mesh: makeCreatureMesh(textures.goldfish, 3.1, 4, 0.06, 4),
      home: new THREE.Vector3(-2.1, 1.15, -2.8),
      orbit: new THREE.Vector2(0.75, 0.38),
      speed: 0.48,
      phase: 1.9,
      maxTilt: 0.14,
      baseOpacity: 0.86,
    },
  ];

  // 3. Swimming Fish Schools for Foxback (Stage 1) and Lynxpace (Stage 2)
  //    Each stage has 1 target prey fish (which gets SNATCHED by Fox / Lynx!) + 4 companion fish that dart away when the predator plunges in!
  const shoalFish: ShoalFish[] = [
    // Stage 1 — Foxback Lake Fish School (5 gilded fish!)
    {
      mesh: makeCreatureMesh(textures.goldfish, 2.25, 4, 0, 6),
      stageIndex: 1,
      baseX: 0.65,
      baseY: 0.55,
      baseZ: -0.95,
      swimAmpX: 1.15,
      swimAmpY: 0.36,
      speed: 0.62,
      phase: 0.4,
      baseScale: 1.0,
      isPrey: true,
      flipX: 1,
    },
    {
      mesh: makeCreatureMesh(textures.goldfish, 1.75, 4, 0.04, 4),
      stageIndex: 1,
      baseX: -0.95,
      baseY: 1.25,
      baseZ: -2.1,
      swimAmpX: 1.35,
      swimAmpY: 0.32,
      speed: 0.54,
      phase: 2.1,
      baseScale: 1.0,
      isPrey: false,
      flipX: -1,
    },
    {
      mesh: makeCreatureMesh(textures.koi, 2.9, 0, 0.06, 3),
      stageIndex: 1,
      baseX: 2.25,
      baseY: 1.15,
      baseZ: -2.5,
      swimAmpX: 0.95,
      swimAmpY: 0.42,
      speed: 0.42,
      phase: 4.0,
      baseScale: 1.0,
      isPrey: false,
      flipX: 1,
    },
    {
      mesh: makeCreatureMesh(textures.goldfish, 1.45, 4, 0.1, 3),
      stageIndex: 1,
      baseX: 1.55,
      baseY: -0.55,
      baseZ: -2.9,
      swimAmpX: 1.45,
      swimAmpY: 0.28,
      speed: 0.72,
      phase: 1.3,
      baseScale: 1.0,
      isPrey: false,
      flipX: 1,
    },
    {
      mesh: makeCreatureMesh(textures.goldfish, 1.3, 4, 0.12, 3),
      stageIndex: 1,
      baseX: -1.65,
      baseY: 0.25,
      baseZ: -3.2,
      swimAmpX: 1.2,
      swimAmpY: 0.35,
      speed: 0.66,
      phase: 5.2,
      baseScale: 1.0,
      isPrey: false,
      flipX: -1,
    },
    // Stage 2 — Lynxpace Fast Current Fish School (3 darting gilded fish alongside the jellyfish!)
    {
      mesh: makeCreatureMesh(textures.goldfish, 2.05, 4, 0.04, 6),
      stageIndex: 2,
      baseX: 0.15,
      baseY: 0.62,
      baseZ: -0.95,
      swimAmpX: 1.25,
      swimAmpY: 0.34,
      speed: 0.74,
      phase: 1.1,
      baseScale: 1.0,
      isPrey: true,
      flipX: -1,
    },
    {
      mesh: makeCreatureMesh(textures.goldfish, 1.55, 4, 0.08, 4),
      stageIndex: 2,
      baseX: -1.15,
      baseY: 1.05,
      baseZ: -2.4,
      swimAmpX: 1.4,
      swimAmpY: 0.3,
      speed: 0.82,
      phase: 3.5,
      baseScale: 1.0,
      isPrey: false,
      flipX: 1,
    },
    {
      mesh: makeCreatureMesh(textures.goldfish, 1.35, 4, 0.12, 3),
      stageIndex: 2,
      baseX: 1.35,
      baseY: -0.25,
      baseZ: -3.1,
      swimAmpX: 1.1,
      swimAmpY: 0.36,
      speed: 0.78,
      phase: 5.0,
      baseScale: 1.0,
      isPrey: false,
      flipX: -1,
    },
  ];

  // 4. Predator Mascots (Foxback Fox, Lynxpace Lynx, Ghostcheck Owl)
  const foxMesh = makeCreatureMesh(textures.fox, 2.95, 5, 0.14, 7);
  const lynxMesh = makeCreatureMesh(textures.lynx, 3.05, 5, 0.14, 7);
  const owlMesh = makeCreatureMesh(textures.owl, 2.85, 5, 0.1, 6);

  // Expanding 3D Water-Splash Ripple Rings (pool of 3 concurrent ripples)
  const ripples = Array.from({ length: 3 }, () => {
    const mat = new THREE.ShaderMaterial({
      vertexShader: RIPPLE_VERTEX,
      fragmentShader: RIPPLE_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uAge: { value: 1.0 },
        uOpacity: { value: 0.0 },
      },
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), mat);
    mesh.renderOrder = 8;
    mesh.visible = false;
    scene.add(mesh);
    return { mesh, mat, age: 1.0, duration: 1.35 };
  });
  let nextRippleIdx = 0;

  // Dynamic Water-Splash Bubble Burst Pool (110 live bubbles!)
  const maxBubbles = 110;
  const bubbles: BubbleParticle[] = Array.from({ length: maxBubbles }, () => ({
    pos: new THREE.Vector3(0, -100, 0),
    vel: new THREE.Vector3(),
    life: 0,
    maxLife: 1,
    size: 1,
  }));
  const bPos = new Float32Array(maxBubbles * 3);
  const bSize = new Float32Array(maxBubbles);
  const bLife = new Float32Array(maxBubbles);
  const bubbleGeo = new THREE.BufferGeometry();
  bubbleGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
  bubbleGeo.setAttribute('aSize', new THREE.BufferAttribute(bSize, 1));
  bubbleGeo.setAttribute('aLife', new THREE.BufferAttribute(bLife, 1));
  const bubbleMat = new THREE.ShaderMaterial({
    vertexShader: BUBBLE_VERTEX,
    fragmentShader: BUBBLE_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    },
  });
  const bubblePoints = new THREE.Points(bubbleGeo, bubbleMat);
  bubblePoints.renderOrder = 9;
  scene.add(bubblePoints);
  let nextBubbleIdx = 0;

  function spawnSplash(origin: THREE.Vector3, count = 24, rippleScale = 1.0) {
    const r = ripples[nextRippleIdx % ripples.length];
    nextRippleIdx++;
    r.age = 0.0;
    r.mesh.visible = true;
    r.mesh.position.copy(origin);
    r.mesh.position.z += 0.15;
    r.mesh.scale.setScalar(rippleScale);

    for (let i = 0; i < count; i++) {
      const b = bubbles[nextBubbleIdx % maxBubbles];
      nextBubbleIdx++;
      const angle = Math.random() * Math.PI * 2;
      const spd = 0.7 + Math.random() * 2.1;
      b.pos.set(
        origin.x + (Math.random() - 0.5) * 0.45,
        origin.y + (Math.random() - 0.5) * 0.35,
        origin.z + (Math.random() - 0.5) * 0.3
      );
      b.vel.set(
        Math.cos(angle) * spd,
        Math.sin(angle) * spd * 0.75 + 0.65,
        (Math.random() - 0.5) * 0.6
      );
      b.maxLife = 0.85 + Math.random() * 1.15;
      b.life = b.maxLife;
      b.size = 0.45 + Math.random() * 1.35;
    }
  }

  // 5. Bioluminescent 24k Gold-Leaf Stardust Motes
  const particleCount = 860;
  const pPos = new Float32Array(particleCount * 3);
  const pScale = new Float32Array(particleCount);
  const pPhase = new Float32Array(particleCount);
  const pGold = new Float32Array(particleCount);
  for (let i = 0; i < particleCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const rad = 0.8 + Math.random() * 8.6;
    const z = -Math.random() * 42 + 2;
    pPos[i * 3] = Math.cos(theta) * rad;
    pPos[i * 3 + 1] = Math.sin(theta) * rad;
    pPos[i * 3 + 2] = z;
    pScale[i] = 0.4 + Math.random() * 1.45;
    pPhase[i] = Math.random() * Math.PI * 2;
    pGold[i] = Math.random() > 0.25 ? 1.0 : 0.0;
  }
  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  particleGeo.setAttribute('aScale', new THREE.BufferAttribute(pScale, 1));
  particleGeo.setAttribute('aPhase', new THREE.BufferAttribute(pPhase, 1));
  particleGeo.setAttribute('aGold', new THREE.BufferAttribute(pGold, 1));
  const particleMat = new THREE.ShaderMaterial({
    vertexShader: PARTICLE_VERTEX,
    fragmentShader: PARTICLE_FRAGMENT,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uScroll: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    },
  });
  const particles = new THREE.Points(particleGeo, particleMat);
  particles.renderOrder = 2;
  scene.add(particles);

  // Dive loop states for Foxback (Stage 1) and Lynxpace (Stage 2)
  const foxDive: DiveState = {
    timer: 0.4,
    cycleDuration: 7.4,
    entrySplashed: false,
    grabSplashed: false,
    exitSplashed: false,
  };
  const lynxDive: DiveState = {
    timer: 0.4,
    cycleDuration: 7.0,
    entrySplashed: false,
    grabSplashed: false,
    exitSplashed: false,
  };

  function resetDive(d: DiveState) {
    d.timer = 0.65;
    d.entrySplashed = false;
    d.grabSplashed = false;
    d.exitSplashed = false;
  }

  let targetProgress = 0;
  let smoothProgress = 0;
  let lastStageVisited = 0;
  let reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let pointerX = 0;
  let pointerY = 0;
  let smoothPointerX = 0;
  let smoothPointerY = 0;
  let rafId = 0;
  let hidden = document.hidden;
  let lastTime = performance.now();
  let elapsed = 0;

  const tmpDeep = new THREE.Vector3();
  const tmpMid = new THREE.Vector3();
  const tmpBright = new THREE.Vector3();
  const tmpGold = new THREE.Vector3();
  const tmpAccent = new THREE.Vector3();
  const tmpVecA = new THREE.Vector3();
  const tmpVecB = new THREE.Vector3();
  const tmpP0 = new THREE.Vector3();
  const tmpP1 = new THREE.Vector3();
  const tmpP2 = new THREE.Vector3();

  const onPointerMove = (e: PointerEvent) => {
    pointerX = (e.clientX / window.innerWidth) * 2 - 1;
    pointerY = -((e.clientY / window.innerHeight) * 2 - 1);
  };

  const onResize = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const pr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    particleMat.uniforms.uPixelRatio.value = pr;
    bubbleMat.uniforms.uPixelRatio.value = pr;
  };

  const onVisibility = () => {
    hidden = document.hidden;
    if (!hidden) lastTime = performance.now();
  };

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);

  const stageCount = PORTFOLIO_STAGES.length;

  function updateOceanTheme(progress: number) {
    const clamped = Math.max(0, Math.min(stageCount - 1, progress));
    const idxA = Math.floor(clamped);
    const idxB = Math.min(stageCount - 1, idxA + 1);
    const frac = clamped - idxA;
    const t = frac * frac * (3 - 2 * frac);

    const a = PORTFOLIO_STAGES[idxA].oceanTheme;
    const b = PORTFOLIO_STAGES[idxB].oceanTheme;

    tmpDeep.set(...a.deep).lerp(new THREE.Vector3(...b.deep), t);
    tmpMid.set(...a.mid).lerp(new THREE.Vector3(...b.mid), t);
    tmpBright.set(...a.bright).lerp(new THREE.Vector3(...b.bright), t);
    tmpGold.set(...a.gold).lerp(new THREE.Vector3(...b.gold), t);
    tmpAccent.set(...a.accent).lerp(new THREE.Vector3(...b.accent), t);

    tunnelMat.uniforms.uDeep.value.copy(tmpDeep);
    tunnelMat.uniforms.uMid.value.copy(tmpMid);
    tunnelMat.uniforms.uBright.value.copy(tmpBright);
    tunnelMat.uniforms.uGold.value.copy(tmpGold);
    tunnelMat.uniforms.uAccent.value.copy(tmpAccent);
  }

  // Shared helper for Foxback (Stage 1) and Lynxpace (Stage 2) Predator Dive + Fish Grab + Exit!
  function updatePredatorDive(
    predMesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>,
    dive: DiveState,
    stageIdx: number,
    stageVis: number,
    dt: number,
    motionScale: number,
    isNarrow: boolean,
    fromLeft: boolean
  ): { grabbing: boolean; startled: number; grabPos: THREE.Vector3; exitAlpha: number } {
    const grabPos = new THREE.Vector3(0.55, 0.55, -0.95);
    if (stageVis < 0.08 || reducedMotion) {
      predMesh.visible = false;
      return { grabbing: false, startled: 0, grabPos, exitAlpha: 1 };
    }

    dive.timer += dt * motionScale;
    if (dive.timer >= dive.cycleDuration) {
      dive.timer = 0;
      dive.entrySplashed = false;
      dive.grabSplashed = false;
      dive.exitSplashed = false;
    }

    const t = dive.timer;
    // Timeline (7.4s):
    // 0.0 - 0.9s : Fish swim peacefully (predator hidden above surface)
    // 0.9 - 2.35s: Entry dive arc from above top edge -> splashes into lake -> swoops to catch zone!
    // 2.35 - 2.95s: Snatches the fish & banks upward!
    // 2.95 - 4.45s: Exit leap carrying caught fish back up & out of the water!
    // 4.45 - 7.4s : Water settles, fish swim calmly again
    const startDive = 0.9;
    const hitCatch = 2.45;
    const leaveStart = 2.9;
    const endDive = 4.45;

    if (t < startDive || t > endDive) {
      predMesh.visible = false;
      return { grabbing: false, startled: 0, grabPos, exitAlpha: 1 };
    }

    predMesh.visible = true;
    const dir = fromLeft ? 1 : -1;
    const scaleBase = isNarrow ? 0.72 : 1.0;
    const scaleX = scaleBase;
    const scaleY = scaleBase;

    // Catch point right in the open water center-right behind the UI
    const catchX = isNarrow ? 0.1 : dir * 0.45;
    const catchY = isNarrow ? 0.85 : 0.68;
    const catchZ = -0.88;
    grabPos.set(catchX, catchY, catchZ);

    let grabbing = false;
    let startled = 0;
    let exitAlpha = 1;

    if (t < hitCatch) {
      // Phase 1: Plunge from above the water surface down to the fish!
      const u = (t - startDive) / (hitCatch - startDive);
      const ease = 1 - Math.pow(1 - u, 2.3);
      tmpP0.set(-dir * 3.1, 4.9, -0.55);
      tmpP1.set(-dir * 1.15, 2.25, -0.75);
      tmpP2.set(catchX, catchY, catchZ);
      quadBezier(tmpP0, tmpP1, tmpP2, ease, tmpVecA);

      // Compute tangent for nose-down dive pitch
      quadBezier(tmpP0, tmpP1, tmpP2, Math.min(1, ease + 0.04), tmpVecB);
      const dx = tmpVecB.x - tmpVecA.x;
      const dy = tmpVecB.y - tmpVecA.y;
      const diveAngle = Math.atan2(dy, Math.abs(dx) + 0.25) * 0.55 * dir;

      predMesh.position.copy(tmpVecA);
      predMesh.rotation.set(0, 0, diveAngle);
      predMesh.scale.set(scaleX, scaleY, 1);
      predMesh.material.uniforms.uOpacity.value = stageVis * THREE.MathUtils.smoothstep(u, 0.0, 0.14);

      if (u > 0.34 && !dive.entrySplashed) {
        dive.entrySplashed = true;
        spawnSplash(new THREE.Vector3(tmpVecA.x, tmpVecA.y + 0.1, tmpVecA.z), 28, 1.15);
      }
      if (u > 0.45) {
        startled = THREE.MathUtils.smoothstep(u, 0.45, 0.95);
      }
    } else if (t < leaveStart) {
      // Phase 2: The Snatch! Hold brief dramatic curved bank while grabbing the fish
      const u = (t - hitCatch) / (leaveStart - hitCatch);
      grabbing = true;
      startled = 1.0;

      if (!dive.grabSplashed) {
        dive.grabSplashed = true;
        spawnSplash(grabPos, 22, 0.9);
      }

      const bankX = catchX + dir * u * 0.48;
      const bankY = catchY - Math.sin(u * Math.PI) * 0.22 + u * 0.24;
      predMesh.position.set(bankX, bankY, catchZ);
      predMesh.rotation.set(0, 0, dir * (-0.18 + u * 0.46));
      predMesh.scale.set(scaleX * 1.04, scaleY * 1.04, 1);
      predMesh.material.uniforms.uOpacity.value = stageVis;
      grabPos.set(bankX + dir * 0.55, bankY - 0.12, catchZ + 0.08);
    } else {
      // Phase 3: Victory Leap & Exit back out of the top of the lake carrying the caught fish!
      const u = (t - leaveStart) / (endDive - leaveStart);
      const ease = u * u * (2.2 - 1.2 * u);
      grabbing = true;
      startled = Math.max(0, 1.0 - u * 1.15);

      tmpP0.set(catchX + dir * 0.48, catchY + 0.24, catchZ);
      tmpP1.set(dir * 2.15, 2.2, -0.75);
      tmpP2.set(dir * 3.45, 5.15, -0.5);
      quadBezier(tmpP0, tmpP1, tmpP2, ease, tmpVecA);

      quadBezier(tmpP0, tmpP1, tmpP2, Math.min(1, ease + 0.04), tmpVecB);
      const dx = tmpVecB.x - tmpVecA.x;
      const dy = tmpVecB.y - tmpVecA.y;
      const exitAngle = Math.atan2(dy, Math.abs(dx) + 0.35) * 0.45 * dir;

      exitAlpha = 1.0 - THREE.MathUtils.smoothstep(u, 0.72, 1.0);
      predMesh.position.copy(tmpVecA);
      predMesh.rotation.set(0, 0, exitAngle);
      predMesh.scale.set(scaleX, scaleY, 1);
      predMesh.material.uniforms.uOpacity.value = stageVis * exitAlpha;

      // Caught fish stays clamped right by the Fox / Lynx's paws/jaws as it leaps out!
      grabPos.set(tmpVecA.x + dir * 0.42, tmpVecA.y - 0.18, tmpVecA.z + 0.08);

      if (u > 0.45 && !dive.exitSplashed) {
        dive.exitSplashed = true;
        spawnSplash(new THREE.Vector3(tmpVecA.x, tmpVecA.y - 0.2, tmpVecA.z), 26, 1.05);
      }
    }

    predMesh.material.uniforms.uTime.value = elapsed + stageIdx * 2.0;
    predMesh.material.uniforms.uIntensity.value = motionScale;
    predMesh.material.uniforms.uPointer.value.set(smoothPointerX, smoothPointerY);

    return { grabbing, startled, grabPos, exitAlpha };
  }

  function tick(now: number) {
    rafId = requestAnimationFrame(tick);
    if (hidden) return;

    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    const motionScale = reducedMotion ? 0.14 : 1.0;
    elapsed += dt * motionScale;

    smoothProgress += (targetProgress - smoothProgress) * Math.min(1, dt * 7.8);
    smoothPointerX += (pointerX - smoothPointerX) * Math.min(1, dt * 4.5);
    smoothPointerY += (pointerY - smoothPointerY) * Math.min(1, dt * 4.5);

    const nearestStage = Math.round(smoothProgress);
    if (nearestStage !== lastStageVisited) {
      if (nearestStage === 1) resetDive(foxDive);
      if (nearestStage === 2) resetDive(lynxDive);
      lastStageVisited = nearestStage;
    }

    const normalizedScroll = smoothProgress / (stageCount - 1);
    camera.position.x = smoothPointerX * 0.4 * motionScale;
    camera.position.y = smoothPointerY * 0.26 * motionScale;
    camera.rotation.z =
      Math.sin(elapsed * 0.22) * 0.02 * motionScale - smoothPointerX * 0.026 * motionScale;
    camera.lookAt(smoothPointerX * 0.1, smoothPointerY * 0.06, -15);

    tunnelMat.uniforms.uTime.value = elapsed;
    tunnelMat.uniforms.uScroll.value = normalizedScroll;
    tunnelMat.uniforms.uPointer.value.set(smoothPointerX, smoothPointerY);
    updateOceanTheme(smoothProgress);

    particleMat.uniforms.uTime.value = elapsed;
    particleMat.uniforms.uScroll.value = normalizedScroll;

    const isNarrow = window.innerWidth < 960;
    const responsiveScale = isNarrow ? 0.68 : 1.0;

    // Helper for stage visibility bell curve
    const stageVisibility = (idx: number) => {
      const rel = smoothProgress - idx;
      if (rel < -1.15 || rel > 0.85) return 0;
      return rel < 0
        ? THREE.MathUtils.smoothstep(rel, -1.15, -0.18)
        : 1.0 - THREE.MathUtils.smoothstep(rel, 0.18, 0.82);
    };

    // Update Hero Koi, Jellyfish swarm, Seahorse, Whale, Deep Goldfish
    for (const c of deepCreatures) {
      const rel = smoothProgress - c.stageIndex;
      let vis = stageVisibility(c.stageIndex);

      const useFinalePose = c.key === 'koi' && smoothProgress > 4.2;
      if (useFinalePose) {
        vis = Math.max(vis, THREE.MathUtils.smoothstep(smoothProgress, 4.2, 4.95) * 0.56);
      }

      const opacity = vis * c.baseOpacity;
      c.mesh.visible = opacity > 0.01;
      c.mesh.material.uniforms.uOpacity.value = opacity;
      c.mesh.material.uniforms.uTime.value = elapsed + c.phase;
      c.mesh.material.uniforms.uIntensity.value = motionScale;
      c.mesh.material.uniforms.uPointer.value.set(smoothPointerX, smoothPointerY);
      if (!c.mesh.visible) continue;

      const t = elapsed * c.speed + c.phase;
      const swimX = Math.sin(t) * c.orbit.x * motionScale;
      const swimY = Math.sin(t * 1.4 + 0.7) * c.orbit.y * motionScale;
      const swimZ = Math.cos(t * 0.85) * 0.42 * motionScale;

      const effRel = useFinalePose ? 0 : rel;
      let zDepth = c.home.z + swimZ;
      let spiralX = 0;
      let spiralY = 0;
      let depthScale = 1.0;

      if (effRel < 0) {
        const d = -effRel;
        const spin = d * 2.2 + c.phase;
        zDepth -= d * 14.0;
        spiralX = Math.cos(spin) * d * 1.1;
        spiralY = Math.sin(spin) * d * 0.8;
        depthScale = Math.max(0.2, 1.0 - d * 0.55);
      } else if (effRel > 0) {
        const d = effRel;
        zDepth += d * 5.0;
        spiralX = (c.stageIndex % 2 === 0 ? 1 : -1) * d * 3.2;
        spiralY = d * 2.1;
        depthScale = 1.0 + d * 0.35;
      }

      const homeX = useFinalePose ? 2.65 : isNarrow ? c.home.x * 0.22 : c.home.x;
      const homeY = useFinalePose ? 0.25 : isNarrow ? c.home.y + 0.35 : c.home.y;

      c.mesh.position.set(
        homeX + swimX + spiralX - smoothPointerX * 0.32,
        homeY + swimY + spiralY - smoothPointerY * 0.22,
        useFinalePose ? -2.2 + swimZ : zDepth
      );

      const fs = responsiveScale * depthScale * (useFinalePose ? 1.08 : 1.0);
      c.mesh.scale.set(fs, fs, 1);
      c.mesh.rotation.set(
        Math.cos(t * 0.85) * 0.08 * motionScale,
        Math.sin(t * 0.7) * 0.16 * motionScale + smoothPointerX * 0.1,
        Math.cos(t) * c.maxTilt * motionScale - effRel * 0.2
      );
      if (c.key === 'koi') {
        c.mesh.rotation.z += Math.sin(elapsed * 0.32) * 0.14 * motionScale;
      }
    }

    // Update Foxback Fox Dive (Stage 1) & Lynxpace Lynx Dive (Stage 2)
    const foxVis = stageVisibility(1);
    const lynxVis = stageVisibility(2);

    const foxEvent = updatePredatorDive(
      foxMesh,
      foxDive,
      1,
      foxVis,
      dt,
      motionScale,
      isNarrow,
      true // Fox dives in from top-left, snatches fish, leaps out top-right!
    );
    const lynxEvent = updatePredatorDive(
      lynxMesh,
      lynxDive,
      2,
      lynxVis,
      dt,
      motionScale,
      isNarrow,
      false // Lynx pounces in from top-right, snatches fish, leaps out top-left!
    );

    // Update Ghostcheck Owl silent swoop (Stage 3)
    const ghostVis = stageVisibility(3);
    if (ghostVis > 0.02) {
      owlMesh.visible = true;
      const ot = elapsed * 0.42;
      const swoopX = Math.sin(ot) * (isNarrow ? 1.2 : 2.35) - 0.85;
      const swoopY = Math.cos(ot * 1.2) * 0.68 + 1.15;
      owlMesh.position.set(
        swoopX - smoothPointerX * 0.28,
        swoopY - smoothPointerY * 0.2,
        -1.95 + Math.sin(ot * 0.8) * 0.45
      );
      const os = responsiveScale * 0.92;
      owlMesh.scale.set(os, os, 1);
      owlMesh.rotation.set(0, 0, Math.cos(ot) * -0.18 * motionScale);
      owlMesh.material.uniforms.uOpacity.value = ghostVis * 0.88;
      owlMesh.material.uniforms.uTime.value = elapsed;
      owlMesh.material.uniforms.uIntensity.value = motionScale;
      owlMesh.material.uniforms.uPointer.value.set(smoothPointerX, smoothPointerY);
    } else {
      owlMesh.visible = false;
    }

    // Update Swimming Fish Schools (Stages 1 & 2) — Prey gets caught, others scatter when Fox/Lynx dives!
    for (const fish of shoalFish) {
      const vis = stageVisibility(fish.stageIndex);
      if (vis < 0.01) {
        fish.mesh.visible = false;
        continue;
      }

      const ev = fish.stageIndex === 1 ? foxEvent : lynxEvent;
      const diveState = fish.stageIndex === 1 ? foxDive : lynxDive;
      fish.mesh.visible = true;
      fish.mesh.material.uniforms.uTime.value = elapsed * 1.25 + fish.phase;
      fish.mesh.material.uniforms.uIntensity.value = motionScale * (ev.grabbing && fish.isPrey ? 1.85 : 1.0);
      fish.mesh.material.uniforms.uPointer.value.set(smoothPointerX, smoothPointerY);

      if (fish.isPrey && ev.grabbing) {
        // Caught in the Fox / Lynx's paws & carried cleanly out of the water!
        fish.mesh.position.copy(ev.grabPos);
        const s = responsiveScale * fish.baseScale * 0.82;
        fish.mesh.scale.set(s * fish.flipX, s, 1);
        fish.mesh.rotation.set(0, 0, Math.sin(elapsed * 16.0) * 0.28);
        fish.mesh.material.uniforms.uOpacity.value = vis * ev.exitAlpha;
        continue;
      }

      // Respawn prey fish smoothly from the side after the predator leaves!
      let respawnFade = 1.0;
      if (fish.isPrey && diveState.timer > 4.45 && diveState.timer < 5.65) {
        respawnFade = THREE.MathUtils.smoothstep(diveState.timer, 4.55, 5.45);
      }

      const rel = smoothProgress - fish.stageIndex;
      const ft = elapsed * fish.speed + fish.phase;
      const vx = Math.cos(ft) * fish.swimAmpX * fish.speed;
      const basePosX = (isNarrow ? fish.baseX * 0.35 : fish.baseX) + Math.sin(ft) * fish.swimAmpX;
      const basePosY = fish.baseY + Math.sin(ft * 1.5 + 0.6) * fish.swimAmpY;

      // Companion fish scatter outward gracefully when the Fox or Lynx splashes into the water!
      let scatterX = 0;
      let scatterY = 0;
      if (!fish.isPrey && ev.startled > 0.01) {
        const awayDirX = fish.baseX >= 0 ? 1 : -1;
        const awayDirY = fish.baseY >= 0.4 ? 1 : -1;
        scatterX = awayDirX * ev.startled * 1.55;
        scatterY = awayDirY * ev.startled * 0.75;
      }

      // Prey fish swims gently toward the catch zone right before impact so the grab feels exact
      let targetX = basePosX + scatterX;
      let targetY = basePosY + scatterY;
      if (fish.isPrey && diveState.timer > 1.1 && diveState.timer < 2.45) {
        const pull = THREE.MathUtils.smoothstep(diveState.timer, 1.2, 2.35);
        targetX = THREE.MathUtils.lerp(targetX, ev.grabPos.x, pull);
        targetY = THREE.MathUtils.lerp(targetY, ev.grabPos.y, pull);
      }

      // Scroll depth transition
      const zShift = rel < 0 ? rel * 12.0 : rel * 4.5;
      fish.mesh.position.set(
        targetX - smoothPointerX * 0.25,
        targetY - smoothPointerY * 0.18 + Math.max(0, rel) * 1.8,
        fish.baseZ + zShift
      );

      // Flip fish sprite to face its actual swimming direction!
      const facing = vx > 0 ? -1 : 1; // goldfish.png faces left natively
      const s = responsiveScale * fish.baseScale * Math.max(0.28, 1.0 - Math.max(0, -rel) * 0.45);
      fish.mesh.scale.set(s * facing, s, 1);
      fish.mesh.rotation.set(0, 0, Math.sin(ft * 1.5) * 0.12 * facing);
      fish.mesh.material.uniforms.uOpacity.value = vis * respawnFade * (fish.isPrey ? 1.0 : 0.88);
    }

    // Update expanding splash ripple rings
    for (const r of ripples) {
      if (!r.mesh.visible) continue;
      r.age += dt / r.duration;
      if (r.age >= 1.0) {
        r.mesh.visible = false;
        r.mat.uniforms.uOpacity.value = 0;
      } else {
        r.mat.uniforms.uAge.value = r.age;
        r.mat.uniforms.uOpacity.value = 0.92;
      }
    }

    // Update splash bubble particles
    for (let i = 0; i < maxBubbles; i++) {
      const b = bubbles[i];
      if (b.life > 0) {
        b.life -= dt;
        b.vel.x *= 0.96;
        b.vel.y += 1.35 * dt; // buoyant bubbles rise smoothly!
        b.pos.addScaledVector(b.vel, dt);
        bPos[i * 3] = b.pos.x;
        bPos[i * 3 + 1] = b.pos.y;
        bPos[i * 3 + 2] = b.pos.z;
        bSize[i] = b.size;
        bLife[i] = Math.max(0, b.life / b.maxLife);
      } else {
        bLife[i] = 0;
      }
    }
    bubbleGeo.attributes.position.needsUpdate = true;
    bubbleGeo.attributes.aSize.needsUpdate = true;
    bubbleGeo.attributes.aLife.needsUpdate = true;

    renderer.render(scene, camera);
  }

  rafId = requestAnimationFrame(tick);

  return {
    setProgress(progress: number) {
      targetProgress = progress;
    },
    setReducedMotion(reduced: boolean) {
      reducedMotion = reduced;
    },
    triggerDive(stageIndex: number) {
      if (stageIndex === 1) resetDive(foxDive);
      if (stageIndex === 2) resetDive(lynxDive);
    },
    dispose() {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
      renderer.dispose();
    },
  };
}
