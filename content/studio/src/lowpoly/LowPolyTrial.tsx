import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  OffthreadVideo,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
  type CalculateMetadataFunction,
} from "remotion";
import { C, F, SAFE_9x16 } from "../brand";
import { Wordmark } from "../components/Brandmarks";

// Wraps a finished edit (here: the low-poly "play vs watch" short) in the 5sFindr look without touching its picture
// or sound: a hook card on frame 0, a small brand mark + AI chip, an optional re-edit into segments (ad cuts), a crop
// for 4:5 / 1:1 feeds, and a Cyber-Swiss end card with one CTA and a spoken line.
// Input lives in content/ads/<slug>/props*.json; render with --public-dir content/ads/<slug>.

export const LP_FPS = 30;

export type LowPolyProps = {
  src: string; // source mp4, relative to the public dir
  format: "9x16" | "4x5" | "1x1";
  cropY?: number; // 0 = keep the top of the 9:16 frame, 1 = keep the bottom (4:5 / 1:1 only)
  segments: { from: number; to: number }[]; // seconds of the source, played in order
  clipVol?: number;
  hook: { lines: string[]; kicker: string; sec: number }; // *word* = pitch green
  chip?: string; // optional on-screen label (dropped by default since 24 Dec 2026)
  end: { kicker: string; headline: string[]; cta: string; site: string; plain: string; disclosure?: string; vo?: string; voAt?: number; sec: number };
  sfx?: { src: string; at: number; vol?: number }[]; // at = seconds of the output; negative = from the very end
};

const SIZE = { "9x16": [1080, 1920], "4x5": [1080, 1350], "1x1": [1080, 1080] } as const;
const clipSec = (p: LowPolyProps) => p.segments.reduce((s, g) => s + (g.to - g.from), 0);

export const calculateLowPolyMetadata: CalculateMetadataFunction<LowPolyProps> = ({ props }) => {
  const [width, height] = SIZE[props.format];
  return { width, height, fps: LP_FPS, durationInFrames: Math.round((clipSec(props) + props.end.sec) * LP_FPS) };
};

const green = (s: string) =>
  s.split(/(\*[^*]+\*)/).map((part, i) =>
    part.startsWith("*") ? (
      <span key={i} style={{ color: C.pitch }}>
        {part.slice(1, -1)}
      </span>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    ),
  );

// Layout units: 1 at 9:16; feeds are smaller frames but seen on bigger cards, so text shrinks less.
const useU = () => {
  const { height } = useVideoConfig();
  return height >= 1900 ? 1 : 0.82;
};
const useSafe = () => {
  const { height } = useVideoConfig();
  return height >= 1900 ? SAFE_9x16 : { top: 70, bottom: 70, left: 70, right: 70 };
};

const Marker: React.FC<{ size: number }> = ({ size }) => (
  <span style={{ display: "inline-block", width: size, height: size, background: C.pitch, marginRight: size * 1.1, transform: "translateY(-1px)" }} />
);

const Clip: React.FC<{ p: LowPolyProps }> = ({ p }) => {
  const { width, height } = useVideoConfig();
  const h = (width / 1080) * 1920;
  const top = -(h - height) * (p.cropY ?? 0.5);
  let at = 0;
  return (
    <>
      {p.segments.map((g, i) => {
        const len = Math.round((g.to - g.from) * LP_FPS);
        const from = at;
        at += len;
        const fadeIn = i > 0; // soften the audio seam at every internal cut
        return (
          <Sequence key={i} from={from} durationInFrames={len} name={`clip ${g.from}–${g.to}s`}>
            <OffthreadVideo
              src={staticFile(p.src)}
              startFrom={Math.round(g.from * LP_FPS)}
              endAt={Math.round(g.to * LP_FPS)}
              volume={(f) =>
                (p.clipVol ?? 1) *
                Math.min(
                  fadeIn ? interpolate(f, [0, 3], [0, 1], { extrapolateRight: "clamp" }) : 1,
                  interpolate(f, [len - 4, len], [1, 0], { extrapolateLeft: "clamp" }),
                )
              }
              style={{ position: "absolute", left: 0, top, width, height: h }}
            />
          </Sequence>
        );
      })}
    </>
  );
};

