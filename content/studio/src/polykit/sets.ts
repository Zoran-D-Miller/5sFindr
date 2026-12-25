// More sets for the low-poly fact shorts (episodes 2-4, Dec 2026). Same rules as scenes.ts: everything is built
// in code, flat light, small grainy textures, one literal picture per line. Each set takes SceneOpts and reads
// `variant`, `object`, `tint` where it makes sense.
import * as THREE from "three";
import { buildHero, type Expression, type Look, type Pose } from "./hero";
import { LOW_H, LOW_W, ball, blob, box, canvasTex, cyl, flatLights, glow, grain, gradient, group, mat, plane, rng, shade, silhouette } from "./kit";
import type { Built, SceneOpts } from "./scenes";

const cam = (fov: number, pos: [number, number, number], look: [number, number, number]) => {
  const c = new THREE.PerspectiveCamera(fov, LOW_W / LOW_H, 0.05, 300);
  c.position.set(...pos);
  c.lookAt(...look);
  return c;
};
const pushIn = (c: THREE.PerspectiveCamera, look: [number, number, number], amount = 0.12) => {
  const start = c.position.clone();
  const target = new THREE.Vector3(...look);
  return (t: number) => {
    c.position.lerpVectors(start, target, Math.min(1, t / 3) * amount);
    c.lookAt(target);
  };
};
// Slow sideways drift (tracking shot), for runners and wide sets.
const drift = (c: THREE.PerspectiveCamera, look: [number, number, number], dx = 0.35) => {
  const start = c.position.clone();
  return (t: number) => {
    const k = Math.min(1, t / 2.5);
    c.position.set(start.x + dx * k, start.y, start.z);
    c.lookAt(look[0] + dx * k, look[1], look[2]);
  };
};

// Text drawn into a small canvas: chalk boards, book covers, calendar cells. Hard pixels like everything else.
function textTex(w: number, h: number, bg: string, draw: (g: CanvasRenderingContext2D) => void, seed = 3) {
  return canvasTex(w, h, (g) => {
    grain(g, 0, 0, w, h, bg, 0.07, seed, 2);
    g.textAlign = "center";
    g.textBaseline = "middle";
    draw(g);
  });
}

// --- Background people from the hero rig -------------------------------------------------------------------
const SKINS = ["#8d5a3b", "#6e432a", "#a8714b", "#5a3622", "#c18a62", "#7a4b30"];
const PRISONER = (i: number): Partial<Look> => ({
  skin: SKINS[i % SKINS.length], hair: "#15100c", shirt: "#b8a275", band: "#a99366", sleeve: "#b8a275",
  shorts: "#7f6a47", sock: "#3a2f22", boot: "#2a221a", moustache: i % 4 === 1, number: "", hairStyle: "short",
});
const BIBS = ["#e2452f", "#2d7fd8", "#f2f2ea", "#1d1d24"];
const PLAYER = (i: number): Partial<Look> => ({
  skin: SKINS[(i + 2) % SKINS.length], hair: "#15100c", shirt: BIBS[i % BIBS.length], band: BIBS[(i + 1) % BIBS.length],
  sleeve: BIBS[i % BIBS.length], moustache: false, number: String(i + 2), hairStyle: i % 3 === 2 ? "bun" : "short",
});
const extra = (look: Partial<Look>, pose: Pose, pos: [number, number, number], ry = 0, expr: Expression = "neutral") => {
  const p = buildHero(expr, pose, look);
  p.position.set(pos[0], pos[1] + p.position.y, pos[2]);
  p.rotation.y = ry;
  return p;
};
// Extras for the pitch set (team game).
export function teamExtras(scene: THREE.Scene) {
  const spots: [number, number, number, Pose][] = [[-1.6, -1.4, 0.9, "run"], [1.5, -2.2, -0.7, "run"], [-0.6, -3.4, 0.2, "stand"], [2.4, -0.6, -1.2, "cheer"]];
  spots.forEach(([x, z, ry, pose], i) => scene.add(extra(PLAYER(i), pose, [x, 0, z], ry, pose === "cheer" ? "grin" : "neutral")));
}

