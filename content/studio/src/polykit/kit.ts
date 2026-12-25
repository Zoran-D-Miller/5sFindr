// Low-poly kit: tiny helpers for PS1/PS2-style scenes in three.js.
// Everything is procedural (no photos, no AI), so every render is free,
// repeatable and safe to use commercially.
import * as THREE from "three";

// Render size. The 3D image is drawn at 360x640 and shown 3x bigger with hard
// pixels, which gives exactly 1080x1920 (see the style guide: every 3D pixel is 3x3).
export const LOW_W = 360;
export const LOW_H = 640;
export const SCALE = 3;

// Seeded random numbers, so the same scene always renders the same.
export function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// "#rrggbb" lightened (amt > 0) or darkened (amt < 0), amt in -1..1.
export function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(amt >= 0 ? c + (255 - c) * amt : c * (1 + amt))));
  return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;

// A small canvas texture with hard pixels (no smoothing), optionally tiled.
export function canvasTex(w: number, h: number, draw: Draw, repeat?: [number, number]): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  g.imageSmoothingEnabled = false;
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  return t;
}

// Grainy fill that reads like a cheap photo texture at low resolution.
export function grain(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, base: string, vary: number, seed: number, px = 1) {
  const r = rng(seed);
  for (let j = y; j < y + h; j += px) {
    for (let i = x; i < x + w; i += px) {
      g.fillStyle = shade(base, (r() - 0.5) * 2 * vary);
      g.fillRect(i, j, px, px);
    }
  }
}

// Vertical gradient for skies and void backdrops.
export function gradient(stops: [number, string][]): THREE.CanvasTexture {
  return canvasTex(4, 64, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    for (const [at, col] of stops) gr.addColorStop(at, col);
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
  });
}

// Flat-shaded material: colour or texture.
export function mat(src: string | THREE.Texture, opts: THREE.MeshLambertMaterialParameters = {}): THREE.MeshLambertMaterial {
  return typeof src === "string"
    ? new THREE.MeshLambertMaterial({ color: src, flatShading: true, ...opts })
    : new THREE.MeshLambertMaterial({ map: src, flatShading: true, ...opts });
}

// Unlit material for glowing things (screens, floodlights, void walls).
export function glow(src: string | THREE.Texture, opts: THREE.MeshBasicMaterialParameters = {}): THREE.MeshBasicMaterial {
  return typeof src === "string" ? new THREE.MeshBasicMaterial({ color: src, ...opts }) : new THREE.MeshBasicMaterial({ map: src, ...opts });
}

type V3 = [number, number, number];

export function place<T extends THREE.Object3D>(o: T, pos?: V3, rot?: V3, scale?: V3 | number): T {
  if (pos) o.position.set(...pos);
  if (rot) o.rotation.set(...rot);
  if (scale !== undefined) typeof scale === "number" ? o.scale.setScalar(scale) : o.scale.set(...scale);
  return o;
}

type M = THREE.Material | THREE.Material[];
export const box = (w: number, h: number, d: number, m: M, pos?: V3, rot?: V3) => place(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m), pos, rot);
export const cyl = (rt: number, rb: number, h: number, sides: number, m: M, pos?: V3, rot?: V3) =>
  place(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, sides), m), pos, rot);
export const blob = (r: number, m: M, pos?: V3, scale?: V3 | number, detail = 0) =>
  place(new THREE.Mesh(new THREE.IcosahedronGeometry(r, detail), m), pos, undefined, scale);
export const plane = (w: number, h: number, m: M, pos?: V3, rot?: V3) => place(new THREE.Mesh(new THREE.PlaneGeometry(w, h), m), pos, rot);
export const group = (pos?: V3, rot?: V3, ...kids: THREE.Object3D[]) => {
  const g = place(new THREE.Group(), pos, rot);
  if (kids.length) g.add(...kids);
  return g;
};

// Flat, bright light with no cast shadows (style guide: "Flat, bright light").
export function flatLights(scene: THREE.Scene, o: { sky?: string; ground?: string; sun?: string; hemi?: number; sunI?: number; dir?: V3 } = {}) {
  scene.add(new THREE.HemisphereLight(o.sky ?? "#ffffff", o.ground ?? "#777777", o.hemi ?? 2.2));
  const sun = new THREE.DirectionalLight(o.sun ?? "#ffffff", o.sunI ?? 1.6);
  sun.position.set(...(o.dir ?? [2, 4, 3]));
  scene.add(sun);
}

// Low-poly ball: an icosahedron with black pentagon patches.
export function ball(r = 0.11): THREE.Mesh {
  const geo = new THREE.IcosahedronGeometry(r, 1).toNonIndexed();
  const base = new THREE.IcosahedronGeometry(1, 0).toNonIndexed().getAttribute("position");
  const corners: THREE.Vector3[] = [];
  for (let i = 0; i < base.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(base, i).normalize();
    if (!corners.some((c) => c.distanceTo(v) < 0.01)) corners.push(v);
  }
  const pos = geo.getAttribute("position");
  const colors: number[] = [];
  for (let i = 0; i < pos.count; i += 3) {
    const c = new THREE.Vector3();
    for (let k = 0; k < 3; k++) c.add(new THREE.Vector3().fromBufferAttribute(pos, i + k));
    c.normalize();
    const dark = corners.some((k) => k.dot(c) > 0.93);
    for (let k = 0; k < 3; k++) colors.push(...(dark ? [0.08, 0.08, 0.1] : [0.95, 0.95, 0.92]));
  }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  return new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
}

// A flat silhouette from 2D points (mountains, skylines).
export function silhouette(points: [number, number][], color: string): THREE.Mesh {
  const s = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  return new THREE.Mesh(new THREE.ShapeGeometry(s), glow(color));
}
