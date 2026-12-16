import * as THREE from "three";

const container = document.getElementById("scene");
const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x04070d, 0.05);

const camera = new THREE.PerspectiveCamera(
  45,
  container.clientWidth / container.clientHeight,
  0.1,
  100
);
let baseZ = 8.4;
camera.position.set(0, 0, baseZ + 3.5);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(container.clientWidth, container.clientHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
container.appendChild(renderer.domElement);

/* ---------------- lighting ---------------- */
scene.add(new THREE.AmbientLight(0x89c8e0, 0.55));

const key = new THREE.DirectionalLight(0xffffff, 2.4);
key.position.set(4, 6, 8);
scene.add(key);

const rim = new THREE.PointLight(0x22e6ff, 80, 30, 2);
rim.position.set(-5, -2, 4);
scene.add(rim);

const key2 = new THREE.PointLight(0x0e6cff, 45, 30, 2);
key2.position.set(4, 4, -4);
scene.add(key2);

const under = new THREE.PointLight(0x00ffee, 25, 20, 2);
under.position.set(0, -4, 2);
scene.add(under);

/* ---------------- helpers ---------------- */
function makeGlowTexture(inner = "rgba(80,245,255,0.95)", mid = "rgba(30,190,230,0.45)") {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, inner);
  g.addColorStop(0.4, mid);
  g.addColorStop(1, "rgba(8,60,90,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const glowTex = makeGlowTexture();

/* ---------------- glow halo ---------------- */
const glow = new THREE.Sprite(
  new THREE.SpriteMaterial({
    map: glowTex,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  })
);
glow.scale.set(8, 8, 1);
glow.position.z = -1.2;
scene.add(glow);

/* ---------------- procedural gear ---------------- */
function buildGearShape(teeth, rTip, rRoot) {
  const shape = new THREE.Shape();
  const segments = teeth * 8;
  const first = (() => {
    const a = 0;
    const phase = 0;
    const r = phase >= 3 && phase <= 5 ? rTip : rRoot;
    return [Math.cos(a) * r, Math.sin(a) * r];
  })();
  shape.moveTo(first[0], first[1]);
  for (let i = 1; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    const phase = i % 8;
    const r = phase >= 3 && phase <= 5 ? rTip : rRoot;
    shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  shape.closePath();
  return shape;
}

const gearGeo = new THREE.ExtrudeGeometry(buildGearShape(18, 2.55, 2.12), {
  depth: 0.5,
  bevelEnabled: true,
  bevelSize: 0.06,
  bevelThickness: 0.06,
  bevelSegments: 2,
  curveSegments: 1,
});
gearGeo.center();

const gearMat = new THREE.MeshStandardMaterial({
  color: 0x0a2029,
  metalness: 0.98,
  roughness: 0.24,
  emissive: 0x0a5566,
  emissiveIntensity: 1.0,
});

const gear = new THREE.Mesh(gearGeo, gearMat);
gear.position.z = -0.95;
scene.add(gear);

const gearEdges = new THREE.LineSegments(
  new THREE.EdgesGeometry(gearGeo, 18),
  new THREE.LineBasicMaterial({
    color: 0x3ff2ff,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
);
gearEdges.position.z = -0.95;
scene.add(gearEdges);

/* ---------------- logo coin (the star) ---------------- */
const logoGroup = new THREE.Group();
logoGroup.position.z = 0.65;
scene.add(logoGroup);

const spinner = new THREE.Group();
logoGroup.add(spinner);

const logoTexture = new THREE.TextureLoader().load("./dt-logo.webp", (t) => {
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  t.needsUpdate = true;
});
logoTexture.colorSpace = THREE.SRGBColorSpace;

const faceMat = new THREE.MeshStandardMaterial({
  map: logoTexture,
  emissive: 0xffffff,
  emissiveMap: logoTexture,
  emissiveIntensity: 0.45,
  metalness: 0.3,
  roughness: 0.5,
});

const sideMat = new THREE.MeshStandardMaterial({
  color: 0x081a24,
  metalness: 0.95,
  roughness: 0.28,
  emissive: 0x06333f,
  emissiveIntensity: 0.7,
});

const coin = new THREE.Mesh(
  new THREE.CylinderGeometry(1.42, 1.42, 0.26, 96, 1, false),
  [sideMat, faceMat, faceMat]
);
coin.rotation.x = Math.PI / 2;
spinner.add(coin);

const rimMat = new THREE.MeshStandardMaterial({
  color: 0x22e6ff,
  emissive: 0x22e6ff,
  emissiveIntensity: 2.6,
  metalness: 0.6,
  roughness: 0.22,
});

const halo = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.025, 20, 160), rimMat);
spinner.add(halo);

/* additive bloom ring behind the logo */
const bloomRing = new THREE.Sprite(
  new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x22e6ff,
    blending: THREE.AdditiveBlending,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  })
);
bloomRing.scale.set(5.2, 5.2, 1);
bloomRing.position.z = -0.15;
logoGroup.add(bloomRing);

/* ---------------- orbit rings ---------------- */
function makeRing(radius, tube, color, opacity, tilt) {
  const m = new THREE.Mesh(
    new THREE.TorusGeometry(radius, tube, 14, 220),
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 1.4,
      metalness: 0.5,
      roughness: 0.35,
      transparent: true,
      opacity,
    })
  );
  m.rotation.set(tilt[0], tilt[1], tilt[2]);
  scene.add(m);
  return m;
}