// --- Robben Island from the sea: flat island, lighthouse, Table Mountain far behind ------------------------
export function island(o: SceneOpts): Built {
  void o;
  const scene = new THREE.Scene();
  scene.background = gradient([[0, "#5c7fb8"], [0.55, "#a9c3df"], [1, "#e9e2cf"]]);
  flatLights(scene, { sky: "#ffffff", ground: "#5a6b55", sunI: 1.4, dir: [-4, 6, 3] });
  const sea = canvasTex(64, 64, (g) => {
    grain(g, 0, 0, 64, 64, "#2f5f86", 0.1, 21, 2);
    g.fillStyle = "#6f9cc0";
    const r = rng(9);
    for (let i = 0; i < 40; i++) g.fillRect(Math.floor(r() * 60), Math.floor(r() * 64), 4, 1);
  }, [14, 14]);
  scene.add(plane(400, 400, mat(sea), [0, 0, 0], [-Math.PI / 2, 0, 0]));
  const isl = new THREE.Mesh(new THREE.CylinderGeometry(9, 10, 0.8, 9), mat(canvasTex(32, 32, (g) => grain(g, 0, 0, 32, 32, "#6f7d4a", 0.12, 5, 2), [3, 3])));
  isl.position.set(0, 0.2, -18);
  isl.scale.set(1.6, 1, 0.8);
  scene.add(isl);
  const r = rng(13);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    scene.add(blob(0.5 + r() * 0.5, mat("#6b6660"), [Math.cos(a) * 15, 0.1, -18 + Math.sin(a) * 7.6], [1, 0.5, 1]));
  }
  for (const [x, z, w] of [[-3, -17, 4], [1.5, -18.5, 3.5], [-0.5, -15.5, 2.5]] as const) {
    scene.add(box(w, 0.9, 1.4, mat("#d9d4c6"), [x, 1.05, z]));
    scene.add(box(w + 0.1, 0.12, 1.5, mat("#8a3b2e"), [x, 1.56, z]));
  }
  scene.add(cyl(0.35, 0.5, 4.2, 7, mat("#f4f1ea"), [3.4, 2.6, -19.5]));
  scene.add(cyl(0.45, 0.45, 0.6, 7, glow("#fff3b0"), [3.4, 5, -19.5]));
  scene.add(cyl(0.05, 0.55, 0.5, 7, mat("#b23a2e"), [3.4, 5.55, -19.5]));
  const mtn = silhouette([[-90, 0], [-55, 14], [-30, 26], [22, 27], [34, 18], [52, 12], [90, 0]], "#8e9cc0");
  mtn.position.set(10, 0, -150);
  mtn.scale.set(1, 0.55, 1);
  scene.add(mtn);
  const look: [number, number, number] = [0, 1.6, -18];
  const camera = cam(42, [-2, 3.2, 8], look);
  return { scene, camera, animate: pushIn(camera, look, 0.18) };
}

