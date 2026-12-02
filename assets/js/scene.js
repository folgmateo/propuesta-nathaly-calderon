/* Galería orbital 360° · Three.js r170. Se importa de forma diferida desde main.js.
   La cámara orbita fuera de un anillo de paneles curvos; main.js le pasa el ángulo según el scroll. */
import * as THREE from 'three';
import { RoomEnvironment } from './vendor/addons/environments/RoomEnvironment.js';

const ESPRESSO = 0x2a211e;
const GOLD = 0xb8956a;
const DEG = Math.PI / 180;

function bentPlane(w, h, r, seg = 24) {
  const g = new THREE.PlaneGeometry(w, h, seg, 1);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const a = pos.getX(i) / r;
    pos.setXYZ(i, Math.sin(a) * r, pos.getY(i), Math.cos(a) * r - r);
  }
  g.computeVertexNormals();
  return g;
}

function bentFrame(w, h, r, seg = 24) {
  const pts = [];
  const edge = (y, from, to) => {
    for (let s = 0; s <= seg; s++) {
      const x = from + (to - from) * (s / seg);
      const a = x / r;
      pts.push(new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r - r));
    }
  };
  edge(h / 2, -w / 2, w / 2);
  edge(-h / 2, w / 2, -w / 2);
  return new THREE.BufferGeometry().setFromPoints(pts);
}

function monogram() {
  // Mismo trazo que el monograma SVG del sitio (viewBox 420×300), en tubos finos dorados.
  const s = 2.7 / 300;
  const v = (x, y) => new THREE.Vector3((x - 210) * s, -(y - 150) * s, 0);
  const path = new THREE.CurvePath();
  path.add(new THREE.LineCurve3(v(40, 256), v(40, 38)));
  path.add(new THREE.LineCurve3(v(40, 38), v(196, 256)));
  path.add(new THREE.LineCurve3(v(196, 256), v(196, 38)));
  const c = new THREE.CurvePath();
  c.add(new THREE.CubicBezierCurve3(v(380, 64), v(318, 10), v(196, 52), v(196, 150)));
  c.add(new THREE.CubicBezierCurve3(v(196, 150), v(196, 248), v(318, 290), v(380, 236)));
  const mat = new THREE.MeshStandardMaterial({ color: 0xd2b184, metalness: 1, roughness: 0.26, emissive: 0x3a2a18, emissiveIntensity: 0.6 });
  const group = new THREE.Group();
  group.add(new THREE.Mesh(new THREE.TubeGeometry(path, 160, 0.022, 10, false), mat));
  group.add(new THREE.Mesh(new THREE.TubeGeometry(c, 160, 0.022, 10, false), mat));
  return group;
}

function dust(count) {
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const seed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const r = 1.2 + Math.random() * 12;
    const a = Math.random() * Math.PI * 2;
    pos[i * 3] = Math.sin(a) * r;
    pos[i * 3 + 1] = -3 + Math.random() * 7;
    pos[i * 3 + 2] = Math.cos(a) * r;
    seed[i] = Math.random();
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uSize: { value: 26 }, uColor: { value: new THREE.Color(0xe2c79c) } },
    vertexShader: /* glsl */`
      precision mediump float;
      attribute float aSeed;
      uniform float uTime; uniform float uSize;
      varying float vA;
      void main(){
        vec3 p = position;
        p.y += sin(uTime * .18 + aSeed * 40.) * .25;
        p.x += cos(uTime * .12 + aSeed * 23.) * .18;
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uSize * (.35 + aSeed * .9) / -mv.z;
        float tw = .45 + .55 * sin(uTime * (.6 + aSeed) + aSeed * 30.);
        vA = smoothstep(24., 4., -mv.z) * tw;
      }`,
    fragmentShader: /* glsl */`
      precision mediump float;
      uniform vec3 uColor; varying float vA;
      void main(){
        float d = length(gl_PointCoord - .5);
        float a = smoothstep(.5, 0., d);
        gl_FragColor = vec4(uColor * a * vA, a * vA);
      }`
  });
  return new THREE.Points(g, m);
}