const orbitA = makeRing(2.9, 0.014, 0x2ea0ff, 0.8, [1.2, 0.35, 0]);
const orbitB = makeRing(3.5, 0.009, 0x22e6ff, 0.5, [-1.05, -0.5, 0.6]);
const orbitC = makeRing(4.2, 0.006, 0x1f80ff, 0.32, [0.4, 1.0, -0.5]);

/* ---------------- faint wireframe shell ---------------- */
const shell = new THREE.Mesh(
  new THREE.IcosahedronGeometry(4.8, 1),
  new THREE.MeshBasicMaterial({
    color: 0x1f8fb0,
    wireframe: true,
    transparent: true,
    opacity: 0.1,
  })
);
scene.add(shell);

/* ---------------- orbiting shards ---------------- */
const shards = [];
const shardMat = new THREE.MeshStandardMaterial({
  color: 0x0c3440,
  emissive: 0x2fe4ff,
  emissiveIntensity: 1.1,
  metalness: 0.9,
  roughness: 0.3,
});
const shardGeos = [
  new THREE.OctahedronGeometry(0.12, 0),
  new THREE.TetrahedronGeometry(0.13, 0),
  new THREE.IcosahedronGeometry(0.1, 0),
];

for (let i = 0; i < 14; i++) {
  const s = new THREE.Mesh(
    shardGeos[i % shardGeos.length],
    shardMat.clone()
  );
  const ring = 2.6 + Math.random() * 2.4;
  const a = Math.random() * Math.PI * 2;
  const tilt = (Math.random() - 0.5) * 1.4;
  s.userData = {
    ring,
    a,
    speed: 0.1 + Math.random() * 0.25,
    yOff: (Math.random() - 0.5) * 1.6,
    tilt,
    spin: (Math.random() - 0.5) * 1.4,
  };
  scene.add(s);
  shards.push(s);
}

/* ---------------- particle starfield ---------------- */
function sprite() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.4, "rgba(255,255,255,0.55)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
const pointTex = sprite();

const STAR = prefersReduced ? 600 : 1600;
const sp = new Float32Array(STAR * 3);
const sc = new Float32Array(STAR * 3);
const cCyan = new THREE.Color(0x2fe4ff);
const cBlue = new THREE.Color(0x2a74ff);
const cWhite = new THREE.Color(0xcaf3ff);