// --- Prison yard: high grey walls, coiled wire, a guard tower. variant: line | ask | match | crowd -------------
export function yard(o: SceneOpts): Built {
  const v = o.variant ?? "line";
  const scene = new THREE.Scene();
  scene.background = gradient([[0, "#7d93b3"], [1, "#d7dbe0"]]);
  flatLights(scene, { sky: "#fffaf0", ground: "#6b5a48", sunI: 1.5, dir: [3, 6, 4] });
  const dirt = canvasTex(64, 64, (g) => grain(g, 0, 0, 64, 64, "#a08a6a", 0.12, 17, 2), [8, 8]);
  scene.add(plane(60, 60, mat(dirt), [0, 0, 0], [-Math.PI / 2, 0, 0]));
  const wallTex = canvasTex(32, 32, (g) => {
    grain(g, 0, 0, 32, 32, "#9a9a94", 0.08, 23, 2);
    g.fillStyle = "#808079";
    for (let y = 0; y < 32; y += 8) g.fillRect(0, y, 32, 1);
    for (let y = 0; y < 32; y += 8) for (let x = (y / 8) % 2 ? 0 : 8; x < 32; x += 16) g.fillRect(x, y, 1, 8);
  }, [10, 2]);
  const wm = mat(wallTex);
  scene.add(box(30, 4, 0.5, wm, [0, 2, -9]));
  scene.add(box(0.5, 4, 26, wm, [-9, 2, 2]));
  scene.add(box(0.5, 4, 26, wm, [9, 2, 2]));
  const wire = mat("#3b3d40");
  const coilGeo = new THREE.TorusGeometry(0.32, 0.025, 3, 8);
  for (let x = -14; x <= 14; x += 0.9) scene.add(place(new THREE.Mesh(coilGeo, wire), [x, 4.3, -9], 0));
  for (let z = -8; z <= 14; z += 0.9) for (const x of [-9, 9]) scene.add(place(new THREE.Mesh(coilGeo, wire), [x, 4.3, z], Math.PI / 2));
  const tower = group([7.5, 0, -8]);
  for (const [x, z] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) tower.add(cyl(0.06, 0.06, 6, 4, mat("#555555"), [x, 3, z]));
  tower.add(box(1.8, 1.1, 1.8, mat("#6d6d68"), [0, 6.4, 0]));
  tower.add(box(1.4, 0.4, 0.02, glow("#1d2228"), [0, 6.55, 0.91]));
  tower.add(box(2.1, 0.12, 2.1, mat("#3b3b38"), [0, 7.05, 0]));
  scene.add(tower);
  scene.add(box(2.4, 3.2, 0.1, mat("#3a3f44"), [-3.5, 1.6, -8.7]));
  for (let x = -4.5; x <= -2.5; x += 0.35) scene.add(box(0.05, 3.2, 0.06, mat("#25292d"), [x, 1.6, -8.6]));

  let look: [number, number, number] = [0, 1.1, -2];
  let camera = cam(50, [0, 2.2, 6], look);
  const P = PRISONER;
  if (v === "line") {
    for (let i = 0; i < 7; i++) scene.add(extra(P(i), "stand", [-3 + i * 1.0, 0, -3 + (i % 2) * 0.3], 0.1 * (i - 3)));
    look = [0, 1.2, -3];
    camera = cam(48, [1.2, 1.5, 3.2], look);
  } else if (v === "ask") {
    scene.add(extra(P(2), "point", [-2.6, 0, -6.6], Math.PI * 0.85));
    scene.add(extra(P(4), "stand", [-1.6, 0, -5.6], Math.PI * 0.9));
    const b = ball(0.11);
    b.position.set(-1.9, 0.11, -5.2);
    scene.add(b);
    look = [-2.6, 1.6, -7];
    camera = cam(46, [-0.5, 1.6, -2.5], look);
  } else {
    // a match on the dirt: stones for goals, players mid-move; "crowd" adds watchers along the wall
    for (const x of [-5.5, 5.5]) for (const z of [-1.2, 1.2]) scene.add(blob(0.25, mat("#7b7368"), [x, 0.1, z - 2], [1, 0.6, 1]));
    const poses: Pose[] = ["run", "kick", "run", "stand", "run", "jump"];
    for (let i = 0; i < 6; i++) scene.add(extra(P(i), poses[i], [-3.5 + i * 1.4, 0, -2.5 + Math.sin(i * 2.1) * 1.2], i % 2 ? -0.8 : 0.9, i === 1 ? "grin" : "neutral"));
    const b = ball(0.11);
    b.position.set(-1.6, 0.35, -1.9);
    scene.add(b);
    if (v === "crowd") {
      for (let i = 0; i < 16; i++) scene.add(extra(P(i + 3), i % 5 === 0 ? "cheer" : "stand", [-7.5 + i * 1.0, 0, -7.6 + (i % 2) * 0.6], 0, i % 5 === 0 ? "grin" : "neutral"));
      look = [0, 1.2, -4];
      camera = cam(54, [0, 3.4, 7], look);
    } else {
      look = [-1, 0.9, -2];
      camera = cam(50, [1.5, 1.6, 4.2], look);
    }
  }
  return { scene, camera, animate: v === "crowd" ? drift(camera, look, 0.6) : pushIn(camera, look, 0.14) };
}
function place(m: THREE.Mesh, pos: [number, number, number], ry: number) {
  m.position.set(...pos);
  m.rotation.y = ry;
  return m;
}

