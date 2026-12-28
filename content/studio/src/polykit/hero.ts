// Our recurring hero, built from primitives. Matches the first episode:
// curly black hair, big moustache, mustard shirt with a purple chest band,
// purple sleeves, number 0 on the back. Fictional, no real person's likeness.
// Expressions swap the face texture (style guide: no lip sync, swap faces).
// `look` overrides make background extras (other shirts, no moustache, short hair) from the same rig.
import * as THREE from "three";
import { box, blob, canvasTex, cyl, grain, group, mat } from "./kit";

export type Expression = "neutral" | "shock" | "grin";
export type Pose = "stand" | "cheer" | "handsOnHead" | "sit" | "sitHandsOnHead" | "run" | "kick" | "jump" | "point";

export const HERO = {
  skin: "#c68a5e",
  hair: "#17110d",
  shirt: "#d9a52c",
  band: "#5b2a86",
  shorts: "#1d1d24",
  sock: "#f1efe8",
  boot: "#111114",
};

export type Look = typeof HERO & { moustache: boolean; number: string; hairStyle: "curly" | "short" | "bun"; sleeve?: string };
const DEFAULT_LOOK: Look = { ...HERO, moustache: true, number: "0", hairStyle: "curly" };

// Face is painted on a 128x64 canvas wrapped round a low-poly sphere.
// The front of the sphere sits at x = 32 (u = 0.25), the equator at y = 32.
function faceTex(expr: Expression, L: Look): THREE.CanvasTexture {
  return canvasTex(128, 64, (g) => {
    grain(g, 0, 0, 128, 64, L.skin, 0.05, 7, 2);
    const cx = 32;
    const px = (x: number, y: number, w: number, h: number, c: string) => {
      g.fillStyle = c;
      g.fillRect(cx + x, y, w, h);
    };
    px(-1, 29, 3, 7, shadeDark(L.skin, 0.8)); // nose shadow
    const eyeY = expr === "shock" ? 24 : 26;
    const eyeH = expr === "shock" ? 5 : expr === "grin" ? 2 : 3;
    for (const s of [-1, 1]) {
      const ex = s < 0 ? -10 : 5;
      px(ex, eyeY, 6, eyeH, "#f4f1ea");
      px(ex + (s < 0 ? 3 : 1), eyeY + (expr === "shock" ? 1 : 0), 2, Math.min(3, eyeH), "#1b130e");
      const by = expr === "shock" ? 19 : 22; // brows: raised and arched for shock, low for neutral
      px(ex - 1, by, 8, 2, L.hair);
      if (expr === "shock") px(s < 0 ? ex + 3 : ex, by - 1, 4, 1, L.hair);
    }
    if (L.moustache) {
      // big moustache, drooping at the ends
      px(-8, 37, 17, 2, L.hair);
      px(-10, 39, 21, 2, L.hair);
      px(-11, 41, 5, 2, L.hair);
      px(7, 41, 5, 2, L.hair);
      px(-12, 43, 3, 2, L.hair);
      px(10, 43, 3, 2, L.hair);
    }
    if (expr === "shock") {
      px(-3, 42, 7, 8, "#3a0f12");
      px(-2, 42, 5, 1, "#efe8dc");
      px(-2, 48, 5, 2, "#b5414b");
    } else if (expr === "grin") {
      px(-6, 42, 13, 4, "#3a0f12");
      px(-5, 42, 11, 2, "#f4efe4");
    } else {
      px(-3, 43, 7, 1, "#5a2b22");
    }
    if (L.moustache) px(-6, 52, 13, 2, shadeDark(L.skin, 0.85)); // stubble line on the chin
  });
}