for (let i = 0; i < STAR; i++) {
  const r = 3.6 + Math.random() * 13;
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.acos(2 * Math.random() - 1);
  sp[i * 3] = r * Math.sin(phi) * Math.cos(theta);
  sp[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.8;
  sp[i * 3 + 2] = r * Math.cos(phi);
  const pick = Math.random();
  const col = pick < 0.4 ? cCyan : pick < 0.75 ? cBlue : cWhite;
  sc[i * 3] = col.r;
  sc[i * 3 + 1] = col.g;
  sc[i * 3 + 2] = col.b;
}
const starGeo = new THREE.BufferGeometry();
starGeo.setAttribute("position", new THREE.BufferAttribute(sp, 3));
starGeo.setAttribute("color", new THREE.BufferAttribute(sc, 3));
const stars = new THREE.Points(
  starGeo,
  new THREE.PointsMaterial({
    size: 0.06,
    vertexColors: true,
    map: pointTex,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  })
);
scene.add(stars);

/* ---------------- spiral galaxy ---------------- */
const ARMS = 3;
const GAL = prefersReduced ? 700 : 2400;
const gp = new Float32Array(GAL * 3);
const gc = new Float32Array(GAL * 3);
const cA = new THREE.Color(0x2fe4ff);
const cB = new THREE.Color(0x1b6bff);
const cC = new THREE.Color(0x9ff6ff);

for (let i = 0; i < GAL; i++) {
  const arm = i % ARMS;
  const t = Math.pow(Math.random(), 0.7);
  const radius = 2.4 + t * 7;
  const angle = arm * ((Math.PI * 2) / ARMS) + t * 3.6;
  const spread = 0.35 + t * 0.6;
  const ang = angle + (Math.random() - 0.5) * spread;
  const rad = radius + (Math.random() - 0.5) * spread;
  gp[i * 3] = Math.cos(ang) * rad;
  gp[i * 3 + 1] = (Math.random() - 0.5) * 0.5;
  gp[i * 3 + 2] = Math.sin(ang) * rad;

  const col = Math.random() < 0.5 ? cA : Math.random() < 0.6 ? cB : cC;
  gc[i * 3] = col.r;
  gc[i * 3 + 1] = col.g;
  gc[i * 3 + 2] = col.b;
}
const galGeo = new THREE.BufferGeometry();
galGeo.setAttribute("position", new THREE.BufferAttribute(gp, 3));
galGeo.setAttribute("color", new THREE.BufferAttribute(gc, 3));
const galaxy = new THREE.Points(
  galGeo,
  new THREE.PointsMaterial({
    size: 0.045,
    vertexColors: true,
    map: pointTex,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  })
);
galaxy.rotation.x = -1.15;
galaxy.rotation.z = 0.25;
galaxy.position.z = -1.5;
scene.add(galaxy);

/* ---------------- interaction ---------------- */
const pointer = { x: 0, y: 0 };
const target = { x: 0, y: 0 };

function onPointerMove(e) {
  const p = e.touches ? e.touches[0] : e;
  target.x = (p.clientX / innerWidth) * 2 - 1;
  target.y = (p.clientY / innerHeight) * 2 - 1;
}
window.addEventListener("pointermove", onPointerMove, { passive: true });
window.addEventListener("touchmove", onPointerMove, { passive: true });

/* ---------------- draggable 2D <-> 3D elements ---------------- */
const BADGE_Z = 1.25;
const BADGE_MARGIN = 10;
let heroRect = container.getBoundingClientRect();

const sharedRay = new THREE.Raycaster();
const sharedPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -BADGE_Z);
const sharedPoint = new THREE.Vector3();

const draggables = [];
let activeDrag = null;

function roundedRectShape(w, h, radius) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + radius, y);
  s.lineTo(x + w - radius, y);
  s.quadraticCurveTo(x + w, y, x + w, y + radius);
  s.lineTo(x + w, y + h - radius);
  s.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  s.lineTo(x + radius, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - radius);
  s.lineTo(x, y + radius);
  s.quadraticCurveTo(x, y, x + radius, y);
  return s;
}

