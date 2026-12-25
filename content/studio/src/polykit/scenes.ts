// Scene library. Each scene builds a three.js world plus a camera; `animate(t)`
// moves the camera for video shots (t in seconds). Add new sets here.
import * as THREE from "three";
import { buildHero, HERO_SEAT, type Expression, type Pose } from "./hero";
import { board, calendar, chart, crowd, float, island, shelf, teamExtras, track, yard } from "./sets";
import { LOW_H, LOW_W, ball, box, canvasTex, cyl, flatLights, glow, grain, gradient, group, mat, plane, rng, shade, silhouette } from "./kit";

export type Built = { scene: THREE.Scene; camera: THREE.PerspectiveCamera; animate: (t: number) => void };
// variant / object / tint: per-set options (see sets.ts). pitch: variant "game" adds four players in bibs.
export type SceneOpts = { expression?: Expression; pose?: Pose; variant?: string; object?: string; tint?: string };

const cam = (fov: number, pos: [number, number, number], look: [number, number, number]) => {
  const c = new THREE.PerspectiveCamera(fov, LOW_W / LOW_H, 0.05, 200);
  c.position.set(...pos);
  c.lookAt(...look);
  return c;
};

// Slow push-in towards the target: one literal picture per line, a little motion.
const pushIn = (c: THREE.PerspectiveCamera, look: [number, number, number], amount = 0.12) => {
  const start = c.position.clone();
  const target = new THREE.Vector3(...look);
  return (t: number) => {
    c.position.lerpVectors(start, target, Math.min(1, t / 3) * amount);
    c.lookAt(target);
  };
};

// --- 5-a-side cage at dusk, flat-top mountain behind (Cape Town feel) ------
function pitch(o: SceneOpts): Built {
  const scene = new THREE.Scene();
  scene.background = gradient([[0, "#27256a"], [0.45, "#b4527c"], [0.75, "#f39a4c"], [1, "#ffd27a"]]);
  flatLights(scene, { sky: "#ffe2c4", ground: "#4f6b3a", sun: "#fff1d8", dir: [-3, 5, 4] });

  // turf with mowing stripes
  const turf = canvasTex(64, 64, (g) => {
    for (let i = 0; i < 4; i++) grain(g, 0, i * 16, 64, 16, i % 2 ? "#3f8f3a" : "#4aa244", 0.12, 11 + i, 2);
  }, [6, 6]);
  scene.add(plane(40, 40, mat(turf), [0, 0, 0], [-Math.PI / 2, 0, 0]));
  const line = mat("#f2f2ea");
  scene.add(box(0.08, 0.01, 18, line, [0, 0.005, -4]));
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.6, 1.7, 14), line);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(0, 0.006, -1.5);
  scene.add(ring);

  // cage: wire-mesh fence panels and dark posts
  const wire = canvasTex(16, 16, (g) => {
    g.strokeStyle = "#2c3a33";
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(0, 0); g.lineTo(16, 16); g.moveTo(16, 0); g.lineTo(0, 16);
    g.stroke();
  }, [40, 6]);
  const fence = mat(wire, { transparent: true, alphaTest: 0.4, side: THREE.DoubleSide });
  scene.add(plane(24, 4.5, fence, [0, 2.25, -9]));
  scene.add(plane(18, 4.5, fence, [-7, 2.25, -1], [0, Math.PI / 2, 0]));
  scene.add(plane(18, 4.5, fence, [7, 2.25, -1], [0, Math.PI / 2, 0]));
  const post = mat("#24312b");
  for (let x = -7; x <= 7; x += 3.5) scene.add(cyl(0.05, 0.05, 4.6, 5, post, [x, 2.3, -9]));
  for (let z = -9; z <= 5; z += 3.5) {
    scene.add(cyl(0.05, 0.05, 4.6, 5, post, [-7, 2.3, z]));
    scene.add(cyl(0.05, 0.05, 4.6, 5, post, [7, 2.3, z]));
  }

  // small goal
  const white = mat("#f4f4f0");
  const goal = group([0, 0, -8.2]);
  goal.add(cyl(0.05, 0.05, 1.3, 5, white, [-1.6, 0.65, 0]), cyl(0.05, 0.05, 1.3, 5, white, [1.6, 0.65, 0]));
  goal.add(cyl(0.05, 0.05, 3.25, 5, white, [0, 1.3, 0], [0, 0, Math.PI / 2]));
  scene.add(goal);

  // floodlights
  for (const x of [-6.8, 6.8]) {
    scene.add(cyl(0.09, 0.12, 9, 5, post, [x, 4.5, -8.8]));
    scene.add(box(1.2, 0.5, 0.25, glow("#fff6d0"), [x, 9, -8.6], [0.3, 0, 0]));
  }

  // far city and a flat-topped mountain silhouette
  const r = rng(5);
  for (let x = -40; x < 40; x += 2 + r() * 2) {
    const h = 2 + r() * 6;
    scene.add(box(2, h, 2, glow(shade("#3b2c55", r() * 0.15)), [x, h / 2, -38]));
  }
  const mtn = silhouette([[-60, 0], [-38, 10], [-22, 17], [16, 17.5], [26, 12], [40, 9], [60, 0]], "#4a3a78");
  mtn.position.set(0, 0, -70);
  scene.add(mtn);

  const hero = buildHero(o.expression ?? "grin", o.pose ?? "cheer");
  hero.rotation.y = 0.35;
  scene.add(hero);
  if (o.variant === "game") teamExtras(scene);
  const b = ball(0.11);
  b.position.set(0.45, 0.11, 0.35);
  scene.add(b);

  const look: [number, number, number] = [-0.08, 1.05, 0];
  const camera = cam(50, [0.55, 0.85, 3.1], look);
  return { scene, camera, animate: pushIn(camera, look) };
}

