/* Dreamy Decor — skena 3D e ballinës (Three.js)
   Objekte dekori që notojnë mes reve: vazo, llambë-hënë, pasqyrë rrethore, qiri, jastëk. */
import * as THREE from 'three';
import { RoomEnvironment } from '/vendor/three-addons/environments/RoomEnvironment.js';

const canvas = document.querySelector('[data-hero3d]');
if (canvas) init(canvas);

function init(canvas) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) {
    canvas.remove(); // pa WebGL: mbetet qielli me gradient
    return;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.fog = new THREE.Fog(0xe9e2f6, 14, 30);

  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0, 14);

  /* Dritat */
  scene.add(new THREE.HemisphereLight(0xd9d0ff, 0xffd9cc, 0.9));
  const sun = new THREE.DirectionalLight(0xfff1dd, 1.6);
  sun.position.set(-4, 6, 8);
  scene.add(sun);

  const world = new THREE.Group();
  scene.add(world);

  /* Materialet */
  const M = {
    lilac: new THREE.MeshPhysicalMaterial({ color: 0xa597e6, roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.25, sheen: 0.6, sheenColor: 0xffffff }),
    sand: new THREE.MeshPhysicalMaterial({ color: 0xeac7b4, roughness: 0.85, sheen: 0.4 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xd8b878, metalness: 1, roughness: 0.22 }),
    mirror: new THREE.MeshStandardMaterial({ color: 0xf4f0ff, metalness: 0.9, roughness: 0.12, emissive: 0xb7acee, emissiveIntensity: 0.35 }),
    wax: new THREE.MeshPhysicalMaterial({ color: 0xfbf6ff, roughness: 0.6, transmission: 0.15, thickness: 1 }),
    velvet: new THREE.MeshPhysicalMaterial({ color: 0xf3c9d3, roughness: 0.9, sheen: 1, sheenColor: 0xffe6ef, sheenRoughness: 0.4 }),
    sage: new THREE.MeshStandardMaterial({ color: 0x9fb8a4, roughness: 0.7 }),
    cloud: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.92 }),
    moon: new THREE.MeshStandardMaterial({ color: 0xfff6e2, emissive: 0xffe3a8, emissiveIntensity: 0.55, roughness: 0.9 }),
    flame: new THREE.MeshBasicMaterial({ color: 0xffc66b })
  };

  const floaters = [];
  const add = (obj, { x, y, z, speed = 1, amp = 0.25, spin = 0.2, phase = Math.random() * 6.28 }) => {
    obj.position.set(x, y, z);
    obj.userData = { base: new THREE.Vector3(x, y, z), speed, amp, spin, phase };
    world.add(obj);
    floaters.push(obj);
    return obj;
  };

  /* Vazo (profil i rrotulluar) */
  const vaseProfile = [
    [0, -1.5], [0.75, -1.5], [1.05, -1.1], [1.15, -0.4], [1.0, 0.3], [0.62, 0.85], [0.45, 1.15], [0.52, 1.45], [0.47, 1.5], [0.4, 1.2]
  ].map(([x, y]) => new THREE.Vector3(x, y, 0));
  // profil i lëmuar me spline
  const smooth = new THREE.CatmullRomCurve3(vaseProfile).getPoints(80).map((v) => new THREE.Vector2(Math.max(0, v.x), v.y));
  const vase = new THREE.Mesh(new THREE.LatheGeometry(smooth, 128), M.lilac);
  const vaseG = new THREE.Group();
  vaseG.add(vase);
  // degë të thata
  for (let i = 0; i < 3; i++) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.1, 0),
      new THREE.Vector3((i - 1) * 0.35, 2.1, (i - 1) * 0.15),
      new THREE.Vector3((i - 1) * 0.9, 3 + i * 0.2, (i - 1) * 0.2)
    ]);
    vaseG.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.03, 6), M.sage));
    const bud = new THREE.Mesh(new THREE.SphereGeometry(0.16 + i * 0.03, 24, 16), i === 1 ? M.moon : M.velvet);
    bud.position.copy(curve.getPoint(1));
    vaseG.add(bud);
  }
  vaseG.scale.setScalar(0.85);
  add(vaseG, { x: 2.6, y: -0.6, z: 0, speed: 0.7, amp: 0.22, spin: 0.15 });

  /* Llamba-hënë */
  const moonG = new THREE.Group();
  const moon = new THREE.Mesh(new THREE.SphereGeometry(1.15, 64, 48), M.moon);
  // kratere të buta
  const craterMat = new THREE.MeshStandardMaterial({ color: 0xf1e3c4, roughness: 1, emissive: 0xffdca0, emissiveIntensity: 0.25 });
  [[0.4, 0.5, 0.22], [-0.3, -0.2, 0.3], [0.1, -0.6, 0.15], [-0.55, 0.4, 0.12]].forEach(([a, b, r]) => {
    const c = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), craterMat);
    c.position.set(a, b, Math.sqrt(Math.max(0, 1.15 ** 2 - a * a - b * b)) - r * 0.55);
    moon.add(c);
  });
  moonG.add(moon);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 6, 6), new THREE.MeshBasicMaterial({ color: 0x5c5478 }));
  cord.position.y = 4.15;
  moonG.add(cord);
  const glow = new THREE.PointLight(0xffd9a0, 6, 9, 1.6);
  moonG.add(glow);
  add(moonG, { x: 5.2, y: 2.4, z: -2, speed: 0.4, amp: 0.15, spin: 0.08 });

  /* Pasqyrë rrethore me kornizë ari */
  const mirrorG = new THREE.Group();
  mirrorG.add(new THREE.Mesh(new THREE.TorusGeometry(1, 0.11, 32, 128), M.gold));
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.95, 64), M.mirror);
  mirrorG.add(glass);
  const glassBack = glass.clone(); glassBack.rotation.y = Math.PI; mirrorG.add(glassBack);
  mirrorG.rotation.set(0.2, -0.6, 0.1);
  add(mirrorG, { x: 0.2, y: 2.6, z: -3, speed: 0.55, amp: 0.3, spin: 0.25 });

  /* Qiri me flakë */
  const candleG = new THREE.Group();
  const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.3, 48), M.wax);
  candleG.add(candle);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.425, 0.425, 0.3, 48, 1, true), M.lilac);
  band.position.y = -0.1;
  candleG.add(band);
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 16), M.flame);
  flame.scale.set(1, 2, 1);
  flame.position.y = 0.95;
  candleG.add(flame);
  const flameLight = new THREE.PointLight(0xffb85c, 2.5, 4, 2);
  flameLight.position.y = 1.1;
  candleG.add(flameLight);
  add(candleG, { x: 5, y: -1.2, z: 1.2, speed: 0.9, amp: 0.18, spin: 0.3 });

  /* Jastëk kadife */
  const pillowGeo = new THREE.SphereGeometry(1, 64, 32);
  const pos = pillowGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    // forma "jastëk": e sheshtë në z, me cepa të fryra
    const corner = 1 + 0.18 * Math.abs(x * y) * 4;
    pos.setXYZ(i, x * 1.1 * corner, y * 1.1 * corner, z * 0.42);
  }
  pillowGeo.computeVertexNormals();
  const pillow = new THREE.Mesh(pillowGeo, M.velvet);
  pillow.rotation.set(-0.3, 0.5, 0.25);
  pillow.scale.setScalar(0.8);
  add(pillow, { x: 7.2, y: -0.2, z: -1.5, speed: 0.6, amp: 0.28, spin: 0.18 });

  /* Vazo e dytë, rërë */
  const tall = new THREE.Mesh(new THREE.LatheGeometry(
    [[0, -1.2], [0.5, -1.2], [0.62, -0.4], [0.55, 0.6], [0.4, 1.1], [0.45, 1.2], [0.38, 1.05]].map(([x, y]) => new THREE.Vector2(x, y)), 64), M.sand);
  tall.scale.setScalar(0.75);
  add(tall, { x: 7.6, y: -2.6, z: -3.5, speed: 0.5, amp: 0.2, spin: 0.12 });

  /* Re */
  const clouds = [];
  const makeCloud = (x, y, z, s) => {
    const g = new THREE.Group();
    const puffs = [[0, 0, 0, 1], [0.9, -0.1, 0.1, 0.75], [-0.9, -0.15, 0, 0.7], [0.4, 0.45, -0.1, 0.7], [-0.4, 0.35, 0.1, 0.6], [1.5, -0.25, -0.1, 0.5], [-1.5, -0.3, 0, 0.45]];
    puffs.forEach(([a, b, c, r]) => {
      const p = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 20), M.cloud);
      p.position.set(a, b, c);
      p.scale.y = 0.82;
      g.add(p);
    });
    g.position.set(x, y, z);
    g.scale.setScalar(s);
    g.userData = { drift: 0.08 + Math.random() * 0.12, x0: x };
    world.add(g);
    clouds.push(g);
  };
  makeCloud(3.4, -2.6, -1, 0.9);
  makeCloud(7.8, 2.8, -5, 1.1);
  makeCloud(-2.5, 3.4, -7, 1.3);
  makeCloud(9.5, -3, -3, 0.8);
  makeCloud(-6, -1.5, -9, 1.4);

  /* Pluhur ylli */
  const starCount = 260;
  const starGeo = new THREE.BufferGeometry();
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    starPos[i * 3] = (Math.random() - 0.3) * 26;
    starPos[i * 3 + 1] = (Math.random() - 0.5) * 14;
    starPos[i * 3 + 2] = -Math.random() * 12;
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.06, transparent: true, opacity: 0.85, depthWrite: false }));
  world.add(stars);

  /* Përshtatja me ekranin */
  let isMobile = false;
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    isMobile = w < 900;
    // në ekrane të ngushta skena ngjitet lart dhe zvogëlohet, që teksti të lexohet
    camera.fov = isMobile ? 48 : 35;
    world.position.set(isMobile ? -3.6 : 0, isMobile ? 2.4 : 0.2, 0);
    world.scale.setScalar(isMobile ? 0.72 : 1);
    camera.updateProjectionMatrix();
    if (reduce) renderer.render(scene, camera);
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  /* Miu, tërheqja dhe lëvizja e faqes */
  const pointer = { x: 0, y: 0 };
  const look = { x: 0, y: 0 };
  let dragY = 0, dragTarget = 0, dragging = false, lastX = 0;
  addEventListener('pointermove', (e) => {
    pointer.x = (e.clientX / innerWidth) * 2 - 1;
    pointer.y = (e.clientY / innerHeight) * 2 - 1;
    if (dragging) { dragTarget += (e.clientX - lastX) * 0.006; lastX = e.clientX; }
  }, { passive: true });
  canvas.addEventListener('pointerdown', (e) => { dragging = true; lastX = e.clientX; canvas.classList.add('is-dragging'); });
  addEventListener('pointerup', () => { dragging = false; canvas.classList.remove('is-dragging'); });
  canvas.style.touchAction = 'pan-y';

  let visible = true;
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible && !reduce) loop(); }).observe(canvas);

  const clock = new THREE.Clock();
  let running = false;
  function loop() {
    if (running) return;
    running = true;
    renderer.setAnimationLoop(tick);
  }
  function tick() {
    if (!visible) { renderer.setAnimationLoop(null); running = false; return; }
    const t = clock.getElapsedTime();

    floaters.forEach((o) => {
      const d = o.userData;
      o.position.y = d.base.y + Math.sin(t * d.speed + d.phase) * d.amp;
      o.position.x = d.base.x + Math.cos(t * d.speed * 0.6 + d.phase) * d.amp * 0.4;
      o.rotation.y += d.spin * 0.004;
    });
    clouds.forEach((c) => {
      c.position.x = c.userData.x0 + Math.sin(t * c.userData.drift) * 1.2;
    });
    stars.rotation.z = t * 0.01;
    flame.scale.y = 2 + Math.sin(t * 13) * 0.2 + Math.sin(t * 7.3) * 0.15;
    flameLight.intensity = 2.3 + Math.sin(t * 11) * 0.4;
    glow.intensity = 6 + Math.sin(t * 0.8) * 0.8;

    // paralaks i butë + tërheqje
    look.x += (pointer.x - look.x) * 0.04;
    look.y += (pointer.y - look.y) * 0.04;
    dragY += (dragTarget - dragY) * 0.06;
    world.rotation.y = look.x * 0.18 + dragY;
    world.rotation.x = look.y * 0.08;

    // kur lëviz faqen, skena ngrihet dhe zbehet pak
    const sc = Math.min(scrollY / innerHeight, 1);
    camera.position.y = -sc * 2.5;
    camera.lookAt(0, -sc * 2.5, 0);

    renderer.render(scene, camera);
  }

  if (reduce) renderer.render(scene, camera);
  else loop();
}
