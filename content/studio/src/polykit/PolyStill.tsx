// Renders a polykit scene: 3D drawn at 360x640, shown 3x with hard pixels
// (1080x1920), caption drawn on top at full resolution so it stays sharp.
// Works as a Still (one frame) and as a Composition (camera moves with time).
import React, { useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { loadFont } from "@remotion/google-fonts/Baloo2";
import * as THREE from "three";
import { LOW_H, LOW_W, SCALE } from "./kit";
import { SCENES, type Built, type SceneName } from "./scenes";
import type { Expression, Pose } from "./hero";

const { fontFamily } = loadFont("normal", { weights: ["800"], subsets: ["latin"] });

export type PolyProps = {
  scene: SceneName;
  caption?: string;
  // words in the caption to colour (style guide: key words in green or red)
  emphasis?: { word: string; color: string }[];
  expression?: Expression;
  pose?: Pose;
  variant?: string;
  object?: string;
  tint?: string;
};

export const PolyStill: React.FC<PolyProps> = ({ scene, caption, emphasis = [], expression, pose, variant, object, tint }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const world = useRef<{ built: Built; renderer: THREE.WebGLRenderer } | null>(null);
  const [handle] = useState(() => delayRender("polykit scene"));

  useLayoutEffect(() => {
    const renderer = new THREE.WebGLRenderer({ canvas: canvasRef.current!, antialias: false, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1);
    renderer.setSize(LOW_W, LOW_H, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    world.current = { built: SCENES[scene]({ expression, pose, variant, object, tint }), renderer };
    return () => {
      renderer.dispose();
      world.current = null;
    };
  }, [scene, expression, pose, variant, object, tint]);

  useLayoutEffect(() => {
    const w = world.current;
    if (!w) return;
    w.built.animate(frame / fps);
    w.renderer.render(w.built.scene, w.built.camera);
    continueRender(handle);
  }, [frame, fps, handle, scene, expression, pose, variant, object, tint]);

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <canvas
        ref={canvasRef}
        width={LOW_W}
        height={LOW_H}
        style={{ width: LOW_W * SCALE, height: LOW_H * SCALE, imageRendering: "pixelated" }}
      />
      {caption ? <PolyCaption text={caption} emphasis={emphasis} /> : null}
    </AbsoluteFill>
  );
};

// Caption at full resolution: yellow, black outline, lowercase, key words bigger in green or red.
export const PolyCaption: React.FC<{ text: string; emphasis?: { word: string; color: string }[] }> = ({ text, emphasis = [] }) => {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  return (
    <div
      style={{
        position: "absolute",
        top: "64%",
        left: 60,
        right: 60,
        textAlign: "center",
        fontFamily,
        fontWeight: 800,
        fontSize: 104,
        lineHeight: 1.05,
        color: "#ffe53b",
        WebkitTextStroke: "14px #000",
        paintOrder: "stroke fill",
      }}
    >
      {words.map((wd, i) => {
        const em = emphasis.find((e) => e.word.toLowerCase() === wd.replace(/[^a-z0-9%.]/g, "").replace(/\.$/, ""));
        return (
          <span key={i} style={em ? { color: em.color, fontSize: 124 } : undefined}>
            {wd}
            {i < words.length - 1 ? " " : ""}
          </span>
        );
      })}
    </div>
  );
};
