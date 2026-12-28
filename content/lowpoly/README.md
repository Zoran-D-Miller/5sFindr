# Low-poly stills and shots (free, unlimited)

Replaces Canva AI for the low-poly fact shorts. Scenes are built in code with
three.js and rendered by the studio's Remotion setup, on this Mac, offline.
No credits, no daily limit, no AI, the same hero in every shot.

## Chosen tool: three.js inside Remotion (`content/studio/src/polykit/`)

| | |
|---|---|
| Licence | three.js: MIT (commercial use fine). Remotion: free licence for individuals and companies with up to 3 people, already used by the studio. Fonts: Baloo 2 from Google Fonts, SIL Open Font License. |
| Cost / limit | R0. Unlimited. About 8 seconds a still on this Intel MacBook. |
| Look | 3D drawn at 360x640, shown 3x with hard pixels = 1080x1920 (the style guide's 3x3 pixel). Flat light, no shadows, grainy textures. Captions at full resolution: yellow, black outline, lowercase, key words green or red. |
| Hero | `hero.ts`: curly black hair, big moustache, mustard shirt with purple band, purple sleeves, 0 on the back. Fictional, drawn in code, no real person's likeness. Faces: `neutral`, `shock`, `grin`. Poses: `stand`, `cheer`, `handsOnHead`, `sit`, `sitHandsOnHead`. |

## Make an image (one command)

```bash
cd content/studio && npm run lowpoly
```

Renders every sample to `content/lowpoly/samples/`. Other forms:

```bash
npm run lowpoly -- couch
npm run lowpoly -- '{"scene":"pitch","caption":"you win","expression":"shock","pose":"handsOnHead"}' ../lowpoly/out.png
```

Moving shot (2 s camera push, 30 fps, MP4): `npx remotion render src/index.ts PolyShot out.mp4 --props='{"scene":"void"}' --gl=angle`

Setup: `cd content/studio && npm install` (adds `three`). Nothing else.
Claude sessions: run renders with the Bash sandbox off; headless Chrome fails inside it.

## Samples

| `pitch` | `couch` | `void` |
|---|---|---|
| ![pitch](samples/pitch.png) | ![couch](samples/couch.png) | ![void](samples/void.png) |

Lines are from the football play-vs-watch script.

## Adding a set or prop

Add a function to `scenes.ts` that returns `{ scene, camera, animate }` and list it in `SCENES`.
Helpers in `kit.ts`: `box`, `cyl`, `blob`, `plane`, `ball`, `silhouette`, grainy `canvasTex` textures, `flatLights`.

## Whole episodes (PolyEpisode)

`PolyEpisode` renders a full fact short from one JSON (`ads/<slug>/body.json`): `shots` (scene + variant/object/tint, start time),
`captions` (timed, with green/red emphasis words), the narration and sfx. Wrap the result with `LowPolyTrial` for the hook
and end card. More sets live in `sets.ts` (island, yard, calendar, board, shelf, float, track, crowd, chart).
Voice prep: `scripts/lowpoly_vo.py` turns a luvvoice MP3 into a levelled `vo/narration.wav` + word timings.
Examples and rebuild commands: `ads/lowpoly-eps-REVIEW.md`.

## Options checked (24 Dec 2026)

| Option | Free and unlimited? | Commercial use | Verdict |
|---|---|---|---|
| three.js + Remotion (chosen) | Yes, runs locally | MIT / Remotion free tier | Fits the existing video pipeline, same hero every shot. |
| Blender, scripted | Yes | GPL; your renders are yours | The installed Blender.app is the Apple Silicon build and will not start on this Intel Mac ("bad CPU type"). Blender 5 dropped Intel Macs, so it needs an older Intel build downloaded. Good upgrade later if a faster Mac arrives. |
| Stable Diffusion 1.5 / SDXL / FLUX.1-schnell on this Mac | Yes, after multi-GB downloads | FLUX.1-schnell Apache 2.0; SD OpenRAIL licences allow commercial use with use limits | Intel i5 with integrated graphics and 16 GB: minutes per image for SD 1.5, FLUX not practical. Hard to keep the same hero across shots. |
| Hosted free generators (Pollinations, Hugging Face Spaces) | No: free tiers have per-IP or daily GPU limits | Varies by model | Same problem as Canva: limits run out. |
