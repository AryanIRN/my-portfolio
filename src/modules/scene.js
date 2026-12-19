/* ============================================================
   WebGL: een morphende deeltjeswolk (Three.js + custom shaders)
   Vormen: globe · shield · network · cube · helix · lock
   ============================================================ */
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import gsap from "gsap";

const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;

/* ---------------- Shape generators ---------------- */
function globe(n) {
  const out = new Float32Array(n * 3);
  const R = 2.3;
  for (let i = 0; i < n; i++) {
    let x, y, z;
    const r = Math.random();
    if (r < 0.72) {
      // Fibonacci-bol
      const k = i + 0.5;
      const phi = Math.acos(1 - (2 * k) / n);
      const th = Math.PI * (1 + Math.sqrt(5)) * k;
      x = Math.cos(th) * Math.sin(phi) * R;
      y = Math.cos(phi) * R;
      z = Math.sin(th) * Math.sin(phi) * R;
    } else if (r < 0.86) {
      // meridianen / breedtegraden
      const lat = Math.random() < 0.5;
      const a = rand(0, Math.PI * 2);
      if (lat) {
        const l = (Math.floor(rand(1, 6)) / 6) * Math.PI;
        x = Math.cos(a) * Math.sin(l) * R; y = Math.cos(l) * R; z = Math.sin(a) * Math.sin(l) * R;
      } else {
        const m = (Math.floor(rand(0, 8)) / 8) * Math.PI;
        x = Math.cos(m) * Math.sin(a) * R; y = Math.cos(a) * R; z = Math.sin(m) * Math.sin(a) * R;
      }
    } else {
      // orbit-ring (satellieten)
      const a = rand(0, Math.PI * 2);
      const rr = 3.3 + gauss() * 0.06;
      x = Math.cos(a) * rr; y = Math.sin(a) * rr * 0.18; z = Math.sin(a) * rr;
      const t = 0.42; const cy = Math.cos(t), sy = Math.sin(t);
      const yy = y * cy - x * sy; x = x * cy + y * sy; y = yy;
    }
    out[i * 3] = x; out[i * 3 + 1] = y; out[i * 3 + 2] = z;
  }
  return out;
}

function shieldWidth(y) {
  if (y > 1.9 || y < -2.4) return -1;
  if (y >= 0) return 1.75 - 0.06 * y;
  const t = -y / 2.4;
  return 1.75 * Math.pow(Math.max(0, Math.cos(t * Math.PI / 2)), 0.8);
}
function inKeyhole(x, y) {
  return (x * x + (y - 0.45) * (y - 0.45) < 0.38 * 0.38) || (Math.abs(x) < 0.16 && y < 0.45 && y > -0.75);
}
function shield(n) {
  const out = new Float32Array(n * 3);
  let i = 0;
  while (i < n) {
    const r = Math.random();
    let x, y, z;
    if (r < 0.38) {
      // rand van het schild
      y = rand(-2.4, 1.9);
      const w = shieldWidth(y);
      if (w < 0) continue;
      const side = Math.random() < 0.5 ? -1 : 1;
      x = side * (w - Math.abs(gauss()) * 0.05);
      if (Math.random() < 0.18) { x = rand(-1.7, 1.7); y = 1.9 - Math.abs(gauss()) * 0.04; if (Math.abs(x) > shieldWidth(1.9)) continue; }
      z = gauss() * 0.08;
    } else if (r < 0.48) {
      // binnenrand
      y = rand(-2.0, 1.6);
      const w = shieldWidth(y) - 0.32;
      if (w < 0) continue;
      x = (Math.random() < 0.5 ? -1 : 1) * w;
      z = gauss() * 0.04;
    } else {
      x = rand(-1.8, 1.8); y = rand(-2.4, 1.9);
      const w = shieldWidth(y);
      if (w < 0 || Math.abs(x) > w || inKeyhole(x, y)) continue;
      z = gauss() * 0.14;
      if (Math.random() < 0.5) {
        // sleutelgat-rand
        const a = rand(0, Math.PI * 2);
        if (Math.random() < 0.6) { x = Math.cos(a) * 0.4; y = 0.45 + Math.sin(a) * 0.4; if (y < 0.1 && Math.abs(x) < 0.17) continue; }
        else { x = (Math.random() < 0.5 ? -1 : 1) * 0.18; y = rand(-0.78, 0.1); }
        z = gauss() * 0.06;
      }
    }
    z -= 0.22 * x * x;
    out[i * 3] = x; out[i * 3 + 1] = y + 0.2; out[i * 3 + 2] = z;
    i++;
  }
  return out;
}