// --- Wall calendar. variant: saturdays (every Saturday crossed red) | tuesday (one empty Tuesday circled, hero)
//     | weeks (14 weeks ticked) | baddays (days marked red) | week (3 days ticked green) ----------------------------
export function calendar(o: SceneOpts): Built {
  const v = o.variant ?? "saturdays";
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#1a1612");
  flatLights(scene, { sky: "#fff4e2", ground: "#3d3226", hemi: 2.4, sunI: 1.2, dir: [1, 2, 5] });
  const wall = canvasTex(32, 32, (g) => grain(g, 0, 0, 32, 32, v === "baddays" ? "#5b3a3a" : "#6b7c74", 0.06, 31, 2), [6, 6]);
  scene.add(plane(14, 14, mat(wall), [0, 0, -0.05]));
  const title = { saturdays: "1965", tuesday: "THIS WEEK", weeks: "14 WEEKS", week: "EVERY WEEK", baddays: "THIS MONTH" }[v] ?? "";
  const page = textTex(140, 168, "#f2ede0", (g) => {
    g.fillStyle = v === "baddays" ? "#8a1f1f" : "#c23a2b";
    g.fillRect(0, 0, 140, 26);
    g.fillStyle = "#ffffff";
    g.font = "bold 14px Arial";
    g.fillText(title, 70, 14);
    g.font = "bold 9px Arial";
    g.fillStyle = "#555555";
    ["M", "T", "W", "T", "F", "S", "S"].forEach((d, i) => g.fillText(d, 10 + i * 20, 34));
    const mark = (x: number, y: number, col: string, kind: "x" | "tick") => {
      g.strokeStyle = col;
      g.lineWidth = 3;
      g.beginPath();
      if (kind === "x") {
        g.moveTo(x + 4, y + 4); g.lineTo(x + 16, y + 20); g.moveTo(x + 16, y + 4); g.lineTo(x + 4, y + 20);
      } else {
        g.moveTo(x + 4, y + 12); g.lineTo(x + 8, y + 18); g.lineTo(x + 16, y + 5);
      }
      g.stroke();
      g.lineWidth = 1;
    };
    for (let rI = 0; rI < 5; rI++) {
      for (let c = 0; c < 7; c++) {
        const x = c * 20;
        const y = 42 + rI * 25;
        g.strokeStyle = "#cfc6b0";
        g.strokeRect(x + 1, y, 18, 23);
        if (v === "saturdays" && c === 5) mark(x, y, "#c4211b", "x");
        if (v === "weeks" && (c === 1 || c === 4)) mark(x, y, "#2e9a3e", "tick");
        if (v === "week" && rI === 2 && (c === 0 || c === 2 || c === 4)) mark(x, y, "#2e9a3e", "tick");
        if (v === "baddays" && (rI * 7 + c) % 3 !== 1) {
          g.fillStyle = "rgba(160,20,20,0.55)";
          g.fillRect(x + 3, y + 3, 14, 18);
        }
      }
    }
    if (v === "tuesday") {
      g.strokeStyle = "#c4211b";
      g.lineWidth = 3;
      g.beginPath();
      g.ellipse(30, 42 + 25 * 2 + 11, 13, 15, 0, 0, Math.PI * 2);
      g.stroke();
      g.fillStyle = "#c4211b";
      g.font = "bold 9px Arial";
      g.fillText("5s?", 30, 42 + 25 * 2 + 12);
    }
  });
  scene.add(box(1.4, 1.68, 0.03, mat(page), [0, 1.6, 0]));
  scene.add(cyl(0.02, 0.02, 0.06, 5, mat("#333333"), [0, 2.47, 0.03], [Math.PI / 2, 0, 0]));
  let look: [number, number, number] = [0, 1.6, 0];
  let camera = cam(45, [0.2, 1.6, 2.4], look);
  if (v === "tuesday") {
    const h = buildHero("shock", "handsOnHead");
    h.position.set(0.95, 0, 0.9);
    h.rotation.y = -0.5;
    scene.add(h);
    look = [0.3, 1.4, 0.3];
    camera = cam(50, [0.0, 1.5, 4.6], look);
  }
  return { scene, camera, animate: pushIn(camera, look, v === "tuesday" ? 0.08 : 0.15) };
}

// --- Chalkboard. variant: fixtures (fixture list) | table (league table) ---------------------------------------
export function board(o: SceneOpts): Built {
  const v = o.variant ?? "fixtures";
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#211a14");
  flatLights(scene, { sky: "#fff3df", ground: "#3a2c20", hemi: 2.2, sunI: 1.1, dir: [-1, 3, 5] });
  const wall = canvasTex(32, 32, (g) => grain(g, 0, 0, 32, 32, "#8b8676", 0.07, 41, 2), [6, 6]);
  scene.add(plane(14, 14, mat(wall), [0, 0, -0.06]));
  const chalk = textTex(192, 128, "#24382d", (g) => {
    g.fillStyle = "#e9efe6";
    if (v === "fixtures") {
      g.font = "bold 14px Arial";
      g.fillText("FIXTURES", 96, 14);
      g.font = "11px Arial";
      const pairs = [[1, 6], [3, 8], [2, 5], [7, 9], [4, 1], [6, 3]];
      pairs.forEach(([a, b], i) => g.fillText(`CLUB ${a}   v   CLUB ${b}`, 96, 34 + i * 15));
    } else {
      g.font = "bold 13px Arial";
      g.fillText("LEAGUE TABLE", 96, 13);
      g.font = "11px Arial";
      const pts = [19, 17, 14, 12, 11, 9, 7, 5, 2];
      g.textAlign = "left";
      pts.forEach((p, i) => g.fillText(`${i + 1}.  CLUB ${[4, 1, 7, 2, 9, 3, 6, 8, 5][i]}`, 16, 30 + i * 11));
      g.textAlign = "right";
      pts.forEach((p, i) => g.fillText(String(p), 176, 30 + i * 11));
    }
  }, 6);
  scene.add(box(2.4, 1.6, 0.05, mat("#5a3b22"), [0, 1.6, -0.02]));
  scene.add(plane(2.25, 1.47, mat(chalk), [0, 1.6, 0.01]));
  scene.add(box(2.4, 0.06, 0.12, mat("#5a3b22"), [0, 0.8, 0.05]));
  scene.add(box(0.12, 0.03, 0.03, mat("#f4f4ee"), [0.6, 0.845, 0.06]));
  const look: [number, number, number] = [0, 1.55, 0];
  const camera = cam(46, [0.5, 1.4, 2.6], look);
  return { scene, camera, animate: pushIn(camera, look, 0.14) };
}