// Frame 0 is the cover, so the hook is fully on screen from the first frame and only animates out.
const Hook: React.FC<{ p: LowPolyProps }> = ({ p }) => {
  const frame = useCurrentFrame();
  const u = useU();
  const safe = useSafe();
  const outF = p.hook.sec * LP_FPS;
  const out = interpolate(frame, [outF - 6, outF], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.in(Easing.cubic) });
  return (
    <AbsoluteFill style={{ opacity: 1 - out }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 760 * u, background: `linear-gradient(180deg, ${C.ink900}F2 0%, ${C.ink900}C8 55%, ${C.ink900}00 100%)` }} />
      <div style={{ position: "absolute", top: safe.top, left: safe.left, right: safe.right, transform: `translateX(${-out * 40}px)` }}>
        <div style={{ fontFamily: F.mono, fontWeight: 500, fontSize: 25 * u, letterSpacing: "0.14em", color: C.dim, textTransform: "uppercase" }}>
          <Marker size={14 * u} />
          {p.hook.kicker}
        </div>
        <div style={{ height: 2, background: C.pitch, opacity: 0.85, margin: `${22 * u}px 0 ${26 * u}px`, width: "100%" }} />
        {p.hook.lines.map((l, i) => (
          <div key={i} style={{ fontFamily: F.display, fontSize: 132 * u, lineHeight: 0.98, color: C.white, textTransform: "uppercase", letterSpacing: "0.005em" }}>
            {green(l)}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// Small brand mark (top left) + optional label chip (top right) over the clip, after the cover frames.
const Furniture: React.FC<{ p: LowPolyProps }> = ({ p }) => {
  const frame = useCurrentFrame();
  const u = useU();
  const safe = useSafe();
  const { width, height } = useVideoConfig();
  const o = interpolate(frame, [0, 8], [0, 1], { extrapolateRight: "clamp" });
  const tall = height >= 1900;
  // 9:16: top corners (platform UI owns the bottom). Feeds: rotated on the side edges (the clip's numbers own the
  // top and its captions the bottom).
  const at = (side: "l" | "r", off: number): React.CSSProperties =>
    tall
      ? { top: safe.top + off * u, ...(side === "l" ? { left: safe.left } : { right: safe.right }) }
      : { top: "50%", left: side === "l" ? 40 : width - 40, transform: `translate(-50%, -50%) rotate(${side === "l" ? -90 : 90}deg)`, whiteSpace: "nowrap" };
  return (
    <AbsoluteFill style={{ opacity: o }}>
      <div style={{ position: "absolute", ...at("l", 14), opacity: 0.9, filter: "drop-shadow(0 2px 6px rgba(0,0,0,0.55))" }}>
        <Wordmark size={40 * u} />
      </div>
      {p.chip ? (<div
        style={{
          position: "absolute",
          ...at("r", 18),
          fontFamily: F.mono,
          fontWeight: 500,
          fontSize: 21 * u,
          letterSpacing: "0.12em",
          color: C.white,
          background: "rgba(7,10,9,0.62)",
          border: "1px solid rgba(244,246,245,0.45)",
          padding: `${6 * u}px ${12 * u}px`,
          textTransform: "uppercase",
        }}
      >
        {p.chip}
      </div>) : null}
    </AbsoluteFill>
  );
};

const EndCard: React.FC<{ p: LowPolyProps }> = ({ p }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const u = useU();
  const safe = useSafe();
  const e = p.end;
  const tall = height >= 1900;
  const slide = (start: number): React.CSSProperties => {
    const t = interpolate(frame, [start, start + 9], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
    return { opacity: t, transform: `translateX(${(1 - t) * -36}px)` };
  };
  const rule = interpolate(frame, [0, 8], [0, 1], { extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  const cols = 6;
  return (
    <AbsoluteFill style={{ background: C.ink900 }}>
      {Array.from({ length: cols + 1 }).map((_, i) => (
        <div key={i} style={{ position: "absolute", top: 0, bottom: 0, left: safe.left + ((width - safe.left - safe.right) / cols) * i, width: 1, background: "rgba(244,246,245,0.05)" }} />
      ))}
      <div style={{ position: "absolute", top: safe.top, left: safe.left, right: safe.right }}>
        <div style={{ ...slide(0), fontFamily: F.mono, fontWeight: 500, fontSize: 25 * u, letterSpacing: "0.14em", color: C.dim, textTransform: "uppercase" }}>
          <Marker size={14 * u} />
          {e.kicker}
        </div>
        <div style={{ height: 2, background: C.pitch, marginTop: 22 * u, width: `${rule * 100}%` }} />
      </div>
      <div style={{ position: "absolute", top: tall ? 560 : 230 * u, left: safe.left, right: safe.right }}>
        {e.headline.map((l, i) => (
          <div key={i} style={{ ...slide(3 + i * 2), fontFamily: F.display, fontSize: (tall ? 168 : 150) * u, lineHeight: 0.96, color: C.white, textTransform: "uppercase" }}>
            {green(l)}
          </div>
        ))}
        <div
          style={{
            ...slide(11),
            marginTop: 56 * u,
            display: "inline-flex",
            alignItems: "center",
            gap: 22 * u,
            background: C.pitch,
            color: C.ink900,
            padding: `${22 * u}px ${30 * u}px`,
            fontFamily: F.body,
            fontWeight: 800,
            fontSize: 44 * u,
          }}
        >
          {e.cta}
          <span style={{ fontFamily: F.mono, fontWeight: 600 }}>→</span>
        </div>
        <div style={{ ...slide(13), marginTop: 26 * u, fontFamily: F.mono, fontWeight: 600, fontSize: 64 * u, color: C.white, letterSpacing: "0.02em" }}>{e.site}</div>
      </div>
      <div style={{ position: "absolute", left: safe.left, right: safe.right, bottom: safe.bottom + (tall ? 10 : 0) }}>
        <div style={{ height: 1, background: "rgba(244,246,245,0.22)", marginBottom: 26 * u, width: `${rule * 100}%` }} />
        <div style={{ ...slide(16), display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 24 * u }}>
          <div>
            <Wordmark size={64 * u} />
            <div style={{ fontFamily: F.mono, fontSize: 21 * u, color: C.faint, letterSpacing: "0.16em", marginTop: 8 * u }}>SAID “FIVES FINDER”</div>
          </div>
          <div style={{ textAlign: "right", fontFamily: F.mono, fontSize: 22 * u, lineHeight: 1.5, color: C.dim, letterSpacing: "0.06em" }}>
            <div>{e.plain}</div>
            {e.disclosure ? <div style={{ color: C.faint }}>{e.disclosure}</div> : null}
          </div>
        </div>
      </div>
      {e.vo && (
        <Sequence from={Math.round((e.voAt ?? 0.2) * LP_FPS)} layout="none" name="end line">
          <Audio src={staticFile(e.vo)} />
        </Sequence>
      )}
    </AbsoluteFill>
  );
};

export const LowPolyTrial: React.FC<LowPolyProps> = (p) => {
  const { durationInFrames } = useVideoConfig();
  const clipF = Math.round(clipSec(p) * LP_FPS);
  const hookF = Math.round(p.hook.sec * LP_FPS);
  return (
    <AbsoluteFill style={{ background: C.ink900 }}>
      <Clip p={p} />
      <Sequence from={hookF} durationInFrames={clipF - hookF} name="brand + AI chip" layout="none">
        <Furniture p={p} />
      </Sequence>
      <Sequence durationInFrames={hookF} name="hook" layout="none">
        <Hook p={p} />
      </Sequence>
      <Sequence from={clipF} name="end card">
        <EndCard p={p} />
      </Sequence>
      {(p.sfx ?? []).map((s, i) => {
        const from = Math.max(0, Math.round((s.at < 0 ? durationInFrames / LP_FPS + s.at : s.at) * LP_FPS));
        return (
          <Sequence key={i} from={from} layout="none" name={`sfx ${s.src}`}>
            <Audio src={staticFile(`sfx/${s.src}.wav`)} volume={s.vol ?? 0.6} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