function network(n) {
  const out = new Float32Array(n * 3);
  const nodes = [];
  const K = 16;
  for (let k = 0; k < K; k++) nodes.push(new THREE.Vector3(rand(-3.6, 3.6), rand(-2, 2), rand(-1.6, 1.6)));
  nodes[0].set(-3.2, 0, 0); // bron
  nodes[1].set(0, 0, 0.4);  // router
  const edges = [];
  nodes.forEach((a, ia) => {
    const sorted = nodes.map((b, ib) => ({ ib, d: a.distanceTo(b) })).filter((o) => o.ib !== ia).sort((p, q) => p.d - q.d);
    for (let j = 0; j < 2; j++) edges.push([ia, sorted[j].ib]);
    if (ia > 1) edges.push([1, ia]);
  });
  const v = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    if (Math.random() < 0.34) {
      const k = Math.floor(Math.random() * K);
      const s = k <= 1 ? 0.32 : 0.16;
      v.set(gauss(), gauss(), gauss()).normalize().multiplyScalar(s * Math.cbrt(Math.random())).add(nodes[k]);
    } else {
      const [a, b] = edges[Math.floor(Math.random() * edges.length)];
      v.lerpVectors(nodes[a], nodes[b], Math.random());
      v.x += gauss() * 0.02; v.y += gauss() * 0.02; v.z += gauss() * 0.02;
    }
    out[i * 3] = v.x; out[i * 3 + 1] = v.y; out[i * 3 + 2] = v.z;
  }
  return out;
}

function cube(n) {
  const out = new Float32Array(n * 3);
  const g = [-1.5, -0.5, 0.5, 1.5];
  for (let i = 0; i < n; i++) {
    let x, y, z;
    if (Math.random() < 0.85) {
      const axis = Math.floor(Math.random() * 3);
      const a = g[Math.floor(Math.random() * 4)], b = g[Math.floor(Math.random() * 4)];
      const t = rand(-1.5, 1.5);
      if (axis === 0) { x = t; y = a; z = b; } else if (axis === 1) { x = a; y = t; z = b; } else { x = a; y = b; z = t; }
    } else {
      // knooppunten
      x = g[Math.floor(Math.random() * 4)] + gauss() * 0.05;
      y = g[Math.floor(Math.random() * 4)] + gauss() * 0.05;
      z = g[Math.floor(Math.random() * 4)] + gauss() * 0.05;
    }
    out[i * 3] = x * 1.15; out[i * 3 + 1] = y * 1.15; out[i * 3 + 2] = z * 1.15;
  }
  return out;
}

function helix(n) {
  const out = new Float32Array(n * 3);
  const H = 6.4, R = 1.15, turns = 2.4;
  for (let i = 0; i < n; i++) {
    const t = Math.random();
    const y = (t - 0.5) * H;
    const a = t * turns * Math.PI * 2;
    let x, z, yy = y;
    const r = Math.random();
    if (r < 0.7) {
      const s = Math.random() < 0.5 ? 0 : Math.PI;
      x = Math.cos(a + s) * R + gauss() * 0.05;
      z = Math.sin(a + s) * R + gauss() * 0.05;
    } else {
      // sporten
      const rung = Math.round(t * 34) / 34;
      const ra = rung * turns * Math.PI * 2;
      const u = rand(-1, 1);
      x = Math.cos(ra) * R * u; z = Math.sin(ra) * R * u; yy = (rung - 0.5) * H;
    }
    out[i * 3] = x; out[i * 3 + 1] = yy; out[i * 3 + 2] = z;
  }
  return out;
}

