import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { stops } from "../data";
import { colors, cube, ease, many, mats, mix, place, print, seeded } from "./kit";
import { makePart, processor, type Part } from "./parts";

const GAP = 24, WIDTH = 44;
type P = [number, number]; // x, z

/** Where each stop sits, and the trace between them, which only ever turns by 45 degrees. */
const spots: P[] = [[0, 0], ...stops.map((_, i): P => [i % 2 ? 5 : -5, -(i + 1) * GAP]), [0, -(stops.length + 1) * GAP]];
const line: P[] = [], reach: number[] = [];
spots.forEach(([x, z], i) => {
  line.push([x, z]); const next = spots[i + 1]; if (!next) return;
  const dx = next[0] - x, turn = z - (GAP - Math.abs(dx)) / 2;
  line.push([x, turn], [next[0], turn - Math.abs(dx)]);
});
const along: number[] = [0]; for (let i = 1; i < line.length; i++) along.push(along[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
spots.forEach((_, i) => reach.push(along[i * 3]));
function at(d: number, out: THREE.Vector3) {
  let i = 1; while (i < along.length - 1 && along[i] < d) i++;
  const k = THREE.MathUtils.clamp((d - along[i - 1]) / (along[i] - along[i - 1]), 0, 1);
  return out.set(mix(line[i - 1][0], line[i][0], k), 0, mix(line[i - 1][1], line[i][1], k));
}

/** Collects flat strips of copper into one mesh. */
class Copper {
  pos: number[] = []; dist: number[] = []; lane: number[] = []; index: number[] = [];
  add(pts: P[], offset: number, width: number, lane: number, from = 0, scale = 1) {
    let d = from; const base = this.pos.length / 3;
    pts.forEach((p, i) => {
      const a = pts[i - 1] ?? p, b = pts[i + 1] ?? p, n1 = norm(a, p), n2 = norm(p, b), A = n1 ?? n2!, B = n2 ?? n1!;
      let nx = A[0] + B[0], nz = A[1] + B[1]; const l = Math.hypot(nx, nz); nx /= l; nz /= l; const m = 1 / (nx * A[0] + nz * A[1]);
      if (i) d += Math.hypot(p[0] - a[0], p[1] - a[1]) * scale;
      for (const s of [offset - width / 2, offset + width / 2]) { this.pos.push(p[0] + nx * s * m, 0, p[1] + nz * s * m); this.dist.push(d); this.lane.push(lane); }
      if (i) { const k = base + i * 2; this.index.push(k - 2, k, k - 1, k - 1, k, k + 1); }
    });
  }
  mesh(mat: THREE.Material, y: number) {
    const g = new THREE.BufferGeometry(), n = this.pos.length / 3;
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    g.setAttribute("aDist", new THREE.Float32BufferAttribute(this.dist, 1)); g.setAttribute("aLane", new THREE.Float32BufferAttribute(this.lane, 1)); g.setIndex(this.index);
    const m = new THREE.Mesh(g, mat); m.position.y = y; m.receiveShadow = true; m.frustumCulled = false; return m;
  }
}
const norm = (a: P, b: P): P | null => { const x = b[0] - a[0], z = b[1] - a[1], l = Math.hypot(x, z); return l ? [z / l, -x / l] : null; };

export async function start(canvas: HTMLCanvasElement) {
  await Promise.all([document.fonts.load('600 20px "Chakra Petch"', "Thai Hồ chào"), document.fonts.ready]);
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const small = Math.min(innerWidth, innerHeight) < 600;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance", failIfMajorPerformanceCaveat: true });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = !small; renderer.shadowMap.type = THREE.PCFShadowMap;
  let sharp = Math.min(devicePixelRatio, small ? 1.5 : 1.75);

  const scene = new THREE.Scene(), lit = new THREE.Color(0x1b0d3d), unlit = new THREE.Color(0x0b0520), air = lit.clone();
  scene.background = air; scene.fog = new THREE.Fog(air, 26, 74);
  const studio = new THREE.PMREMGenerator(renderer); scene.environment = studio.fromScene(new RoomEnvironment(), 0.04).texture; studio.dispose();
  const sun = new THREE.DirectionalLight(0xfff0da, 2.6); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); sun.shadow.radius = 5; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 60 }); scene.add(sun, sun.target);
  const spark = new THREE.PointLight(colors.signal, 0, 16, 1.6); scene.add(spark);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.5, 120);

  // The board itself.
  const end = spots.at(-1)![1] - 5.4, length = 22 - end;
  const slab = new THREE.Mesh(new THREE.BoxGeometry(WIDTH, 0.7, length), new THREE.MeshPhysicalMaterial({ color: colors.mask, roughness: 0.5, metalness: 0.05, clearcoat: 0.6, clearcoatRoughness: 0.35 }));
  slab.position.set(0, -0.35, 22 - length / 2); slab.receiveShadow = true; scene.add(slab);

  // The signal runs through every gold trace; `head` is how far it has got.
  const u = { head: { value: -6 }, time: { value: 0 }, wave: { value: new THREE.Vector3(0, 0, -99) }, dark: { value: 0 } };
  const goldTrace = new THREE.MeshStandardMaterial({ color: colors.gold, metalness: 1, roughness: 0.3 });
  goldTrace.onBeforeCompile = (s) => {
    s.uniforms.uHead = u.head; s.uniforms.uTime = u.time; s.uniforms.uDark = u.dark;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float aDist; attribute float aLane; varying float vDist; varying float vLane;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvDist = aDist; vLane = aLane;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uHead; uniform float uTime; uniform float uDark; varying float vDist; varying float vLane;")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        float on = 1.0 - smoothstep(uHead - 1.5, uHead, vDist + sin(vLane * 2.3) * 0.7);
        float packet = pow(fract(vDist * 0.055 - uTime * (0.26 + 0.05 * sin(vLane * 3.1)) + vLane * 0.37), 26.0);
        float front = exp(-abs(vDist - uHead + 0.8) * 0.9);
        diffuseColor.rgb *= mix(0.45, 1.0, on);
        totalEmissiveRadiance += vec3(0.19, 0.91, 0.74) * (packet * on * 3.2 + front * 1.6) + vec3(0.87, 0.5, 0.09) * on * (0.05 + uDark * 0.35);`);
  };
  const gold = new Copper(), under = new Copper(), rnd = seeded(77);
  for (let i = -4; i <= 4; i++) gold.add(line, i * 0.42, 0.17, i + 4);
  for (let side = 0; side < 4; side++) for (let i = 0; i < 9; i++) { // traces leaving the processor
    const o = (i - 4) * 0.5, bend = 5 + (4 - Math.abs(i - 4)) * 0.6, out = 9 + rnd() * 9, k = i < 4 ? -1 : 1, jog = 1.5 + Math.abs(i - 4) * 0.9;
    const pts: P[] = [[o, 3.3], [o, bend], [o + k * jog, bend + jog], [o + k * jog, bend + jog + out]], turned = pts.map(([x, z]): P => (side === 0 ? [x, z] : side === 1 ? [z, -x] : side === 2 ? [-z, x] : [-x, -z]));
    if (side === 3) continue; // the main bundle leaves this way
    gold.add(turned.map(([x, z]): P => [THREE.MathUtils.clamp(x, -21, 21), Math.min(z, 21)]), 0, 0.15, i + side * 9, 0, 0.3);
  }
  scene.add(gold.mesh(goldTrace, 0.022));

  // Quieter copper under the coating, and small parts scattered where nothing else sits.
  const clear = (x: number, z: number, r: number) => { const i = THREE.MathUtils.clamp(Math.round(-z / GAP), 0, spots.length - 1), [sx, sz] = spots[i]; if (Math.hypot(x - sx, z - sz) < 7.5 + r) return false;
    for (let k = 1; k < line.length; k++) { const [ax, az] = line[k - 1], [bx, bz] = line[k], dx = bx - ax, dz = bz - az, t = THREE.MathUtils.clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); if (Math.hypot(x - ax - dx * t, z - az - dz * t) < 2.2 + r) return false; } return true; };
  const vias: P[] = [];
  for (let i = 0; i < 230; i++) {
    let x = Math.round(rnd() * 80 - 40) / 2, z = Math.round((20 + rnd() * (end - 18)) * 2) / 2; const pts: P[] = [[x, z]]; const lanes = 1 + Math.floor(rnd() * 4);
    for (let s = 0; s < 4; s++) { const l = 1.5 + rnd() * 5, a = (s % 2 ? (rnd() < 0.5 ? 1 : -1) : 0) * Math.PI / 4; x = THREE.MathUtils.clamp(x + Math.sin(a) * l, -20.5, 20.5); z -= Math.cos(a) * l; pts.push([x, z]); }
    if (z < end + 2) continue; for (let k = 0; k < lanes; k++) under.add(pts, k * 0.32, 0.13, 0); vias.push(...[pts[0], pts[4]].filter(([a, b]) => clear(a, b, 0.2)));
  }
  scene.add(under.mesh(new THREE.MeshStandardMaterial({ color: 0x6a45b8, roughness: 0.4, metalness: 0.35 }), 0.008));
  const holes = many(new THREE.TorusGeometry(0.16, 0.065, 8, 20).rotateX(Math.PI / 2), mats.gold, vias.length); holes.castShadow = false; vias.forEach(([x, z], i) => place(holes, i, x, 0.02, z)); scene.add(holes);

  const waves = (m: THREE.MeshStandardMaterial) => { m.onBeforeCompile = (s) => { s.uniforms.uWave = u.wave; s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform vec3 uWave;").replace("#include <project_vertex>", `
    #ifdef USE_INSTANCING
      if (uWave.z >= 0.0) {
        float away = distance(instanceMatrix[3].xz, uWave.xy) - uWave.z * 16.0;
        transformed.y += exp(-away * away * 0.35) * 1.5 / length(instanceMatrix[1].xyz) * exp(-uWave.z * 1.3);
      }
    #endif
    #include <project_vertex>`); }; return m; };
  const bits: { x: number; z: number; turn: boolean; big: number }[] = [];
  for (let tries = 0; bits.length < (small ? 420 : 760) && tries < 9000; tries++) { const x = rnd() * 41 - 20.5, z = 21 + rnd() * (end - 23); if (clear(x, z, 0.6)) { const row = 1 + Math.floor(rnd() * 5), turn = rnd() < 0.5, big = 0.7 + rnd() * 0.7; for (let k = 0; k < row; k++) { const bx = x + (turn ? 0 : k * 0.75 * big), bz = z + (turn ? k * 0.75 * big : 0); if (Math.abs(bx) < 21 && bz < 21 && clear(bx, bz, 0.4)) bits.push({ x: bx, z: bz, turn, big }); } } }
  const bodies = many(cube(), waves(new THREE.MeshStandardMaterial({ roughness: 0.5 })), bits.length), ends = many(cube(), waves(new THREE.MeshStandardMaterial({ color: 0xdedbe8, metalness: 1, roughness: 0.35 })), bits.length);
  const tones = [0x17131f, 0x17131f, 0xc9a77a, 0x8f76c9].map((c) => new THREE.Color(c));
  bits.forEach((b, i) => { const r = b.turn ? 0 : Math.PI / 2; place(bodies, i, b.x, 0.14 * b.big, b.z, 0.72 * b.big, 0.27 * b.big, 0.42 * b.big, r); place(ends, i, b.x, 0.12 * b.big, b.z, 0.96 * b.big, 0.23 * b.big, 0.4 * b.big, r); bodies.setColorAt(i, tones[Math.floor(rnd() * 4)]); });
  scene.add(bodies, ends);
  const fingers = many(cube(), mats.gold, 30); for (let i = 0; i < 30; i++) place(fingers, i, (i - 14.5) * 0.6, 0.01, end + 1.7, 0.36, 0.06, 3.2); scene.add(fingers);

  const parts: Part[] = [processor(), ...stops.map((s) => makePart(s.part)), makePart("edge")], power = parts.map(() => 0);
  parts.forEach((p, i) => { p.group.position.set(spots[i][0], 0, spots[i][1]); scene.add(p.group); });
  stops.forEach((s, i) => { const l = print(s.label, 0.8, "#f6f1ff", 0.75), [x, z] = spots[i + 1]; l.position.set(x, 0.03, z + 4.9); scene.add(l); });

  const target = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: small ? 2 : 4 });
  const composer = new EffectComposer(renderer, target), bloom = new UnrealBloomPass(new THREE.Vector2(2, 2), 0.4, 0.5, 1);
  composer.addPass(new RenderPass(scene, camera)); composer.addPass(bloom); composer.addPass(new OutputPass());

  // Page position: 0 at the first section, 1 at the second, and so on.
  const sections = [...document.querySelectorAll<HTMLElement>("[data-stop]")]; let mids: number[] = [], w = 1, h = 1;
  const measure = () => { w = canvas.clientWidth; h = canvas.clientHeight; renderer.setPixelRatio(sharp); renderer.setSize(w, h, false); composer.setPixelRatio(sharp); composer.setSize(w, h); mids = sections.map((s) => s.offsetTop + s.offsetHeight / 2 - innerHeight / 2); mids[0] = 0; mids[mids.length - 1] = Math.min(mids.at(-1)!, document.documentElement.scrollHeight - innerHeight); };
  const progress = () => { const y = scrollY; let i = 0; while (i < mids.length - 2 && y > mids[i + 1]) i++; const f = THREE.MathUtils.clamp((y - mids[i]) / (mids[i + 1] - mids[i]), 0, 1); return i + ease((f - 0.18) / 0.64); };
  const side = (i: number) => (i === 0 ? 1 : i > stops.length ? 1 : stops[i - 1].side === "left" ? 1 : -1);

  const pos = new THREE.Vector3(), eye = new THREE.Vector3(), mouse = { x: 0, y: 0 }, lean = { x: 0, y: 0 };
  let now = -1, time = 0, dark = Number(document.documentElement.dataset.lights === "off"), boot = calm.matches ? 1 : 0;
  function frame(dt: number) {
    const still = calm.matches; dt = Math.min(dt, 0.1); if (!still) time += dt;
    const goal = still ? Math.round(progress()) : progress(); if (now < 0 || still) now = goal; else now = THREE.MathUtils.damp(now, goal, 4.2, dt);
    boot = still ? 1 : Math.min(1, boot + dt / 2.2);
    const off = Number(document.documentElement.dataset.lights === "off"); dark = still ? off : THREE.MathUtils.damp(dark, off, 5, dt);
    const i = Math.min(Math.floor(now), spots.length - 2), f = now - i, d = mix(reach[i], reach[i + 1], f), fly = Math.sin(f * Math.PI);
    u.time.value = time; u.dark.value = dark; u.head.value = Math.max(-6, mix(-8, d + 5, ease(boot))); if (u.wave.value.z >= 0) u.wave.value.z += dt;
    parts.forEach((p, k) => { const wake = still ? 1 : Number(now > k - 0.42 && (k > 0 || boot > 0.35)); power[k] = still ? 1 : THREE.MathUtils.damp(power[k], wake, 2, dt); p.group.visible = Math.abs(k - now) < 2.6; if (p.group.visible) p.update(still ? 10.5 : time, power[k] > 0.998 ? 1 : power[k]); });

    at(d, pos); const tall = w / h < 0.8, a = mix(side(i), side(i + 1), ease(f)), first = Math.max(0, 1 - now), last = Math.max(0, now - (spots.length - 2));
    lean.x = still ? 0 : THREE.MathUtils.damp(lean.x, mouse.x, 3, dt); lean.y = still ? 0 : THREE.MathUtils.damp(lean.y, mouse.y, 3, dt);
    const far = (tall ? 23 : 19) + fly * 5 + first * 1.5 + last * 5, yaw = -a * 0.42 + lean.x * 0.14 + first * 0.95 * (1 - f), pitch = 0.62 + fly * 0.16 - lean.y * 0.07 + first * 0.08;
    eye.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(far * (still ? 1 : mix(1.7, 1, ease(boot))));
    camera.position.copy(pos).add(eye); camera.lookAt(pos.x, 1, pos.z); camera.aspect = w / h;
    const sx = tall ? 0 : a * 0.235 * (1 - fly * 0.4), sy = tall ? -0.24 : -first * 0.12;
    camera.setViewOffset(w, h, -sx * w, -sy * h, w, h);
    sun.target.position.copy(pos); sun.position.set(pos.x - 9, 22, pos.z + 6); sun.intensity = mix(1.7, 0.04, dark); scene.environmentIntensity = mix(0.42, 0.05, dark);
    at(Math.max(0, u.head.value - 1), spark.position); spark.position.y = 2; spark.intensity = mix(9, 24, dark) * ease(boot);
    air.copy(lit).lerp(unlit, dark); scene.fog!.color.copy(air); bloom.strength = mix(0.22, 0.6, dark);
    composer.render(dt);
  }

  measure(); await renderer.compileAsync(scene, camera);
  let last = 0, slow = 0, count = 0, raf = 0;
  // On slower machines, draw fewer pixels. If that doesn't make it faster, something else is the limit, so put them back.
  let before = 0, sharper = sharp, settled = false;
  const tune = (each: number) => {
    if (settled) return;
    if (before && each > before * 0.9) { sharp = sharper; settled = true; measure(); return; }
    if (each > 0.024 && sharp > 0.8) { before = each; sharper = sharp; sharp = Math.max(0.75, sharp * 0.8); measure(); } else before = 0;
  };
  const loop = (ms: number) => { const dt = last ? (ms - last) / 1000 : 0.016; last = ms; frame(dt);
    if (dt < 0.2 && time > 3) { slow += dt; if (++count === 90) { tune(slow / 90); slow = count = 0; } }
    raf = requestAnimationFrame(loop); };
  const run = () => { cancelAnimationFrame(raf); last = 0; if (calm.matches) frame(0); else if (!document.hidden) raf = requestAnimationFrame(loop); };
  const redraw = () => { if (calm.matches) requestAnimationFrame(() => frame(0)); };
  new ResizeObserver(() => { measure(); redraw(); }).observe(document.body); addEventListener("resize", () => { measure(); redraw(); });
  addEventListener("scroll", redraw, { passive: true }); document.addEventListener("visibilitychange", run); calm.addEventListener("change", run);
  new MutationObserver(redraw).observe(document.documentElement, { attributeFilter: ["data-lights"] });
  addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") { mouse.x = (e.clientX / innerWidth) * 2 - 1; mouse.y = (e.clientY / innerHeight) * 2 - 1; } }, { passive: true });
  const ray = new THREE.Raycaster(), floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
  canvas.addEventListener("click", (e) => { if (calm.matches) return; ray.setFromCamera(new THREE.Vector2((e.clientX / w) * 2 - 1, 1 - (e.clientY / h) * 2), camera); if (ray.ray.intersectPlane(floor, hit)) u.wave.value.set(hit.x, hit.z, 0); });
  run();
}
