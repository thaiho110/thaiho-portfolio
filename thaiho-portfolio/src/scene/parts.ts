import * as THREE from "three";
import type { Stop } from "../data";
import { box, colors, cube, ease, glow, many, mats, mix, place, print, rod, seeded } from "./kit";

/** `power` goes from 0 to 1 when the signal reaches the part; `t` is seconds. */
export type Part = { group: THREE.Group; update: (t: number, power: number) => void };
const part = (update: (g: THREE.Group) => Part["update"]): Part => { const group = new THREE.Group(); return { group, update: update(group) }; };

/** A chip body with rows of legs. */
function chip(g: THREE.Group, size: number, height: number, legs: number, mat: THREE.Material = mats.black) {
  g.add(box(size, height, size, mat, 0, 0.12));
  const pins = many(cube(), mats.gold, legs * 4), half = size / 2 + 0.17, gap = (size * 0.86) / (legs - 1);
  for (let i = 0; i < legs; i++) {
    const a = -size * 0.43 + i * gap;
    place(pins, i * 4, a, 0.12, half, gap * 0.45, 0.16, 0.42); place(pins, i * 4 + 1, a, 0.12, -half, gap * 0.45, 0.16, 0.42);
    place(pins, i * 4 + 2, half, 0.12, a, 0.42, 0.16, gap * 0.45); place(pins, i * 4 + 3, -half, 0.12, a, 0.42, 0.16, gap * 0.45);
  }
  g.add(pins);
}

export const processor = () => part((g) => {
  chip(g, 6.4, 0.8, 16);
  const rim = glow(colors.signal, 0);
  g.add(box(4.9, 0.06, 4.9, rim, 0, 0.92), box(4.74, 0.1, 4.74, mats.black, 0, 0.92));
  const name = print("Thai Ho", 1.25); name.position.set(0, 1.03, -0.25); g.add(name);
  const place_ = print("Ho Chi Minh City", 0.46, "#f0bd52"); place_.position.set(0, 1.03, 0.85); g.add(place_);
  g.add(rod(0.16, 0.02, mats.gold, -2.75, 0.92, 2.75));
  return (t, p) => { rim.emissiveIntensity = p * (1.5 + Math.sin(t * 2.2) * 0.5); };
});

