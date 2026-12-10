import { useEffect, useRef } from "react";
import * as THREE from "three";

/* 3D coffee cup with steam — drag to spin, gentle idle motion.
   Port of the hero scene from the static build. */
export default function Scene3D() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.set(0, 2.1, 6.4);
    camera.lookAt(0, 0.6, 0);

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
    const espresso = new THREE.MeshStandardMaterial({ color: 0x4a2c17, roughness: 0.15 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xc97b2d, roughness: 0.25, metalness: 0.65 });

    const cup = new THREE.Group();

    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      pts.push(new THREE.Vector2(0.78 + Math.sin(t * Math.PI * 0.5) * 0.22, t * 1.15));
    }
    pts.push(new THREE.Vector2(1.0, 1.16));
    const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 48), ceramic);
    body.castShadow = true;
    cup.add(body);

    const surface = new THREE.Mesh(new THREE.CircleGeometry(0.95, 40), espresso);
    surface.rotation.x = -Math.PI / 2;
    surface.position.y = 1.02;
    cup.add(surface);

    const art = new THREE.Mesh(
      new THREE.CircleGeometry(0.34, 32),
      new THREE.MeshStandardMaterial({ color: 0xe8d3b3, roughness: 0.4 })
    );
    art.rotation.x = -Math.PI / 2;
    art.position.set(0, 1.025, 0.18);
    art.scale.set(0.8, 1, 1);
    cup.add(art);

    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.11, 18, 40, Math.PI * 1.25), ceramic);
    handle.position.set(1.08, 0.62, 0);
    handle.rotation.z = Math.PI * 0.62;
    handle.castShadow = true;
    cup.add(handle);

    const saucerPts: THREE.Vector2[] = [];
    for (let i = 0; i <= 18; i++) {
      const t = i / 18;
      saucerPts.push(new THREE.Vector2(0.6 + t * 1.35, 0.045 * Math.pow(t, 2)));
    }
    const saucer = new THREE.Mesh(new THREE.LatheGeometry(saucerPts, 48), ceramic);
    saucer.position.y = -0.02;
    saucer.receiveShadow = true;
    saucer.castShadow = true;
    cup.add(saucer);

    const rimRing = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.022, 12, 64), gold);
    rimRing.rotation.x = Math.PI / 2;
    rimRing.position.y = 1.16;
    cup.add(rimRing);

    cup.position.y = 0.4;
    scene.add(cup);

    const steamCount = 90;
    const steamGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(steamCount * 3);
    const seeds = Array.from({ length: steamCount }, () => Math.random());
    steamGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const steamMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.09, transparent: true, opacity: 0.4, depthWrite: false });
    const steam = new THREE.Points(steamGeo, steamMat);
    scene.add(steam);

    const ground = new THREE.Mesh(new THREE.CircleGeometry(4, 48), new THREE.ShadowMaterial({ opacity: 0.14 }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.05;
    ground.receiveShadow = true;
    scene.add(ground);

    let targetRotY = 0, rotY = 0, dragging = false, lastX = 0, autoSpin = true, baseZ = 0;
    const onDown = (x: number) => { dragging = true; lastX = x; autoSpin = false; };
    const onMove = (x: number) => { if (dragging) { targetRotY += (x - lastX) * 0.012; lastX = x; } };
    const onUp = () => { dragging = false; window.setTimeout(() => (autoSpin = true), 2200); };

    const pDown = (e: PointerEvent) => onDown(e.clientX);
    const pMove = (e: PointerEvent) => onMove(e.clientX);
    const tDown = (e: TouchEvent) => onDown(e.touches[0].clientX);
    const tMove = (e: TouchEvent) => onMove(e.touches[0].clientX);
    canvas.addEventListener("pointerdown", pDown);
    window.addEventListener("pointermove", pMove);
    window.addEventListener("pointerup", onUp);
    canvas.addEventListener("touchstart", tDown, { passive: true });
    canvas.addEventListener("touchmove", tMove, { passive: true });
    canvas.addEventListener("touchend", onUp);

    function layout() {
      const w = canvas!.clientWidth, h = canvas!.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      const wide = window.innerWidth >= 768;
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
    window.addEventListener("resize", layout);

    const clock = new THREE.Clock();
    let raf = 0;
    function animate() {
      raf = requestAnimationFrame(animate);
      const dt = clock.getDelta();
      const t = clock.elapsedTime;
      if (autoSpin && !dragging) targetRotY += dt * 0.35;
      rotY += (targetRotY - rotY) * 0.08;
      cup.rotation.y = rotY;
      cup.position.z = baseZ + Math.sin(t * 0.9) * 0.08;
      cup.rotation.z = Math.sin(t * 0.7) * 0.02;
      const pos = steamGeo.attributes.position.array as Float32Array;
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

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", layout);
      canvas.removeEventListener("pointerdown", pDown);
      window.removeEventListener("pointermove", pMove);
      window.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("touchstart", tDown);
      canvas.removeEventListener("touchmove", tMove);
      canvas.removeEventListener("touchend", onUp);
      renderer.dispose();
    };
  }, []);

  return <canvas id="scene3d" ref={ref} aria-hidden="true" />;
}
