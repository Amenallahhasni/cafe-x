/* ============================================================
   PROJECT Café — interactions + 3D hero (Three.js)
   ============================================================ */

/* ---------- Nav ---------- */
const nav = document.getElementById("nav");
const navToggle = document.getElementById("navToggle");
const navLinks = document.getElementById("navLinks");

navToggle.addEventListener("click", () => {
  const open = navLinks.classList.toggle("open");
  navToggle.classList.toggle("open", open);
  navToggle.setAttribute("aria-expanded", String(open));
});
navLinks.querySelectorAll("a").forEach((a) =>
  a.addEventListener("click", () => {
    navLinks.classList.remove("open");
    navToggle.classList.remove("open");
  })
);
addEventListener("scroll", () => nav.classList.toggle("scrolled", scrollY > 10), { passive: true });

/* ---------- Scroll reveal ---------- */
const io = new IntersectionObserver(
  (entries) => entries.forEach((e) => e.isIntersecting && e.target.classList.add("in")),
  { threshold: 0.12 }
);
document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

/* ---------- Animated counters ---------- */
const counterIO = new IntersectionObserver(
  (entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    counterIO.unobserve(e.target);
    const target = +e.target.dataset.count;
    const t0 = performance.now();
    const tick = (t) => {
      const p = Math.min((t - t0) / 1200, 1);
      e.target.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }),
  { threshold: 0.6 }
);
document.querySelectorAll("[data-count]").forEach((el) => counterIO.observe(el));

/* ---------- Menu data (master copy — edit here) ---------- */
const MENU = {
  coffee: [
    { e: "☕", n: "Signature Espresso", d: "In-house blend, cocoa & toasted hazelnut", p: "3.5" },
    { e: "🥛", n: "Velvet Flat White", d: "Double shot, silk-steamed milk", p: "4.2" },
    { e: "🍯", n: "Honey Caramel Latte", d: "House caramel, raw honey, sea salt", p: "4.8" },
    { e: "❄️", n: "Cold Brew Tonic", d: "18-hr steep, citrus tonic, rosemary", p: "5.0" },
    { e: "🌰", n: "Pour Over — Single Origin", d: "Rotating farm, tasting notes on the board", p: "5.5" },
    { e: "🍫", n: "Mocha Project", d: "70% dark chocolate, espresso, cream cloud", p: "5.2" },
  ],
  brunch: [
    { e: "🍳", n: "Sunrise Eggs", d: "Soft scrambled, sourdough, herb butter", p: "9.5" },
    { e: "🥑", n: "Green Toast", d: "Smashed avocado, feta, chili crunch", p: "10.0" },
    { e: "🥞", n: "Buttermilk Stack", d: "Whipped honey butter, maple, pecans", p: "9.0" },
    { e: "🥗", n: "Garden Bowl", d: "Quinoa, roast pumpkin, tahini drizzle", p: "11.0" },
    { e: "🥪", n: "Café Club", d: "Sourdough, grilled chicken, aioli, tomato", p: "10.5" },
    { e: "🧀", n: "Croque Madame", d: "Gruyère, béchamel, fried egg", p: "11.5" },
  ],
  dessert: [
    { e: "🍰", n: "Burnt Basque Cheesecake", d: "Caramelised top, molten centre", p: "6.5" },
    { e: "🥐", n: "Morning Croissant", d: "72-hr lamination, baked at dawn", p: "3.8" },
    { e: "🍫", n: "Chocolate Fondant", d: "Warm centre, vanilla bean gelato", p: "7.0" },
    { e: "🍋", n: "Lemon Olive Oil Cake", d: "Whipped mascarpone, lemon zest", p: "6.0" },
    { e: "🍪", n: "Sea Salt Cookies", d: "Brown butter, dark chocolate chunks", p: "3.5" },
    { e: "🍨", n: "Affogato", d: "Vanilla gelato drowned in espresso", p: "5.5" },
  ],
};

const grid = document.getElementById("menuGrid");
function renderMenu(key) {
  grid.innerHTML = MENU[key]
    .map(
      (m, i) => `
    <article class="menu-item" style="animation-delay:${i * 60}ms">
      <div class="menu-emoji">${m.e}</div>
      <div><h3>${m.n}</h3><p>${m.d}</p></div>
      <div class="price">${m.p}</div>
    </article>`
    )
    .join("");
}
document.querySelectorAll(".tab").forEach((tab) =>
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");
    renderMenu(tab.dataset.tab);
  })
);
renderMenu("coffee");

/* ---------- Reservation (front-end demo) ---------- */
document.getElementById("reserveForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = new FormData(e.target).get("name") || "friend";
  document.getElementById("formNote").textContent =
    `Thank you, ${name}! Your table request is noted — we'll confirm shortly.`;
  e.target.reset();
});

/* ============================================================
   3D Hero — coffee cup with steam particles, drag to spin
   ============================================================ */