function makePillUV(aspect) {
  const at = (v, i) =>
    new THREE.Vector2(
      (v[i * 3] + aspect / 2) / aspect,
      v[i * 3 + 1] + 0.5
    );
  return {
    generateTopUV(geometry, vertices, a, b, c) {
      return [at(vertices, a), at(vertices, b), at(vertices, c)];
    },
    generateSideWallUV(geometry, vertices, a, b, c, d) {
      return [at(vertices, a), at(vertices, b), at(vertices, c), at(vertices, d)];
    },
  };
}

function drawPillTexture(el, aspect) {
  const H = 256;
  const W = Math.round(H * aspect);
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d");
  const pad = 5;
  const r = (H - pad * 2) / 2;

  ctx.beginPath();
  if (ctx.roundRect) {
    ctx.roundRect(pad, pad, W - pad * 2, H - pad * 2, r);
  } else {
    ctx.rect(pad, pad, W - pad * 2, H - pad * 2);
  }
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#143749");
  bg.addColorStop(1, "#07121a");
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = "rgba(120,220,255,0.5)";
  ctx.stroke();

  const dx = W - 70;
  const dy = H / 2;
  const gl = ctx.createRadialGradient(dx, dy, 0, dx, dy, 36);
  gl.addColorStop(0, "rgba(80,245,255,0.95)");
  gl.addColorStop(1, "rgba(34,230,255,0)");
  ctx.fillStyle = gl;
  ctx.beginPath();
  ctx.arc(dx, dy, 36, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#22e6ff";
  ctx.beginPath();
  ctx.arc(dx, dy, 9, 0, Math.PI * 2);
  ctx.fill();

  const label = (el.dataset.label || el.textContent || "").trim();
  const latin = /[A-Za-z]/.test(label);
  ctx.fillStyle = "#d8f4ff";
  ctx.direction = "rtl";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `${latin ? 700 : 600} ${Math.round(H * (latin ? 0.3 : 0.4))}px Vazirmatn, system-ui, sans-serif`;
  if (latin && "letterSpacing" in ctx) ctx.letterSpacing = `${Math.round(H * 0.07)}px`;
  ctx.fillText(label, (W - 70) / 2, H / 2 + 5);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

function drawTextTexture(el) {
  const rect = el.getBoundingClientRect();
  const cs = getComputedStyle(el);
  const text = (el.dataset.text || el.textContent || "").trim();
  const W = Math.max(4, Math.round(rect.width));
  const H = Math.max(4, Math.round(rect.height));
  const dpr = Math.min(3, Math.max(2, window.devicePixelRatio || 1));
  const c = document.createElement("canvas");
  c.width = Math.round(W * dpr);
  c.height = Math.round(H * dpr);
  const ctx = c.getContext("2d");
  ctx.scale(dpr, dpr);

  const grad = ctx.createLinearGradient(0, 0, 0, H);
  let stops = [
    [0, "#ffffff"],
    [0.55, "#bfefff"],
    [1, "#22e6ff"],
  ];
  if (el.classList.contains("headline-line")) {
    const sibs = el.parentElement.querySelectorAll(".headline-line");
    const idx = Array.prototype.indexOf.call(sibs, el);
    if (idx === 0) {
      stops = [
        [0, "#ffffff"],
        [1, "#c5f0ff"],
      ];
    } else if (idx === 1) {
      stops = [
        [0, "#c5f0ff"],
        [0.12, "#bfefff"],
        [1, "#22e6ff"],
      ];
    }
  }
  for (const [p, col] of stops) grad.addColorStop(p, col);
  ctx.fillStyle = grad;
  ctx.direction = "rtl";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `${cs.fontWeight} ${parseFloat(cs.fontSize)}px ${cs.fontFamily}`;
  ctx.fillText(text, W / 2, H / 2 + H * 0.02);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return tex;
}

function createDraggable(el, kind, zOffset) {
  const d = {
    el,
    kind,
    base: el.getBoundingClientRect(),
    dx: 0,
    dy: 0,
    active: false,
    dragging: false,
    velX: 0,
    velY: 0,
    lastX: 0,
    lastY: 0,
    startX: 0,
    startY: 0,
    startDx: 0,
    startDy: 0,
    zOffset: zOffset || 0,
    phase: Math.random() * Math.PI * 2,
  };

  const group = new THREE.Group();
  group.visible = false;
  group.renderOrder = 20;
  scene.add(group);
  d.group = group;

  if (kind === "pill") {
    const aspect = Math.max(1.8, d.base.width / d.base.height || 2.6);
    let tex = drawPillTexture(el, aspect);
    const frontMat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
    const sideMat = new THREE.MeshStandardMaterial({
      color: 0x0a2634,
      metalness: 0.95,
      roughness: 0.3,
      emissive: 0x0a4a5c,
      emissiveIntensity: 0.7,
    });
    const geo = new THREE.ExtrudeGeometry(roundedRectShape(aspect, 1, 0.44), {
      depth: 0.22,
      bevelEnabled: true,
      bevelThickness: 0.035,
      bevelSize: 0.035,
      bevelSegments: 2,
      curveSegments: 18,
      UVGenerator: makePillUV(aspect),
    });
    geo.center();

    const obj = new THREE.Group();
    obj.add(new THREE.Mesh(geo, [frontMat, sideMat]));
    obj.add(
      new THREE.LineSegments(
        new THREE.EdgesGeometry(geo, 25),
        new THREE.LineBasicMaterial({
          color: 0x54f0ff,
          transparent: true,
          opacity: 0.5,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      )
    );
    group.add(obj);

    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0x22e6ff,
        blending: THREE.AdditiveBlending,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      })
    );
    glow.position.z = -0.05;
    group.add(glow);
    d.glow = glow;

    d.setSize = (w, h) => {
      obj.scale.setScalar(h);
      glow.scale.set(w * 1.6, h * 2.2, 1);
    };
    d.rebuild = () => {
      const nt = drawPillTexture(el, aspect);
      frontMat.map.dispose();
      frontMat.map = nt;
      frontMat.needsUpdate = true;
    };
  } else {
    const geo = new THREE.PlaneGeometry(1, 1);
    const N = 13;
    let tex = drawTextTexture(el);
    const layers = [];
    for (let i = 0; i < N; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      });
      mat.color.setScalar(1 - (i / (N - 1)) * 0.62);
      const m = new THREE.Mesh(geo, mat);
      m.renderOrder = 20;
      layers.push(m);
      group.add(m);
    }
    d.layers = layers;
    d.setSize = (w, h) => {
      const depth = Math.max(0.02, h * 0.18);
      layers.forEach((m, i) => {
        m.scale.set(w, h, 1);
        m.position.z = depth * 0.5 - (i / (N - 1)) * depth;
      });
    };
    d.rebuild = () => {
      const nt = drawTextTexture(el);
      const old = tex;
      tex = nt;
      for (const m of layers) {
        m.material.map = nt;
        m.material.needsUpdate = true;
      }
      if (old) old.dispose();
    };
  }

  el.addEventListener("pointerdown", (e) => startDrag(d, e));
  draggables.push(d);
  return d;
}