// --- Prison library shelf: a sparse shelf, one red book pulled out and lit -----------------------------------
export function shelf(o: SceneOpts): Built {
  void o;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#120e0a");
  flatLights(scene, { sky: "#ffe8c8", ground: "#2e2218", hemi: 1.8, sunI: 0.8, dir: [1, 2, 4] });
  const lamp = new THREE.PointLight("#ffd98a", 6, 6, 1);
  lamp.position.set(0.4, 1.9, 1.2);
  scene.add(lamp);
  const wm = mat(canvasTex(32, 16, (g) => grain(g, 0, 0, 32, 16, "#5b3a22", 0.1, 51, 2), [3, 1]));
  scene.add(box(2.6, 2.4, 0.05, wm, [0, 1.3, -0.35]));
  for (const y of [0.3, 1.0, 1.7, 2.4]) scene.add(box(2.6, 0.05, 0.7, wm, [0, y, 0]));
  scene.add(box(0.05, 2.4, 0.7, wm, [-1.3, 1.3, 0]), box(0.05, 2.4, 0.7, wm, [1.3, 1.3, 0]));
  const r = rng(77);
  const cols = ["#6e2b2b", "#2b4a6e", "#4b5e2c", "#6b5a3a", "#3d3d3d"];
  for (const y of [0.33, 1.03, 1.73]) {
    let x = -1.15;
    const n = y === 1.03 ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const h = 0.42 + r() * 0.15;
      scene.add(box(0.09, h, 0.42, mat(cols[Math.floor(r() * cols.length)]), [x, y + h / 2, 0], [0, 0, i === n - 1 ? 0.25 : 0]));
      x += 0.12 + (i === n - 1 ? 0.2 : 0);
    }
  }
  const cover = textTex(64, 96, "#9b2a22", (g) => {
    g.fillStyle = "#f1d58a";
    g.fillRect(6, 6, 52, 2);
    g.fillRect(6, 88, 52, 2);
    g.font = "bold 10px Arial";
    g.fillText("LAWS", 32, 30);
    g.fillText("OF THE", 32, 44);
    g.fillText("GAME", 32, 58);
    g.strokeStyle = "#f1d58a";
    g.beginPath();
    g.arc(32, 76, 6, 0, Math.PI * 2);
    g.stroke();
  }, 9);
  const book = group([0.35, 1.32, 0.45], [0.05, -0.35, 0]);
  const red = mat("#9b2a22");
  book.add(box(0.36, 0.52, 0.08, [red, red, red, red, mat(cover), red]));
  book.add(box(0.34, 0.5, 0.07, mat("#efe6cf"), [0.012, 0, 0]));
  scene.add(book);
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.47, 16), glow("#ffe08a", { transparent: true, opacity: 0.6 }));
  halo.position.set(0.35, 1.32, 0.4);
  scene.add(halo);
  const look: [number, number, number] = [0.25, 1.3, 0.3];
  const camera = cam(44, [-0.3, 1.45, 2.4], look);
  const push = pushIn(camera, look, 0.22);
  return {
    scene,
    camera,
    animate: (t) => {
      push(t);
      book.rotation.y = -0.35 + Math.sin(t * 1.5) * 0.06;
    },
  };
}