(function initScene() {
  const canvas = document.getElementById("scene3d");
  if (!window.THREE || !canvas) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0, 2.1, 6.4);
  camera.lookAt(0, 0.6, 0);

  /* Warm studio lighting */
  scene.add(new THREE.AmbientLight(0xffe9d2, 0.75));
  const key = new THREE.DirectionalLight(0xffffff, 1.15);
  key.position.set(4, 7, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xc97b2d, 0.55);
  rim.position.set(-6, 3, -4);
  scene.add(rim);

  const ceramic = new THREE.MeshStandardMaterial({ color: 0xfaf3e6, roughness: 0.32, metalness: 0.05 });
  const espressoMat = new THREE.MeshStandardMaterial({ color: 0x4a2c17, roughness: 0.15 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xc97b2d, roughness: 0.25, metalness: 0.65 });

  const cup = new THREE.Group();

  /* Cup body — lathe profile */
  const pts = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    pts.push(new THREE.Vector2(0.78 + Math.sin(t * Math.PI * 0.5) * 0.22, t * 1.15));
  }
  pts.push(new THREE.Vector2(1.0, 1.16));
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 48), ceramic);
  body.castShadow = true;
  cup.add(body);

  /* Coffee surface */
  const surface = new THREE.Mesh(new THREE.CircleGeometry(0.95, 40), espressoMat);
  surface.rotation.x = -Math.PI / 2;
  surface.position.y = 1.02;
  cup.add(surface);

  /* Latte art heart */
  const art = new THREE.Mesh(
    new THREE.CircleGeometry(0.34, 32),
    new THREE.MeshStandardMaterial({ color: 0xe8d3b3, roughness: 0.4 })
  );
  art.rotation.x = -Math.PI / 2;
  art.position.set(0, 1.025, 0.18);
  art.scale.set(0.8, 1, 1);
  cup.add(art);

  /* Handle */
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.11, 18, 40, Math.PI * 1.25), ceramic);
  handle.position.set(1.08, 0.62, 0);
  handle.rotation.z = Math.PI * 0.62;
  handle.castShadow = true;
  cup.add(handle);

  /* Saucer */
  const saucerPts = [];
  for (let i = 0; i <= 18; i++) {
    const t = i / 18;
    saucerPts.push(new THREE.Vector2(0.6 + t * 1.35, 0.045 * Math.pow(t, 2)));
  }
  const saucer = new THREE.Mesh(new THREE.LatheGeometry(saucerPts, 48), ceramic);
  saucer.position.y = -0.02;
  saucer.receiveShadow = true;
  saucer.castShadow = true;
  cup.add(saucer);

  /* Gold rim */
  const rimRing = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.022, 12, 64), gold);
  rimRing.rotation.x = Math.PI / 2;
  rimRing.position.y = 1.16;
  cup.add(rimRing);

  cup.position.y = 0.4;
  scene.add(cup);

  /* Steam particles */
  const steamCount = 90;
  const steamGeo = new THREE.BufferGeometry();
  const positions = new Float32Array(steamCount * 3);
  const seeds = [];
  for (let i = 0; i < steamCount; i++) seeds.push(Math.random());
  steamGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const steamMat = new THREE.PointsMaterial({
    color: 0xffffff, size: 0.09, transparent: true, opacity: 0.4,
    depthWrite: false,
  });
  const steam = new THREE.Points(steamGeo, steamMat);
  scene.add(steam);

  /* Ground shadow catcher */
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(4, 48),
    new THREE.ShadowMaterial({ opacity: 0.14 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.05;
  ground.receiveShadow = true;
  scene.add(ground);

  /* Interaction: drag to spin + gentle idle motion */
  let targetRotY = 0, rotY = 0, dragging = false, lastX = 0, autoSpin = true;
  const onDown = (x) => { dragging = true; lastX = x; autoSpin = false; };
  const onMove = (x) => { if (dragging) { targetRotY += (x - lastX) * 0.012; lastX = x; } };
  const onUp = () => { dragging = false; setTimeout(() => (autoSpin = true), 2200); };

  canvas.addEventListener("pointerdown", (e) => onDown(e.clientX));
  addEventListener("pointermove", (e) => onMove(e.clientX));
  addEventListener("pointerup", onUp);
  canvas.addEventListener("touchstart", (e) => onDown(e.touches[0].clientX), { passive: true });
  canvas.addEventListener("touchmove", (e) => onMove(e.touches[0].clientX), { passive: true });
  canvas.addEventListener("touchend", onUp);

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  addEventListener("resize", resize);

  /* Position cup upper-right on wide screens, upper-center on mobile */
  let baseZ = 0;
  function layout() {
    const wide = innerWidth >= 768;
    if (wide) {
      cup.position.set(2.1, 1.35, 0);
      cup.scale.setScalar(1);
      baseZ = 0;
    } else {
      cup.position.set(0, 1.6, -3.4);
      cup.scale.setScalar(0.62);
      baseZ = -3.4;
    }
    steam.position.x = cup.position.x;
    steam.position.y = cup.position.y + 1.2;
  }
  layout();
  addEventListener("resize", layout);

  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    const dt = clock.getDelta();
    const t = clock.elapsedTime;

    if (autoSpin && !dragging) targetRotY += dt * 0.35;
    rotY += (targetRotY - rotY) * 0.08;
    cup.rotation.y = rotY;
    cup.position.z = baseZ + Math.sin(t * 0.9) * 0.08;
    cup.rotation.z = Math.sin(t * 0.7) * 0.02;

    /* Steam rises, wobbles, fades */
    const pos = steamGeo.attributes.position.array;
    for (let i = 0; i < steamCount; i++) {
      const s = seeds[i];
      const life = (t * 0.35 + s) % 1;
      pos[i * 3] = Math.sin(life * 6 + s * 20) * 0.3 * life + cup.position.x;
      pos[i * 3 + 1] = life * 1.9 + cup.position.y + 1.2;
      pos[i * 3 + 2] = Math.cos(life * 4 + s * 12) * 0.22 * life;
    }
    steamGeo.attributes.position.needsUpdate = true;
    steamMat.opacity = 0.42 - Math.sin(t) * 0.1;

    renderer.render(scene, camera);
  }
  animate();
})();
