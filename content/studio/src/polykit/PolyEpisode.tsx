// The body of a low-poly fact short: polykit shots cut to the narration, captions timed to the words, Swiss sfx.
// Render it first (body.mp4), then wrap it with LowPolyTrial for the hook card, brand mark and end card.
// Props live in content/ads/<slug>/body.json; render with --public-dir content/ads/<slug> (vo/ and sfx/ there).
import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, type CalculateMetadataFunction } from "remotion";
import { PolyCaption, PolyStill, type PolyProps } from "./PolyStill";

export const EP_FPS = 30;

export type EpisodeProps = {
  vo: string;
  sec: number; // body length in seconds (narration + a short tail)
  shots: (Omit<PolyProps, "caption" | "emphasis"> & { at: number })[];
  captions: { at: number; t: string; em?: { word: string; color: string }[] }[];
  sfx?: { src: string; at: number; vol?: number }[];
};

export const calculateEpisodeMetadata: CalculateMetadataFunction<EpisodeProps> = ({ props }) => ({
  durationInFrames: Math.round(props.sec * EP_FPS),
});

const f = (s: number) => Math.round(s * EP_FPS);

export const PolyEpisode: React.FC<EpisodeProps> = (p) => {
  const end = f(p.sec);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {p.shots.map(({ at, ...shot }, i) => {
        const to = i + 1 < p.shots.length ? f(p.shots[i + 1].at) : end;
        return (
          <Sequence key={i} from={f(at)} durationInFrames={to - f(at)} name={`shot ${i + 1} ${shot.scene}`}>
            <PolyStill {...shot} />
          </Sequence>
        );
      })}
      {p.captions.map((c, i) => {
        const to = i + 1 < p.captions.length ? f(p.captions[i + 1].at) : end;
        return (
          <Sequence key={`c${i}`} from={f(c.at)} durationInFrames={to - f(c.at)} name={`cap ${c.t}`} layout="none">
            <PolyCaption text={c.t} emphasis={c.em} />
          </Sequence>
        );
      })}
      <Audio src={staticFile(p.vo)} />
      {(p.sfx ?? []).map((s, i) => (
        <Sequence key={`s${i}`} from={f(s.at)} layout="none" name={`sfx ${s.src}`}>
          <Audio src={staticFile(`sfx/${s.src}.wav`)} volume={s.vol ?? 0.4} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