function measureDraggable(d) {
  const prev = d.el.style.transform;
  d.el.style.transform = "none";
  d.base = d.el.getBoundingClientRect();
  d.el.style.transform = prev;
}

function applyOffset(d, x, y) {
  const minX = BADGE_MARGIN - d.base.left;
  const maxX = innerWidth - BADGE_MARGIN - d.base.right;
  const minY = BADGE_MARGIN - d.base.top;
  const maxY = innerHeight - BADGE_MARGIN - d.base.bottom;
  d.dx = Math.max(minX, Math.min(maxX, x));
  d.dy = Math.max(minY, Math.min(maxY, y));
  d.el.style.transform = `translate(${d.dx}px, ${d.dy}px)`;
}

function refreshBadgeLayout() {
  heroRect = container.getBoundingClientRect();
  for (const d of draggables) {
    measureDraggable(d);
    applyOffset(d, d.dx, d.dy);
  }
}

function draggableCenter(d) {
  return {
    x: d.base.left + d.base.width / 2 + d.dx,
    y: d.base.top + d.base.height / 2 + d.dy,
  };
}

function setDraggableActive(d, on) {
  if (on === d.active) return;
  d.active = on;
  d.el.classList.toggle("is-3d", on);
  d.group.visible = on;
}

function syncDraggable3D(d) {
  const c = draggableCenter(d);
  const r = heroRect;
  if (!r.width || !r.height) return;
  const ndcX = ((c.x - r.left) / r.width) * 2 - 1;
  const ndcY = -((c.y - r.top) / r.height) * 2 + 1;
  sharedRay.setFromCamera({ x: ndcX, y: ndcY }, camera);
  if (!sharedRay.ray.intersectPlane(sharedPlane, sharedPoint)) return;

  d.group.position.copy(sharedPoint);
  d.group.position.z = BADGE_Z + d.zOffset;

  const dist = Math.abs(camera.position.z - BADGE_Z);
  const visH = 2 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const worldPerPx = visH / r.height;
  d.setSize(d.base.width * worldPerPx, d.base.height * worldPerPx);
}

