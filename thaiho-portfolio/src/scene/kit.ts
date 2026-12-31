import * as THREE from "three";

export const colors = { mask: 0x3a1d78, gold: 0xf0bd52, print: 0xf6f1ff, signal: 0x7af5e0, black: 0x15121c, coral: 0xff7a6b, violet: 0xa98bff };

const std = (color: number, roughness: number, metalness = 0, more: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...more });
export const mats = {
  gold: std(colors.gold, 0.28, 1), steel: std(0xd5d3e2, 0.3, 1), black: std(colors.black, 0.5),
  ceramic: std(0xe9e2f5, 0.55), violet: std(colors.violet, 0.4), coral: std(colors.coral, 0.45), mask: std(0x55309f, 0.45),
};
export const glow = (color = colors.signal, intensity = 1) =>
  new THREE.MeshStandardMaterial({ color: 0x111111, emissive: color, emissiveIntensity: intensity, roughness: 0.4 });

const unitBox = new THREE.BoxGeometry(1, 1, 1);
/** A box that stands on y. */
export function box(w: number, h: number, d: number, mat: THREE.Material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(unitBox, mat);
  m.scale.set(w, h, d); m.position.set(x, y + h / 2, z); m.castShadow = m.receiveShadow = true;
  return m;
}
export function rod(r: number, h: number, mat: THREE.Material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 28), mat);
  m.position.set(x, y + h / 2, z); m.castShadow = m.receiveShadow = true;
  return m;
}

/** White lettering printed flat on the board or on a part. */
export function print(text: string, height: number, color = "#f6f1ff", opacity = 0.92) {
  const px = 128, c = document.createElement("canvas"), g = c.getContext("2d")!;
  const font = `600 ${px}px "Chakra Petch", sans-serif`;
  g.font = font; c.width = Math.ceil(g.measureText(text).width) + 24; c.height = px * 1.3;
  g.font = font; g.fillStyle = color; g.textBaseline = "middle"; g.fillText(text, 12, c.height / 2);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry((height * c.width) / c.height, height),
    new THREE.MeshStandardMaterial({ map, transparent: true, opacity, roughness: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true;
  return m;
}

const dummy = new THREE.Object3D();
export function place(mesh: THREE.InstancedMesh, i: number, x: number, y: number, z: number, sx = 1, sy = sx, sz = sx, ry = 0) {
  dummy.position.set(x, y, z); dummy.scale.set(sx, sy, sz); dummy.rotation.set(0, ry, 0); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
}
export function many(geo: THREE.BufferGeometry, mat: THREE.Material, n: number) {
  const m = new THREE.InstancedMesh(geo, mat, n);
  m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
  return m;
}
export const cube = () => unitBox;

/** The same "random" board every visit. */
export function seeded(seed: number) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const ease = (x: number) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