// --- Void with one floating object. object: cross | whistle | shirts | trophy | bone | clipboard | stopwatch
//     | ball | phone. tint: red | green | blue | purple | gold. bone variant: dense | bored ----------------------
const TINTS: Record<string, string> = { red: "#6e0d16", green: "#0f5a2a", blue: "#0f2f6a", purple: "#3d1466", gold: "#6a4a0c" };
export function float(o: SceneOpts): Built {
  const scene = new THREE.Scene();
  const base = TINTS[o.tint ?? "purple"] ?? TINTS.purple;
  const ripple = canvasTex(128, 64, (g, w, h) => {
    for (let y = 0; y < h; y += 2) {
      for (let x = 0; x < w; x += 2) {
        const v = Math.sin((x / w) * Math.PI * 6 + Math.sin((y / h) * Math.PI * 4) * 2) * 0.5 + 0.5;
        g.fillStyle = shade(base, (v - 0.5) * 0.7);
        g.fillRect(x, y, 2, 2);
      }
    }
  }, [3, 2]);
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(40, 16, 10), glow(ripple, { side: THREE.BackSide })));
  flatLights(scene, { sky: "#ffffff", ground: "#777777", hemi: 2, sunI: 2, dir: [2, 3, 5] });
  const obj = new THREE.Group();
  const kind = o.object ?? "ball";
  let spin = 0.6;
  if (kind === "cross") {
    const m = mat("#e8302a");
    obj.add(box(2.4, 0.5, 0.4, m, [0, 0, 0], [0, 0, Math.PI / 4]), box(2.4, 0.5, 0.4, m, [0, 0, 0], [0, 0, -Math.PI / 4]));
    spin = 0.25;
  } else if (kind === "whistle") {
    const m = mat("#d9d9d4");
    obj.add(cyl(0.45, 0.45, 0.7, 10, m, [0, 0, 0], [Math.PI / 2, 0, 0]));
    obj.add(box(0.9, 0.36, 0.5, m, [0.55, 0.22, 0]));
    obj.add(cyl(0.12, 0.12, 0.3, 6, mat("#222222"), [0, 0.5, 0]));
    const cord = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.04, 3, 10), mat("#1f6fd0"));
    cord.position.set(-0.6, 0.4, 0);
    obj.add(cord);
  } else if (kind === "shirts") {
    // nine club shirts on three lines = nine clubs, three leagues
    const cols = ["#c9302c", "#2d6fd0", "#f2f2ea", "#2e9a3e", "#e3b04b", "#6b2b8a", "#1d1d24", "#e86a1e", "#3fb6c9"];
    for (let i = 0; i < 9; i++) {
      const s = group([(i % 3) * 1.05 - 1.05, 1.0 - Math.floor(i / 3) * 1.0, 0]);
      const m = mat(cols[i]);
      s.add(box(0.6, 0.7, 0.08, m), box(0.25, 0.22, 0.08, m, [-0.38, 0.22, 0], [0, 0, 0.5]), box(0.25, 0.22, 0.08, m, [0.38, 0.22, 0], [0, 0, -0.5]));
      obj.add(s);
    }
    for (let k = 0; k < 3; k++) obj.add(box(3.4, 0.02, 0.02, mat("#dddddd"), [0, 1.37 - k * 1.0, 0]));
    spin = 0.12;
  } else if (kind === "trophy") {
    const g2 = mat("#e3b54a");
    obj.add(cyl(0.7, 0.35, 0.9, 8, g2, [0, 0.55, 0]), cyl(0.1, 0.12, 0.5, 6, g2, [0, -0.15, 0]), box(0.9, 0.3, 0.6, mat("#3a2517"), [0, -0.55, 0]));
    for (const s of [-1, 1]) {
      const h = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.06, 4, 8, Math.PI), g2);
      h.position.set(s * 0.72, 0.6, 0);
      h.rotation.z = (s * -Math.PI) / 2;
      obj.add(h);
    }
  } else if (kind === "bone") {
    // a shin bone: shaft with knobbly ends; "dense" glows green and fattens, "bored" gets a sleepy face
    const dense = o.variant === "dense";
    const m = mat(dense ? "#f3fff0" : "#efe6d2");
    const r = dense ? 0.3 : 0.22;
    obj.add(cyl(r, r, 2.4, 7, m));
    for (const y of [-1.25, 1.25]) for (const x of [-0.22, 0.22]) obj.add(blob(r * 1.5, m, [x, y, 0], 1));
    if (dense) {
      for (const y of [-0.6, 0, 0.6]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.03, 3, 14), glow("#7dff9a"));
        ring.position.y = y;
        ring.rotation.x = Math.PI / 2;
        obj.add(ring);
      }
    }
    if (o.variant === "bored") {
      const face = textTex(64, 32, "#efe6d2", (g) => {
        g.fillStyle = "#2a1e14";
        g.fillRect(12, 13, 14, 3);
        g.fillRect(38, 13, 14, 3);
        g.fillRect(25, 23, 14, 2);
      }, 2);
      obj.add(plane(0.62, 0.31, mat(face), [0, 0.25, r + 0.01]));
      const z = textTex(32, 32, "#3d1466", (g) => {
        g.fillStyle = "#cfd8ff";
        g.font = "bold 22px Arial";
        g.fillText("z", 16, 17);
      }, 2);
      obj.add(plane(0.35, 0.35, glow(z, { transparent: true }), [0.55, 1.0, 0.3]));
      spin = 0.15;
    } else {
      spin = 0.35;
    }
    obj.rotation.z = 0.35;
  } else if (kind === "clipboard") {
    const sheet = textTex(64, 84, "#f4f1e8", (g) => {
      g.fillStyle = "#333333";
      g.font = "bold 8px Arial";
      g.fillText("STUDY", 32, 10);
      for (let i = 0; i < 6; i++) g.fillRect(8, 20 + i * 8, 30 + ((i * 13) % 18), 2);
      g.fillStyle = "#2e9a3e";
      g.fillRect(40, 58, 10, 16);
      g.fillStyle = "#9a9a9a";
      g.fillRect(26, 66, 10, 8);
    }, 3);
    obj.add(box(1.6, 2.1, 0.08, mat("#7a5232")), plane(1.45, 1.9, mat(sheet), [0, -0.05, 0.045]), box(0.6, 0.18, 0.1, mat("#aaaaaa"), [0, 1.0, 0.06]));
    spin = 0.3;
  } else if (kind === "stopwatch") {
    const faceT = textTex(64, 64, "#f4f1e8", (g) => {
      g.strokeStyle = "#222222";
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        g.beginPath();
        g.moveTo(32 + Math.sin(a) * 24, 32 - Math.cos(a) * 24);
        g.lineTo(32 + Math.sin(a) * 28, 32 - Math.cos(a) * 28);
        g.stroke();
      }
      g.fillStyle = "rgba(46,154,62,0.6)";
      g.beginPath();
      g.moveTo(32, 32);
      g.arc(32, 32, 22, -Math.PI / 2, Math.PI);
      g.fill();
    }, 4);
    obj.add(cyl(1.0, 1.0, 0.3, 14, mat("#c9c9c4"), [0, 0, 0], [Math.PI / 2, 0, 0]));
    const f = new THREE.Mesh(new THREE.CircleGeometry(0.88, 14), mat(faceT));
    f.position.z = 0.16;
    obj.add(f, cyl(0.12, 0.12, 0.3, 6, mat("#888888"), [0, 1.15, 0]), box(0.3, 0.12, 0.12, mat("#c23a2b"), [0, 1.35, 0]));
    spin = 0.3;
  } else if (kind === "phone") {
    const screen = textTex(64, 120, "#0d1512", (g) => {
      const bub = (y: number, w: number, right: boolean, col: string) => {
        g.fillStyle = col;
        g.fillRect(right ? 60 - w : 4, y, w, 12);
      };
      bub(8, 40, false, "#2b3a34");
      bub(24, 30, true, "#1f8a4c");
      bub(40, 46, false, "#2b3a34");
      bub(56, 26, true, "#1f8a4c");
      bub(72, 38, false, "#2b3a34");
      g.fillStyle = "#9fe870";
      g.font = "bold 10px Arial";
      g.fillText("I'M IN", 32, 96);
      g.fillRect(14, 104, 36, 2);
    }, 5);
    obj.add(box(1.2, 2.3, 0.12, mat("#1a1a1e")), plane(1.06, 2.0, glow(screen), [0, 0, 0.065]));
    spin = 0.3;
  } else {
    obj.add(ball(0.9));
  }
  scene.add(obj);
  for (const [r2, z] of [[1.9, -0.6], [2.4, -1.0]] as const) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r2, 0.03, 3, 18), glow(shade(base, 0.6)));
    ring.position.z = z;
    scene.add(ring);
  }
  const camera = cam(45, [0, 0.1, 6.4], [0, 0.1, 0]);
  return {
    scene,
    camera,
    animate: (t) => {
      obj.rotation.y = -0.4 + t * spin;
      obj.position.y = Math.sin(t * 2) * 0.05;
    },
  };
}