function startDrag(d, e) {
  e.preventDefault();
  d.dragging = true;
  activeDrag = d;
  d.el.classList.add("dragging");
  measureDraggable(d);
  d.startX = e.clientX;
  d.startY = e.clientY;
  d.startDx = d.dx;
  d.startDy = d.dy;
  d.lastX = e.clientX;
  d.lastY = e.clientY;
  d.velX = 0;
  d.velY = 0;
  try {
    d.el.setPointerCapture(e.pointerId);
  } catch {}
}

window.addEventListener(
  "pointermove",
  (e) => {
    const d = activeDrag;
    if (!d) return;
    d.velX = e.clientX - d.lastX;
    d.velY = e.clientY - d.lastY;
    d.lastX = e.clientX;
    d.lastY = e.clientY;
    applyOffset(d, d.startDx + (e.clientX - d.startX), d.startDy + (e.clientY - d.startY));
  },
  { passive: false }
);

function endDrag(e) {
  if (!activeDrag) return;
  activeDrag.dragging = false;
  activeDrag.el.classList.remove("dragging");
  try {
    activeDrag.el.releasePointerCapture(e.pointerId);
  } catch {}
  activeDrag = null;
}
window.addEventListener("pointerup", endDrag);
window.addEventListener("pointercancel", endDrag);

const draggableEls = [
  document.getElementById("brandBadge"),
  document.getElementById("soonBadge"),
  ...document.querySelectorAll(".headline-line"),
];
draggableEls.forEach((el, i) => {
  if (!el) return;
  createDraggable(el, el.dataset.kind || "text", i * 0.004);
});

for (const d of draggables) applyOffset(d, 0, 0);

if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(() => {
    for (const d of draggables) d.rebuild();
    refreshBadgeLayout();
  });
}
setTimeout(refreshBadgeLayout, 1100);

/* ---------------- resize ---------------- */
function sizeRenderer() {
  const w = container.clientWidth;
  const h = container.clientHeight;
  if (!w || !h) return;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
}

function onResize() {
  baseZ = container.clientWidth < 700 ? 9.2 : 7.9;
  sizeRenderer();
  refreshBadgeLayout();
}
window.addEventListener("resize", onResize);
onResize();

if ("ResizeObserver" in window) {
  new ResizeObserver(() => {
    sizeRenderer();
    refreshBadgeLayout();
  }).observe(container);
}