function lock(n) {
  const out = new Float32Array(n * 3);
  const W = 2.5, Hh = 2.0, D = 0.9, cy = -0.75;
  let i = 0;
  while (i < n) {
    let x, y, z;
    const r = Math.random();
    if (r < 0.62) {
      // body: oppervlak van een doos
      const face = Math.random();
      x = rand(-W / 2, W / 2); y = rand(-Hh / 2, Hh / 2); z = rand(-D / 2, D / 2);
      if (face < 0.4) z = D / 2; else if (face < 0.55) z = -D / 2;
      else if (face < 0.75) x = Math.sign(x) * W / 2; else y = Math.sign(y) * Hh / 2;
      // sleutelgat op voorkant
      if (z === D / 2) {
        const kx = x, ky = y - 0.1;
        if (kx * kx + ky * ky < 0.2 * 0.2 || (Math.abs(kx) < 0.08 && ky < 0 && ky > -0.55)) continue;
      }
      y += cy;
    } else {
      // beugel
      const R = 0.82, tube = 0.17;
      const a = rand(0, Math.PI * 2), b = rand(0, Math.PI * 2);
      const part = Math.random();
      if (part < 0.6) {
        const th = rand(0, Math.PI);
        x = Math.cos(th) * (R + Math.cos(b) * tube);
        y = Math.sin(th) * (R + Math.cos(b) * tube) + 0.55;
        z = Math.sin(b) * tube;
      } else {
        const side = Math.random() < 0.5 ? -1 : 1;
        x = side * R + Math.cos(a) * tube; z = Math.sin(a) * tube; y = rand(cy + Hh / 2, 0.55);
      }
    }
    out[i * 3] = x; out[i * 3 + 1] = y + 0.15; out[i * 3 + 2] = z;
    i++;
  }
  return out;
}

const GENERATORS = { globe, shield, network, cube, helix, lock };

/* Per scene: positie / schaal / zichtbaarheid (desktop, mobiel) */
const LAYOUT = {
  globe:   { d: [2.7, 0, 0, 1.0, 1.0],  m: [0, 1.6, -1, 0.85, 0.75] },
  shield:  { d: [3.4, -0.3, 0, 0.95, 0.5], m: [0, 0, -2, 0.85, 0.32] },
  network: { d: [0, 0.2, -1, 1.05, 0.42], m: [0, 0, -2, 0.75, 0.3] },
  cube:    { d: [-3.3, 0, 0, 0.95, 0.5], m: [0, 0, -2, 0.9, 0.3] },
  helix:   { d: [3.6, 0, 0, 0.95, 0.55], m: [0, 0, -2, 0.9, 0.3] },
  lock:    { d: [3.3, 0, 0, 1.0, 0.6],  m: [0, 0, -2, 0.95, 0.32] },
};

/* ---------------- Shaders ---------------- */
const vertex = /* glsl */`
  uniform float uTime;
  uniform float uMorph;
  uniform float uSize;
  uniform float uPixelRatio;
  uniform vec3  uMouse;
  uniform float uMouseForce;
  uniform float uScatter;
  uniform float uExplode;
  attribute vec3 aTarget;
  attribute vec4 aRand;
  varying float vAlpha;
  varying float vMix;
  varying float vHeat;

  float ease(float t){ return t < .5 ? 4.*t*t*t : 1. - pow(-2.*t + 2., 3.) / 2.; }

  void main(){
    float p = clamp((uMorph * 1.5) - aRand.x * 0.5, 0., 1.);
    p = ease(p);
    vec3 pos = mix(position, aTarget, p);

    // swirl tijdens morph
    vec3 dir = normalize(aRand.yzw - .5 + 1e-4);
    pos += dir * sin(p * 3.14159) * (1.2 + aRand.x);

    // ademhaling
    float t = uTime * (0.4 + aRand.y * 0.6);
    pos += 0.035 * vec3(sin(t + aRand.z * 20.), cos(t * 1.3 + aRand.w * 20.), sin(t * .7 + aRand.x * 20.));

    // scroll-snelheid en explosie
    pos += dir * (uScatter * (0.3 + aRand.w) + uExplode * (4. + aRand.z * 6.));

    vec4 world = modelMatrix * vec4(pos, 1.0);

    // muis-afstoting
    vec2 dm = world.xy - uMouse.xy;
    float d = length(dm);
    float f = smoothstep(1.6, 0.0, d) * uMouseForce;
    world.xy += normalize(dm + 1e-4) * f * 0.75;
    world.z += f * 0.8;
    vHeat = f;

    vec4 mv = viewMatrix * world;
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * (0.45 + aRand.w * 0.9) * uPixelRatio * (1.0 / -mv.z) * (1. + f * 1.4);
    vAlpha = 0.55 + aRand.y * 0.45;
    vMix = aRand.z;
  }
`;