// --- Living room: watching the match, stress (red = danger) ----------------
function couch(o: SceneOpts): Built {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#120707");
  flatLights(scene, { sky: "#ffd9cf", ground: "#3a2320", hemi: 1.6, sunI: 0.9, dir: [1, 3, 4] });
  const tvLight = new THREE.PointLight("#ff3b30", 7, 8, 1);
  tvLight.position.set(0.3, 1.1, 2.2);
  scene.add(tvLight);

  const floor = canvasTex(64, 64, (g) => {
    for (let i = 0; i < 8; i++) grain(g, 0, i * 8, 64, 8, i % 2 ? "#6b4428" : "#7a4f2f", 0.1, 30 + i, 2);
    g.fillStyle = "#3d2414";
    for (let i = 0; i < 8; i++) g.fillRect(0, i * 8, 64, 1);
  }, [5, 5]);
  scene.add(plane(12, 12, mat(floor), [0, 0, 0], [-Math.PI / 2, 0, 0]));
  const paper = canvasTex(32, 32, (g) => {
    grain(g, 0, 0, 32, 32, "#3e6b64", 0.06, 41, 2);
    g.fillStyle = "#335a54";
    for (let x = 0; x < 32; x += 8) g.fillRect(x, 0, 3, 32);
  }, [8, 3]);
  scene.add(plane(12, 3.2, mat(paper), [0, 1.6, -1.2]));
  scene.add(plane(8, 3.2, mat(paper), [-2.6, 1.6, 2], [0, Math.PI / 2, 0]));
  // framed picture of a ball on the wall
  scene.add(box(0.7, 0.5, 0.04, mat("#2b1a12"), [-1.2, 2.1, -1.17]));
  scene.add(plane(0.6, 0.4, mat("#4aa244"), [-1.2, 2.1, -1.14]));

  // couch
  const fabric = canvasTex(16, 16, (g) => grain(g, 0, 0, 16, 16, "#7a1f2b", 0.1, 52, 2), [2, 1]);
  const cm = mat(fabric);
  const couchG = group([0, 0, -0.55]);
  couchG.add(box(2.2, 0.42, 0.9, cm, [0, 0.21, 0]));
  couchG.add(box(2.2, 0.75, 0.25, cm, [0, 0.62, -0.38]));
  couchG.add(box(0.25, 0.62, 0.9, cm, [-1.12, 0.31, 0]), box(0.25, 0.62, 0.9, cm, [1.12, 0.31, 0]));
  couchG.add(box(0.95, 0.12, 0.7, mat(shade("#7a1f2b", 0.1)), [-0.5, 0.48, 0.07]), box(0.95, 0.12, 0.7, mat(shade("#7a1f2b", 0.06)), [0.5, 0.48, 0.07]));
  scene.add(couchG);

  const hero = buildHero(o.expression ?? "shock", o.pose ?? "sitHandsOnHead");
  hero.position.set(0.1, 0.54 - HERO_SEAT + 0.02, -0.35);
  scene.add(hero);

  // coffee table with snacks
  scene.add(box(1.1, 0.06, 0.55, mat("#3a2517"), [0.1, 0.42, 0.75]));
  for (const x of [-0.38, 0.58]) for (const z of [0.55, 0.95]) scene.add(box(0.05, 0.4, 0.05, mat("#2a1a10"), [x, 0.2, z]));
  scene.add(cyl(0.035, 0.035, 0.12, 6, mat("#c9302c"), [-0.15, 0.51, 0.7]));
  scene.add(cyl(0.14, 0.09, 0.08, 7, mat("#e8e2d0"), [0.35, 0.49, 0.72]));
  for (let i = 0; i < 6; i++) scene.add(box(0.05, 0.02, 0.05, mat("#e3b04b"), [0.3 + (i % 3) * 0.05, 0.54, 0.69 + Math.floor(i / 3) * 0.05], [0.3 * i, i, 0]));

  // TV edge in the foreground, red-hot screen
  const tv = group([1.25, 0.95, 1.9], [0, -0.5, 0]);
  tv.add(box(1.2, 0.72, 0.08, mat("#151518"), [0, 0, 0]));
  tv.add(plane(1.1, 0.62, glow("#ff4a3d"), [0, 0, -0.045], [0, Math.PI, 0]));
  scene.add(tv);

  const look: [number, number, number] = [0.0, 0.9, -0.3];
  const camera = cam(48, [-1.2, 1.05, 2.4], look);
  return { scene, camera, animate: pushIn(camera, look, 0.18) };
}