/* ---------------- render loop ---------------- */
const clock = new THREE.Clock();
const easeOut = (x) => 1 - Math.pow(1 - x, 3);

function animate() {
  const t = clock.getElapsedTime();
  const speed = prefersReduced ? 0.25 : 1;

  /* intro: dolly in + scale up */
  const intro = prefersReduced ? 1 : easeOut(Math.min(1, t / 1.8));
  camera.position.z = baseZ + (1 - intro) * 3.2;
  const appear = 0.82 + intro * 0.18;

  pointer.x += (target.x - pointer.x) * 0.05;
  pointer.y += (target.y - pointer.y) * 0.05;

  /* gear + logo */
  gear.rotation.z = t * 0.18 * speed;
  gearEdges.rotation.z = gear.rotation.z;
  gear.rotation.x = 0.12 + Math.sin(t * 0.5 * speed) * 0.05;
  gearEdges.rotation.x = gear.rotation.x;

  logoGroup.scale.setScalar(appear);
  logoGroup.rotation.y = Math.sin(t * 0.4 * speed) * 0.16 + pointer.x * 0.14;
  logoGroup.rotation.x = -pointer.y * 0.12 + Math.sin(t * 0.6 * speed) * 0.04;
  logoGroup.position.y = Math.sin(t * 0.9 * speed) * 0.08;

  spinner.rotation.z = t * 0.16 * speed;
  halo.rotation.z = -t * 0.5 * speed;

  /* rings */
  orbitA.rotation.z = t * 0.3 * speed;
  orbitB.rotation.z = -t * 0.2 * speed;
  orbitC.rotation.z = t * 0.14 * speed;

  shell.rotation.y = t * 0.06 * speed;
  shell.rotation.x = t * 0.04 * speed;

  /* shards orbit */
  for (const s of shards) {
    const d = s.userData;
    const a = d.a + t * d.speed * speed;
    const x = Math.cos(a) * d.ring;
    const z = Math.sin(a) * d.ring * 0.6;
    const y = d.yOff + Math.sin(a * 1.5 + d.tilt) * 0.5;
    s.position.set(x, y, z);
    s.rotation.x = t * d.spin * speed;
    s.rotation.y = t * d.spin * 0.7 * speed;
  }

  /* particles */
  stars.rotation.y = t * 0.02 * speed;
  stars.rotation.x = t * 0.012 * speed;
  galaxy.rotation.y = t * 0.09 * speed;

  glow.position.x = -pointer.x * 0.25;
  glow.position.y = -pointer.y * 0.25;

  camera.position.x += (pointer.x * 0.55 - camera.position.x) * 0.035;
  camera.position.y += (-pointer.y * 0.55 - camera.position.y) * 0.035;
  camera.lookAt(0, -0.4, 0);

  /* draggable elements: 2D in the page, 3D inside the scene area */
  for (const d of draggables) {
    const bc = draggableCenter(d);
    const insideHero =
      bc.x > heroRect.left &&
      bc.x < heroRect.right &&
      bc.y > heroRect.top &&
      bc.y < heroRect.bottom;
    setDraggableActive(d, insideHero);
    if (d.active) syncDraggable3D(d);

    d.velX *= 0.88;
    d.velY *= 0.88;
    const targetRX =
      THREE.MathUtils.clamp(-d.velY * 0.012, -0.5, 0.5) +
      Math.sin(t * 1.4 + d.phase) * 0.1;
    const targetRY =
      THREE.MathUtils.clamp(d.velX * 0.012, -0.6, 0.6) +
      Math.cos(t * 0.9 + d.phase) * 0.22;
    d.group.rotation.x += (targetRX - d.group.rotation.x) * 0.15;
    d.group.rotation.y += (targetRY - d.group.rotation.y) * 0.15;
    d.group.rotation.z = Math.sin(t * 1.6 + d.phase) * 0.02;
  }

  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

animate();