// Shirt panels: base colour with a chest band; the back carries the number.
function shirtTex(side: "front" | "back" | "side", L: Look): THREE.CanvasTexture {
  return canvasTex(64, 64, (g) => {
    grain(g, 0, 0, 64, 64, L.shirt, 0.06, side.length * 13, 2);
    grain(g, 0, 12, 64, 12, L.band, 0.08, 3, 2);
    if (side === "front") {
      g.fillStyle = shadeDark(L.shirt);
      g.fillRect(26, 0, 12, 5); // collar
    }
    if (side === "back" && L.number) {
      g.fillStyle = "#f6f1e4";
      g.font = "bold 30px Arial, Helvetica, sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(L.number, 32, 44);
    }
  });
}
const shadeDark = (hex: string, f = 0.6) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${((n >> 16) & 255) * f},${((n >> 8) & 255) * f},${(n & 255) * f})`;
};

// One arm. Pivot sits at the shoulder; `elbow` is a child group.
function arm(side: 1 | -1, L: Look) {
  const skin = mat(L.skin);
  const shoulder = group([side * 0.3, 0.5, 0]);
  shoulder.add(cyl(0.085, 0.075, 0.24, 6, mat(L.sleeve ?? L.band), [0, -0.1, 0]));
  shoulder.add(cyl(0.055, 0.052, 0.12, 6, skin, [0, -0.26, 0]));
  const elbow = group([0, -0.31, 0]);
  elbow.add(cyl(0.052, 0.045, 0.26, 6, skin, [0, -0.13, 0]));
  // hand: palm plus separate thumb and a finger block (hands get close-ups)
  const hand = group([0, -0.3, 0]);
  hand.add(box(0.075, 0.09, 0.045, skin, [0, -0.02, 0]));
  hand.add(box(0.07, 0.06, 0.04, skin, [0, -0.09, 0.005]));
  hand.add(box(0.025, 0.06, 0.03, skin, [side * -0.045, -0.02, 0.02], [0, 0, side * -0.5]));
  elbow.add(hand);
  shoulder.add(elbow);
  return { shoulder, elbow };
}

// One leg. Pivot sits at the hip; `knee` is a child group.
function leg(side: 1 | -1, L: Look) {
  const skin = mat(L.skin);
  const hip = group([side * 0.11, 0.8, 0]);
  hip.add(box(0.2, 0.2, 0.24, mat(L.shorts), [0, -0.08, 0]));
  hip.add(cyl(0.07, 0.065, 0.22, 6, skin, [0, -0.27, 0]));
  const knee = group([0, -0.38, 0]);
  knee.add(cyl(0.062, 0.05, 0.14, 6, skin, [0, -0.06, 0]));
  knee.add(cyl(0.064, 0.055, 0.2, 6, mat(L.sock), [0, -0.22, 0]));
  knee.add(box(0.12, 0.09, 0.25, mat(L.boot), [0, -0.37, 0.04]));
  hip.add(knee);
  return { hip, knee };
}

export function buildHero(expr: Expression = "neutral", pose: Pose = "stand", look: Partial<Look> = {}): THREE.Group {
  const L: Look = { ...DEFAULT_LOOK, ...look };
  const root = new THREE.Group();
  root.add(box(0.42, 0.2, 0.26, mat(L.shorts), [0, 0.86, 0])); // pelvis
  const lA = leg(1, L);
  const lB = leg(-1, L);
  root.add(lA.hip, lB.hip);

  // upper body pivots at the waist
  const torso = group([0, 0.98, 0]);
  const side = mat(shirtTex("side", L));
  torso.add(box(0.48, 0.6, 0.27, [side, side, mat(L.shirt), mat(L.shirt), mat(shirtTex("front", L)), mat(shirtTex("back", L))], [0, 0.3, 0]));
  torso.add(cyl(0.06, 0.065, 0.1, 6, mat(L.skin), [0, 0.64, 0]));

  const head = group([0, 0.86, 0]);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), mat(faceTex(expr, L)));
  skull.scale.set(1, 1.15, 1.02);
  head.add(skull);
  head.add(blob(0.04, mat(L.skin), [0.17, -0.01, 0], [0.5, 1, 0.8]));
  head.add(blob(0.04, mat(L.skin), [-0.17, -0.01, 0], [0.5, 1, 0.8]));
  const hair = mat(L.hair);
  if (L.hairStyle === "curly") {
    // a cluster of low-poly lumps over the top and back
    const curls: [number, number, number, number][] = [
      [0, 0.17, 0.02, 0.09], [0.08, 0.15, 0.04, 0.075], [-0.08, 0.15, 0.04, 0.075], [0.12, 0.09, -0.02, 0.07],
      [-0.12, 0.09, -0.02, 0.07], [0.05, 0.16, -0.08, 0.08], [-0.05, 0.16, -0.08, 0.08], [0, 0.08, -0.14, 0.085],
      [0.1, 0.03, -0.11, 0.07], [-0.1, 0.03, -0.11, 0.07], [0.03, 0.15, 0.1, 0.06], [-0.04, 0.14, 0.11, 0.055],
      [0.11, 0.11, 0.08, 0.05], [-0.11, 0.11, 0.08, 0.05],
    ];
    for (const [x, y, z, r] of curls) head.add(blob(r, hair, [x, y, z], [1, 0.9, 1]));
  } else {
    // short crop: a flattened cap over the top and back
    head.add(blob(0.175, hair, [0, 0.06, -0.02], [1.02, 0.75, 1.04], 1));
    if (L.hairStyle === "bun") head.add(blob(0.08, hair, [0, 0.12, -0.16], 1));
  }
  torso.add(head);

  const aA = arm(1, L);
  const aB = arm(-1, L);
  torso.add(aA.shoulder, aB.shoulder);
  root.add(torso);

  // poses (angles in radians; +z on the +x arm swings it outward)
  aA.shoulder.rotation.z = 0.12;
  aB.shoulder.rotation.z = -0.12;
  aA.elbow.rotation.x = aB.elbow.rotation.x = -0.15;
  if (pose === "cheer") {
    aB.shoulder.rotation.set(-0.15, 0, -2.55);
    aB.elbow.rotation.x = -0.6;
    aA.shoulder.rotation.set(-0.5, 0, 0.35);
    aA.elbow.rotation.x = -1.2;
    head.rotation.x = -0.12;
  }
  if (pose === "handsOnHead" || pose === "sitHandsOnHead") {
    for (const [a, s] of [[aA, 1], [aB, -1]] as const) {
      a.shoulder.rotation.set(-0.35, 0, s * 2.45);
      a.elbow.rotation.set(0, 0, s * 2.35);
    }
    head.rotation.x = -0.08;
  }
  if (pose === "sit" || pose === "sitHandsOnHead") {
    for (const l of [lA, lB]) {
      l.hip.rotation.x = -1.45;
      l.knee.rotation.x = 1.45;
    }
    torso.rotation.x = -0.12;
    if (pose === "sit") {
      aA.shoulder.rotation.x = aB.shoulder.rotation.x = -0.5;
      aA.elbow.rotation.x = aB.elbow.rotation.x = -0.9;
    }
  }
  if (pose === "run") {
    // mid-stride: opposite arm and leg forward, body leaning in
    lA.hip.rotation.x = -0.75;
    lA.knee.rotation.x = 0.55;
    lB.hip.rotation.x = 0.55;
    lB.knee.rotation.x = 1.15;
    aA.shoulder.rotation.x = 0.7;
    aB.shoulder.rotation.x = -0.8;
    aA.elbow.rotation.x = aB.elbow.rotation.x = -1.3;
    torso.rotation.x = 0.22;
    root.position.y = 0.05;
  }
  if (pose === "kick") {
    // striking leg swung through, standing leg slightly bent, arms out for balance
    lA.hip.rotation.x = -1.15;
    lA.knee.rotation.x = 0.2;
    lB.knee.rotation.x = 0.25;
    lB.hip.rotation.x = 0.12;
    aA.shoulder.rotation.set(0.2, 0, 1.05);
    aB.shoulder.rotation.set(-0.3, 0, -1.2);
    torso.rotation.x = -0.18;
  }
  if (pose === "jump") {
    lA.hip.rotation.x = lB.hip.rotation.x = -0.35;
    lA.knee.rotation.x = lB.knee.rotation.x = 0.8;
    aA.shoulder.rotation.set(-0.2, 0, 2.7);
    aB.shoulder.rotation.set(-0.2, 0, -2.7);
    root.position.y = 0.45;
  }
  if (pose === "point") {
    aA.shoulder.rotation.set(-1.45, 0, 0.1);
    aA.elbow.rotation.x = 0;
    head.rotation.y = 0.15;
  }
  return root;
}

// Height of the hero's seat (bottom of the shorts) above the root, for sitting.
export const HERO_SEAT = 0.74;