/* panels: [{src, aspect, angle, radius, y, h}] */
export function createOrbit({ canvas, panels, mobile }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, alpha: false, powerPreference: 'high-performance' });
  let pr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 1.75);
  renderer.setPixelRatio(pr);
  renderer.setClearColor(ESPRESSO, 1);
  // Sin tone mapping: las fotos conservan su color real.
  renderer.toneMapping = THREE.NoToneMapping;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(ESPRESSO, mobile ? 0.045 : 0.05);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  scene.environment = pmrem.fromScene(room, 0.04).texture;
  scene.environmentIntensity = 0.9;
  room.dispose();
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(mobile ? 52 : 34, 1, 0.1, 80);
  const cfg = mobile
    ? { rc: 11.4, cy: 1.6, ly: -1.35, offset: 0 }
    : { rc: 12.2, cy: 1.15, ly: 0.2, offset: -17 };

  const loader = new THREE.TextureLoader();
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const disposables = [];
  const ring = new THREE.Group();
  scene.add(ring);

  const backMat = new THREE.MeshBasicMaterial({ color: 0x1c1513, side: THREE.BackSide, transparent: true, opacity: 0.55, depthWrite: false });
  const lineMat = new THREE.LineBasicMaterial({ color: GOLD, transparent: true, opacity: 0.55 });
  disposables.push(backMat, lineMat);

  panels.forEach((p) => {
    const w = p.h * p.aspect;
    const geo = bentPlane(w, p.h, p.radius);
    const mat = new THREE.MeshBasicMaterial({ color: 0x3a2e29, toneMapped: false });
    const holder = new THREE.Group();
    holder.add(new THREE.Mesh(geo, mat));
    holder.add(new THREE.Mesh(geo, backMat));
    const frame = new THREE.LineLoop(bentFrame(w * 1.04 + 0.06, p.h * 1.04 + 0.06, p.radius), lineMat);
    frame.position.z = -0.02;
    holder.add(frame);
    const a = p.angle * DEG;
    holder.position.set(Math.sin(a) * p.radius, p.y, Math.cos(a) * p.radius);
    holder.rotation.y = a;
    ring.add(holder);
    disposables.push(geo, mat, frame.geometry);
    loader.load(p.src, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAniso;
      mat.map = tex;
      mat.color.set(0xffffff);
      mat.needsUpdate = true;
      disposables.push(tex);
    });
  });

  const mono = monogram();
  mono.position.set(0, 0.35, 0);
  scene.add(mono);

  const halo = new THREE.Mesh(new THREE.TorusGeometry(5.85, 0.009, 6, 260), new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0.6 }));
  halo.rotation.x = Math.PI / 2;
  halo.position.y = -1.85;
  const halo2 = halo.clone();
  halo2.scale.setScalar(0.3);
  halo2.position.y = -1.6;
  scene.add(halo, halo2);
  disposables.push(halo.geometry, halo.material);

  const motes = dust(mobile ? 450 : 1400);
  scene.add(motes);
  disposables.push(motes.geometry, motes.material);

  function resize() {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    motes.material.uniforms.uSize.value = (mobile ? 30 : 26) * renderer.getPixelRatio() * (h / 900);
  }
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  let target = 0;
  let current = -6;
  let px = 0, py = 0, cx = 0, cy = 0;
  let last = 0;
  const times = [];
  const stats = { pixelRatio: pr, frames: 0, avgMs: 0 };
  window.__orbit = stats;

  function place(dt) {
    const k = 1 - Math.pow(1 - 0.075, dt * 60);
    current += (target - current) * k;
    cx += (px - cx) * k;
    cy += (py - cy) * k;
    const a = (current + cfg.offset) * DEG;
    camera.position.set(Math.sin(a) * cfg.rc + cx * 0.6, cfg.cy + cy * 0.35, Math.cos(a) * cfg.rc);
    camera.lookAt(0, cfg.ly, 0);
    mono.rotation.y = a + Math.sin(last * 0.0004) * 0.25;
  }

  function frame(time) {
    const dt = last ? Math.min(0.05, (time - last) / 1000) : 1 / 60;
    last = time;
    place(dt);
    motes.material.uniforms.uTime.value = time / 1000;
    halo.rotation.z = time * 0.00004;
    const t0 = performance.now();
    renderer.render(scene, camera);
    // Si la GPU no da el cuadro (mediana > 24 ms en los primeros 60), baja la resolución a 1×.
    if (pr > 1 && times.length < 60) {
      times.push(dt * 1000);
      if (times.length === 60 && times.slice().sort((x, y) => x - y)[30] > 24) {
        pr = 1;
        renderer.setPixelRatio(pr);
        resize();
        stats.pixelRatio = pr;
        stats.downgraded = true;
      }
    }
    stats.frames++;
    stats.avgMs += ((performance.now() - t0) - stats.avgMs) / stats.frames;
  }

  return {
    setAngle(deg) { target = deg; },
    jump(deg) { target = current = deg; },
    setPointer(x, y) { px = x; py = y; },
    frame,
    dispose() {
      ro.disconnect();
      disposables.forEach((d) => d.dispose && d.dispose());
      mono.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
      if (scene.environment) scene.environment.dispose();
      renderer.dispose();
    }
  };
}