const fragment = /* glsl */`
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorHot;
  uniform float uAlpha;
  varying float vAlpha;
  varying float vMix;
  varying float vHeat;
  void main(){
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    a = pow(a, 1.6);
    vec3 c = mix(uColorA, uColorB, vMix);
    c = mix(c, uColorHot, clamp(vHeat * 1.2, 0., 1.));
    gl_FragColor = vec4(c, a * vAlpha * uAlpha);
  }
`;

/* ---------------- Scene ---------------- */
export function createScene(canvas, { reduced = false, onFrame } = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: "high-performance" });
  } catch (e) {
    document.documentElement.classList.add("no-webgl");
    return null;
  }

  const isSmall = () => window.innerWidth < 900;
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const N = coarse || isSmall() ? 9000 : 20000;
  const pr = Math.min(window.devicePixelRatio, coarse ? 1.75 : 2);
  renderer.setPixelRatio(pr);
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0, 10);

  const shapes = {};
  Object.keys(GENERATORS).forEach((k) => (shapes[k] = GENERATORS[k](N)));

  const geo = new THREE.BufferGeometry();
  const posA = new Float32Array(shapes.globe);
  const posB = new Float32Array(shapes.globe);
  const rnd = new Float32Array(N * 4);
  for (let i = 0; i < N * 4; i++) rnd[i] = Math.random();
  geo.setAttribute("position", new THREE.BufferAttribute(posA, 3));
  geo.setAttribute("aTarget", new THREE.BufferAttribute(posB, 3));
  geo.setAttribute("aRand", new THREE.BufferAttribute(rnd, 4));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 12);

  const uniforms = {
    uTime: { value: 0 },
    uMorph: { value: 1 },
    uSize: { value: coarse ? 30 : 34 },
    uPixelRatio: { value: pr },
    uMouse: { value: new THREE.Vector3(99, 99, 0) },
    uMouseForce: { value: 0 },
    uScatter: { value: 0 },
    uExplode: { value: 0 },
    uColorA: { value: new THREE.Color("#3b82f6") },
    uColorB: { value: new THREE.Color("#a5f3fc") },
    uColorHot: { value: new THREE.Color("#ffffff") },
    uAlpha: { value: 1 },
  };

  const mat = new THREE.ShaderMaterial({
    vertexShader: vertex, fragmentShader: fragment, uniforms,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geo, mat);
  const group = new THREE.Group();
  group.add(points);
  scene.add(group);

  /* Sterrenveld */
  const SN = coarse ? 600 : 1500;
  const sGeo = new THREE.BufferGeometry();
  const sPos = new Float32Array(SN * 3);
  for (let i = 0; i < SN; i++) {
    sPos[i * 3] = rand(-30, 30); sPos[i * 3 + 1] = rand(-20, 20); sPos[i * 3 + 2] = rand(-30, -4);
  }
  sGeo.setAttribute("position", new THREE.BufferAttribute(sPos, 3));
  const sMat = new THREE.PointsMaterial({ size: 0.05, color: 0x8899bb, transparent: true, opacity: 0.55, depthWrite: false });
  const stars = new THREE.Points(sGeo, sMat);
  scene.add(stars);

  /* Post-processing (alleen op desktop) */
  let composer = null;
  if (!coarse && !isSmall()) {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.85, 0.55, 0.05);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
  }

  /* --------- Morph --------- */
  let current = "globe";
  const easeJS = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  function snapshot() {
    const m = uniforms.uMorph.value;
    if (m >= 1) { posA.set(posB); return; }
    for (let i = 0; i < N; i++) {
      const p = easeJS(Math.min(1, Math.max(0, m * 1.5 - rnd[i * 4] * 0.5)));
      for (let k = 0; k < 3; k++) posA[i * 3 + k] = posA[i * 3 + k] + (posB[i * 3 + k] - posA[i * 3 + k]) * p;
    }
  }
  function layoutFor(name) {
    const L = LAYOUT[name] || LAYOUT.globe;
    return isSmall() ? L.m : L.d;
  }
  function applyLayout(name, dur = 1.8) {
    const [x, y, z, s, alpha] = layoutFor(name);
    gsap.to(group.position, { x, y, z, duration: dur, ease: "power3.inOut", overwrite: true });
    gsap.to(group.scale, { x: s, y: s, z: s, duration: dur, ease: "power3.inOut", overwrite: true });
    gsap.to(uniforms.uAlpha, { value: alpha, duration: dur, ease: "power2.inOut", overwrite: true });
  }
  function morphTo(name) {
    if (!shapes[name] || name === current) return;
    current = name;
    snapshot();
    posB.set(shapes[name]);
    geo.attributes.position.needsUpdate = true;
    geo.attributes.aTarget.needsUpdate = true;
    uniforms.uMorph.value = 0;
    gsap.to(uniforms.uMorph, { value: 1, duration: reduced ? 0.01 : 2.2, ease: "none", overwrite: true });
    applyLayout(name);
  }
  applyLayout("globe", 0);

  /* --------- Input --------- */
  const mouse = new THREE.Vector2(0, 0);
  const target = new THREE.Vector2(0, 0);
  const ray = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const hit = new THREE.Vector3();
  let mouseActive = false;
  window.addEventListener("pointermove", (e) => {
    target.x = (e.clientX / window.innerWidth) * 2 - 1;
    target.y = -(e.clientY / window.innerHeight) * 2 + 1;
    mouseActive = e.pointerType === "mouse";
  }, { passive: true });
  document.addEventListener("pointerleave", () => (mouseActive = false));

  function resize() {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.position.z = w / h < 0.8 ? 13 : 10;
    camera.updateProjectionMatrix();
    if (composer) composer.setSize(w, h);
    applyLayout(current, 0.6);
  }
  window.addEventListener("resize", resize);
  resize();

  /* --------- Loop --------- */
  const clock = { last: performance.now(), elapsedTime: 0, getDelta() { const n = performance.now(); const d = (n - this.last) / 1000; this.last = n; this.elapsedTime += d; return d; } };
  let scatter = 0;
  let spin = 0;
  let running = true;
  function frame() {
    if (!running) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    uniforms.uTime.value = t;

    mouse.lerp(target, 0.08);
    camera.position.x += (mouse.x * 0.5 - camera.position.x) * 0.05;
    camera.position.y += (mouse.y * 0.35 - camera.position.y) * 0.05;
    camera.lookAt(0, 0, 0);

    ray.setFromCamera(mouse, camera);
    ray.ray.intersectPlane(plane, hit);
    if (hit) uniforms.uMouse.value.copy(hit);
    uniforms.uMouseForce.value += ((mouseActive ? 1 : 0) - uniforms.uMouseForce.value) * 0.06;

    scatter += (0 - scatter) * 0.08;
    uniforms.uScatter.value = scatter;

    spin += dt * (reduced ? 0 : 0.12);
    points.rotation.y = spin + mouse.x * 0.3;
    points.rotation.x = Math.sin(t * 0.2) * 0.08 - mouse.y * 0.15;
    stars.rotation.y = t * 0.01;

    if (composer) composer.render(); else renderer.render(scene, camera);
    onFrame && onFrame(dt);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { running = false; }
    else if (!running) { running = true; clock.getDelta(); requestAnimationFrame(frame); }
  });

  return {
    morphTo,
    get current() { return current; },
    setVelocity(v) { scatter = Math.max(scatter, Math.min(Math.abs(v) * 0.012, 1.2)); },
    setColors(a, b) {
      gsap.to(uniforms.uColorA.value, { ...hexToRgb(a), duration: 1 });
      gsap.to(uniforms.uColorB.value, { ...hexToRgb(b), duration: 1 });
    },
    explode() {
      gsap.timeline()
        .to(uniforms.uExplode, { value: 1, duration: 0.6, ease: "expo.out" })
        .to(uniforms.uExplode, { value: 0, duration: 2.2, ease: "elastic.out(1, 0.4)" });
    },
    pulse() {
      gsap.fromTo(uniforms.uScatter, { value: 0.8 }, { value: 0, duration: 1 });
      scatter = 0.9;
    },
  };
}

function hexToRgb(hex) {
  const c = new THREE.Color(hex);
  return { r: c.r, g: c.g, b: c.b };
}