// --- Jogging path in a park at golden hour. variant: hero | runners (two extras) | loop (low, close) ------------
export function track(o: SceneOpts): Built {
  const v = o.variant ?? "hero";
  const scene = new THREE.Scene();
  scene.background = gradient([[0, "#8fb6e0"], [0.6, "#f3d3a2"], [1, "#f7e6c4"]]);
  flatLights(scene, { sky: "#fff6e4", ground: "#4f6b3a", sunI: 1.5, dir: [-4, 5, 3] });
  scene.add(plane(80, 80, mat(canvasTex(64, 64, (g) => grain(g, 0, 0, 64, 64, "#5d8f3e", 0.12, 61, 2), [10, 10])), [0, 0, 0], [-Math.PI / 2, 0, 0]));
  scene.add(plane(60, 2.2, mat(canvasTex(32, 32, (g) => grain(g, 0, 0, 32, 32, "#b9a27c", 0.1, 63, 2), [20, 1])), [0, 0.01, 0], [-Math.PI / 2, 0, 0]));
  const r = rng(71);
  for (let x = -28; x < 28; x += 3 + r() * 3) {
    const z = -4 - r() * 6;
    scene.add(cyl(0.12, 0.16, 1.4, 5, mat("#5a3d26"), [x, 0.7, z]));
    scene.add(blob(0.9 + r() * 0.5, mat(shade("#3f7a34", r() * 0.2 - 0.1)), [x, 2.0, z], [1, 1.2, 1]));
  }
  for (let x = -24; x < 24; x += 8) {
    scene.add(cyl(0.05, 0.06, 3, 5, mat("#2d3136"), [x, 1.5, -1.6]));
    scene.add(box(0.4, 0.15, 0.25, glow("#fff1c0"), [x + 0.15, 3, -1.6]));
  }
  const mtn = silhouette([[-80, 0], [-45, 9], [-20, 15], [14, 15.5], [26, 10], [80, 0]], "#9a8fb0");
  mtn.position.set(0, 0, -90);
  scene.add(mtn);
  let look: [number, number, number] = [0, 1.0, 0];
  let camera = cam(48, [-1.6, 1.2, 3.6], look);
  if (v === "runners") {
    scene.add(extra(PLAYER(1), "run", [-0.6, 0, -0.2], Math.PI / 2));
    scene.add(extra({ ...PLAYER(5), shirt: "#7a7f86", band: "#6a6f76", sleeve: "#7a7f86" }, "run", [0.8, 0, 0.3], Math.PI / 2));
    look = [0.1, 1.0, 0];
    camera = cam(50, [-1.4, 1.3, 4.2], look);
  } else {
    const h = buildHero(o.expression ?? "neutral", "run");
    h.rotation.y = Math.PI / 2;
    scene.add(h);
    if (v === "loop") {
      look = [0, 0.45, 0];
      camera = cam(44, [-0.4, 0.5, 2.0], look);
    }
  }
  return { scene, camera, animate: drift(camera, look, 0.4) };
}