// --- Void set: one object floating in a rippling colour (red = danger) ------
function voidHeart(o: SceneOpts): Built {
  void o;
  const scene = new THREE.Scene();
  const ripple = canvasTex(128, 64, (g, w, h) => {
    for (let y = 0; y < h; y += 2) {
      for (let x = 0; x < w; x += 2) {
        const v = Math.sin((x / w) * Math.PI * 6 + Math.sin((y / h) * Math.PI * 4) * 2) * 0.5 + 0.5;
        g.fillStyle = shade("#6e0d16", (v - 0.5) * 0.7);
        g.fillRect(x, y, 2, 2);
      }
    }
  }, [3, 2]);
  const wall = new THREE.Mesh(new THREE.SphereGeometry(40, 16, 10), glow(ripple, { side: THREE.BackSide }));
  scene.add(wall);
  flatLights(scene, { sky: "#ffd0d0", ground: "#401010", hemi: 2, sunI: 2, dir: [2, 3, 5] });

  // low-poly heart: extruded heart shape with tubes on top
  const s = new THREE.Shape();
  s.moveTo(0, -1);
  s.bezierCurveTo(-0.2, -0.7, -1.1, -0.3, -1.1, 0.25);
  s.bezierCurveTo(-1.1, 0.8, -0.4, 1, 0, 0.55);
  s.bezierCurveTo(0.4, 1, 1.1, 0.8, 1.1, 0.25);
  s.bezierCurveTo(1.1, -0.3, 0.2, -0.7, 0, -1);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.55, curveSegments: 3, bevelEnabled: true, bevelSegments: 1, bevelSize: 0.18, bevelThickness: 0.2 });
  geo.center();
  const heart = group([0, 0.1, 0]);
  heart.add(new THREE.Mesh(geo, mat("#c81e34")));
  heart.add(cyl(0.16, 0.2, 0.7, 6, mat("#d8495a"), [0.25, 0.95, -0.05], [0, 0, -0.25]));
  heart.add(cyl(0.12, 0.14, 0.55, 6, mat("#5a6fd0"), [-0.35, 0.85, 0.05], [0, 0, 0.35]));
  heart.add(cyl(0.1, 0.12, 0.45, 6, mat("#5a6fd0"), [0.65, 0.7, 0.05], [0, 0, -0.9]));
  scene.add(heart);

  // pulse rings
  const ringM = glow("#ffb3b8");
  for (const [r2, z] of [[1.7, -0.4], [2.2, -0.8]] as const) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r2, 0.03, 3, 18), ringM);
    ring.position.z = z;
    scene.add(ring);
  }

  const camera = cam(45, [0, 0.2, 6.2], [0, 0.2, 0]);
  return {
    scene,
    camera,
    animate: (t) => {
      heart.rotation.y = -0.45 + t * 0.6;
      heart.scale.setScalar(1 + Math.max(0, Math.sin(t * 9)) * 0.06);
    },
  };
}

export const SCENES = { pitch, couch, void: voidHeart, island, yard, calendar, board, shelf, float, track, crowd, chart } as const;
export type SceneName = keyof typeof SCENES;