const makers: Record<Stop["part"], () => Part> = {
  none: () => part(() => () => {}),

  // A network port with its shutter down: the work behind it is private.
  port: () => part((g) => {
    g.add(box(4.6, 2.9, 4.2, mats.steel), box(3.5, 1.95, 0.1, mats.black, 0, 0.45, 2.08));
    const slats = [0, 1, 2, 3, 4, 5].map((i) => { const s = box(3.4, 0.28, 0.1, mats.mask, 0, 0.5 + i * 0.32, 2.14); g.add(s); return s; });
    const a = glow(colors.gold, 0), b = glow(colors.signal, 0);
    g.add(box(0.5, 0.26, 0.1, a, -1.45, 2.52, 2.1), box(0.5, 0.26, 0.1, b, 1.45, 2.52, 2.1));
    const pins = many(cube(), mats.gold, 8); for (let i = 0; i < 8; i++) place(pins, i, -1.4 + i * 0.4, 0.06, 2.75, 0.18, 0.1, 0.9); g.add(pins);
    return (t, p) => {
      a.emissiveIntensity = p * 4; b.emissiveIntensity = p * (Math.sin(t * 9) + Math.sin(t * 5.3) > 0 ? 5 : 0.3);
      slats.forEach((s, i) => { s.position.y = mix(2.4, 0.64 + i * 0.32, ease(p * 1.6 - (5 - i) * 0.1)); });
    };
  }),

  // Wi-Fi module and sensor in the rain.
  station: () => part((g) => {
    g.add(box(3.4, 0.2, 5, mats.black), box(2.7, 0.5, 2.7, mats.steel, 0, 0.2, 0.8));
    const m = print("ESP32", 0.62, "#3a1d78"); m.position.set(0, 0.72, 0.8); g.add(m);
    for (let i = 0; i < 5; i++) g.add(box(0.12, 0.04, 1, mats.gold, -1.1 + i * 0.55, 0.2, -1.75), ...(i < 4 ? [box(0.55, 0.04, 0.12, mats.gold, -0.83 + i * 0.55, 0.2, i % 2 ? -2.2 : -1.3)] : []));
    g.add(box(2.2, 0.5, 2.2, mats.ceramic, 3.4, 0, 1.2));
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.72, 32, 16, 0, 7, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.08, transmission: 0, transparent: true, opacity: 0.55, metalness: 0.1 }));
    dome.position.set(3.4, 0.5, 1.2); g.add(dome);
    const eye = glow(colors.gold, 0); g.add(rod(0.26, 0.2, eye, 3.4, 0.5, 1.2));
    const rings = [0, 1, 2].map(() => { const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.025, 8, 72, Math.PI), new THREE.MeshBasicMaterial({ color: colors.signal, transparent: true, depthWrite: false })); r.position.set(0, 0.3, -1.8); g.add(r); return r; });
    const N = 90, rnd = seeded(4), seeds = Array.from({ length: N }, () => [rnd() * 11 - 4.5, rnd() * 9 - 4.5, rnd()]);
    const rain = many(cube(), new THREE.MeshBasicMaterial({ color: 0xbfd8ff, transparent: true, opacity: 0.65 }), N); rain.castShadow = rain.receiveShadow = false; g.add(rain);
    return (t, p) => {
      eye.emissiveIntensity = p * 3;
      rings.forEach((r, i) => { const k = (t * 0.4 + i / 3) % 1; r.scale.setScalar(0.5 + k * 3.4); r.material.opacity = p * (1 - k); });
      seeds.forEach(([x, z, s], i) => { const y = 9 - ((t * 9 + s * 40) % 9); place(rain, i, x, y, z, 0.022, i / N < p ? 0.5 : 0, 0.022); }); rain.instanceMatrix.needsUpdate = true;
    };
  }),

  // A screen the system draws to: a command line, then a tiny game.
  screen: () => part((g) => {
    const c = document.createElement("canvas"); c.width = 320; c.height = 200; const d = c.getContext("2d")!;
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.magFilter = THREE.NearestFilter; map.generateMipmaps = false; map.minFilter = THREE.LinearFilter;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 4), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
    const lid = new THREE.Group(); lid.add(box(6.9, 4.5, 0.3, mats.black, 0, 0, -0.17)); face.position.set(0, 2.25, 0.01); lid.add(face); lid.position.set(0, 0.3, -0.6); g.add(lid);
    g.add(box(6.9, 0.3, 1.2, mats.mask, 0, 0, -0.6), box(2, 0.35, 2, mats.black, -1.6, 0, 2), box(1.2, 0.3, 1.2, mats.steel, 1.3, 0, 2));
    const script = ["> help", "  clear  setcolor  image  play", "> image", "  drawing to the frame buffer", "> play"];
    const total = script.join("").length;
    const invaders = Array.from({ length: 18 }, (_, i) => [i % 6, Math.floor(i / 6)]);
    const ship = [0x18, 0x3c, 0x7e, 0xdb, 0xff, 0x24, 0x5a, 0xa5];
    let last = -1;
    return (t, p) => {
      lid.rotation.x = mix(-1.45, -0.2, ease(p));
      const f = Math.floor(t * 15); if (f === last || p < 0.05) return; last = f;
      d.fillStyle = "#120830"; d.fillRect(0, 0, 320, 200);
      const s = t % 14;
      if (s < 7) {
        d.font = "600 15px 'Chakra Petch', monospace"; let left = Math.floor((s / 5) * total);
        script.forEach((line, i) => { if (left <= 0) return; d.fillStyle = line[0] === ">" ? "#7af5e0" : "#cdbfec"; d.fillText(line.slice(0, left), 16, 34 + i * 30); left -= line.length; });
        if (f % 10 < 5) { d.fillStyle = "#f0bd52"; d.fillRect(16, 176, 10, 3); }
      } else {
        const x0 = 44 + Math.round(Math.sin(t * 1.3) * 4) * 6, me = 150 + Math.sin(t * 1.9) * 90;
        invaders.forEach(([a, b]) => { d.fillStyle = ["#ff7a6b", "#a98bff", "#7af5e0"][b]; ship.forEach((row, y) => { for (let x = 0; x < 8; x++) if ((row >> x) & 1) d.fillRect(x0 + a * 36 + x * 2, 22 + b * 28 + y * 2, 2, 2); }); });
        d.fillStyle = "#f0bd52"; d.fillRect(me, 178, 22, 6); d.fillRect(me + 9, 172, 4, 6); d.fillRect(me + 10, 170 - ((t * 160) % 150), 2, 9);
      }
      map.needsUpdate = true;
    };
  }),

  // The arm and its hologram, which moves a moment ahead.
  arm: () => part((g) => {
    const ghost = new THREE.MeshBasicMaterial({ color: colors.signal, wireframe: true, transparent: true, opacity: 0.4, depthWrite: false });
    const build = (holo: boolean) => {
      const m = (x: THREE.Material) => (holo ? ghost : x), root = new THREE.Group();
      root.add(rod(1.3, 0.45, m(mats.black)));
      const waist = new THREE.Group(); waist.position.y = 0.45; waist.add(rod(0.95, 0.8, m(mats.coral))); root.add(waist);
      const shoulder = new THREE.Group(); shoulder.position.y = 1; waist.add(shoulder);
      const joint = (r: number, w: number) => { const j = rod(r, w, m(mats.black)); j.rotation.z = Math.PI / 2; j.position.set(0, 0, 0); return j; };
      shoulder.add(joint(0.55, 1.3), box(0.72, 2.7, 0.8, m(mats.coral)));
      const elbow = new THREE.Group(); elbow.position.y = 2.7; shoulder.add(elbow); elbow.add(joint(0.48, 1.15), box(0.58, 2.2, 0.62, m(mats.coral)));
      const wrist = new THREE.Group(); wrist.position.y = 2.2; elbow.add(wrist); wrist.add(joint(0.34, 0.8), rod(0.24, 0.6, m(mats.steel)), box(0.9, 0.14, 0.3, m(mats.black), 0, 0.6));
      const a = box(0.12, 0.6, 0.26, m(mats.steel), 0.3, 0.7), b = box(0.12, 0.6, 0.26, m(mats.steel), -0.3, 0.7); wrist.add(a, b);
      if (holo) root.traverse((o) => { o.castShadow = o.receiveShadow = false; });
      return { root, pose: (t: number, p: number) => {
        waist.rotation.y = Math.sin(t * 0.7) * 1.1 * p; shoulder.rotation.x = mix(-0.5, 0.25 + Math.sin(t * 0.9) * 0.4, p); elbow.rotation.x = mix(2.3, 1.25 + Math.sin(t * 0.9 + 1) * 0.4, p);
        wrist.rotation.x = mix(0.7, 0.8 + Math.sin(t * 1.3) * 0.5, p); const grip = 0.24 + Math.max(0, Math.sin(t * 1.8)) * 0.16; a.position.x = grip; b.position.x = -grip;
      } };
    };
    const real = build(false), holo = build(true); g.add(real.root, holo.root); holo.root.scale.setScalar(1.015);
    const pad = glow(colors.signal, 0); const ring = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.05, 8, 80), pad); ring.rotation.x = Math.PI / 2; ring.position.y = 0.06; g.add(ring);
    return (t, p) => { real.pose(t, p); holo.pose(t + 0.45, p); ghost.opacity = p * 0.4; pad.emissiveIntensity = p * 2.5; };
  }),

  // Coins that arrive mixed and settle into the right stack.
  ledger: () => part((g) => {
    const stacks = [9, 6, 12, 4, 8], tint = [colors.gold, colors.coral, colors.signal, colors.violet, colors.print].map((c) => new THREE.Color(c));
    const coins = stacks.flatMap((n, s) => Array.from({ length: n }, (_, i) => ({ s, i }))), rnd = seeded(9), from = coins.map(() => [rnd() * 9 - 4.5, 7 + rnd() * 5, rnd() * 5 - 2.5, rnd()]);
    const mesh = many(new THREE.CylinderGeometry(0.72, 0.72, 0.2, 32), new THREE.MeshStandardMaterial({ metalness: 0.75, roughness: 0.3 }), coins.length);
    coins.forEach((c, i) => mesh.setColorAt(i, tint[c.s])); g.add(mesh, box(9.4, 0.3, 2.3, mats.black));
    return (t, p) => {
      coins.forEach((c, i) => {
        const k = ease(p * 1.9 - from[i][3] * 0.5 - c.i * 0.035), lift = Math.max(0, Math.sin(t * 1.6 - c.s * 0.8)) * 0.05 * c.i * p;
        place(mesh, i, mix(from[i][0], (c.s - 2) * 1.8, k), mix(from[i][1], 0.42 + c.i * 0.23 + lift, k), mix(from[i][2], 0, k), k > 0.01 ? 1 : 0.001);
      }); mesh.instanceMatrix.needsUpdate = true;
    };
  }),

  // Jumbled items slide into rows by kind.
  crates: () => part((g) => {
    const W = 7, D = 5, rnd = seeded(23), tint = [colors.gold, colors.coral, colors.signal, colors.violet, colors.print].map((c) => new THREE.Color(c));
    const order = Array.from({ length: W * D }, (_, i) => i); for (let i = order.length - 1; i; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    const mesh = many(cube(), new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0.1 }), W * D);
    order.forEach((_, i) => mesh.setColorAt(i, tint[Math.floor(i / W)]));
    for (const [w, d, x, z] of [[8.6, 0.25, 0, 3.1], [8.6, 0.25, 0, -3.1], [0.25, 6.4, 4.2, 0], [0.25, 6.4, -4.2, 0]]) g.add(box(w, 1.3, d, mats.steel, x, 0, z));
    g.add(box(8.4, 0.2, 6.2, mats.black), mesh);
    const at = (i: number) => [((i % W) - 3) * 1.13, (Math.floor(i / W) - 2) * 1.13];
    return (t, p) => {
      order.forEach((o, i) => { const cycle = p < 0.999 ? p : (t % 11) < 1.6 ? 1 - ease((t % 11) / 1.6) : ease(((t % 11) - 2) / 3.2);
        const k = ease(cycle * 1.7 - (i % W) * 0.1), [ax, az] = at(o), [bx, bz] = at(i); place(mesh, i, mix(ax, bx, k), 0.68 + Math.sin(k * Math.PI) * (1 + (i % 3) * 0.6), mix(az, bz, k), 0.9, 0.9, 0.9, (1 - k) * 0.35 * ((i % 3) - 1)); });
      mesh.instanceMatrix.needsUpdate = true;
    };
  }),

  // Two chips, one shape of sound.
  audio: () => part((g) => {
    const N = 22, a = many(cube(), glow(colors.gold, 1.3), N), b = many(cube(), glow(colors.coral, 1.3), N);
    [["Python", -1.9], ["Rust", 1.9]].forEach(([name, z], i) => { g.add(box(8.6, 0.5, 2.1, mats.black, 0, 0, z as number)); const l = print(name as string, 0.6, i ? "#ff7a6b" : "#f0bd52"); l.position.set(-3.1, 0.52, (z as number) + 0.62); g.add(l); });
    g.add(a, b);
    return (t, p) => {
      for (let i = 0; i < N; i++) { const h = 0.1 + p * (Math.abs(Math.sin(i * 0.55 + t * 2.1) * Math.sin(i * 0.23 - t * 1.4)) * 2.4 + Math.abs(Math.sin(t * 5 + i * 1.7)) * 0.35), x = -3.9 + i * 0.372;
        place(a, i, x, 0.5 + h / 2, -2.2, 0.24, h, 0.4); place(b, i, x, 0.5 + h / 2, 1.6, 0.24, h, 0.4); }
      a.instanceMatrix.needsUpdate = b.instanceMatrix.needsUpdate = true;
    };
  }),

  // One press, and a set of folders opens.
  folders: () => part((g) => {
    const lit = glow(colors.signal, 0); g.add(rod(1.15, 0.5, mats.steel, 0, 0, 2.7)); const cap = rod(0.85, 0.35, lit, 0, 0.5, 2.7); g.add(cap);
    const sets = [mats.gold, mats.coral, mats.violet].map((m, i) => {
      const f = new THREE.Group(); f.position.set((i - 1) * 3, 0, -1); f.rotation.y = (1 - i) * 0.22;
      f.add(box(2.6, 2, 0.1, m, 0, 0, -0.3), box(1, 0.3, 0.1, m, -0.75, 1.95, -0.3)); const page = box(2.2, 1.9, 0.05, mats.ceramic, 0, 0.05, -0.12); f.add(page);
      const hinge = new THREE.Group(); hinge.add(box(2.6, 1.75, 0.1, m, 0, 0, 0)); f.add(hinge); g.add(f); return { page, hinge };
    });
    return (t, p) => {
      const c = (t % 7) / 7, press = Math.max(0, 1 - Math.abs(c - 0.04) * 22); cap.position.y = 0.675 - press * 0.26; lit.emissiveIntensity = p * (1 + press * 4);
      sets.forEach((s, i) => { const k = ease((c - 0.06 - i * 0.05) * 6) * ease((1 - c) * 8) * p; s.hinge.rotation.x = 0.1 + k * 0.65; s.page.position.y = 1 + k * 1.05; });
    };
  }),

  // A light panel that says hello in both languages.
  header: () => part((g) => {
    const W = 44, H = 13, c = document.createElement("canvas"), d = c.getContext("2d", { willReadFrequently: true })!; const text = "Xin chào    Hello    ";
    const font = "600 12px 'Chakra Petch', sans-serif"; d.font = font; const full = Math.ceil(d.measureText(text).width); c.width = full; c.height = H; d.font = font; d.fillStyle = "#fff"; d.textBaseline = "middle"; d.fillText(text, 0, H / 2 + 1);
    const px = d.getImageData(0, 0, full, H).data, on = new THREE.Color(colors.gold).multiplyScalar(3), off = new THREE.Color(0x24163f), mixc = new THREE.Color();
    const mesh = many(new THREE.SphereGeometry(0.085, 10, 8), new THREE.MeshBasicMaterial(), W * H); mesh.castShadow = false;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { place(mesh, y * W + x, (x - W / 2 + 0.5) * 0.205, (H - y) * 0.205 + 0.25, 0.2); mesh.setColorAt(y * W + x, off); }
    const panel = new THREE.Group(); panel.add(box(9.4, 3.1, 0.3, mats.black, 0, 0.1), mesh); panel.rotation.x = -0.24; panel.position.y = 0.1; g.add(panel);
    const pins = many(cube(), mats.gold, 24); for (let i = 0; i < 24; i++) place(pins, i, (i - 11.5) * 0.36, 0.3, 1.1, 0.12, 0.8, 0.12); g.add(pins, box(8.9, 0.3, 0.5, mats.black, 0, 0, 1.1));
    let last = -1;
    return (t, p) => { const s = Math.floor(t * 11); if (s === last) return; last = s;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) mesh.setColorAt(y * W + x, mixc.copy(off).lerp(on, (px[(y * full + ((x + s) % full)) * 4 + 3] / 255) * p)); mesh.instanceColor!.needsUpdate = true; };
  }),

  // The end of the board slides into its socket.
  edge: () => part((g) => {
    const socket = new THREE.Group(); socket.add(box(19, 2.2, 1.3, mats.black, 0, -1.3, -1.4), box(19, 0.5, 2.4, mats.black, 0, 0.45, -0.7), box(19, 0.5, 2.4, mats.black, 0, -1.6, -0.7));
    const lamp = glow(colors.signal, 0); socket.add(box(17.6, 0.1, 0.14, lamp, 0, 0.95, 0.2)); g.add(socket);
    return (_t, p) => { socket.position.z = mix(-9, -5.4, ease(p)); lamp.emissiveIntensity = ease(p * 3 - 2) * 5; };
  }),
};
export const makePart = (kind: Stop["part"]) => makers[kind]();