// --- A crowd that runs to the horizon: rows of tiny figures (1.2 million people) ---------------------------
export function crowd(o: SceneOpts): Built {
  void o;
  const scene = new THREE.Scene();
  scene.background = gradient([[0, "#1b2a4a"], [1, "#6f86b0"]]);
  flatLights(scene, { sky: "#e8eeff", ground: "#2a3346", sunI: 1.2, dir: [2, 5, 4] });
  scene.add(plane(400, 400, mat("#3a4a3a"), [0, 0, 0], [-Math.PI / 2, 0, 0]));
  const cols = ["#c9302c", "#2d6fd0", "#e3b04b", "#2e9a3e", "#f2f2ea", "#6b2b8a", "#e86a1e"];
  const n = 2600;
  const bm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.34, 0.9, 0.22), new THREE.MeshLambertMaterial({ flatShading: true }), n);
  const hm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.15, 6, 4), new THREE.MeshLambertMaterial({ color: "#a8714b", flatShading: true }), n);
  const m4 = new THREE.Matrix4();
  const c = new THREE.Color();
  const r = rng(91);
  let i = 0;
  for (let row = 0; row < 52 && i < n; row++) {
    for (let col = -25; col < 25 && i < n; col++) {
      const x = col * 0.9 + (r() - 0.5) * 0.4;
      const z = -row * 1.1 - (r() - 0.5) * 0.4;
      bm.setMatrixAt(i, m4.makeTranslation(x, 0.45, z));
      bm.setColorAt(i, c.set(cols[Math.floor(r() * cols.length)]));
      hm.setMatrixAt(i, m4.makeTranslation(x, 1.05, z));
      i++;
    }
  }
  scene.add(bm, hm);
  const look: [number, number, number] = [0, 0.4, -20];
  const camera = cam(50, [0, 4.5, 6], look);
  return { scene, camera, animate: pushIn(camera, look, 0.1) };
}

// --- Two bars growing in: tall grey (more bad days, no exercise) vs short green (exercise) ---------------------
export function chart(o: SceneOpts): Built {
  void o;
  const scene = new THREE.Scene();
  scene.background = gradient([[0, "#0e1a2e"], [1, "#24365a"]]);
  flatLights(scene, { sky: "#ffffff", ground: "#203050", hemi: 2.2, sunI: 1.6, dir: [2, 4, 5] });
  scene.add(plane(8, 6, mat(canvasTex(32, 32, (g) => {
    grain(g, 0, 0, 32, 32, "#14223a", 0.05, 81, 2);
    g.fillStyle = "#2a3d62";
    g.fillRect(0, 31, 32, 1);
  }, [1, 6])), [0, 1.8, -0.5]));
  const a = box(0.9, 1, 0.9, mat("#8a8f98"));
  const b = box(0.9, 1, 0.9, mat("#3fcf5e"));
  const hA = 2.8;
  const hB = 2.8 * 0.57; // about 43% fewer bad days
  a.position.x = -0.75;
  b.position.x = 0.75;
  scene.add(a, b);
  const ia = new THREE.Group();
  ia.add(blob(0.22, mat("#c9ccd2"), [0, 0, 0], [1.4, 0.8, 0.8], 0), blob(0.18, mat("#c9ccd2"), [0.2, 0.08, 0], 1));
  ia.position.x = -0.75;
  const ib = ball(0.25);
  ib.position.x = 0.75;
  scene.add(ia, ib);
  scene.add(box(3.2, 0.06, 1.2, mat("#cfd6e4"), [0, -0.03, 0]));
  const look: [number, number, number] = [0, 1.3, 0];
  const camera = cam(46, [0.3, 1.7, 8.2], look);
  const push = pushIn(camera, look, 0.06);
  return {
    scene,
    camera,
    animate: (t) => {
      const e = 1 - Math.pow(1 - Math.min(1, t / 0.8), 3);
      a.scale.y = Math.max(0.01, hA * e);
      a.position.y = (hA * e) / 2;
      b.scale.y = Math.max(0.01, hB * e);
      b.position.y = (hB * e) / 2;
      ia.position.y = hA * e + 0.4;
      ib.position.y = hB * e + 0.4;
      ib.rotation.y = t;
      push(t);
    },
  };
}
