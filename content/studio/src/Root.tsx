import React from "react";
import { Composition, Still } from "remotion";
import { Carousel } from "./carousel/Carousel";
import { Short, calculateShortMetadata, FPS, type ShortRenderProps } from "./short/Short";
import { Cinematic, calculateCinematicMetadata, CINE_FPS } from "./cinematic/Cinematic";
import { sampleCarousel, sampleCinematic, sampleShort } from "./samples";
import type { CarouselProps, CinematicProps } from "./types";
import { LowPolyTrial, calculateLowPolyMetadata, LP_FPS, type LowPolyProps } from "./lowpoly/LowPolyTrial";
import { sampleLowPoly } from "./lowpoly/sample";
import { PolyStill, type PolyProps } from "./polykit/PolyStill";
import { PolyEpisode, calculateEpisodeMetadata, EP_FPS, type EpisodeProps } from "./polykit/PolyEpisode";

const polyDefault: PolyProps = { scene: "pitch", caption: "go outside and lose in person" };

export const Root: React.FC = () => (
  <>
    {/* IG carousel slide, 4:5 */}
    <Still id="Carousel" component={Carousel as React.FC<CarouselProps>} width={1080} height={1350} defaultProps={sampleCarousel} />
    {/* TikTok / Reels short, 9:16 */}
    <Composition
      id="Short"
      component={Short as React.FC<ShortRenderProps>}
      width={1080}
      height={1920}
      fps={FPS}
      durationInFrames={300}
      defaultProps={sampleShort as ShortRenderProps}
      calculateMetadata={calculateShortMetadata}
    />
    {/* AI cinematic edit, 9:16 / 4:5 / 1:1 */}
    <Composition
      id="Cinematic"
      component={Cinematic as React.FC<CinematicProps>}
      width={1080}
      height={1920}
      fps={CINE_FPS}
      durationInFrames={300}
      defaultProps={sampleCinematic}
      calculateMetadata={calculateCinematicMetadata}
    />
    {/* A finished external edit wrapped in the brand look (content/ads/<slug>/props*.json), 9:16 / 4:5 / 1:1 */}
    <Composition
      id="LowPolyTrial"
      component={LowPolyTrial as React.FC<LowPolyProps>}
      width={1080}
      height={1920}
      fps={LP_FPS}
      durationInFrames={300}
      defaultProps={sampleLowPoly}
      calculateMetadata={calculateLowPolyMetadata}
    />
    {/* Low-poly (PS1/PS2) scenes, free and unlimited: see content/lowpoly/README.md */}
    <Still id="PolyStill" component={PolyStill as React.FC<PolyProps>} width={1080} height={1920} defaultProps={polyDefault} />
    <Composition id="PolyShot" component={PolyStill as React.FC<PolyProps>} width={1080} height={1920} fps={30} durationInFrames={60} defaultProps={polyDefault} />
    {/* A whole low-poly episode body (shots + captions + narration), props in content/ads/<slug>/body.json */}
    <Composition
      id="PolyEpisode"
      component={PolyEpisode as React.FC<EpisodeProps>}
      width={1080}
      height={1920}
      fps={EP_FPS}
      durationInFrames={60}
      defaultProps={{ vo: "vo/narration.wav", sec: 2, shots: [{ at: 0, scene: "pitch" }], captions: [] } as EpisodeProps}
      calculateMetadata={calculateEpisodeMetadata}
    />
  </>
);
